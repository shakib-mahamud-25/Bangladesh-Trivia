import {db} from "./_db.js";
import {KEY,FIX,BN} from "./_data.js";
export default async function handler(req,res){try{
const {password,text}=req.body||{};
if(!process.env.ADMIN_KEY||password!==process.env.ADMIN_KEY)return res.status(401).json({error:"Wrong password"});
const found={},bangla={};let c;
for(const l of String(text).split("\n").map(x=>x.trim())){let m;
 if(m=l.match(/^B(\d+)\|(.+)/)){const p=m[2].split("|");if(p.length===5)bangla[m[1]]=p}
 else if(m=l.match(/^Q?(\d+)\.\s*(.+)/))c=found[m[1]]={q:m[2],o:[]};
 else if(c&&(m=l.match(/^[A-D]\.\s*(.+)/)))c.o.push(m[1].replace(/\s*Answer key:.*$/i,""))}
const ref=db.doc("private/bank"),map=Object.fromEntries(((await ref.get()).data()?.list||[]).map(q=>[q.n,q]));
for(const[n,q]of Object.entries(found)){const a="ABCD".indexOf(KEY[n-1]);if(q.o.length===4&&a>=0)map[n]={...map[n],n:+n,...q,a}}
for(const[n,f]of Object.entries(FIX))map[n]={n:+n,...f};
for(const[n,p]of Object.entries({...BN,...bangla}))if(map[n])Object.assign(map[n],{bq:p[0],bo:p.slice(1)});
const list=Object.values(map);await ref.set({list});
res.json({total:list.length,bangla:list.filter(q=>q.bq).length});}catch(e){console.error(e);res.status(500).json({error:e.message})}}
