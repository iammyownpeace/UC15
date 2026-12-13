import {writeFile} from "node:fs/promises";
import {setTimeout as delay} from "node:timers/promises";
import {catalogs,catalogData,parseProducts} from "../functions/_shared/vtex.js";
import {normalize} from "../js/stores.js";
const groups=[
[7,["camiseta","calca","blusa","vestido","jeans","moletom","jaqueta","bermuda","short","polo","saia","camisa","tenis","bota","sandalia","sapatilha","chinelo","sapato","mochila","bolsa","carteira","bone","cinto","relogio","casaco","regata","legging","sueter"]],
[8,["lego","boneca","hot wheels","brinquedo","pelucia","quebra cabeca","jogo de tabuleiro","play doh","jogo educativo","carrinho","patins","bicicleta","massinha","pista","miniatura","dinossauro","bebe","jogo da memoria","brinquedo educativo","blocos de montar"]],
[9,["livro","romance","manga","fantasia","ficcao","aventura","biografia","classicos","poesia","infantil","historia","ingles","programacao","matematica","literatura","harry potter","filosofia","psicologia","geografia","investimentos","negocios","empreendedorismo","enem","arte","brasil","suspense","tolkien","javascript","ficcao cientifica","agatha christie","machado de assis","conto","literatura brasileira","humor","python","arquitetura","ciencias","portugues","musica","design","culinaria"]]];
const out=new Map();
await Promise.all(groups.map(async ([idx,terms])=>{
 const s=catalogs[idx];let failures=0;
 for(const t of terms){
  try{
   const a=await catalogData("https://"+s.host+"/api/catalog_system/pub/products/search/?ft="+encodeURIComponent(t)+"&_from=0&_to=47",AbortSignal.timeout(7000));
   const listings=parseProducts(a,s,48);
   const used=new Set();
   for(const i of listings){
     const url=new URL(i.url),sku=url.searchParams.get('skuId');
     if(!i.image||!i.title||(!i.gtin&&idx!==7)||used.has(url.pathname))continue;
     if(idx===9&&!/^097[89]/.test(i.gtin))continue;
     const n=normalize(i.title);if(/\b(arma|pistola|faca|revolver|espada|vibrador|airsoft|tiro|besta|bala|combate|atirador|rifle|espingarda|municao|sexo|sex|lingerie|erotico|intimo|explosivo|lancador|militar|guerra|nerf)\b/.test(n)||/[<>]/.test(n))continue;
     const cat=idx===7?(/\b(tenis|chinelo|sapato|bota|sandalia|sapatilha|tamanco|papete|mocassim|rasteira)\b/.test(n)?"calcados":/\b(bolsa|bone|mochila|carteira|cinto|relogio|oculos|pulseira)\b/.test(n)?"acessorios":"roupas"):idx===8?"brinquedos":"livros";
     const id=i.gtin?"gtin-"+i.gtin:"cea-"+sku;
     if(out.has(id))continue;
     used.add(url.pathname);
     out.set(id,{id,cat,name:i.title,detail:[i.brand,i.color,i.size&&"Tamanho "+i.size].filter(Boolean).join(" · ")||i.department||s.name,search:"",photo:i.image.replace("-180-180/","-480-480/"),credit:i.url,date:new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo"}).format(new Date()),offers:[{store:s.name,price:i.price,url:i.url,note:i.size?"Tamanho "+i.size:"Vendido por "+i.seller,...(i.gtin?{gtin:i.gtin}:{})}]});
   }
   failures=0;
  }catch(e){if(e.cooldown||++failures>=4)break}
  await delay(1400);
 }
 console.log(s.name,out.size);
}));
await writeFile('components/sections.json',JSON.stringify([...out.values()]));
