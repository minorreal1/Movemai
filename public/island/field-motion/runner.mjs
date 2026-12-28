// Eight obstacles, each followed by a comfortable centered reset. Round-local
// Series only. Difficulties change the order and dwell, never the reach.
const course=[-1,2,1,-2,1,2,-1,-2]
const challenge=[1,-2,-1,2,-1,-2,1,2]
const unit=x=>Math.max(0,Math.min(1,x))
const abs=Math.abs
class Runner {
 constructor(series){
  this.id='runner';this.series=series;this.hard=series.hard
  this.step=this.lane=this.drop=this.lift=this.hold=0
 }
 get score(){return this.series.count}
 get finished(){return this.score>=8}
 get target(){return this.finished||this.step?0:this.series.side((this.hard?challenge:course)[this.score])}
 get armed(){return !this.finished&&!this.step&&['ready','hold'].includes(this.status)}
 view(){
  const {target,score,status,finished,armed,lane,drop,lift,hold}=this
  return {target,score,status,finished,armed,lane,drop,lift,hold,calibration:(this.samples?.length??12)/12}
 }
 center(){
  if(this.step)this.series.collect()
  this.step=0
  this.status=this.finished?'complete':'ready'
 }
}
export class RunnerPractice extends Runner {
 constructor(series){super(series);this.status='ready'}
 hit(n){
  if(this.finished)return false
  if(n!==this.target){this.series.miss();return false}
  this.lane=abs(n)===1?n:0
  this.drop=Number(n===-2);this.lift=Number(n===2)
  if(n===0)this.center()
  else{this.step=1;this.status='neutral'}
  return true
 }
}

// The worker intentionally removes face coordinates. Check the 33-landmark
// layout and confidence of every joint used, without keeping raw frames.
const joints=[11,12,23,24,25,26,27,28]
function measure(p){
 if(!Array.isArray(p)||p.length!==33||!joints.every(i=>{
  const a=p[i]
  return a&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&a.x>.02&&a.x<.98&&a.y>.02&&a.y<.98&&
   Number.isFinite(a.visibility)&&a.visibility>=.65&&Number.isFinite(a.presence??1)&&(a.presence??1)>=.65
 }))return null
 const mean=(i,k)=>(p[i][k]+p[i+1][k])/2
 const hip=mean(23,'y'),scale=hip-mean(11,'y')
 if(scale<.12||scale>.5||abs(p[11].y-p[12].y)>.3*scale||abs(p[23].y-p[24].y)>.27*scale||
    [25,26].some(i=>p[i].y>=p[i+2].y||p[i].y<hip-.35*scale))return false
 return {scale,hip,x:1-mean(11,'x'),pelvis:1-mean(23,'x'),
  kneeA:p[25].y,kneeB:p[26].y,footA:p[27].y,footB:p[28].y,ax:p[27].x,bx:p[28].x}
}
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
export class RunnerLive extends Runner {
 constructor(series){super(series);this.recenter()}
 recenter(){
  this.baseline=null;this.time=-Infinity
  this.pause('calibrate')
 }
 pause(reason='tracking'){
  this.series.freeze()
  this.step=this.hold=this.lift=this.drop=this.lane=0
  this.since=this.kind=null
  if(!this.baseline)this.samples=[]
  this.status=this.finished?'complete':reason
  return this.view()
 }
 calibrate(m){
  this.status='calibrate'
  if(abs(m.kneeA-m.kneeB)>.14*m.scale||abs(m.footA-m.footB)>.12*m.scale||
     Math.min(m.kneeA,m.kneeB)-m.hip<.35*m.scale)return this.pause('posture')
  const keys=Object.keys(m),first=this.samples[0]
  if(first&&keys.some(k=>abs(m[k]-first[k])>.09*m.scale))this.samples=[]
  this.samples.push(m)
  if(this.samples.length===12){
   this.baseline=Object.fromEntries(keys.map(k=>[k,median(this.samples.map(s=>s[k]))]))
   this.status='neutral'
  }
  return this.view()
 }
 input(raw,time){
  if(this.finished||!Number.isFinite(time)||time<=this.time)return this.view()
  if(time-this.time>250)this.pause()
  this.time=time
  const m=measure(raw)
  if(!m)return this.pause(m===null?'tracking':'posture')
  if(!this.baseline)return this.calibrate(m)
  const b=this.baseline,d=k=>(m[k]-b[k])/b.scale
  if(abs(d('scale'))>.23)return this.pause('distance')
  const side=d('x'),hips=d('pelvis'),down=d('hip'),a=-d('kneeA'),c=-d('kneeB')
  const fa=-d('footA'),fb=-d('footB')
  if(abs(side)>.78||abs(side-hips)>.42||down>.42||down<-.38)return this.pause('posture')
  const centered=abs(side)<.14&&abs(hips)<.14
  const grounded=abs(fa)<.09&&abs(fb)<.09
  const neutral=centered&&grounded&&abs(down)<.08&&abs(a)<.13&&abs(c)<.13&&abs(d('ax'))<.2&&abs(d('bx'))<.2
  const knee=(a>.22&&fa>.13&&abs(fb)<.09&&abs(c)<.16)||(c>.22&&fb>.13&&abs(fa)<.09&&abs(a)<.16)
  const hop=Math.min(fa,fb)>.09&&down<-.075&&Math.min(a,c)>.05
  this.lane=Math.max(-1,Math.min(1,side/.34))
  this.drop=unit(down/.22);this.lift=unit(Math.max(a,c,-down)/.28)
  this.series.advance(time)
  // Distinguish a brief two-foot lift from a sustained supported knee raise.
  // A return to ground is mandatory even on the final obstacle.
  const reset=!this.armed,t=this.target
  let kind=null
  if(reset){if(neutral)kind='center'}
  else if(abs(t)===1&&side*t>.28&&hips*t>.16&&grounded&&abs(down)<.15)kind='side'
  else if(t===-2&&centered&&grounded&&down>.13&&down-d('scale')>.09&&
    down+Math.min(a,c)>.06&&abs(a-c)<.18)kind='duck'
  else if(t===2&&abs(side)<.28&&abs(hips)<.28){
   if(knee&&abs(down)<.13)kind=a>c?'leftKnee':'rightKnee'
   else if(hop)kind='hop'
  }
  this.status=reset?'neutral':kind?'hold':'ready'
  if(kind!==this.kind){this.kind=kind;this.since=time}
  const dwell=reset?200:kind==='hop'?55:this.hard?240:160
  this.hold=kind?unit((time-this.since)/dwell):0
  if(this.hold===1){
   if(reset)this.center()
   else{this.step=1;this.status='neutral'}
   this.hold=0;this.kind=null
  }
  return this.view()
 }
}
