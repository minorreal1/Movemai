import venues from "../../public/relay/venues.json";
export type Slot={id:string;venueId:string;sport:string;startMs:number;endMs:number;capacity:number};
export type Action={op:"create"|"join"|"leave";slotId:string};
type Holding={slotId:string;endsAt:number}|null;
export type Change={ok:true;count:number;joined:boolean;write:boolean}|{ok:false;reason:"closed"|"full"|"already_open"|"not_open"|"busy"|"invalid_state"};
const sports=new Map(venues.map(v=>[v.id,v.sports]));
export function readSlots(raw:string|undefined):Slot[]{
 if(!raw||raw.length>16000)return [];let items:unknown;
 try{items=JSON.parse(raw)}catch{return []}
 if(!Array.isArray(items)||items.length>32)return [];
 const out:Slot[]=[],ids=new Set<string>();
 for(const v of items){
  if(!v||typeof v!=="object"||typeof v.venueId!=="string"||typeof v.sport!=="string"||!sports.get(v.venueId)?.includes(v.sport))return [];
  const {venueId,sport,startMs,endMs,capacity}=v;
  if(![startMs,endMs,capacity].every(Number.isSafeInteger)||capacity<2||capacity>8||endMs-startMs<900000||endMs-startMs>7200000)return [];
  const start=new Date(startMs+7*3600000),end=new Date(endMs+7*3600000);
  if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||start.getUTCHours()<7||end.getUTCHours()>=19||start.toISOString().slice(0,10)!==end.toISOString().slice(0,10))return [];
  const id=venueId+"_"+sport.replaceAll(" ","-")+"_"+startMs;
  if(ids.has(id))return [];ids.add(id);out.push({id,venueId,sport,startMs,endMs,capacity});
 }
 return out;
}
export function readAction(v:unknown,slots:Slot[]):Action|null{
 if(!v||typeof v!=="object"||Array.isArray(v))return null;
 const o=v as Record<string,unknown>;if(Object.keys(o).length!==2||typeof o.op!=="string"||!["create","join","leave"].includes(o.op)||typeof o.slotId!=="string"||!slots.some(s=>s.id===o.slotId))return null;
 return {op:o.op as Action["op"],slotId:o.slotId};
}
export function listed(slot:Slot,now:number){return now>=slot.startMs-7*86400000&&now<slot.endMs}
export function transition(op:Action["op"],slot:Slot,count:number,hold:Holding,now:number):Change{
 if(!Number.isInteger(count)||count<0||count>slot.capacity)return {ok:false,reason:"invalid_state"};
 const active=hold!==null&&hold.endsAt>now,my=active&&hold!.slotId===slot.id;
 if(op==="leave"){
   if(!my)return {ok:true,count,joined:false,write:false};
   if(count<1)return {ok:false,reason:"invalid_state"};
   return {ok:true,count:count-1,joined:false,write:true};
 }
 if(!listed(slot,now)||now>=slot.startMs)return {ok:false,reason:"closed"};
 if(my)return count>0?{ok:true,count,joined:true,write:false}:{ok:false,reason:"invalid_state"};
 if(active)return {ok:false,reason:"busy"};
 if(op==="create"&&count>0)return {ok:false,reason:"already_open"};
 if(op==="join"&&!count)return {ok:false,reason:"not_open"};
 if(count>=slot.capacity)return {ok:false,reason:"full"};
 return {ok:true,count:count+1,joined:true,write:true};
}
