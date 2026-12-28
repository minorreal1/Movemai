// Court Rush is a pose-response drill. No ball, jump or squat detection.
// step 0 = move toward a side or block (0). step 1 = return to center (0).
const easy=[-1,1,0,1,-1,0,-1,1]
const challenge=[1,0,-1,-1,1,0,1,-1]
const clamp=x=>Math.min(1,Math.max(-1,x))
class Court {
 constructor(series){
  this.id='court'
  this.series=series
  this.hard=series.hard
  this.step=this.lane=this.hold=0
 }
 get score(){return this.series.count}
 get finished(){return this.score>=8}
 get target(){return this.step||this.finished?0:this.series.side((this.hard?challenge:easy)[this.score])}
}

export class CourtPractice extends Court {
 get armed(){return !this.finished&&!this.step}
 hit(input){
  if(this.finished)return false
  if(input!==this.target){this.series.miss();return false}
  this.lane=input
  if(this.step)this.series.collect()
  this.step=1-this.step
  return true
 }
}

const torso=[11,12,15,16,23,24]
const withFeet=[...torso,27,28]
const visible=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
 p.x>.02&&p.x<.98&&p.y>.02&&p.y<.98&&p.visibility>=.65&&(p.presence??1)>=.65
const mid=(p,i)=>1-(p[i].x+p[i+1].x)/2
const meanY=(p,i)=>(p[i].y+p[i+1].y)/2
const windowSize=12

export class CourtLive extends Court {
 constructor(series){
  super(series)
  this.recenter()
 }
 view(){
  return {score:this.score,finished:this.finished,status:this.status,armed:this.armed,
   target:this.target,step:this.step,lane:this.lane,hold:this.hold,
   calibration:this.baseline?1:this.samples.length/windowSize}
 }
 recenter(){
  this.time=-Infinity
  this.baseline=null
  return this.pause('calibrate')
 }
 pause(reason='tracking'){
  this.samples=[]
  this.series.freeze()
  this.step=this.lane=this.hold=0
  this.since=null
  this.armed=false
  this.status=this.finished?'complete':reason
  return this.view()
 }
 input(p,time){
  if(this.finished||!Number.isFinite(time)||time<=this.time)return this.view()
  if(time-this.time>250)this.pause()
  this.time=time
  if(!Array.isArray(p)||p.length!==33||!(this.hard?withFeet:torso).every(i=>visible(p[i])))return this.pause()
  // Mirrored screen coordinates. Only a short window of body centers and spans is kept.
  const x=mid(p,11),y=meanY(p,11),hipX=mid(p,23),hip=meanY(p,23),scale=hip-y
  if(scale<.12||scale>.5||Math.abs(p[11].y-p[12].y)>.32*scale||
     Math.abs(x-hipX)>.48*scale)return this.pause('posture')
  const wrists=[p[15],p[16]]
  const low=wrists.every(w=>w.y>y+.2*scale&&Math.abs(1-w.x-x)<.72*scale)
  const feet=this.hard?[1-p[27].x,1-p[28].x].sort((a,b)=>a-b):[]
  if(!this.baseline){
   if(!low)return this.pause('calibrate')
   // Keep enough room on either side for a short shuffle and reach.
   if(Math.min(x,1-x)<scale*.95+.03||y<.32*scale+.03)return this.pause('distance')
   this.status='calibrate'
   const first=this.samples[0]
   if(first&&(Math.abs(x-first.x)>.07*scale||Math.abs(hipX-first.hipX)>.07*scale||
    Math.abs(hip-first.hip)>.08*scale||Math.abs(scale-first.scale)>.12*scale||
    feet.some((v,i)=>Math.abs(v-first.feet[i])>.1*scale)))this.samples=[]
   this.samples.push({x,hipX,hip,scale,feet})
   if(this.samples.length===windowSize){
    const median=fn=>this.samples.map(fn).sort((a,b)=>a-b)[windowSize/2]
    this.baseline={x:median(a=>a.x),hipX:median(a=>a.hipX),hip:median(a=>a.hip),
     scale:median(a=>a.scale),feet:feet.map((_,i)=>median(a=>a.feet[i]))}
    this.samples=[]
    this.status='neutral'
   }
   return this.view()
  }
  const b=this.baseline
  if(scale/b.scale<.73||scale/b.scale>1.27)return this.pause('distance')
  const shoulderShift=(x-b.x)/b.scale,hipShift=(hipX-b.hipX)/b.scale
  this.lane=clamp((shoulderShift+hipShift)/.72)
  this.series.advance(time)
  const center=Math.abs(shoulderShift)<.14&&Math.abs(hipShift)<.14&&
   feet.every((v,i)=>Math.abs(v-b.feet[i])<.14*b.scale)
  if(!this.armed){
   this.status='neutral'
   if(center&&low){
    this.since??=time
    if(time-this.since>=180){
     if(this.step)this.series.collect()
     this.step=0
     this.since=null
     this.armed=!this.finished
     this.status=this.finished?'complete':'ready'
    }
   }else this.since=null
   return this.view()
  }
  const side=this.target,outside=side<0?0:1
  const active=side===0?
   center&&wrists.every(w=>w.y<y-.22*scale):
   shoulderShift*side>.24&&hipShift*side>.17&&
   (!this.hard||(feet[outside]-b.feet[outside])*side>.14*b.scale)&&
   wrists.some(w=>(1-w.x-x)*side>.53*scale&&Math.abs(w.y-y)<.42*scale)
  this.status='ready'
  if(active){
   this.status='hold'
   this.since??=time
   this.hold=(time-this.since)/(this.hard?240:160)
   if(this.hold>=1){
    this.armed=false
    this.step=1
    this.status='neutral'
    this.since=null
    this.hold=0
   }
  }else{
   this.since=null
   this.hold=0
  }
  return this.view()
 }
}
