import { Timestamp } from "firebase-admin/firestore";
import { listed,readAction,readSlots,transition } from "@/lib/match-parties";
import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/firebase-admin";
import { ApiError,json,readJson,route } from "@/lib/server/http";

async function context(req:Request){
 const cohort=process.env.MATCH_SCHOOL_COHORT||"";
 // No database calls and no directory of students/slots when the pilot is off.
 if(process.env.MATCH_SUPERVISED_PILOT!=="true"||process.env.MATCH_TTL_CONFIGURED!=="true"||!/^[a-z0-9-]{3,36}$/.test(cohort))throw new ApiError(403,"pilot_closed");
 const slots=readSlots(process.env.MATCH_APPROVED_SESSIONS);
 if(!slots.length)throw new ApiError(403,"pilot_closed");
 const user=await requireUser(req,{checkRevoked:true});
 const allowed=(process.env.MATCH_SUPERVISED_PARTICIPANTS||"").split(",").map(v=>v.trim()).filter(Boolean);
 if(!allowed.includes(user.uid))throw new ApiError(403,"pilot_closed");
 const school=db().collection("matchCohorts").doc(cohort);
 return {slots,school,uid:user.uid};
}
export const GET=route(async req=>{
 const {slots,school,uid}=await context(req),now=Date.now();
 const visible=slots.filter(s=>listed(s,now));
 if(!visible.length)return json({slots:[]});
 const [mine,...snapshots]=await db().getAll(school.collection("matchAttendance").doc(uid),...visible.map(s=>school.collection("matchSlots").doc(s.id)));
 const held=mine.data();
 return json({slots:visible.map((s,i)=>{const count=snapshots[i].get("count")??0;
   if(!Number.isInteger(count)||count<0||count>s.capacity)throw new ApiError(503,"server_misconfigured");
   return {...s,count,open:count>0,joined:held?.slotId===s.id&&held?.endsAt>now,canStartOrJoin:now<s.startMs};
 })});
});
export const POST=route(async req=>{
 const {slots,school,uid}=await context(req);
 if(!req.headers.get("content-type")?.startsWith("application/json"))throw new ApiError(400,"invalid_input");
 const input=readAction(await readJson(req),slots);
 if(!input)throw new ApiError(400,"invalid_input");
 const slot=slots.find(v=>v.id===input.slotId)!;
 const room=school.collection("matchSlots").doc(slot.id),att=school.collection("matchAttendance").doc(uid);
 const result=await db().runTransaction(async tx=>{
  const [roomSnap,attSnap]=await tx.getAll(room,att),d=attSnap.data(),now=Date.now();
  const hold=d?{slotId:d.slotId,endsAt:d.endsAt}:null;
  const next=transition(input.op,slot,roomSnap.get("count")??0,hold,now);
  if(!next.ok||!next.write)return next;
  const expiresAt=Timestamp.fromMillis(slot.endMs+86400000);
  if(next.count===0)tx.delete(room);else tx.set(room,{count:next.count,expiresAt});
  if(next.joined)tx.set(att,{slotId:slot.id,endsAt:slot.endMs,expiresAt});else tx.delete(att);
  return next;
 });
 return result.ok?json({slotId:slot.id,count:result.count,joined:result.joined}):json({error:{code:result.reason}},409);
});
