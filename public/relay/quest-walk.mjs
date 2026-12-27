// No session data is persisted. Bonuses only apply within the original park trial limits.
export const parks=[{lat:16.451191,lon:102.855215},{lat:16.443591,lon:102.817258}]
const rad=Math.PI/180
export const distance=(a,b)=>12742000*Math.asin(Math.min(1,Math.hypot(Math.sin((a.lat-b.lat)*rad/2),Math.sqrt(Math.cos(a.lat*rad)*Math.cos(b.lat*rad))*Math.sin((a.lon-b.lon)*rad/2))))
export function project(p,z){
 const n=2**z*256, lat=Math.max(-85.05112878,Math.min(85.05112878,p.lat))
 return [(p.lon+180)/360*n,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*n]
}
export function unproject(x,y,z){
 const n=2**z*256
 return {lat:Math.atan(Math.sinh(Math.PI*(1-2*Math.min(n,Math.max(0,y))/n)))/rad,lon:((x/n*360%360)+360)%360-180}
}
export function sample(position,now){
 const {latitude:lat,longitude:lon,accuracy:a,speed}=position.coords,time=position.timestamp
 if(![lat,lon,a,time].every(Number.isFinite)||Math.abs(lat)>90||Math.abs(lon)>180||a<=0||a>15||Math.abs(now-time)>10000||speed>3.5)return null
 return {lat,lon,a,time}
}
export class Walk {
 constructor(){this.meters=0;this.trail=[];this.earned=false;this.breakSegment()}
 breakSegment(){
  this.last=this.start=this.anchor=this.park=null
  this.steps=this.confirmAt=this.section=0
 }
 push(position,now=Date.now()){
  const p=sample(position,now)
  if(!p){this.breakSegment();return 'weak'}
  if(this.last){
   const dt=(p.time-this.last.time)/1000
   if(dt<=0)return 'duplicate'
   if(dt>30||distance(this.last,p)>3.5*dt+this.last.a+p.a){this.breakSegment();return 'jump'}
  }
  this.last=p
  if(!this.start){
   this.start=this.anchor=p
   this.park=parks.find(q=>distance(q,p)+p.a<=600)
   this.trail.push({...p,move:true})
   return 'tracking'
  }
  if(this.park&&distance(this.park,p)+p.a>600)this.park=null
  const dx=distance(this.anchor,p),seconds=(p.time-this.anchor.time)/1000
  if(dx>=Math.max(9,this.anchor.a+p.a)&&seconds>=3){
   if(dx/seconds>3.5){this.breakSegment();return 'jump'}
   this.meters+=dx;this.section+=dx;this.steps++
   this.anchor=p;this.trail.push(p)
  }
  if(this.park&&!this.earned&&this.section>=100&&this.steps>=3&&distance(p,this.start)>=35&&p.time-this.start.time>=25000){
   if(!this.confirmAt)this.confirmAt=p.time
   else if(p.time-this.confirmAt>=2500){this.earned=true;return 'bonus'}
  }else this.confirmAt=0
  return 'tracking'
 }
}
