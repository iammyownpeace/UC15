import {useState,useEffect} from "react";
import {ArrowUpRight,Wallet,ScanBarcode,ShoppingBasket,Store,Cpu,Sparkles} from "lucide-react";
import {useShop,amount,categories,money,outside,clean,type Product,type Quote} from "./catalog";
import {useMember,request} from "./member";
import {Breadcrumb,Grid} from "./products";
import {hrefFor,navigate} from "./router";
import {barcode as gtin} from "../functions/_shared/identity";

const entries=[
 ["orcamento","Comprar com orçamento","Filtre por faixa de preço e acompanhe o saldo da seleção.",Wallet],
 ["carrinho","Carrinho inteligente","Compare combinações de lojas com os fretes que você informar.",ShoppingBasket],
 ["lens","Ler código de barras","Procure o produto pelo número da embalagem ou por uma foto do código.",ScanBarcode],
 ["lojas","Lojas do catálogo","Confira os domínios de destino e as ofertas disponíveis.",Store],
 ["setup","Montar um PC","Escolha as peças e confira soquete e geração de memória.",Cpu],
 ["ia","Assistente de compras","Pesquise produtos com uma pergunta.",Sparkles]
] as const;
function Budget(){
 const {catalog,selected}=useShop();
 const [min,low]=useState(""),[max,high]=useState(""),[cat,change]=useState("");
 const total=catalog.reduce((s,p)=>s+(selected.includes(p.id)?Math.round((amount(p)||0)*100):0),0);
 const filtered=catalog.filter(p=>(!cat||cat===p.cat)&&amount(p)>0&&amount(p)>=Number(min)&&(!max||amount(p)<=Number(max)));
 return <><div className="panel">
 <div className="field-row"><label>De (R$)<input type="number" min="0" step=".01" value={min} onChange={e=>low(e.target.value)}/></label>
 <label>Até (R$)<input type="number" min="0" step=".01" value={max} onChange={e=>high(e.target.value)}/></label>
 <label>Categoria<select value={cat} onChange={e=>change(e.target.value)}><option value="">Todas</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
 {max&&Number(min)>Number(max)&&<p>O mínimo precisa ser menor ou igual ao máximo.</p>}
 <p>Use “Comparar” para selecionar até quatro itens. Somamos os menores preços disponíveis, sem frete.</p>
 <strong aria-live="polite">{selected.length} de 4 · {money(total/100)} {max&&" · Saldo do orçamento "+money((Math.round(Number(max)*100)-total)/100)}</strong>
 {!!selected.length&&<a className="link-action" href={hrefFor("carrinho")}>Calcular com frete →</a>}
 </div><Grid title="Na faixa escolhida" items={filtered}/></>;
}
function Basket(){
 const {catalog,selected,compare}=useShop();
 const [fees,set]=useState<Record<string,string>>({});
 const list=catalog.filter(p=>selected.includes(p.id));
 if(list.some(p=>p.cat==="delivery"))return <div className="panel"><p>Simule os pratos separadamente na ficha de cada restaurante.</p>{list.filter(p=>p.cat==="delivery").map(p=><div key={p.id} className="basket-line"><a className="link-action" href={hrefFor("produto/"+p.id)}>{p.name}</a><button onClick={()=>compare(p.id)}>Remover</button></div>)}</div>;
 const stores=[...new Set(list.flatMap(p=>p.offers.map(o=>o.store)))];
 if(!list.length)return <div className="panel"><p>Marque “Comparar” em até quatro produtos para montar o carrinho. Consideramos uma unidade de cada.</p><a className="primary" href={hrefFor("catalogo")}>Escolher produtos</a></div>;
 const ready=stores.every(k=>fees[k]&&Number(fees[k])>=0&&Number(fees[k])<=1000000);
 let best=Infinity,order:Quote[]=[];
 function choose(path:Quote[],total:number){
   if(total>=best)return;
   if(path.length===list.length){best=total;order=path;return}
   for(const o of list[path.length].offers){
     const shipping=ready&&!path.some(q=>q.store===o.store)?Math.round(Number(fees[o.store])*100):0;
     choose([...path,o],total+Math.round(o.price*100)+shipping);
   }
 }
 choose([],0);
 return <div className="panel">
 <p>Informe o frete total de cada loja, inclusive zero se for grátis. O cálculo considera uma entrega por loja. Confirme vendedores e taxas no checkout.</p>
 <div className="field-row">{stores.map(k=><label key={k}>{k} (R$)<input type="number" min="0" max="1000000" step=".01" value={fees[k]||""} onChange={e=>set({...fees,[k]:e.target.value})}/></label>)}</div>
 {list.map((p,i)=><div className="basket-line" key={p.id}><strong>{p.name}</strong>{order[i]&&<a className="link-action" {...outside} href={order[i].url}>{order[i].store} · {money(order[i].price)} ↗</a>}<button onClick={()=>compare(p.id)}>Remover</button></div>)}
 <h2 aria-live="polite">{Number.isFinite(best)?(ready?"Menor total com frete":"Subtotal sem frete")+" · "+money(best/100):"Há itens sem preço disponível."}</h2>
 <a className="secondary" href={hrefFor("catalogo")}>Voltar ao catálogo</a></div>
}
function Lens(){
 const [code,setCode]=useState(""),[message,tell]=useState("");
 const Detector=(window as any).BarcodeDetector;
 function read(value:string){
   setCode(value);
   if(!gtin(value)){tell("Confira o número e o dígito verificador do código.");return}
   navigate(hrefFor("buscar="+encodeURIComponent(value)));
 }
 async function scan(file?:File){
   if(!file)return;
   if(file.size>10000000){tell("Escolha uma foto de até 10 MB.");return}
   try{
     const image=await createImageBitmap(file);
     try{
       const results=await new Detector({formats:["ean_8","ean_13","upc_a"]}).detect(image);
       if(!results.length)throw Error();
       read(results[0].rawValue);
     }finally{image.close()}
   }catch{tell("Não deu para ler. Aproxime a câmera ou digite os números.")}
 }
 return <form className="panel" onSubmit={e=>{e.preventDefault();read(code)}}>
 <label>GTIN, EAN, UPC ou ISBN<input required value={code} maxLength={24} onChange={e=>setCode(e.target.value)}/></label>
 {Detector?<label>Foto do código · leitura no aparelho<input type="file" accept="image/jpeg,image/webp,image/png" onChange={e=>scan(e.target.files?.[0])}/></label>:<p>Seu navegador permite a busca por número. A leitura por foto precisa de um navegador com detector de códigos de barras.</p>}
 <button className="primary">Buscar produto</button><span role="status">{message}</span></form>
}
function Stores(){
 const {catalog}=useShop();
 const domains=new Map<string,{count:number;store:string;url:string}>();
 for(const p of catalog)for(const o of p.offers){
   const domain=new URL(o.url).hostname;
   const data=domains.get(domain)||{count:0,store:p.cat==="delivery"?"99Food":o.store,url:o.url};
   data.count++;domains.set(domain,data)
 }
 return <><p>Confira o endereço e o vendedor antes de comprar. O número indica quantas ofertas e referências apontam para o domínio.</p><div className="tool-list">{[...domains].sort((a,b)=>b[1].count-a[1].count).map(([key,v])=><a className="tool-card" {...outside} href={v.url} key={key}><Store/><strong>{v.store}</strong><span>{key} ↗</span><small>{v.count.toLocaleString("pt-BR")} registros · Abrir exemplo</small></a>)}</div></>;
}
const parts=[["Processador",/^processador /],["Placa-mãe",/^placa mae /],["Memória",/^memoria (ram|ddr|desktop|kingston|corsair)/],["Placa de vídeo",/^placa de video /],["Armazenamento",/^ssd /],["Fonte",/^fonte /]] as const;
function Setup(){
 const {catalog}=useShop();
 const [ids,pick]=useState<Record<string,string>>({});
 const options=catalog.filter(p=>p.cat==="informatica");
 const chosen=options.filter(p=>Object.values(ids).includes(p.id));
 function check(pattern:RegExp,label:string,keys:string[]){
   const values=keys.map(k=>chosen.find(p=>p.id===ids[k])?.name.toUpperCase().match(pattern)?.[0].replace(/[ -]/g,""));
   return <p>{label} · {values.some(v=>!v)?"Dados insuficientes":values[0]===values[1]?"Mesma indicação nos títulos ("+values[0]+")":"Divergência entre "+values.join(" e ")}</p>
 }
 return <><div className="panel"><p>A leitura considera apenas o que aparece nos títulos. Confira também BIOS, potência, dimensões e especificações do fabricante.</p>
 {parts.map(([title,re])=><label key={title}>{title}<select value={ids[title]||""} onChange={e=>pick({...ids,[title]:e.target.value})}><option value="">Escolher peça</option>{options.filter(p=>re.test(clean(p.name))).map(p=><option key={p.id} value={p.id}>{p.name} · {money(amount(p))}</option>)}</select></label>)}
 {check(/\b(AM[345]|LGA[ -]?\d{3,4})\b/,"Soquete",["Processador","Placa-mãe"])}
 {check(/\bDDR[ -]?[345]\b/,"Memória",["Placa-mãe","Memória"])}
 <strong>Total sem frete · {money(chosen.reduce((n,p)=>n+amount(p),0))}</strong></div>{!!chosen.length&&<Grid items={chosen} title="Suas peças"/>}</>
}
function Assistant(){
 const {ai}=useMember(),{catalog,selected}=useShop();
 const [query,set]=useState(""),[result,update]=useState<Product[]>([]),[status,tell]=useState("");
 if(!ai)return <div className="panel"><p>O assistente está indisponível. Você pode buscar por faixa de preço e categoria.</p><a className="primary" href={hrefFor("orcamento")}>Ver por orçamento</a></div>;
 return <><form className="panel" onSubmit={async e=>{e.preventDefault();tell("Pesquisando…");update([]);try{
   const {items}=await request<{items:{id:string}[]}>("assistant",{question:query,selection:selected});
   update(catalog.filter(p=>items.some(v=>v.id===p.id)));tell(items.length?"":"Nenhum item com preço verificado corresponde à pergunta.");
 }catch(e){tell((e as Error).message)}}}><label>O que você procura?<input minLength={3} maxLength={500} required value={query} onChange={e=>set(e.target.value)}/></label><p>A pergunta e a seleção são enviadas ao Groq. Evite informações pessoais.</p><button className="primary">Consultar</button>{status}</form>{!!result.length&&<Grid items={result} title="Produtos sugeridos"/>}</>
}
function Admin(){
 const {user}=useMember();
 const [counts,show]=useState<Record<string,number>>({}),[status,tell]=useState("");
 useEffect(()=>{if(user?.admin)request<{counts:Record<string,number>}>("admin").then(d=>show(d.counts)).catch(e=>tell(e.message))},[user?.admin]);
 if(!user?.admin)return <p>Acesso restrito.</p>;
 return <div className="panel"><p>{counts.users} contas · {counts.interested} interessados no Pro · {counts.alerts} metas · {counts.observations} leituras</p>
 <form onSubmit={async e=>{e.preventDefault();try{tell((await request<{message:string}>("admin",Object.fromEntries(new FormData(e.currentTarget) as any))).message)}catch(e){tell((e as Error).message)}}}>
 <label>Categoria<select name="id">{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Novo nome<input name="name" minLength={2} maxLength={20} required/></label><button className="primary">Renomear</button></form>{status}</div>
}
export function Toolbox({route}:{route:string}){
 const {ai}=useMember();
 const label=entries.find(([key])=>key===route)?.[1]||(route==="painel"?"Administração":"Ferramentas");
 const content:Record<string,React.ReactNode>={orcamento:<Budget/>,carrinho:<Basket/>,lens:<Lens/>,lojas:<Stores/>,setup:<Setup/>,ia:<Assistant/>,painel:<Admin/>};
 return <><Breadcrumb name={label}/><h1>{label}</h1>
 {content[route]||<div className="tool-list">{entries.filter(([key])=>key!=="ia"||ai).map(([key,title,desc,Icon])=><a key={key} href={hrefFor(key)} className="tool-card"><Icon/><strong>{title} <ArrowUpRight size={19}/></strong><span>{desc}</span></a>)}</div>}</>;
}
