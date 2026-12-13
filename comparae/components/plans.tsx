import {Check,ArrowRight,ArrowUpRight,BellRing,LockKeyhole,Layers3,TicketCheck} from "lucide-react";
import {useState} from "react";
import {hrefFor} from "./router";
import {plans} from "../js/plans";
import {useMember} from "./member";

export function Plans(){
 const {user,act,loading,offline}=useMember();
 const [busy,setBusy]=useState(false),[status,setStatus]=useState("");
 async function interest(){
   setBusy(true);
   try{
     await act("interest",{enabled:!user?.interested});
     setStatus(user?.interested?"Você saiu da lista.":"Interesse salvo na sua conta. Nenhuma cobrança foi feita.");
   }catch(e){setStatus((e as Error).message)}
   finally{setBusy(false)}
 }
 return <section className="plan-page">
   <div className="plan-intro">
     <span className="eyeline">Planos</span>
     <h1>Como você quer <em>comparar?</em></h1>
     <p>A busca e a comparação de preços são gratuitas. Veja o que já está disponível e o que estamos preparando.</p>
   </div>
   <div className="plan-grid">
    {Object.entries(plans).map(([key,plan])=>{
      const pro=key==="pro";
      return <article key={key} className={"plan-card "+(pro?"plan-pro":"plan-free")}>
        <div aria-hidden="true" className="pass-art"><i/><i/><div><img src="assets/favicon.svg" alt=""/><b>{pro?"PRO":"FREE"}</b></div></div>
        <div className="plan-tag">{pro?<Layers3 size={15}/>:<TicketCheck size={15}/>}{pro?"Em planejamento":"Disponível agora"}</div>
        <h2>Comparaê {plan.name}</h2>
        <p className="plan-value">{plan.monthlyCents===0?<><strong>R$ 0</strong> por mês</>:"Preço a definir"}</p>
        <ul>{plan.features.map(line=><li key={line}><Check size={17}/>{line}</li>)}</ul>
        {pro?user?<button className="primary" aria-pressed={user.interested} disabled={busy} onClick={interest}>
         {user.interested?"Sair da lista de interesse":"Entrar na lista de interesse"}<BellRing size={17}/>
        </button>:<a className="primary" href={hrefFor("conta")+(hrefFor("conta").startsWith("#")?"":"?dest=planos")}>{loading?"Carregando conta…":offline?"Como acessar minha conta":"Entrar para registrar interesse"}<ArrowRight size={17}/></a>:<a className="primary" href={hrefFor("catalogo")}>Comparar agora <ArrowUpRight size={18}/></a>}
        <small>{pro?(user?.interested?"Você está na lista. Sem assinatura ou cobrança.":"A lista é opcional e não cria uma assinatura."):"Sem cartão. Crie uma conta para acompanhar preços."}</small>
      </article>
    })}
   </div>
   <p role="status">{status}</p>
   <div className="plan-foot"><LockKeyhole size={17}/>O plano não muda a ordem dos preços nem a seleção de lojas.</div>
 </section>
}
