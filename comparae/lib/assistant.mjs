import {selectedProduct} from "../js/retail.js";
import raw from "../components/products.json" with {type:"json"};
import {fail} from "./account.mjs";

// Providers may rank candidate IDs. Only the local renderer can display specifications and prices.
export function candidates(results){
  return raw.map(selectedProduct).filter(Boolean).flatMap(p=>{
    const prices=results.filter(o=>o.id===p.id&&o.price>0&&p.offers.some(v=>v.url===o.url));
    if(!prices.length)return [];
    const offer=prices.sort((a,b)=>a.price-b.price)[0];
    return [{id:p.id,category:p.cat,name:p.name,details:p.detail,price:offer.price,at:offer.checkedAt}];
  });
}
async function rank(question,items,selection){
  const res=await fetch("https://api.groq.com/openai/v1/chat/completions",{
    method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+process.env.GROQ_API_KEY},
    redirect:"error",signal:AbortSignal.timeout(12000),
    body:JSON.stringify({model:process.env.GROQ_MODEL,temperature:0,max_completion_tokens:160,response_format:{type:"json_object"},messages:[
      {role:"system",content:"Selecione até quatro IDs de produtos do catálogo que respondam à pergunta, em ordem de adequação. Respeite o orçamento. Não use itens sem evidência das características pedidas. Para uma montagem incompleta ou sem dados suficientes retorne lista vazia. Retorne somente JSON no formato { \"ids\": [] }."},
      {role:"user",content:JSON.stringify({question,selection,items})}
    ]})});
  if(!res.ok)throw Error("unavailable");
  const data=await res.json();
  return JSON.parse(data.choices[0].message.content).ids;
}
export async function executeAI(body,results,provider=rank){
  if(provider===rank&&(!process.env.GROQ_API_KEY||!process.env.GROQ_MODEL))fail("Configure GROQ_API_KEY e GROQ_MODEL no servidor para usar a IA.",503);
  if(typeof body.question!=="string"||body.question.length>500||body.question.trim().length<3)fail("Descreva o que procura.");
  const items=candidates(results);
  const selected=items.filter(p=>Array.isArray(body.selection)&&body.selection.includes(p.id)).map(p=>p.id);
  try{
    const ids=await provider(body.question,items,selected);
    if(!Array.isArray(ids))throw Error();
    return {items:[...new Set(ids)].map(id=>items.find(p=>p.id===id)).filter(Boolean).slice(0,4)};
  }catch{fail("A IA não respondeu. Tente a pesquisa de preços.",502)}
}
