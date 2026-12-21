import {initializeApp,getApps,cert} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
function init(){
  const raw=process.env.FIREBASE_SERVICE_ACCOUNT;
  if(!raw)throw Error("FIREBASE_SERVICE_ACCOUNT is not set in Vercel (add it, then redeploy)");
  let key;
  // never echo the parser's message: it can contain part of the secret key
  try{key=JSON.parse(raw)}catch{throw Error("FIREBASE_SERVICE_ACCOUNT is not valid JSON: paste the whole key file, from { to }")}
  if(!key.private_key)throw Error("That JSON is not a service account key (the web config is a different thing)");
  try{if(!getApps().length)initializeApp({credential:cert(key)})}catch{throw Error("Firebase rejected the service account key: generate a new one")}
  return getFirestore();
}
let store;
try{store=init()}catch(e){store=new Proxy({},{get(){throw Error(e.message)}})}
export const db=store;
