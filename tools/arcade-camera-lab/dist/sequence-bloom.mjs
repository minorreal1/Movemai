// Sequence Bloom, a deterministic reducer for a single, short memory/reach round.
// No media, network, score persistence, rewards or health assessment.
import { fingertip } from './move-play-engine.mjs';

export const TARGETS=Object.freeze([
  {id:'leaf', label:'ใบไม้', color:'#24624b', shape:'diamond', x:.36,y:.38},
  {id:'sun', label:'ดวงอาทิตย์', color:'#a65b16', shape:'circle', x:.64,y:.38},
  {id:'wave', label:'คลื่น', color:'#285f9e', shape:'square', x:.36,y:.62},
  {id:'petal', label:'กลีบดอก', color:'#964b79', shape:'triangle', x:.64,y:.62}
].map(t=>Object.freeze(t)));
const TARGET_IDS=TARGETS.map(t=>t.id);
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
const flashMs=700,gapMs=250,playCueMs=450,dwellMs=220,maxGap=300;
const clear=(s,status)=>({...s,status,armed:false,entered:null,candidate:null,samples:0});
const result=(state,event=null)=>({state,event});
function localRandom(n){
 if(!globalThis.crypto?.getRandomValues)throw Error('local random unavailable');
 // Rejection avoids modulo bias for n=3.
 const arr=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;
 do{globalThis.crypto.getRandomValues(arr)}while(arr[0]>=limit);
 return arr[0]%n;
}
function randomSequence(length){
 const pool=TARGET_IDS.slice(),seq=[];
 while(seq.length<length)seq.push(pool.splice(localRandom(pool.length),1)[0]);
 return seq;
}
export function startBloom(now,{length=2,duration=30000,aspect=1,fixture=false,testSequence}={}){
 if(!Number.isFinite(now)||now<0||!Number.isInteger(length)||length<2||length>4||!Number.isFinite(duration)||duration>30000||duration<length*(flashMs+gapMs)+playCueMs+1500||!Number.isFinite(aspect)||aspect<.4||aspect>2.5)throw Error('invalid settings');
 if(testSequence!==undefined&&!fixture)throw Error('fixture sequence not permitted for live mode');
 const seq=testSequence!==undefined?Array.from(testSequence):fixture?TARGET_IDS.slice(0,length):randomSequence(length);
 if(seq.length!==length||new Set(seq).size!==length||seq.some(id=>!TARGET_IDS.includes(id)))throw Error('invalid sequence');
 return {start:now,end:now+duration,showEnd:now+length*(flashMs+gapMs)+playCueMs,phase:'show',status:'show',sequence:Object.freeze(seq),fixture:Boolean(fixture),aspect,index:0,last:null,armed:false,entered:null,candidate:null,samples:0,completed:false};
}
export function bloomView(s,now){
 if(s.phase==='show'){
   const elapsed=Math.max(0,now-s.start),index=Math.floor(elapsed/(flashMs+gapMs));
   const t=index<s.sequence.length&&elapsed%(flashMs+gapMs)<flashMs?TARGETS.find(t=>t.id===s.sequence[index]):null;
   return {phase:'show',flash:t,step:null,total:s.sequence.length,remaining:Math.max(0,s.end-now),status:s.status};
 }
 return {phase:s.phase,flash:null,step:s.index,total:s.sequence.length,remaining:Math.max(0,s.end-now),status:s.status,completed:s.completed};
}
function dist(t,tip,aspect){return Math.hypot((t.x-tip.x)*Math.max(1,aspect),(t.y-tip.y)*Math.max(1,1/aspect))}
export function advanceBloom(s,now,tip=null){
 if(['finished','stopped'].includes(s.phase))return result(s);
 if(!Number.isFinite(now)||now<s.start)return result(clear(s,'tracking-lost'));
 if(now>=s.end)return result(clear({...s,phase:'finished',completed:false},'time-ended'),{type:'finish',completed:false,eligible:false});
 if(s.last!==null&&now<=s.last)return result(s);
 if(s.phase==='show'){
   if(now<s.showEnd)return result({...s,last:now}); // demonstration ignores even valid inputs
   return result(clear({...s,phase:'play',last:now},'ready')); // first frame ignored; require fresh outside
 }
 const gap=s.last!==null&&now-s.last>maxGap;
 let n={...s,last:now};
 if(!tip||!unit(tip.x)||!unit(tip.y))return result(clear(n,'tracking-lost'));
 if(gap)n=clear(n,'tracking-lost');
 const distances=TARGETS.map(t=>({id:t.id,d:dist(t,tip,n.aspect)})).sort((a,b)=>a.d-b.d);
 const near=distances[0];
 // Rearm only outside every target's wider release ring.
 if(near.d>=.105)return result({...clear(n,'ready'),armed:true});
 if(!n.armed||near.d>.075)return result({...n,status:'ready',candidate:null,entered:null,samples:0});
 if(n.candidate!==near.id)n={...n,candidate:near.id,entered:now,samples:1,status:'dwelling'};
 else n={...n,status:'dwelling',samples:n.samples+1};
 if(now-n.entered<dwellMs||n.samples<3)return result(n);
 if(near.id!==n.sequence[n.index])return result(clear({...n,index:0},'try-again'),{type:'retry',matched:0,eligible:false});
 const index=n.index+1;
 if(index===n.sequence.length)return result(clear({...n,index,phase:'finished',completed:true},'complete'),{type:'finish',completed:true,matched:index,eligible:false});
 return result(clear({...n,index},'matched'),{type:'matched',matched:index,eligible:false});
}
// The shared fingertip adapter drops invalid / missing / multi-hand / low handedness-confidence frames.
// Classification score is not per-landmark confidence; do not imply clinical tracking accuracy.
export const advanceBloomFrame=(s,now,landmarkerResult,mirrored=true)=>advanceBloom(s,now,fingertip(landmarkerResult,mirrored));
export const stopBloom=s=>s.phase==='finished'?s:clear({...s,phase:'stopped'},'stopped');
