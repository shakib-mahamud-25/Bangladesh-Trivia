import {createRequire} from "module";
import {db} from "./_db.js";
import {DISTRICTS} from "./_data.js";
const list=createRequire(import.meta.url)("./_questions.json");
const view=(q,i)=>({i,q:q.q,o:q.o,bq:q.bq||null,bo:q.bo||null});
export default async function handler(req,res){try{
const {action,district,device,sid,i,choice,ms}=req.body||{};
if(action==="join"){
 if(!DISTRICTS.includes(district)||!/^[\w-]{8,64}$/.test(device))throw Error("Bad request");
 const qRef=db.doc("private/queue"),s=db.collection("sessions").doc();
 return res.json(await db.runTransaction(async tx=>{
  const w=(await tx.get(qRef)).data();let m,slot=0,qs,opp=null;
  if(w&&Date.now()-w.at<7000&&w.district!==district){m=db.doc("matches/"+w.matchId);slot=1;qs=w.qs;opp=w.district;tx.update(m,{d:[opp,district]});tx.delete(qRef)}
  else{m=db.collection("matches").doc();const ids=new Set();while(ids.size<Math.min(5,list.length))ids.add(Math.random()*list.length|0);qs=[...ids].map(n=>list[n].n);
   tx.set(m,{d:[district,null],s:[0,0]});tx.set(qRef,{matchId:m.id,district,qs,at:Date.now()})}
  tx.set(s,{matchId:m.id,slot,qs,district,device,i:0,score:0,ok:0,shownAt:0});
  return{sid:s.id,matchId:m.id,slot,opp}}));
}
const ref=db.doc("sessions/"+String(sid).replace(/\W/g,""));
const out=await db.runTransaction(async tx=>{
 const s=(await tx.get(ref)).data();if(!s)throw Error("No session");
 const get=n=>list.find(q=>q.n===s.qs[n]);
 if(action==="begin"){if(s.shownAt)throw Error("Already started");
  const qRef=db.doc("private/queue"),w=(await tx.get(qRef)).data();if(w?.matchId===s.matchId)tx.delete(qRef);
  tx.update(ref,{shownAt:Date.now()});return{next:view(get(0),0)}}
 if(action!=="answer"||i!==s.i||!s.shownAt||s.i>=s.qs.length)throw Error("Out of turn");
 const q=get(s.i),last=s.i===s.qs.length-1,pRef=db.doc(`players/${s.district}_${s.device}`);
 const mRef=db.doc("matches/"+s.matchId),m=(await tx.get(mRef)).data();
 const seen=last?(await tx.get(pRef)).exists:true;
 // trust the phone's timer only within 1.5 s of the server's (network delay)
 const real=Math.max(0,Date.now()-s.shownAt),used=Math.min(real,Math.max(Number(ms)||0,real-1500));
 const right=choice===q.a&&used<=10000,pts=right?(used<=1000?100:Math.round(100-(used-1000)/180)):0;
 const score=s.score+pts,ok=s.ok+(right?1:0),n=s.i+1;
 const both=[...m.s];both[s.slot]=score;
 tx.update(ref,{i:n,score,ok,shownAt:Date.now()+1200});
 tx.update(mRef,{s:both,["f"+s.slot]:last});
 return{correct:q.a,score,ok,next:last?null:view(get(n),n),finish:last?{score,district:s.district,fresh:!seen,pRef}:null};
});
if(out.finish){const {score,district,fresh,pRef}=out.finish,bRef=db.doc("public/board");
 // read and write together so "before" and "after" stay correct when many players finish at once
 out.impact=await db.runTransaction(async tx=>{
  const all=(await tx.get(bRef)).data()||{},old=all[district]||{s:0,n:0,p:0};
  const now={s:old.s+score,n:old.n+1,p:old.p+(fresh?1:0)};
  const rank=a=>1+Object.entries(all).filter(([d,x])=>d!==district&&x.n&&x.s/x.n>a).length;
  const before=old.n?old.s/old.n:null,after=now.s/now.n;
  tx.set(bRef,{[district]:now},{merge:true});tx.set(pRef,{at:Date.now()});
  return{before,after,rankBefore:old.n?rank(before):null,rankAfter:rank(after)}});
 delete out.finish}
res.json(out);
}catch(e){res.status(400).json({error:e.message})}}
