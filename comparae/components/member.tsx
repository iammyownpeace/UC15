import {createContext,useContext,useState,useEffect,useRef,type ReactNode} from "react";
import {categories,money,product} from "./catalog";
import "./platform.css";

export type Member={
  id:string;email:string;name:string;theme:string;admin:boolean;mail:boolean;verified:boolean;interested:boolean;
  favorites:string[];searches:string[];
  alerts:{id:string;target:number;hit:boolean}[];
  notices:{id:number;product:string;url:string;cents:number;store:string;at:string;seen:boolean}[];
};
type Status={hosted?:boolean;user:Member|null;monitored:string[];ai:boolean;mailEnabled:boolean;google?:boolean;categories?:{id:string;name:string}[]};
type Reply={user?:Member|null;message?:string;recovery?:string};
export async function request<T>(url:string,input?:object):Promise<T>{
  if(location.protocol==="file:")throw Error("Abra o Comparaê no servidor local para usar este recurso.");
  let res:Response;
  try{res=await fetch("/api/"+url,{method:input?"POST":"GET",headers:input?{"Content-Type":"application/json"}:{},body:input?JSON.stringify(input):undefined,cache:"no-store",signal:AbortSignal.timeout(20000)})}
  catch{throw Error("Não foi possível conectar ao servidor. Tente novamente.")}
  const result=await res.json().catch(()=>null);
  if(!res.ok||!result)throw Error(result?.error||"Este recurso requer o servidor do Comparaê.");
  return result;
}
const initial:Status={user:null,monitored:[],mailEnabled:false,ai:false};
const context=createContext<Status&{loading:boolean;offline:boolean;act:(action:string,input?:object)=>Promise<Reply>;reload:()=>void;theme:string;chooseTheme:(value:string)=>void}>(null!);
export function useMember(){return useContext(context)}
export function MemberProvider({children}:{children:ReactNode}){
 const [state,setState]=useState(initial);
 const [loading,load]=useState(true);
 const [offline,disconnect]=useState(false);
 const [localTheme,setLocal]=useState(()=>{try{return localStorage.getItem("comparae.theme")||"light"}catch{return "light"}});
 const theme=state.user?.theme||localTheme;
 const serial=useRef(0);
 useEffect(()=>{
   const q=matchMedia("(prefers-color-scheme:dark)");
   function sync(){document.documentElement.dataset.theme=theme==="system"?(q.matches?"dark":"light"):theme}
   sync();q.addEventListener("change",sync);return()=>q.removeEventListener("change",sync)
 },[theme]);
 function chooseTheme(value:string){setLocal(value);try{localStorage.setItem("comparae.theme",value)}catch{}}
 async function reload(){
   const index=++serial.current;
   try{
     const s=await request<Status>("account");
     if(index!==serial.current)return;
     s.categories?.forEach(c=>{const entry=categories.find(i=>i.id===c.id);if(entry)entry.name=c.name});
     setState(s);disconnect(false);
   }catch{if(index===serial.current)disconnect(true)}
   finally{load(false)}
 }
 async function act(action:string,input:object={}){
   const index=++serial.current;
   const data=await request<Reply>("account",{...input,action});
   if(index===serial.current&&"user" in data)setState(last=>({...last,user:data.user??null}));
   return data;
 }
 useEffect(()=>{
   void reload();
   const focus=()=>{if(!document.hidden)void reload()};
   window.addEventListener("pageshow",focus);
   document.addEventListener("visibilitychange",focus);
   const timer=window.setInterval(focus,60000);
   return()=>{clearInterval(timer);window.removeEventListener("pageshow",focus);document.removeEventListener("visibilitychange",focus)};
 },[]);
 useEffect(()=>{
   const u=state.user;
   if(!u||!("Notification" in window)||Notification.permission!=="granted")return;
   try{
     if(localStorage.getItem("comparae.notify."+u.id)!=="yes")return;
     for(const n of u.notices.filter(n=>!n.seen).reverse()){
       const key="comparae.sent."+u.id;
       if(n.id<=Number(localStorage.getItem(key)))continue;
       new Notification("Comparaê · "+money(n.cents/100),{body:product(n.product)?.name+" em "+n.store,tag:"price-"+n.id});
       localStorage.setItem(key,String(n.id));
     }
   }catch{}
 },[state.user]);
 return <context.Provider value={{...state,loading,offline,act,reload,theme,chooseTheme}}>{children}</context.Provider>
}
export function ThemePicker(){
 const {theme,chooseTheme,user,act}=useMember();
 const [error,setError]=useState("");
 return <label className="theme-choice">Tema
   <select value={theme} onChange={e=>{
     const theme=e.target.value;
     if(user)void act("profile",{theme,name:user.name,mail:user.mail}).catch(e=>setError(e.message));
     else chooseTheme(theme)
   }}><option value="system">Do dispositivo</option><option value="light">Claro</option><option value="dark">Escuro</option></select>{error}
 </label>
}
