const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const games=[
 {id:'orbit',name:'Orbit Strike',move:'Sweep a hand through the highlighted orbit',thai:'กวาดมือผ่านวงที่สว่าง'},
 {id:'bloom',name:'Bloom Reach',move:'Reach both arms outward comfortably',thai:'กางแขนออกเบา ๆ แล้วผ่อน'},
 {id:'skyline',name:'Skyline Shift',move:'Shift your weight toward the highlighted lane',thai:'ขยับลำตัวตามช่องที่สว่าง'},
 {id:'lift',name:'Lift Garden',move:'Bend knees slightly, then stand comfortably',thai:'ย่อเข่าเล็กน้อย แล้วกลับมายืนสบาย ๆ'},
 {id:'relay',name:'Pose Relay',move:'Raise the indicated hand(s), then lower',thai:'ยกมือตามข้างที่กำหนด แล้วลดลง'}];
const sequence=[-1,1,0,-1,1,0,1,-1];
const sampleMedian=arr=>[...arr].sort((a,b)=>a-b)[Math.floor(arr.length/2)];
function points(raw,mirror){ if(!Array.isArray(raw)||raw.length!==33||Array.from(raw).some(p=>!p||typeof p!=='object'))return null;return raw.map(p=>({x:mirror?1-p.x:p.x,y:p.y,v:Math.min(p.visibility??0,p.presence??1)})); }
function ok(p,ids){return !!p&&ids.every(i=>Number.isFinite(p[i].x)&&Number.isFinite(p[i].y)&&p[i].v>=.65&&p[i].x>=.02&&p[i].x<=.98&&p[i].y>=.02&&p[i].y<=.98);}
function midpoint(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
function jointAngle(a,b,c){const u=[a.x-b.x,a.y-b.y],v=[c.x-b.x,c.y-b.y];return Math.acos(clamp((u[0]*v[0]+u[1]*v[1])/(Math.hypot(...u)*Math.hypot(...v)||1),-1,1))*180/Math.PI;}
export class MotionRound {
 constructor(id,{mirror=true,hard=false}={}){this.hard=hard;if(!games.some(g=>g.id===id))throw Error('game');this.id=id;this.mirror=mirror;this.score=0;this.recenter();}
 recenter(){this.baseline=null;this.samples=[];this.lastTime=-Infinity;this.lastPose=null;this.armed=false;this.holdSince=null;this.neutralSince=null;this.lastHit=-Infinity;this.status='calibrate';this.finished=this.score>=8;}
 get target(){const n=this.scheduled();return this.mirrored&&n?-n:n}
 scheduled(){if(this.hard&&this.id==='skyline')return rhythm[this.score%8];if(this.hard&&this.id==='relay')return [0,-1,1,-1,0,1,0,-1][this.score%8];return this.id==='orbit'?this.score%2===0?-1:1:this.id==='skyline'?(this.score%2===0?-1:1):this.id==='relay'?sequence[this.score%8]:0;}
 view(){return {score:this.score,target:this.target,status:this.status,finished:this.finished,calibration:Math.min(1,this.samples.length/12),armed:this.armed};}
 pause(){this.armed=false;this.holdSince=null;this.neutralSince=null;this.lastPose=null;this.samples=this.baseline?this.samples:[];this.status='tracking';return this.view();}
 stale(now){if(now-this.lastTime>250&&!this.finished)this.pause();return this.view();}
 input(raw,time){if(this.finished||!Number.isFinite(time)||time<=this.lastTime)return this.view();const gap=time-this.lastTime;this.lastTime=time;if(gap>250)this.pause();
 const step=this.id==='skyline'&&this.hard;
 const p=points(raw,this.mirror),ids=this.id==='lift'?[11,12,23,24,25,26,27,28]:this.id==='skyline'?(step?[11,12,23,24,27,28]:[11,12,23,24]):[11,12,15,16,23,24];
 if(!ok(p,ids)){return this.pause();}const sh=midpoint(p[11],p[12]),hip=midpoint(p[23],p[24]),scale=Math.hypot(sh.x-hip.x,sh.y-hip.y);if(scale<.12||scale>.55||Math.abs(p[11].y-p[12].y)>.30*scale||hip.y<=sh.y){this.pause();this.status='posture';return this.view();}
 const wrists=[p[15],p[16]].sort((a,b)=>a.x-b.x),wristHigh=wrists.map(w=>(sh.y-w.y)/scale),extent=wrists.map(w=>(w.x-sh.x)/scale),hips=hip.y;
 const angles=this.id==='lift'?[jointAngle(p[23],p[25],p[27]),jointAngle(p[24],p[26],p[28])]:[];
 if(this.id==='lift'&&(Math.min(...angles)<95||Math.abs(angles[0]-angles[1])>35)){this.pause();this.status='posture';return this.view();}
 // Measure both ankles over the same stable sample window as the torso.
 const feet=step?[p[27].x,p[28].x].sort((a,b)=>a-b):null
 if(!this.baseline){
  this.status='calibrate'
  const lowered=this.id==='skyline'||this.id==='lift'||wristHigh.every(v=>v<-.22),upright=this.id!=='lift'||angles.every(a=>a>150);if(!lowered||!upright){this.samples=[];this.status='calibrate';return this.view();}
  const first=this.samples[0]
  if(first&&(Math.abs(sh.x-first.x)>.06*scale||Math.abs(hips-first.hip)>.08*scale||
    Math.abs(scale-first.scale)>.15*scale||feet?.some((x,i)=>Math.abs(x-first.feet[i])>.10*scale)))this.samples=[]
  this.samples.push({x:sh.x,hip:hips,scale,feet})
  if(this.samples.length===12){
   const median=key=>sampleMedian(this.samples.map(s=>s[key]))
   this.baseline={x:median('x'),hip:median('hip'),scale:median('scale')}
   if(step)this.baseline.feet=[0,1].map(i=>sampleMedian(this.samples.map(s=>s.feet[i])))
   this.status='neutral'
  }
  return this.view()
 }
 const b=this.baseline;if(scale/b.scale<.7||scale/b.scale>1.3){this.pause();this.status='distance';return this.view();}
 let neutral=false,active=false,dwell=200;const lane=(sh.x-b.x)/b.scale,drop=(hips-b.hip)/b.scale;
 // Dwell then hysteretic neutral re-arm, so jitter or sustained poses cannot score twice.
 if(this.id==='skyline'){
  const outside=this.target===1?1:0
  neutral=Math.abs(lane)<.12&&(!step||feet.every((x,i)=>Math.abs(x-b.feet[i])<.12*b.scale))
  active=lane*this.target>.30&&Math.abs(lane)<.70&&(!step||(feet[outside]-b.feet[outside])*this.target>.13*b.scale)
  dwell=230
 }
 if(this.id==='lift'){neutral=drop<.055&&angles.every(a=>a>150);active=drop>.11&&drop<.40&&angles.every(a=>a>110&&a<157);dwell=280;}
 if(this.id==='bloom'){neutral=this.dynamicReach?wristHigh.every(v=>v<-.46):extent[1]-extent[0]<.80&&wristHigh.every(v=>v<-.16);active=!this.dynamicReach&&extent[0]<-.80&&extent[1]>.80&&wristHigh.every(v=>v>-.40&&v<.35);dwell=350;}
 if(this.id==='relay'){neutral=wristHigh.every(v=>v<-.20);active=this.target===0?wristHigh.every(v=>v>.18):wristHigh[this.target<0?0:1]>.18&&wristHigh[this.target<0?1:0]<-.12;dwell=300;}
 if(this.id==='orbit'){neutral=wristHigh.every(v=>v<-.18);const w=wrists[this.target<0?0:1],x=extent[this.target<0?0:1]; const prev=this.lastPose?.wrists[this.target<0?0:1]; const speed=prev&&gap<=180?Math.hypot(w.x-prev.x,w.y-prev.y)/scale/(gap/1000):0;active=x*this.target>.45&&wristHigh[this.target<0?0:1]>-.35&&wristHigh[this.target<0?0:1]<.55&&speed>.55;dwell=0;}
 if(this.hard)dwell+=140;this.lane=lane;this.drop=drop;this.spread=extent[1]-extent[0];this.dwell=dwell;this.lastPose={wrists};if(!this.armed){this.status='neutral';if(neutral){this.neutralSince??=time;if(time-this.neutralSince>=200&&time-this.lastHit>=350){this.armed=true;this.status='ready';}}else this.neutralSince=null;return this.view();}
 this.status='ready';if(active){this.holdSince??=time;this.status='hold';if(time-this.holdSince>=dwell){this.score++;this.lastHit=time;this.armed=false;this.neutralSince=null;this.holdSince=null;this.finished=this.score===8;this.status=this.finished?'complete':'neutral';}}else this.holdSince=null;return this.view();}
}

// Manual play is independent of motion, progress and rewards.
// Numeric controls correspond to left, middle and right on the display.
export class TouchRound {
 constructor(id,hard=false){this.hard=hard;
  if(!games.some(g=>g.id===id))throw Error('game')
  this.id=id
  this.score=0
  this.step=0
 }
 get finished(){return this.score===8}
 get target(){
  const side=this.hard?rhythm[this.score%8]:this.score%2?1:-1
  switch(this.id){
   case 'orbit':return side
   case 'skyline':return this.step?0:side
   case 'lift':return this.step?1:-1
   case 'bloom':return this.step?-side:side
   case 'relay':return this.hard?[0,-1,1,-1,0,1,0,-1][this.score%8]:sequence[this.score%8]
  }
 }
 hit(input){
  if(this.finished||input!==this.target)return false
  const paired=['lift','bloom','skyline'].includes(this.id)
  if(paired&&!this.step)this.step=1
  else{this.step=0;this.score++}
  return true
 }
}

// requestVideoFrameCallback supplies a monotonically increasing media time.
// currentTime is used only if the browser does not support video callbacks.
export class FrameGate {
 constructor(){this.previous=-Infinity;this.pending=null}
 offer(stamp,now){
  if(!Number.isFinite(stamp)||stamp<=this.previous)return false
  this.previous=stamp
  if(this.pending!==null)return false
  this.pending=now
  return true
 }
 release(now){
  if(now!==this.pending)return false
  this.pending=null
  return true
 }
}

// Orbit works with a single palm. Measure a short, continuous outward sweep
// from a stable central resting point. A jump across the frame cannot score.
const rhythm=[-1,1,1,-1,1,-1,-1,1]
// Single 4:3 coordinate system for the arena, pointer and mirrored palm.
const orbitSteps=[[1,0],[.86,-.081],[1.07,.074],[.96,-.065],[.92,.024],[.88,.08],[1.09,-.047],[1.03,.054]]
export function orbitGoal(origin,index,side,hard=false){
 const {x,y,reach}=origin??{x:.5,y:.5,reach:.21}
 const [width,rise]=orbitSteps[index%8]
 return {x:clamp(x+side*reach*width,.14,.86),y:clamp(y+rise,.24,.76),side,radius:hard?.09:.118}
}
export function meetsStar(goal,x,y){
 return Math.hypot((x-goal.x)*4/3,y-goal.y)<=goal.radius
}
export class PalmRound {
 constructor(hard=false){this.hard=hard;this.score=0;this.recenter()}
 get target(){const n=this.hard?rhythm[this.score%8]:this.score%2?1:-1;return this.mirrored?-n:n}
 get finished(){return this.score===8}
 recenter(){
  this.origin=null;this.last=-Infinity;this.pause();this.status='calibrate'
 }
 view(){return {score:this.score,target:this.target,status:this.status,calibration:this.origin?1:this.samples.length/12,finished:this.finished}}
 pause(){
  this.samples=[];this.trace=[];this.armed=false;this.since=null;this.status='tracking'
  return this.view()
 }
 input(hand,time){
  if(this.finished||!Number.isFinite(time)||time<=this.last)return this.view()
  if(time-this.last>250)this.pause()
  this.last=time
  if(!Array.isArray(hand)||hand.length!==21||!Array.from(hand).every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1))return this.pause()
  const span=Math.hypot(hand[5].x-hand[17].x,hand[5].y-hand[17].y)
  if(span<.035||span>.4)return this.pause()
  const x=1-(hand[0].x+hand[9].x)/2,y=(hand[0].y+hand[9].y)/2
  if(!this.origin){
   this.status='calibrate'
   if(Math.abs(x-.5)>.12||Math.abs(y-.5)>.17){this.samples=[];return this.view()}
   if(this.samples.length&&Math.hypot(this.samples[0].x-x,this.samples[0].y-y)>.05)this.samples=[]
   this.samples.push({x,y,span})
   if(this.samples.length===12){
    const med=k=>sampleMedian(this.samples.map(s=>s[k]))
    this.origin={x:med('x'),y:med('y'),reach:clamp(med('span')*1.4,.14,.22)}
    this.status='neutral'
   }
   return this.view()
  }
  const o=this.origin,last=this.trace.at(-1)
  if(last&&Math.hypot(x-last.x,y-last.y)>.15)return this.pause()
  this.trace.push({time,x,y})
  this.trace=this.trace.filter(s=>time-s.time<=500)
  const dx=(x-o.x)*this.target,dy=Math.abs(y-o.y)
  if(Math.abs(dx)<.065&&dy<.10){
   this.since??=time
   if(time-this.since>=130)this.armed=true
  }else this.since=null
  if(dy>.18||dx<-.11)this.armed=false
  this.status=this.armed?'ready':'neutral'
  const crossed=this.trace.length>=3&&this.trace.some(p=>Math.abs(p.x-o.x)<.065&&time-p.time>=50)
  const goal=orbitGoal(o,this.score,this.target,this.hard)
  if(this.armed&&crossed&&dx>=Math.abs(goal.x-o.x)-.012&&meetsStar(goal,x,y)){
   this.score++;this.pause();this.status=this.finished?'complete':'neutral'
  }else if(this.armed&&Math.abs(dx)>.065&&!this.trace.some(p=>Math.abs(p.x-o.x)<.065)){
   this.armed=false;this.status='neutral'
  }
  return this.view()
 }
}

export class TrackingStats {
 constructor(){this.values=[];this.skipped=0;this.stale=0;this.accepted=[]}
 record(start,end,tracked){
  const ms=end-start
  if(ms<0||!Number.isFinite(ms))return
  if(ms>250)this.stale++
  else if(tracked)this.accepted.push(end)
  this.values.push(ms)
  if(this.values.length>120)this.values.shift()
  this.accepted=this.accepted.filter(v=>v>end-2000)
 }
 report(now){
  const ordered=[...this.values].sort((a,b)=>a-b)
  const times=this.accepted.filter(v=>v>now-2000)
  return {p95:Math.ceil(ordered[Math.ceil(ordered.length*.95)-1]||0),
   hz:times.length<2?0:Math.round(1000*(times.length-1)/Math.max(1,now-times[0])),
   skipped:this.skipped,stale:this.stale}
 }
}
