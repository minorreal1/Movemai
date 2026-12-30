// Game clock counts only fresh, tracked frames. All scores are round-local.
import {MotionRound, PalmRound, TouchRound, orbitGoal, meetsStar} from './engine.mjs'
const limit=(x,a,b)=>Math.max(a,Math.min(x,b))
const sides=[-1,1,-1,-1,1,1,-1,1]
const clamp01=x=>limit(x,0,1)
export const angleSequence=hard=>hard?[0,-1,1,-1,0,1,0,-1]:[-1,1,0,-1,1,0,1,-1]

export class Series {
 constructor(id,hard=false,steady=false){
  this.id=id;this.hard=hard;this.steady=steady
  this.points=this.streak=this.best=this.count=this.elapsed=this.since=0
 }
 side(n){return this.mirrored&&Math.abs(n)===1?-n:n}
 freeze(){this.previous=null}
 advance(now){
  if(this.previous!=null){
   const dt=now-this.previous
   if(dt>0&&dt<=250){this.elapsed+=dt;this.since+=dt}
  }
  this.previous=now
 }
 get stage(){return Math.min(3,1+Math.floor(this.count/3))}
 get interval(){return (this.hard?1520:2120)-(this.stage-1)*110}
 get beat(){return (this.since%this.interval)/this.interval}
 get window(){return this.hard?.19:.29}
 get perfect(){return Math.abs(this.beat-.60)<this.window}
 get rush(){return clamp01(this.since/(this.interval*1.25))}
 get penalty(){return this.feedback==='retry'&&this.elapsed-this.eventAt<560}
 miss(){
  this.streak=0;this.feedback='retry';this.eventAt=this.elapsed
 }
 collect(){
  const bonus=this.id==='orbit'?this.perfect:
    this.id==='lift'?this.since>=1000&&this.since<=6000:
    this.id==='relay'?this.feedback!=='retry':this.since<this.interval*1.25
  this.earned=bonus?150:100
  this.points+=this.earned
  this.streak=bonus?this.streak+1:0
  this.best=Math.max(this.streak,this.best)
  this.count++
  this.feedback=bonus?'perfect':'clear';this.eventAt=this.elapsed
  this.since=0
 }
 // Elliptical flight near shoulder height, scaled to the calibrated torso.
 flower(base){
  base??={x:.5,hip:.61,scale:.27}
  const u=this.steady?0:this.since*.001*(this.hard?2.2:1.25)*(1+.12*(this.stage-1))
  const side=this.side(sides[this.count%8]),phase=u+this.count*2.4
  const r=this.hard?.22:.30
  return {side,x:limit(base.x+side*base.scale*(.73+.17*Math.cos(phase)),.12,.88),
   y:limit(base.hip-base.scale*(.9+.27*Math.sin(phase)),.20,.77),
   radius:limit(base.scale*r,.055,.105)}
 }
}

const visible=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>.02&&p.x<.98&&p.y>.02&&p.y<.98&&p.visibility>=.65&&(p.presence??1)>=.65
export class LiveRound {
 constructor(id,series){
  this.id=id;this.series=series;this.hard=series.hard
  this.body=id==='orbit'?new PalmRound(this.hard):new MotionRound(id,{hard:this.hard})
  this.body.dynamicReach=id==='bloom'
  this.recenter()
 }
 get score(){return this.series.count}
 get target(){
  if(this.id==='bloom')return this.series.flower(this.baseline).side
  if(this.id==='lift')return this.rising?1:-1
  return this.body.target
 }
 get finished(){return this.score>=8}
 get armed(){return this.body.armed}
 get origin(){return this.body.origin}
 get baseline(){return this.body.baseline}
 get trace(){return this.body.trace}
 get drop(){return this.body.drop}
 get lane(){return this.body.lane}
 get hold(){if(this.contact!=null)return clamp01((this.time-this.contact)/(this.hard?120:70))
  return this.body.holdSince==null?0:clamp01((this.time-this.body.holdSince)/this.body.dwell)}
 view(){return {...this.body.view(),score:this.score,target:this.target,status:this.status,finished:this.finished}}
 recenter(){
  this.body.recenter();this.time=-Infinity;this.rising=false;this.contact=null
  this.status='calibrate';this.series.freeze()
 }
 pause(){
  this.body.pause();this.series.freeze();this.contact=null;this.rising=false
  this.status='tracking'
  return this.view()
 }
 input(raw,time){
  if(this.finished||!Number.isFinite(time)||time<=this.time)return this.view()
  if(time-this.time>250)this.pause()
  this.time=time
  const body=this.body
  const before=body.score
  const data=body.input(raw,time)
  this.status=data.status
  if(['tracking','posture','distance','calibrate'].includes(this.status)){
   this.series.freeze();this.contact=null;this.rising=false;return this.view()
  }
  this.series.advance(time)
  if(this.id==='bloom'){
   // Use the actual wrist coordinates instead of checking generic arm extension.
   const f=this.series.flower(this.baseline)
   const inside=[raw[15],raw[16]].some(p=>visible(p)&&p.y<this.baseline.hip-.54*this.baseline.scale&&Math.hypot((1-p.x-f.x)*4/3,p.y-f.y)<f.radius)
   if(body.armed&&inside){
    this.contact??=time
    this.status='hold'
    if(time-this.contact>=(this.hard?120:70)){
     this.contact=null;this.series.collect()
     body.pause();body.lastHit=time;this.status='neutral'
    }
   }else this.contact=null
  }else if(this.id==='lift'){
   // A squat only counts on the return to standing, including the final rep.
   if(body.score>before){
    body.score=before;body.finished=false;this.rising=true
   }
   if(this.rising){
    this.status='rise'
    if(body.armed){this.rising=false;this.series.collect();body.score=this.score;this.status='ready'}
   }
  }else if(body.score>before){
   if(this.id==='orbit'&&this.hard&&!this.series.perfect){
    body.score=before;this.series.miss();this.status='retry'
   }else this.series.collect()
  }
  if(this.finished)this.status='complete'
  return this.view()
 }
}

// Practice controls never enter the physical tracking pipeline.
export class Practice extends TouchRound {
 constructor(id,series){super(id,series.hard);this.series=series}
 get target(){return this.id==='bloom'?this.series.flower().side:this.id==='lift'?super.target:this.series.side(super.target)}
 hit(input){
  const before=this.score
  if(this.finished)return false
  if(this.id==='orbit'&&this.hard&&!this.series.perfect){this.series.miss();return false}
  if(this.id==='bloom'){
   if(input===this.target)this.score++
  }else if(super.hit(input)){
   if(this.score===before)return true
  }
  if(this.score>before){this.series.collect();return true}
  this.series.miss();return false
 }
 aim(x,y,from=null){
  if(this.id==='orbit'){
   const goal=orbitGoal(null,this.score,this.target,this.hard)
   if(from){
    const dx=(x-from.x)*4/3,dy=y-from.y
    if(dx*goal.side<.055){this.series.miss();return false}
    const t=clamp01(((goal.x-from.x)*4/3*dx+(goal.y-from.y)*dy)/(dx*dx+dy*dy))
    x=from.x+(x-from.x)*t;y=from.y+(y-from.y)*t
   }
   if(!meetsStar(goal,x,y)){this.series.miss();return false}
   return this.hit(goal.side)
  }
  const f=this.series.flower()
  if(Math.hypot((x-f.x)*4/3,y-f.y)>Math.max(.10,f.radius)){
   this.series.miss();return false
  }
  return this.hit(f.side)
 }
}
