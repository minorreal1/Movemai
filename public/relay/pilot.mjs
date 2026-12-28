// Session-only owner survey. Map provenance is NOT staff approval.
import {Survey,sites as inventory,nearest} from './field-session.mjs'
import {distance} from './quest-walk.mjs'
import {nodes,edges,places} from './survey-data.mjs'
import {Footways} from './walk-network.mjs'
export const sites=inventory.map(p=>{
 const spot=places.find(x=>x.way===p.way)
 if(!spot)return p
 const {lat,lon}=nodes.find(n=>n.id===spot.node)
 return {...p,node:spot.node,lat,lon}
})
export const anchors=sites.filter(p=>p.node)
export const graph=new Footways(nodes,edges,anchors)
export const sections=graph.sections()
const all=new Set(graph.edges.map(e=>e.key))
export class Trail extends Survey{
 approved=new Set()
 reviewing=false
 clear(reason){
  this.route=this.example=null
  this.options=[]
  return super.clear(reason)
 }
 locate(p){
  const hit=graph.snap(p)
  this.options=graph.from(hit,new Set([...this.approved].flatMap(l=>l.keys)),this.checked)
  if(!this.reviewing&&!this.target&&this.options.length){
   this.target=this.options[0].stop
   this.initial=this.options[0].length
   this.resetDwell()
  }
  this.route=this.options.find(r=>r.stop===this.target)??null
  this.example=this.target?null:graph.from(hit,all)[0]??null
  return this.target||nearest(p,anchors)
 }
 resetDwell(){this.ready=false;this.since=null;this.samples=0}
 canDwell(p){
  if(this.target)return !!this.route&&this.route.length+p.a<=18
  // When two nearby landmarks are plausible the owner must wait for a better fix.
  const [first,second]=anchors.map(a=>distance(p,a)).sort((a,b)=>a-b)
  return second-first>2*p.a
 }
 canReview(leg){return sections.includes(leg)&&this.checked.has(leg.start)&&this.checked.has(leg.stop)}
 approve(leg,now=Date.now()){
  if(!this.canReview(leg)||this.approved.has(leg)||!this.fresh(now))return false
  this.approved.add(leg)
  if(!this.reviewing&&!this.target)this.locate(this.fix)
  return true
 }
 remove(leg){
  if(!this.approved.delete(leg))return false
  this.survey();return true
 }
 withdraw(a){
  if(!this.checked.delete(a))return false
  for(const l of this.approved)if(l.start===a||l.stop===a)this.approved.delete(l)
  this.survey();return true
 }
 survey(){
  this.target=null;this.arrived=false;this.reviewing=true
  this.resetDwell()
  if(this.fix)this.near=this.locate(this.fix)
 }
 start(now=Date.now()){
  if(this.target||!this.fresh(now)||!this.approved.size)return false
  this.reviewing=false;this.near=this.locate(this.fix)
  return !!this.route
 }
 confirm(now=Date.now()){
  return !!this.route&&super.confirm(now)
 }
 choices(){
  if(!this.arrived||!this.route)return []
  return this.options.filter(r=>r.stop!==this.target&&distance(this.fix,r.stop)>18+this.fix.a)
 }
 next(now=Date.now(),random=Math.random){
  if(!this.arrived||!this.fresh(now))return false
  const pool=this.choices(),r=pool[Math.floor(random()*pool.length)]
  if(!r)return false
  this.arrived=false;this.resetDwell()
  this.route=r;this.target=this.near=r.stop;this.initial=r.length
  this.range=distance(this.fix,r.stop)
  return true
 }
}
