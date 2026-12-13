import {productIndex} from "../functions/_shared/item.js";
import {PGlite} from "@electric-sql/pglite";
import {readFile,mkdir} from "node:fs/promises";
import {homedir} from "node:os";
import {join} from "node:path";
import {showcases} from "../js/showcases.js";
import {selectedProduct} from "../js/retail.js";
import raw from "../components/products.json" with {type:"json"};

import entries from "../components/catalog-extra.json" with {type:"json"};
const products=raw.map(selectedProduct).filter(Boolean), extended=entries.map(selectedProduct).filter(Boolean);
export const itemIndex=productIndex([...products,...extended]);
export const tracking=new Set(itemIndex.keys());
export const ids=new Set([...products,...extended].map(p=>p.id));
export const rows=async(db,sql,values=[])=>(await db.query(sql,values)).rows;
export const one=async(...args)=>(await rows(...args))[0];
export const member=(db,id,work)=>db.transaction(async tx=>{
  await tx.query("select set_config('comparae.user_id',$1,true)",[id]);
  await tx.exec("set local role comparae_member");
  return work(tx);
});

export async function database(directory=process.env.COMPARAE_DATA||join(process.env.LOCALAPPDATA||homedir(),".comparae","pg")){
  if(directory!=="memory://")await mkdir(directory,{recursive:true,mode:0o700});
  const db=new PGlite(directory);
  await db.waitReady;
  await db.exec("create table if not exists public.comparae_migrations (name text primary key, applied_at timestamptz default now())");
  for(const name of ["001_platform.sql","002_commercial.sql"]){
    if(await one(db,"select 1 from public.comparae_migrations where name=$1",[name]))continue;
    const sql=await readFile(new URL("../migrations/"+name,import.meta.url),"utf8");
    await db.transaction(async t=>{
      await t.exec(sql);
      await t.query("insert into public.comparae_migrations(name) values ($1)",[name]);
    });
  }
  await db.transaction(async t=>{
    for(const [id,c] of Object.entries(showcases))await t.query(
      "insert into comparae.categories values ($1,$2,$3) on conflict (id) do nothing",[id,c.name,c.product]);
    const revision="set-"+extended.length+"-"+extended[0]?.date;
    if(!(await one(t,"select 1 from public.comparae_migrations where name=$1",[revision]))) {
      for(let i=0;i<extended.length;i+=600)await t.query("insert into comparae.products (id,category_id,name,specifications) select id,cat,name,detail from json_to_recordset($1::json) as x(id text,cat text,name text,detail text) on conflict(id) do update set name=excluded.name,category_id=excluded.category_id,specifications=excluded.specifications",[JSON.stringify(extended.slice(i,i+600).map(({id,cat,name,detail})=>({id,cat,name,detail})))]);
      await t.query("insert into public.comparae_migrations(name) values ($1)",[revision]);
    }
    await t.query("update comparae.offers set active=false where active");
    for(const p of products){
      await t.query("insert into comparae.products values ($1,$2,$3,$4) on conflict (id) do update set name=excluded.name,category_id=excluded.category_id,specifications=excluded.specifications",[p.id,p.cat,p.name,p.detail]);
      for(const o of p.offers){
        await t.query("insert into comparae.stores values ($1) on conflict do nothing",[o.store]);
        await t.query("insert into comparae.offers (product_id,store,url,monitored) values ($1,$2,$3,$4) on conflict (product_id,url) do update set active=true, monitored=excluded.monitored,store=excluded.store",[p.id,o.store,o.url,!!o.seller]);
      }
    }
  });
  return db;
}

export async function history(db,id,days){
  // Use one minimum per observation round. Never insert catalog reference prices into the timeline.
  const points=await rows(db,`select date_trunc('minute',observed_at) as at,min(cents)::int as cents
    from comparae.offers o join comparae.observations h on h.offer_id=o.id
    where product_id=$1 and observed_at>=now()-($2::int * interval '1 day') and cents is not null
    group by 1 order by 1`,[id,days]);
  return {monitored:tracking.has(id),points};
}

export async function evaluateAlerts(t,product,user=null){
  const best=await one(t,`with recent as (
   select distinct on(o.id) o.id,h.observed_at,h.cents from comparae.offers o join comparae.observations h on h.offer_id=o.id
   where o.product_id=$1 and o.active and o.monitored and h.observed_at>now()-interval '16 minutes'
   order by o.id,h.observed_at desc)
   select * from recent where cents is not null order by cents,id limit 1`,[product]);
  if(!best)return;
  await t.query(`insert into comparae.notifications (user_id,offer_id,observed_at,cents,target)
    select user_id,$2,$3,$4,target from comparae.alerts where product_id=$1 and not hit and target>=$4 and ($5::uuid is null or user_id=$5)
    on conflict do nothing`,[product,best.id,best.observed_at,best.cents,user]);
  await t.query("update comparae.alerts set hit=(target>=$2) where product_id=$1 and ($3::uuid is null or user_id=$3)",[product,best.cents,user]);
}
export async function recordPrices(db,results){
  if(!results.length)return;
  await db.transaction(async t=>{
    const changed=new Set();
    for(const entry of results){
      if(!tracking.has(entry.id)||!Number.isFinite(Date.parse(entry.checkedAt))||
        (entry.price!==null&&(!Number.isFinite(entry.price)||entry.price<=0||entry.price>10000000)))continue;
      if(/^(gtin-|cea-)/.test(entry.id)){
        const source=itemIndex.get(entry.id)?.find(ref=>ref.url===entry.url);
        if(!source)continue;
        await t.query("insert into comparae.stores values ($1) on conflict do nothing",[source.store.name]);
        await t.query("insert into comparae.offers (product_id,store,url,monitored) values ($1,$2,$3,true) on conflict (product_id,url) do update set active=true, monitored=true",[entry.id,source.store.name,entry.url]);
      }
      const hit=await one(t,`insert into comparae.observations(offer_id,observed_at,cents)
        select id,$3,$4 from comparae.offers where product_id=$1 and url=$2 and monitored and active
        on conflict do nothing returning offer_id`,[entry.id,entry.url,entry.checkedAt,entry.price===null?null:Math.round(entry.price*100)]);
      if(hit)changed.add(entry.id);
    }
    for(const id of changed)await evaluateAlerts(t,id);
    await t.exec("delete from comparae.observations where observed_at<now()-interval '366 days';delete from comparae.sessions where expires<=now();delete from comparae.codes where expires<=now()");
  });
}
