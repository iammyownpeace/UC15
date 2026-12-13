import {readFile, writeFile} from "node:fs/promises";
import {gtin} from "../functions/_shared/identity.js";
import {normalize} from "../js/stores.js";

const raw=JSON.parse(await readFile("components/expanded.json","utf8"));
const sections=JSON.parse(await readFile("components/sections.json","utf8"));
const saved=JSON.parse(await readFile("components/products.json","utf8"));
const keys=new Set([...raw,...saved].flatMap(p=>[p.id,...p.offers.flatMap(o=>[o.url,"gtin-"+gtin(o.ean||o.gtin)])]));
const banned=/\b(arma|pistola|revolver|faca|facas|canivete|municao|armamento|rifle|espingarda|machete|punhal|carabina|espada|tatico|airsoft|chumbinho|sex|erotic\w*|vibrador|intim[oa]|remedio|medicamento|antibiotico|comprimidos?|capsulas?|termogenico|drogas|injetavel|veneno|antipulgas?|vermifugo|analgesico|comprimido|vacina|pomada|suplemento|antibiotico|acaricida|xarope|sildenafil|dipirona|alcool|vodka|vinho tinto|cigarro|vape|anticoncepcional|inseticida|teste de gravidez)\b/;
function categorize(p){
 const n=normalize(p.name);
 if(banned.test(n)||/[<>]/.test(n)||/\b(?:adulto geriatrico|venda proibida|teste nao comprar|nao vender|produto teste|lote de|usado|seminovo|recondicionado)\b/.test(n))return "";
 if(p.cat==="pets"||/\b(cachorros?|pet[s]?|gatos?|caes|cachorr[oa]|canina|canino|felino)\b/.test(n))return "pets";
 if(/^livro\b|\beditora\b/.test(n))return "livros";
 if(/^(esmalte|batom|perfume|sabonete|shampoo)/.test(n))return "beleza";
 if(/\b(brinquedo|skate|skates|carrinho de controle|boneca|lego|pelucia|quebra cabeca)\b/.test(n))return "brinquedos";
 if(/^suporte porta|lampiao|mesa de tenis|raquete|patins|skates?|luminaria|suporte de parede|toalha de|roupeiro|armario/.test(n))return "casa";
 if(/fralda|pampers|huggies|mamadeira|mordedor|lenco umedecido|chupeta|banheira|carrinho de bebe|berco/.test(n))return /\b(geriatrica|geriatric[oa]|adultos?|incontinencia)\b/.test(n)?"":"bebe";
 if(/\b(capa|capinha|pelicula|carregador|case|kit capa|cordao|suporte|cabo|adaptador|mochila|bolsa|pulseira|smartwatch|relogio|power bank|carteira|oculos|protetor de tela|vidro para|carcaca)\b/.test(n))return "acessorios";
 if(/\b(fone|fones|caixa de som|microfone|headphone|earbuds|televisor|smart tv|camera de seguranca)\b/.test(n))return "eletronicos";
 if(/\b(notebook|impressora|mouse|teclado|computador|monitor gamer|processador|placa mae|ssd|gabinete|placa de video|webcam)\b/.test(n))return "informatica";
 if(/\b(console|xbox|playstation|nintendo|joystick|ps5|ps4)\b/.test(n))return "games";
 if(p.cat==="celulares"&&(!/\b(smartphone|iphone|galaxy|celular|redmi|motorola|realme)\b/.test(n)||/bateria|para |peca|conector|display|tela lcd|flex|brinquedo/.test(n)))return "acessorios";
 if(p.cat==="bebe"&&/shampoo|sabonete|creme|hidratante|condicionador/.test(n)&&!/infantil|baby|bebe/.test(n))return "beleza";
 return p.cat;
}
const grouped={};
for(const p of raw){
 const category=categorize(p);
 if(!category||!p.offers.every(o=>gtin(o.gtin)&&"gtin-"+o.gtin===p.id))continue;
 p.cat=category;
 p.name=p.name.replace(/\s+/g," ").trim();
 p.detail=p.detail.replace(/\s+/g," ").trim();
 (grouped[category]??=[]).push(p);
}
for(const p of sections){
 if(keys.has(p.id)||keys.has(p.credit)||banned.test(normalize(p.name)))continue;
 keys.add(p.id);keys.add(p.credit);
 (grouped[p.cat]??=[]).push(p);
}
function score(p){
 const n=normalize(p.name);
 return (p.id.startsWith("cea-")?195:0)+(/mouse pad|mousepad|suporte|cabo|adesivo|compat[ií]vel|adaptador|luminaria|capinha|controle remoto|capa para/.test(n)?-230:0)+(/^livro /.test(n)?-135:0)+ (p.offers.length>1?140:0)+Math.min(p.offers.length,5)*4+(/samsung|logitech|iphone|dell |motorola|philips|xiaomi|nintendo|playstation|xbox|jbl|sony|lenovo|adidas|nike|lg |acer|brastemp|electrolux|pampers|huggies|pedigree|purina|nivea|dove|cerave|havaianas/.test(n)?100:0)+(/^(smartphone|notebook|console|fone |smart tv|geladeira|lavadora|relogio|mouse |controle |tenis |fralda )/.test(n)?50:0)-n.length*.3;
}
const groups=Object.values(grouped);
for(const group of groups)group.sort((a,b)=>score(b)-score(a));
const extra=[];
for(let i=0;groups.some(group=>group.length>i);i++)for(const group of groups)if(group[i])extra.push(group[i]);
console.log("Produtos",extra.length,"ofertas",extra.reduce((n,p)=>n+p.offers.length,0),"comparáveis",extra.filter(p=>p.offers.length>1).length);
await writeFile("components/catalog-extra.json",JSON.stringify(extra));
