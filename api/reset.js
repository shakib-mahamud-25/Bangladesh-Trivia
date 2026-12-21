import {db} from "./_db.js";
export default async function handler(req,res){try{
 const {password,confirm}=req.body||{};
 if(!process.env.ADMIN_KEY||password!==process.env.ADMIN_KEY)return res.status(401).json({error:"Wrong password"});
 if(confirm!=="DELETE")return res.status(400).json({error:"Type DELETE to confirm"});
 for(const c of ["sessions","matches","players"])await db.recursiveDelete(db.collection(c));
 for(const d of ["public/board","private/queue","private/bank"])await db.doc(d).delete();
 res.json({ok:true,message:"All test data deleted"});
}catch(e){console.error(e);res.status(500).json({error:e.message})}}
