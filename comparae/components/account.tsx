import {thumbnail} from "../js/showcases";
import {useState,type FormEvent} from "react";
import {Bell,ArrowRight,Heart,Check,UserRound,Settings,ShieldCheck} from "lucide-react";
import {money,product,searchHash,outside,safeUrl} from "./catalog";
import {useMember,ThemePicker} from "./member";
import {hrefFor} from "./router";
import {saveTerms} from "../js/search-terms";

export function Account(){
 const {user,act,mailEnabled,google,offline,loading,reload,hosted}=useMember();
 const [mode,setMode]=useState("signin");
 const [message,say]=useState(""),[busy,wait]=useState(false),[recovery,save]=useState("");
 const dest=new URLSearchParams(location.search).get("dest")==="planos";
 async function run(action:string,body:object={}){
   say("");wait(true);
   try{
     const r=await act(action,body);
     if(r.recovery)save(r.recovery);
     if(hosted&&action==="delete"){saveTerms([]);window.location.assign("/signout-with-chatgpt?return_to=/");return}if(action==="logout"||action==="delete"){save("");setMode("signin");saveTerms([])}
     if(action==="clearSearches")saveTerms([]);
     say(r.message||({profile:"Preferências salvas.",verify:"E-mail verificado.",delete:"Conta excluída.",logout:"Você saiu da conta."} as Record<string,string>)[action]||"");
   }catch(error){say((error as Error).message)}
   finally{wait(false)}
 }
 function submit(action:string){
   return (e:FormEvent<HTMLFormElement>)=>{
     e.preventDefault();
     const data=new FormData(e.currentTarget);
     const body:Record<string,string>={};data.forEach((v,k)=>body[k]=String(v));
     void run(action,{...body,mail:data.has("mail"),theme:user?.theme});
   }
 }
 if(loading)return <p role="status">Carregando a conta…</p>;
 if(offline)return <div className="panel slim"><h1>Minha conta</h1><p>O acesso à conta requer o servidor do Comparaê. O perfil local continua disponível neste navegador.</p><a className="primary" href="cadastro.html">Perfil local</a><button className="link-action" onClick={reload}>Tentar novamente</button></div>;
 const signup=mode==="signup",reset=mode==="reset";
 const status=<p role="status" className="member-status">{message}</p>;
 if(hosted&&!user)return <section className="auth-layout"><div className="auth-aside"><span className="eyeline">Minha conta</span><h1>Suas escolhas,<br/> seus <em>preços.</em></h1><p>O catálogo é aberto. Entre se quiser salvar favoritos na conta, criar alertas ou participar da lista Pro.</p></div><div className="panel"><h2>Acessar o Comparaê</h2><a className="primary" target="_top" href={"/signin-with-chatgpt?return_to="+encodeURIComponent(dest?"/planos/":"/conta/")}>Entrar com ChatGPT</a><a className="secondary" href={hrefFor("catalogo")}>Continuar sem entrar</a><ThemePicker/></div></section>;
 if(!user)return <section className="auth-layout">
   <div className="auth-aside"><span className="eyeline">Minha conta</span>
    <h1>Suas escolhas,<br/>seus <em>preços.</em></h1>
    <p>Salve os produtos que você quer comprar e receba um aviso quando o preço atingir sua meta.</p>
    <div className="auth-products">{["acessorios","eletronicos","calcados"].map(id=><img src={thumbnail(id)} key={id} alt=""/>)}</div>
    <a className="link-action" href={hrefFor("planos")}>Conhecer os planos <ArrowRight size={16}/></a>
   </div>
   <div className="panel">
    <h2>{signup?"Criar conta":reset?"Recuperar acesso":"Entrar no Comparaê"}</h2>
    {dest&&<p>Entre para registrar seu interesse no Pro. Você poderá sair da lista a qualquer hora.</p>}
    <form key={mode} onSubmit={submit(mode)}>
      {signup&&<label>Seu nome<input required name="name" maxLength={60} autoComplete="name"/></label>}
      <label>E-mail<input name="email" type="email" required autoComplete="email" maxLength={254}/></label>
      {reset&&<><label>Chave de recuperação ou código<input name="code" required autoComplete="one-time-code" maxLength={43}/></label>
       {mailEnabled?<button type="button" className="link-action" onClick={e=>run("forgot",{email:new FormData(e.currentTarget.form!).get("email")})}>Enviar código ao e-mail verificado</button>:<small>Use a chave exibida no cadastro. E-mails estão desativados neste servidor.</small>}</>}
      <label>{reset?"Nova senha":"Senha"}<input required name="password" type="password" minLength={12} maxLength={128} autoComplete={signup||reset?"new-password":"current-password"} placeholder="Mínimo de 12 caracteres"/></label>
      {signup&&<small>Seus dados ficam no servidor do Comparaê. <a href="privacidade.html">Ver privacidade</a></small>}
      <button disabled={busy} className="primary">{busy?"Aguarde…":signup?"Criar conta gratuita":reset?"Redefinir senha":"Entrar"} <ArrowRight size={17}/></button>
    </form>
    {google&&<a className="secondary" href="/api/google">Entrar com o Google</a>}
    {status}
    <div className="row-actions">
     <button className="link-action" onClick={()=>{say("");setMode(signup||reset?"signin":"signup")}}>{signup||reset?"Voltar para entrar":"Criar conta"}</button>
     {!reset&&!signup&&<button className="link-action" onClick={()=>{say("");setMode("reset")}}>Esqueci a senha</button>}
    </div>
    <a href="cadastro.html">Gerenciar perfil deste navegador</a>
   </div>
 </section>;
 return <section className="account-page">
   <div className="section-title"><h1>Olá, {user.name.split(" ")[0]}</h1>{hosted?<a target="_top" className="secondary" href="/signout-with-chatgpt?return_to=/">Sair</a>:<button className="secondary" disabled={busy} onClick={()=>run("logout")}>Sair</button>}</div>
   {recovery&&<section className="panel recovery"><h2>Guarde sua chave de recuperação</h2><p>Esta chave só aparece agora. Guarde-a em local seguro para redefinir a senha. Não a envie a ninguém.</p><code>{recovery}</code>
    <button className="secondary" onClick={()=>save("")}>Já guardei</button></section>}
   {status}
   {dest&&<a className="primary" href={hrefFor("planos")}>Voltar aos planos <ArrowRight size={16}/></a>}
   <div className="member-stats">
    <a href={hrefFor("favoritos")}><Heart/>{user.favorites.length} favoritos</a>
    <a href={hrefFor("alertas")}><Bell/>{user.alerts.length} alertas</a>
    <a href={hrefFor("planos")}><ShieldCheck/>Grátis{user.interested?" · na lista Pro":" · Ver planos"}</a>
    {user.admin&&<a href={hrefFor("painel")}><Settings/> Administração</a>}
   </div>
   <div className="two-up"><div className="panel">
    <h2><UserRound size={22}/> Perfil</h2><p>{user.email}{user.verified?" · Verificado":""}</p>
    <form onSubmit={submit("profile")}><label>Nome<input defaultValue={user.name} required maxLength={60} name="name"/></label>
     {mailEnabled&&user.verified&&<label className="inline-check"><input name="mail" type="checkbox" defaultChecked={user.mail}/>Receber alertas por e-mail</label>}
     <button className="primary" disabled={busy}>Salvar alterações</button>
    </form>
    <ThemePicker/>
    {mailEnabled&&!user.verified&&<details><summary>Verificar e-mail</summary>
      <button className="link-action" onClick={()=>run("verifyEmail")}>Enviar código</button>
      <form onSubmit={submit("verify")}><label>Código recebido<input name="code" required/></label><button className="secondary">Confirmar e-mail</button></form></details>}
    <details><summary>Excluir minha conta</summary><form onSubmit={submit("delete")}><p>Remove permanentemente seus favoritos, avisos e dados da conta neste servidor.</p>{hosted?<label>Digite EXCLUIR para confirmar<input required name="confirmation" pattern="EXCLUIR"/></label>:<label>Confirme sua senha<input required name="password" type="password" autoComplete="current-password"/></label>}
      <button disabled={busy} className="secondary danger">Excluir definitivamente</button>
    </form></details>
   </div>
   <div className="panel"><h2>Últimas buscas</h2>
    {user.searches.length?user.searches.map(q=><a key={q} className="item-link" href={hrefFor(searchHash(q).slice(1))}>{q}<ArrowRight size={17}/></a>):<p>As próximas buscas feitas nesta conta aparecerão aqui.</p>}
    {!!user.searches.length&&<button className="link-action" onClick={()=>run("clearSearches")}>Apagar buscas</button>}
    <a className="link-action" href="cadastro.html">Dados deste navegador</a>
   </div></div>
 </section>
}

export function AlertCenter(){
 const {user,loading,act,hosted}=useMember();
 const [error,setError]=useState("");
 const [push,setPush]=useState(()=>{try{return localStorage.getItem("comparae.notify."+user?.id)==="yes"&&Notification.permission==="granted"}catch{return false}});
 if(loading)return <p>Carregando…</p>;
 if(!user)return <div className="panel slim"><Bell/><h1>Alertas de preço</h1><p>Entre para definir suas metas e acompanhar as notificações.</p><a className="primary" href={hrefFor("conta")}>Entrar ou criar conta</a></div>;
 async function permissions(){
   try{
     if(!push&&await Notification.requestPermission()!=="granted"){setError("As notificações estão bloqueadas no navegador.");return}
     localStorage.setItem("comparae.notify."+user!.id,!push?"yes":"no");setPush(!push);setError("");
   }catch{setError("Notificações indisponíveis neste dispositivo.")}
 }
 return <section className="account-page"><h1>Alertas de preço</h1><p>Use a página de um produto monitorado para definir quanto deseja pagar. {hosted?"Ao entrar, verificamos as metas em grupos. A seleção de produtos adicionais muda a cada 15 minutos. Abra os alertas novamente para ver novos avisos.":"As fichas atualizam os valores durante a visita. As ofertas com monitoramento contínuo também são consultadas a cada 15 minutos com o servidor ligado."}</p>
  <div className="two-up"><div className="panel"><h2>Suas metas</h2>
   {user.alerts.map(a=><div key={a.id} className="notice"><a href={hrefFor("produto/"+a.id)}>{product(a.id)?.name}<b>{money(a.target/100)}</b></a><button className="link-action" onClick={()=>act("removeAlert",{product:a.id}).catch(e=>setError(e.message))}>Remover</button></div>)}
   {!user.alerts.length&&<p>Você ainda não criou uma meta.</p>}
   <a className="link-action" href={hrefFor("catalogo")}>Escolher produto <ArrowRight size={16}/></a></div>
   <div className="panel"><h2>Notificações</h2>
   {!user.notices.length&&<p>Quando uma loja atingir sua meta, o aviso aparecerá aqui.</p>}
   {user.notices.filter(n=>product(n.product)?.offers.some(o=>o.store===n.store && o.url===n.url)).map(n=><a className="notice" href={safeUrl(n.url)} {...outside} key={n.id}><span>{!n.seen&&<strong>Novo · </strong>}{product(n.product)?.name}<small>{n.store} · {new Date(n.at).toLocaleString("pt-BR")}</small></span><b>{money(n.cents/100)}</b></a>)}
   {user.notices.some(n=>!n.seen)&&<button className="link-action" onClick={()=>act("read").catch(e=>setError(e.message))}><Check size={16}/>Marcar como lidas</button>}
   {"Notification" in window&&<button className="secondary" onClick={permissions}>{push?"Desativar avisos no navegador":"Receber avisos com o site aberto"}</button>}
   <p role="status">{error}</p>
   </div></div>
 </section>
}
