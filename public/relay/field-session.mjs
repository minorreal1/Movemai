// © OpenStreetMap contributors, ODbL 1.0. School boundary way 825337767.
// Extract SHA-256 132684cbe693a18444850a276884055c830897e964493014ef110f5279a58b5e
// https://smd.satit.kku.ac.th/uploads/content/files/2025.pdf#page=4
// https://smd.satit.kku.ac.th/uploads/content/files/K%20372-2568%20คำสั่งรวม%20-Expo%20อัพเดต1.7.pdf#page=11
// School documents support names, never pedestrian access. All nodes initially inactive.
import {features} from './campus.mjs'
import {distance,sample} from './quest-walk.mjs'
export const sites=[
 [490343923,'ลานกิจกรรม','Activity space',8606823618,102.8296443,16.4812039],
 [490343925,'งานธุรการ','Administration',8606823625,102.8301869,16.4812168],
 [490343932,'อาคาร A2','A2 building',4825244317,102.8308927,16.4815105],
 [490343937,'ศาลาแดง','Red pavilion',4825245154,102.829689,16.4805581],
 [931574648,'อาคาร 7 ปี','7-year building',8606823589,102.8313617,16.4809276],
 [931574649,'อาคาร 30 ปี','30-year building',8606823603,102.8308885,16.4803338],
 [931574651,'อาคาร 35 ปี','35-year building',822478677,102.8319817,16.4816998],
 [68312931,'สนามฟุตบอล','Football field'],[68312937,'สนามตะกร้อ','Takraw court'],
 [143518273,'สนามบาส','Basketball court'],[490343921,'โรงยิม','Gymnasium'],
 [490343922,'โรงอาหารประถม','Primary cafeteria'],[490343926,'อาคารประถม ป.1–4','Primary building'],
 [490343931,'อาคาร A1','A1 building'],[490343938,'โรงอาหารมัธยม','Secondary cafeteria'],
 [927712311,'สนามเด็กเล่น','Playground'],[927712326,'ช็อปศิลป์','Art workshop']
].map(([way,th,en,node,lon,lat],i)=>({way,th,en,node,lon,lat,n:i+1}))
// Unpinned OSM POIs from the same extract. A statue or shelter is not a footway.
for(const [poi,th,en] of [[8636479100,'พระพุทธมอดินแดง','Phra Phuttha Modindang statue'],[9157591780,'ที่พักมีหลังคา (ยังไม่ทราบชื่อ)','Shelter (name unknown)']]){
 sites.push({poi,th,en,n:sites.length+1})
}
export const anchors=sites.filter(p=>p.node)
export const boundary=features.find(f=>f[0]==='zone')[2]
export function inside({lon,lat}){
 let ok=false
 for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
  const [x,y]=boundary[i],[a,b]=boundary[j]
  if((lat>y)!==(lat>b)&&lon<(a-x)*(lat-y)/(b-y)+x)ok=!ok
 }
 return ok
}
// Local tangent plane in metres. Require the entire reported accuracy circle
// to fit within the mapped boundary. It is a safety screen, not proof of access.
export function edgeDistance(p){
 const sx=111195*Math.cos(p.lat*Math.PI/180)
 let min=Infinity
 for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
  const [ax,ay]=boundary[j],[bx,by]=boundary[i]
  const x=(ax-p.lon)*sx,y=(ay-p.lat)*111195
  const dx=(bx-ax)*sx,dy=(by-ay)*111195
  const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)))
  min=Math.min(min,Math.hypot(x+t*dx,y+t*dy))
 }
 return min
}
export const nearest=(p,list)=>[...list].reduce((a,b)=>!a||distance(p,b)<distance(p,a)?b:a,null)
export class Survey {
 constructor(){this.checked=new Set();this.completed=0;this.target=null;this.arrived=false;this.clear('off')}
 resetDwell(){this.dwellOrigin=this.since=null;this.samples=0;this.ready=false}
 clear(reason){this.preview=this.fix=this.near=this.range=null;this.resetDwell();return this.quality=reason}
 locate(p){return this.target||nearest(p,anchors)}
 canDwell(){return true}
 update(position,now=Date.now()){
  const {latitude:lat,longitude:lon,accuracy:a0,speed}=position?.coords||{},time=position?.timestamp
  if(![lat,lon,a0,time].every(Number.isFinite)||a0<=0||time>now+1000||now-time>8000)return this.clear('weak')
  const marker={lat,lon,a:a0,time}
  if(!inside(marker))return this.clear('outside')
  const p=sample(position,now)
  if(!p||p.a>10||edgeDistance(p)<=p.a){
   this.clear(p&&p.a<=10?'edge':'weak')
   if(a0<=75&&(speed==null||Number.isFinite(speed)&&speed>=0&&speed<=3.5))this.preview=marker
   return this.quality
  }
  this.preview=null
  if(this.fix){
   const dt=(p.time-this.fix.time)/1000
   if(dt<=0)return this.quality
   if(dt>8)this.clear('stale')
   else if(distance(this.fix,p)>3.5*dt+this.fix.a+p.a)return this.clear('jump')
  }
  const a=this.locate(p),r=distance(p,a)
  const stopped=this.canDwell(p)&&(speed==null||Number.isFinite(speed)&&speed>=0&&speed<1)
  // Some browsers omit speed or report zero while walking. Compare with
  // the first fix, so small consecutive steps cannot accumulate into a visit.
  // Require overlapping uncertainty circles and under 6 m drift in a dwell.
  const origin=this.dwellOrigin
  const drift=origin?distance(origin,p):0
  if(!stopped||a!==this.near||r+p.a>18||drift>=6||(origin&&drift>origin.a+p.a))this.resetDwell()
  if(stopped&&r+p.a<=18){this.dwellOrigin??=p;this.since??=p.time;this.samples++}
  this.fix=p;this.near=a;this.range=r
  this.ready=this.samples>=3&&p.time-this.since>=6000
  return this.quality='ok'
 }
 fresh(now){
  if(!this.fix||now-this.fix.time>8000){this.clear('stale');return false}
  return true
 }
 verify(a,now=Date.now()){
  if(!this.fresh(now)||!this.ready||this.near!==a||this.target||this.checked.has(a))return false
  this.checked.add(a);return true
 }
 start(now=Date.now()){
  if(this.target||!this.fresh(now)||!this.checked.size)return false
  this.target=nearest(this.fix,this.checked);this.clear('waiting');return true
 }
 confirm(now=Date.now()){
  if(!this.target||this.arrived||!this.fresh(now)||!this.ready||this.near!==this.target)return false
  this.arrived=true;this.completed++;return true
 }
 choices(){
  return this.fix?[...this.checked].filter(a=>a!==this.target&&distance(a,this.fix)>18+this.fix.a):[]
 }
 next(now=Date.now(),random=Math.random){
  if(!this.arrived||!this.fresh(now))return false
  const pool=this.choices()
  if(!pool.length)return false
  this.target=pool[Math.floor(random()*pool.length)]
  this.arrived=false;this.clear('waiting');return true
 }
 withdraw(a){
  if(!this.checked.delete(a))return false
  if(this.target===a)this.survey()
  return true
 }
 survey(){this.target=null;this.arrived=false;this.clear('waiting')}
}
