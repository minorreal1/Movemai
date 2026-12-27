// Shared open-palm cursor, distinct goals. Pure deterministic game rules.
export const GRID_PADS=Object.freeze([[.29,.33],[.50,.33],[.71,.33],[.29,.65],[.50,.65],[.71,.65]]);
const order=[2,3,0,5,1,4,2,0,4,5,3,1];
export const CIRCUIT_PADS=Object.freeze([[.29,.37],[.70,.37],[.70,.67],[.29,.67]]);
export function handTarget(s){
 const grid=s.mode==='glow',pads=grid?GRID_PADS:CIRCUIT_PADS;
 const index=grid?order[s.fruitIndex%order.length]:s.fruitIndex%4;
 const [x,y]=pads[index];
 return {x,y,index,radius:grid?.135:.125,hold:grid?200:140,level:Math.min(4,1+Math.floor(s.score/3))};
}
export function resolveHandTarget(s,now){
 const next={...s,fruitIndex:s.fruitIndex+1,born:now,held:false,armed:false,reachAt:null,reachSamples:0,reachProgress:0};
 if(s.mode==='glow'&&s.warmupLeft>0){
  const warmupLeft=s.warmupLeft-1;
  return {...next,warmupLeft,...(!warmupLeft?{start:now,end:now+s.duration,streak:0,best:0}:{})};
 }
 const completed=s.mode==='glow'||next.fruitIndex%4===0;
 if(!completed)return next;
 const streak=s.streak+1;
 return {...next,score:s.score+1,streak,best:Math.max(s.best,streak)};
}
