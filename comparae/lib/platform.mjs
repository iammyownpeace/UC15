import {one,rows,database,ids,tracking,recordPrices,history} from "./database.mjs";
import {identify,profile,changeAccount,mailEnabled,sendMail,fail} from "./account.mjs";
import {onRequestGet} from "../functions/api/prices.js";
import {showcases} from "../js/showcases.js";
import {executeAI} from "./assistant.mjs";

const money=cents=>(cents/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
async function deliver(db){
  if(!mailEnabled())return;
  const pending=await rows(db,"select n.id, email, p.name, n.cents, o.url from comparae.notifications n join comparae.users u on n.user_id=u.id join comparae.offers o on n.offer_id=o.id join comparae.products p on p.id=o.product_id where verified and mail and not mailed and observed_at>now()-interval '16 minutes' order by n.id limit 10");
  for(const item of pending){
    if(await sendMail(item.email,"Seu alerta do Comparaê",item.name+" atingiu "+money(item.cents)+" sem frete. Confira a oferta em "+item.url,"alert-"+item.id))
      await db.query("update comparae.notifications set mailed=true where id=$1",[item.id]);
  }
}

async function readJSON(req){
  if(req.headers["content-type"]?.split(";")[0]!=="application/json")fail("Envie JSON.",415);
  const chunks=[];let size=0;
  for await(const buf of req){
    size+=buf.byteLength;
    if(size>8192)fail("Solicitação muito longa.",413);
    chunks.push(buf);
  }
  try{
    const data=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if(data&&typeof data==="object"&&!Array.isArray(data))return data;
  }catch{}
  fail("Solicitação inválida.");
}

export function createPlatform(directory){
  const ready=database(directory);
  const latest={at:null,updated:0,attempted:0,searches:0,errors:0,stores:{}};
  const limits=new Map();
  let pending,lastSnapshot;
  async function refresh(){
    if(pending)return pending;
    pending=(async()=>{
      const data=await (await onRequestGet()).json();
      const stamp=data.results[0]?.checkedAt;
      if(!stamp||stamp!==lastSnapshot){
        const db=await ready;
        await recordPrices(db,data.results);
        latest.at=new Date().toISOString();
        latest.updated=data.results.length;
        latest.attempted=data.attempted;
        lastSnapshot=stamp;
        void deliver(db).catch(()=>latest.errors++);
      }
      return data;
    })().finally(()=>{pending=null});
    return pending;
  }
  function accountLimit(key,allowed){
    const recent=(limits.get(key)||[]).filter(at=>Date.now()-at<60000);
    if(recent.length>=allowed)fail("Muitas tentativas. Aguarde um minuto.",429);
    limits.set(key,[...recent,Date.now()]);
  }
  async function handle(req,res,url){
    const path=url.pathname.slice(5);
    res.setHeader("Cache-Control","no-store");
    res.setHeader("Content-Type","application/json; charset=utf-8");
    const reply=(data,status=200)=>{res.writeHead(status).end(JSON.stringify(data))};
    try{
      const db=await ready;
      if(req.method==="GET"&&path==="history"){
        const id=url.searchParams.get("id"),days=Number(url.searchParams.get("days"));
        if(!ids.has(id)||![7,30,90,180,365].includes(days))fail("Período ou produto inválido.");
        return reply(await history(db,id,days));
      }
      const session=await identify(db,req.headers.cookie);
      if(req.method==="GET"&&path==="account"){
        return reply({user:session?await profile(db,session.id):null,mailEnabled:mailEnabled(),monitored:[...tracking].filter(id=>!id.startsWith("gtin-")&&!id.startsWith("cea-")),
          categories:await rows(db,"select id,name from comparae.categories"),ai:!!(process.env.GROQ_API_KEY&&process.env.GROQ_MODEL)});
      }
      if(path==="admin"&&!session?.admin)fail("Área restrita.",403);
      if(path==="admin"&&req.method==="GET"){
        const counts=await one(db,"select (select count(*)::int from comparae.users) as users,(select count(*)::int from comparae.users where pro_interest_at is not null) as interested, (select count(*)::int from comparae.alerts) as alerts, (select count(*)::int from comparae.observations) as observations");
        const listings=await rows(db,"select product_id,store,monitored, (select max(observed_at) from comparae.observations where offer_id=o.id) as at from comparae.offers o where active order by product_id");
        return reply({counts,listings,latest});
      }
      if(req.method!=="POST")fail("Método indisponível.",405);
      if(req.headers.origin!==url.origin||req.headers["sec-fetch-site"]==="cross-site")fail("Origem inválida.",403);
      accountLimit("requests",100);
      const body=await readJSON(req);
      if(path==="admin"){
        if(!Object.hasOwn(showcases,body.id)||typeof body.name!=="string"||!/^[\p{L}\p{N} &-]{2,20}$/u.test(body.name.trim()))fail("Categoria inválida.");
        await db.query("update comparae.categories set name=$1 where id=$2",[body.name.trim(),body.id]);
        return reply({message:"Nome atualizado. Reabra as páginas para ver a mudança."});
      }
      if(path==="assistant"){
        accountLimit("ai",10);
        return reply(await executeAI(body,(await refresh()).results));
      }
      if(path!=="account")fail("Recurso inválido.",404);
      if(["signin","signup","delete","reset"].includes(body.action))accountLimit("auth",12);
      if(["verify","verifyEmail","forgot"].includes(body.action))accountLimit("mail",4);
      const {sessionCookie,...payload}=await changeAccount(db,session,body);
      if(sessionCookie)res.setHeader("Set-Cookie",sessionCookie);
      return reply(payload);
    }catch(error){
      if(!error.publicStatus)latest.errors++;
      return reply({error:error.publicStatus?error.message:"O serviço está indisponível."},error.publicStatus||503);
    }
  }
  function logSearch(data){
    latest.searches++;
    if(data.error)latest.errors++;
    for(const name of data.sources||data.unavailable||[]){
      const record=latest.stores[name]??={calls:0,failures:0};
      record.calls++;
      if(data.unavailable?.includes(name))record.failures++;
    }
  }
  return {ready,refresh,handle,logSearch};
}
