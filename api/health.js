import {createRequire} from "module";
export default async function handler(req,res){
  let step="packages: is package.json in the top folder on GitHub?";
  try{
    await import("firebase-admin/app");
    await import("firebase-admin/firestore");
    step="Firebase key in Vercel";
    const {db}=await import("./_db.js");
    db.doc("public/board");
    step="Firestore database";
    await db.doc("public/board").get();
    step="question file";
    const q=createRequire(import.meta.url)("./_questions.json");
    res.json({ok:true,questions:q.length});
  }catch(e){
    console.error(e);
    res.status(500).json({ok:false,failedAt:step,error:String(e.message).slice(0,300)});
  }
}
