import test from "node:test";
import assert from "node:assert/strict";
import {database,member,one,rows,recordPrices,history} from "../lib/database.mjs";
import {changeAccount,profile,identify} from "../lib/account.mjs";
import {executeAI} from "../lib/assistant.mjs";
import products from "../components/products.json" with {type:"json"};

test("contas no PostgreSQL, papéis, histórico e alertas",async t=>{
 const db=await database("memory://");
 t.after(()=>db.close());
 const password="only-used-in-local-tests";
 const input={action:"signup",name:"Teste",email:"user@example.test",password};
 const a=await changeAccount(db,null,input);
 const b=await changeAccount(db,null,{...input,email:"second@example.test"});
 const first=await identify(db,a.sessionCookie);
 const other=await identify(db,b.sessionCookie);
 const change=(action,details={})=>changeAccount(db,first,{action,...details});
 await t.test("sessões opacas, senha protegida e usuário sem permissão administrativa",async()=>{
   assert.match(a.sessionCookie,/HttpOnly/);
   assert.equal(first.admin,false);assert.equal(first.id,a.user.id);
   assert.notEqual((await one(db,"select password_hash from comparae.users where id=$1",[first.id])).password_hash,password);
   await assert.rejects(changeAccount(db,null,{...input,action:"signin",password:"wrong"}));
   await assert.rejects(change("profile",{name:"A",theme:"invalid"}));
   await assert.rejects(member(db,first.id,t=>t.query("update comparae.users set admin=true")));
 });
 await t.test("interesse Pro reversível, favoritos, temas e buscas isolados por RLS",async()=>{
   assert.ok((await change("interest",{enabled:true})).user.interested);
   assert.equal((await profile(db,other.id)).interested,false);
   assert.equal((await change("interest",{enabled:false})).user.interested,false);
   await change("search",{term:"jbl"});
   await change("profile",{name:"Novo",theme:"dark"});
   const p=(await change("favorite",{product:"jbl",enabled:true})).user;
   assert.deepEqual(p.favorites,["jbl"]);assert.deepEqual(p.searches,["jbl"]);assert.equal(p.theme,"dark");
   assert.deepEqual((await profile(db,other.id)).favorites,[]);
   assert.deepEqual(await member(db,other.id,t=>rows(t,"select * from comparae.searches")),[]);
   await assert.rejects(member(db,other.id,t=>t.query("insert into comparae.favorites(user_id,product_id) values ($1,'pampers')",[first.id])));
 });
 const url=products.find(p=>p.id==="pampers").offers.find(o=>o.seller && o.store==="Drogarias Pacheco").url;
 const observation=(price,minutes)=>({id:"pampers",url,price,checkedAt:new Date(Date.now()-minutes*60000).toISOString()});
 await t.test("histórico começa vazio e não aceita preços de outra URL",async()=>{
   await recordPrices(db,[{...observation(1,4),url:"https://invalid.example"}]);
   const excluded=products.find(p=>p.id==="pampers").offers.find(o=>o.store==="Webcontinental");
   await recordPrices(db,[{...observation(1,4),url:excluded.url}]);
   assert.deepEqual((await history(db,"pampers",30)).points,[]);
   await assert.rejects(change("alert",{product:"big-mac",target:2000}));
 });
 await t.test("deduplica leituras e notifica de novo somente ao cruzar a meta",async()=>{
   await change("alert",{product:"pampers",target:7500});
   const firstPrice=observation(70,5);
   for(const point of [firstPrice,firstPrice,observation(69,4)])await recordPrices(db,[point]);
   assert.equal((await profile(db,first.id)).notices.length,1);
   await recordPrices(db,[observation(79,3)]);
   await recordPrices(db,[observation(73,2)]);
   assert.equal((await profile(db,first.id)).notices.length,2);
   assert.equal((await profile(db,other.id)).notices.length,0);
   assert.ok((await change("read")).user.notices.every(n=>n.seen));
   for(const days of [7,30,90,180,365])assert.equal((await history(db,"pampers",days)).points.length,4);
 });
 await t.test("resposta do provedor não pode incluir IDs ou preços inventados",async()=>{
   const out=await executeAI({question:"fralda"},[observation(73,2)],async()=>["inexistente","pampers","pampers"]);
   assert.equal(out.items.length,1);assert.equal(out.items[0].price,73);
 });
 await t.test("chave de recuperação de uso único revoga sessão e exclusão remove dados privados",async()=>{
   const data={action:"reset",password:password+"2",email:input.email,code:a.recovery};
   const reset=await changeAccount(db,null,data);
   assert.equal(await identify(db,a.sessionCookie),null);
   await assert.rejects(changeAccount(db,null,data));
   const s=await identify(db,reset.sessionCookie);
   await changeAccount(db,s,{action:"delete",password:data.password});
   assert.equal(await identify(db,reset.sessionCookie),null);
   assert.equal(await profile(db,first.id),null);
   assert.equal((await rows(db,"select 1 from comparae.notifications")).length,0);
   await changeAccount(db,other,{action:"logout"});assert.equal(await identify(db,b.sessionCookie),null);
 });
});
