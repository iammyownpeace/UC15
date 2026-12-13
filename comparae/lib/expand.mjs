import {readFile,writeFile} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {catalogs,catalogData,parseProducts} from "../functions/_shared/vtex.js";
import {gtin,compareOffers} from "../functions/_shared/identity.js";
import {normalize} from "../js/stores.js";

const searchTerms={
 celulares:["iphone","samsung galaxy","motorola","xiaomi","smartphone","celular","redmi","realme"],
 eletronicos:["fone","smart tv","caixa de som","soundbar","headphone","camera","projetor","tablet","tv","microfone","bluetooth","home theater","jbl"],
 informatica:["notebook","monitor","mouse","teclado","impressora","ssd","placa de video","processador","memoria ram","placa mae","gabinete","roteador","computador","webcam","fonte atx","cooler","pendrive","nobreak","headset","hd externo"],
 games:["playstation","xbox","nintendo","ps5","controle gamer","videogame","jogo ps4","cadeira gamer","gamepad"],
 casa:["air fryer","geladeira","fogao","microondas","liquidificador","cafeteira","panela","aspirador","ventilador","lavadora","lava loucas","forno","ferro de passar","cadeira","sofa","colchao","travesseiro","mesa","armario","cama","escrivaninha","toalha","ar condicionado","batedeira","purificador","cooktop","luminaria","jogo de copos","rack","guarda roupa","estante","frigideira"],
 acessorios:["relogio","mochila","bolsa","oculos","carteira","pulseira","smartwatch","fone de ouvido","cinto","mala","bone","carregador"],
 roupas:["camiseta","camisa","calca jeans","vestido","blusa","jaqueta","short","moletom","saia","bermuda","polo","casaco","macacao","legging"],
 calcados:["tenis","sandalia","chinelo","bota","sapato","rasteira","sapatilha","mocassim"],
 beleza:["cerave","shampoo","condicionador","protetor solar","hidratante","perfume","nivea","sabonete","maquiagem","batom","la roche posay","neutrogena","dove","loreal","garnier","desodorante","creme dental","pantene","escova de dentes","serum","mascara capilar","esmalte"],
 bebe:["pampers","fralda","huggies","lenco umedecido","mamadeira","chupeta","sabonete infantil","carrinho bebe","berco","cadeirinha","mordedor","fraldas","johnsons baby","bebe conforto","shampoo infantil"],
 pets:["racao","gatos","cachorro","areia gato","granplus","whiskas","petisco","coleira","comedouro","brinquedo cachorro","tapete higienico","arranhador","aquario","caixa de transporte","pedigree","premier","golden","royal canin"]
};
const general=["celulares","eletronicos","informatica","games","casa","acessorios","roupas","calcados","beleza","bebe","pets"];
const segments=[general,general,["beleza","bebe"],["beleza","bebe"],["beleza","bebe"],["beleza","bebe"],["pets"],["roupas","acessorios","calcados"],["games","bebe"],[]];
const current=JSON.parse(await readFile("components/products.json"));
const used=new Set(current.flatMap(p=>p.offers.flatMap(o=>[o.url,gtin(o.ean||o.gtin)])));
const entries=new Map();
const rejected=[];
const rules={
 celulares:/\b(?:iphone|smartphone|celular|galaxy [asz]\d+|redmi|moto [ge]\d+)/,
 casa:/\b(cadeira|sofa|cama|guarda roupa|ventilador|smart home|geladeira|panela|micro.?ondas|fogao|lavadora|refrigerador|fritadeira|ar condicionado|aspirador|lava loucas|cooktop|frigideira|air ?fryer|roupa de cama|rack|travesseiro|batedeira|cafeteira|liquidificador|colchao|roupeiro|purificador|escrivaninha|estante)\b/,
 acessorios:/\b(capa|carregador|pelicula|case|cabo|bolsa|mochila|pulseira|carteira|oculos|relogio|smartwatch|adaptador|mala|alca|bone|suporte para|cinto|cordao)\b/,
 calcados:/\b(sandalia|tenis|calcado|chinelo|sapato|sapatilha|mocassim|rasteira|bota|sneaker|papete)\b/,
 roupas:/\b(camisa|camiseta|vestido|saia|jaqueta|blusa|short|calca|bermuda|polo|casaco|legging|moletom|macacao|cropped|colete|regata)\b/,
 games:/\b(ps[345]|playstation|gamepad|nintendo|xbox|videogame|console|joystick|cadeira gamer)\b/,
 informatica:/\b(monitor|pc|notebook|computador|teclado|mouse|impressora|placa|memoria|fonte atx|roteador|processador|gabinete|webcam|teclado|ssd|mousepad|pendrive|cooler|nobreak|headset|hd externo)\b/,
 eletronicos:/\b(tv|televisor|fone|microfone|som|projetor|camera|caixa acustica|tablet|headphone|soundbar|fones|earbuds|airpods|bluetooth|audio|amplificador)\b/,
 bebe:/\b(fralda|fraldas|pampers|huggies|mordedor|chupeta|mamadeira|bebe|infantil|berco|baby|crianca|lencos umedecidos)\b/,
 beleza:/\b(creme|hidratante|gel|shampoo|batom|mascara|sabonete|fragrancia|perfume|protetor|maquiagem|serum|desodorante|locao|cosmetico|escova|condicionador|esmalte)\b/,
 pets:/\b(racao|gato|caes|gatos|pet|cachorro|coleira|aquario)\b/
};
function classify(item,hint,idx){
 const title=normalize(item.title);
 if(/\b(suplemento|medicamento|capsulas|comprimido|mg\/ml|comprimidos|antibiotico|adulto geriatrico|intimo|erotico|vibrador|arma|pistola|espingarda|revolver|chumbinho|alcool 70|bebida alcoolica)\b/.test(title))return;
 if(idx===6)return "pets";
 if([2,3,4,5].includes(idx))return rules.bebe.test(title)&&!/adult|geriatr/.test(title)?"bebe":rules.beleza.test(title)?"beleza":null;
 if(idx===7)return ["calcados","roupas","acessorios"].find(k=>rules[k].test(title));
 const priority=["pets","acessorios","informatica","eletronicos","games","bebe","casa","calcados","roupas","beleza","celulares"];
 if(/\b(fone|microfone|earbuds|headphone)\b/.test(title))return "eletronicos";
 if(/cadeira gamer|video\s?game|console.*(?:playstation|xbox)/.test(title))return "games";
 if(/\b(smartphone|iphone )/.test(title)&&!rules.acessorios.test(title))return "celulares";
 if(hint==="casa"&&rules.casa.test(title))return "casa";
 return priority.find(k=>rules[k].test(title));
}
async function collect(store,idx){
 const terms=segments[idx].flatMap(key=>searchTerms[key].map((term,rank)=>({key,term,rank}))).sort((a,b)=>a.rank-b.rank);
 let failures=0;
 for(const {term,key} of terms){
   const url=new URL("/api/catalog_system/pub/products/search/","https://"+store.host);
   url.search="?ft="+encodeURIComponent(term)+"&_from=0&_to=47";
   try{
     const raw=await catalogData(url,AbortSignal.timeout(8500));
     failures=0;
     for(const item of parseProducts(raw,store,48)){
       if(!item.gtin||!item.image||used.has(item.gtin)||used.has(item.url)||entries.has(item.id)||item.title.length<6)continue;
       const cat=classify(item,key,idx);
       if(!cat)continue;
       entries.set(item.id,{...item,cat});
     }
   }catch(e){
      rejected.push([store.name,term,e.message]);
      if(e.cooldown||++failures>=4)break;
   }
   await delay(1150);
 }
 console.log(store.name,entries.size);
}
async function save(){
 const grouped=Object.values(Object.groupBy(compareOffers([...entries.values()],"",entries.size),o=>o.groupId));
 const seen=new Set(),links=new Set(),records=[];
 for(const group of grouped.sort((a,b)=>b.length-a.length)){
   const first=group[0];
   if(seen.has(first.gtin))continue;
   const sources=new Set(),offers=[];
   for(const o of group){
     if(sources.has(o.source)||links.has(o.url))continue;
     sources.add(o.source);links.add(o.url);
     offers.push({store:o.source,price:o.price,url:o.url,note:o.seller!==o.source?"Vendido por "+o.seller:"Preço consultado na loja",gtin:o.gtin});
   }
   if(!offers.length)continue;
   seen.add(first.gtin);
   const name=first.title.replace(/\s+/g," ").trim();
   const detail=[first.brand,first.size,first.color].filter(Boolean).join(" · ")||first.department||"GTIN "+first.gtin;
   records.push({id:"gtin-"+first.gtin,cat:first.cat,name,detail,search:first.model||"",photo:first.image.replace("-180-180/","-480-480/"),credit:first.url,date:new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo"}).format(new Date()),offers});
 }
 const buckets=Object.values(Object.groupBy(records,p=>p.cat)),products=[];
 while(buckets.some(a=>a.length))for(const group of buckets)if(group.length)products.push(group.shift());
 if(products.length>0)await writeFile("components/expanded.json",JSON.stringify(products));
 console.log("Importados",products.length,"ofertas",products.reduce((n,p)=>n+p.offers.length,0),"falhas",rejected.length);
}
const ticker=setInterval(()=>save().catch(console.error),45000);
try{await Promise.all(catalogs.slice(0,segments.length).map(collect))}finally{clearInterval(ticker)}
await save();
console.log(rejected.slice(0,8));
