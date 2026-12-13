import {scrypt,randomBytes,createHash,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {ids,tracking,rows,one,member,evaluateAlerts} from "./database.mjs";

const derive=promisify(scrypt);
const token=()=>randomBytes(32).toString("base64url");
export const digest=value=>createHash("sha256").update(value).digest("hex");
const emailOf=value=>typeof value==="string"?value.trim().toLowerCase():"";
const cleanName=value=>typeof value==="string"?value.trim().replace(/\s+/g," "):"";
const life=14*86400;
const cookie=(value,seconds=life)=>"comparae_sid="+value+"; HttpOnly; Path=/; SameSite=Strict; Max-Age="+seconds+(process.env.NODE_ENV==="production"?"; Secure":"");
export function fail(message,status=400){throw Object.assign(Error(message),{publicStatus:status})}
async function hash(password,salt=token()){
  const bytes=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
  return salt+"."+bytes.toString("hex");
}
async function check(password,expected){
  const result=await hash(password,expected?.split(".")[0]);
  return !!expected&&expected.length===result.length&&timingSafeEqual(Buffer.from(expected),Buffer.from(result));
}
function validatePassword(p){if(typeof p!=="string"||p.length<12||p.length>128)fail("Use entre 12 e 128 caracteres na senha.")}
function validateName(name){if(!name||name.length>60||/[\x00-\x1f]/.test(name))fail("Confira o nome.")}
export const mailEnabled=()=>Boolean(process.env.RESEND_API_KEY&&process.env.MAIL_FROM&&process.env.ENABLE_EMAIL==="1");
export async function sendMail(email,subject,text,key){
  if(!mailEnabled())return false;
  try{
    const res=await fetch("https://api.resend.com/emails",{method:"POST",signal:AbortSignal.timeout(6500),redirect:"error",
      headers:{authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":key},
      body:JSON.stringify({from:process.env.MAIL_FROM,to:[email],subject,text})});
    return res.ok;
  }catch{return false}
}
async function sendCode(db,user,kind){
  if(!mailEnabled())fail("O envio de e-mails não está configurado. Use sua chave de recuperação.",503);
  const raw=token();
  await db.query("insert into comparae.codes values ($1,$2,$3,now()+interval '20 minutes') on conflict(user_id,kind) do update set digest=excluded.digest,expires=excluded.expires",[digest(raw),kind,user.id]);
  return sendMail(user.email,kind==="reset"?"Redefinir senha do Comparaê":"Confirmar e-mail no Comparaê","Use este código em até 20 minutos no Comparaê. Se não solicitou, ignore a mensagem.\n\n"+raw,digest(raw));
}
export async function identify(db,header=""){
  const sid=header.match(/(?:^|;\s*)comparae_sid=([\w-]{43})(?:;|$)/)?.[1];
  if(!sid)return null;
  return await one(db,"select u.id,u.admin,u.email,u.verified,s.digest from comparae.users u join comparae.sessions s on u.id=s.user_id where s.digest=$1 and s.expires>now()",[digest(sid)])||null;
}
export async function newSession(db,id){
  const sid=token();
  await db.query("insert into comparae.sessions values ($1,$2,now()+interval '14 days')",[digest(sid),id]);
  return cookie(sid);
}
export async function profile(db,id){
  return member(db,id,async t=>{
    const info=await one(t,"select id,email,name,verified,admin,theme,mail,pro_interest_at is not null as interested from comparae.users");
    if(!info)return null;
    const favorites=(await rows(t,"select product_id from comparae.favorites order by saved_at desc")).map(f=>f.product_id).filter(p=>ids.has(p));
    const alerts=await rows(t,"select product_id as id,target,hit from comparae.alerts order by product_id");
    const notices=await rows(t,"select n.id,o.product_id as product,store,url,cents,observed_at as at,target,seen from comparae.notifications n join comparae.offers o on n.offer_id=o.id order by n.id desc limit 80");
    const searches=(await rows(t,"select term from comparae.searches order by at desc limit 10")).map(s=>s.term);
    return {...info,favorites,alerts,notices,searches};
  })
}

export async function changeAccount(db,session,input){
  const {action,password,product,code}=input;
  const email=emailOf(input.email),name=cleanName(input.name);
  let user=session,sessionCookie,recovery;
  if(["signup","signin","forgot","reset"].includes(action)){
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)fail("Confira o e-mail.");
    if(action==="signup"){
      validatePassword(password);validateName(name);
      recovery=token();
      user=await one(db,"insert into comparae.users (name,email,password_hash,recovery_hash) values ($1,$2,$3,$4) on conflict do nothing returning id",[name,email,await hash(password),digest(recovery)]);
      if(!user)fail("Não foi possível cadastrar este endereço. Tente entrar ou recuperar a senha.",409);
    }else if(action==="signin"){
      user=await one(db,"select id,password_hash from comparae.users where email=$1",[email]);
      if(typeof password!=="string"||password.length>128||!(await check(password,user?.password_hash)))fail("Confira o e-mail e a senha.",401);
    }else if(action==="forgot"){
      if(!mailEnabled())fail("Use a chave de recuperação entregue no cadastro.",503);
      const account=await one(db,"select id,email from comparae.users where verified and email=$1",[email]);
      if(account)await sendCode(db,account,"reset");
      return {message:"Se o e-mail estiver verificado, confira a caixa de entrada."};
    }else{
      validatePassword(password);
      if(typeof code!=="string"||code.length!==43)fail("Código inválido ou expirado.");
      const next=await hash(password);
      recovery=token();
      user=await db.transaction(async t=>{
        const found=await one(t,"update comparae.users set password_hash=$1,recovery_hash=$2 where email=$3 and (recovery_hash=$4 or id in (select user_id from comparae.codes where digest=$4 and kind='reset' and expires>now())) returning id",[next,digest(recovery),email,digest(code)]);
        if(!found)fail("Código inválido ou expirado.");
        await t.query("delete from comparae.sessions where user_id=$1",[found.id]);
        await t.query("delete from comparae.codes where user_id=$1",[found.id]);
        return found;
      });
    }
    sessionCookie=await newSession(db,user.id);
  }else{
    if(!session)fail("Entre na conta para continuar.",401);
    const id=session.id;
    if(action==="logout"||action==="delete"){
      if(action==="delete"){
        const u=await one(db,"select password_hash from comparae.users where id=$1",[id]);
        if(typeof password!=="string"||password.length>128||!(await check(password,u.password_hash)))fail("Senha incorreta.",403);
        await db.query("delete from comparae.users where id=$1",[id]);
      }else await db.query("delete from comparae.sessions where digest=$1",[session.digest]);
      return {user:null,sessionCookie:cookie("",0)};
    }
    if(action==="verifyEmail"){
      if(!await sendCode(db,session,"verify"))fail("O serviço de e-mail não respondeu.",503);
      return {message:"Confira o código no e-mail."};
    }
    if(action==="verify"){
      if(typeof code!=="string"||code.length!==43)fail("Código inválido.");
      const verified=await one(db,"with spent as (delete from comparae.codes where kind='verify' and user_id=$1 and digest=$2 and expires>now() returning user_id) update comparae.users set verified=true where id in (select user_id from spent) returning id",[id,digest(code)]);
      if(!verified)fail("Código inválido ou expirado.");
    }else{
      await member(db,id,async t=>{
        if(["favorite","alert","removeAlert"].includes(action)&&!ids.has(product))fail("Produto desconhecido.");
        if(["favorite","interest"].includes(action)&&typeof input.enabled!=="boolean")fail("Opção inválida.");
        switch(action){
          case "interest":
            await t.query("update comparae.users set pro_interest_at=case when $1 then coalesce(pro_interest_at,now()) else null end",[input.enabled]);break;
          case "favorite":
            await t.query(input.enabled?"insert into comparae.favorites (user_id,product_id) values ($1,$2) on conflict do nothing":"delete from comparae.favorites where user_id=$1 and product_id=$2",[id,product]);break;
          case "alert":
            if(!tracking.has(product)||!Number.isInteger(input.target)||input.target<1||input.target>1000000000)fail("Confira o produto e o valor desejado.");
            await t.query("insert into comparae.alerts (user_id,product_id,target) values ($1,$2,$3) on conflict(user_id,product_id) do update set target=excluded.target",[id,product,input.target]);break;
          case "removeAlert": await t.query("delete from comparae.alerts where product_id=$1",[product]);break;
          case "read": await t.query("update comparae.notifications set seen=true where not seen");break;
          case "search":
            if(typeof input.term!=="string"||!input.term.trim()||input.term.length>100)fail("Busca inválida.");
            await t.query("insert into comparae.searches (user_id,term) values ($1,$2) on conflict(user_id,term) do update set at=now()",[id,input.term.trim()]);
            await t.query("delete from comparae.searches where term in (select term from comparae.searches order by at desc offset 10)");break;
          case "clearSearches": await t.query("delete from comparae.searches");break;
          case "profile":
            validateName(name);
            if(!["system","light","dark"].includes(input.theme))fail("Tema inválido.");
            await t.query("update comparae.users set name=$1,theme=$2,mail=$3",[name,input.theme,input.mail===true&&session.verified&&mailEnabled()]);break;
          default:fail("Ação inválida.");
        }
      });
      if(action==="alert")await db.transaction(t=>evaluateAlerts(t,product,id));
    }
  }
  return {user:await profile(db,user.id),sessionCookie,recovery};
}
