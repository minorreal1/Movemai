// Static campus footway vertices only. No GPS data leaves the page.
import {distance} from './quest-walk.mjs'
const rad=Math.PI/180
export function azimuth(a,b){
 return (360+Math.atan2((b.lon-a.lon)*Math.cos(a.lat*rad),b.lat-a.lat)/rad)%360
}
export function maneuver(turn){
 if(Math.abs(turn)>=150)return 'uturn'
 if(Math.abs(turn)<35)return 'straight'
 return turn<0?'left':'right'
}
export function instruction(points){
 const path=points.filter((p,i)=>i===0||distance(p,points[i-1])>.35)
 if(path.length<2)return {heading:null,turn:0,metres:0}
 let metres=0,heading=azimuth(path[0],path[1])
 for(let i=1;i<path.length;i++){
  metres+=distance(path[i-1],path[i])
  if(!path[i+1])break
  const turn=(azimuth(path[i],path[i+1])-azimuth(path[i-1],path[i])+540)%360-180
  if(maneuver(turn)!=='straight')return {heading,turn,metres,corner:path[i]}
 }
 return {heading,turn:0,metres}
}
function projectOnSegment(f,a,b){
 const c=Math.cos(f.lat*rad),x=(b.lon-a.lon)*c,y=b.lat-a.lat
 const t=Math.min(1,Math.max(0,((f.lon-a.lon)*c*x+(f.lat-a.lat)*y)/(x*x+y*y)))
 return {lon:a.lon+(b.lon-a.lon)*t,lat:a.lat+(b.lat-a.lat)*t}
}
export class Footways{
 constructor(nodes,edges,stops){
  this.vertices=new Map(nodes.map(v=>[v.id,v]))
  this.stops=stops.filter(s=>this.vertices.has(s.node))
  this.edges=edges.map(e=>{
   const a=this.vertices.get(e.a),b=this.vertices.get(e.b)
   if(!a||!b||!(distance(a,b)>.01))throw Error('Invalid path geometry')
   return {a,b,way:e.way,length:distance(a,b),key:e.way+'/'+Math.min(e.a,e.b)+'/'+Math.max(e.a,e.b)}
  })
 }
 // Find the unique closest path first. Never snap across to a different approved path.
 snap(fix){
  if(!fix||!(fix.a>0&&fix.a<=10))return null
  const ranked=this.edges.map(edge=>{
   const point=projectOnSegment(fix,edge.a,edge.b)
   return {edge,point,gap:distance(fix,point)}
  }).sort((a,b)=>a.gap-b.gap)
  const hit=ranked[0]
  if(!hit||hit.gap>Math.min(6,fix.a+1))return null
  for(const candidate of ranked.slice(1)){
   if(candidate.gap>hit.gap+Math.min(fix.a,3))break
   const {a,b}=candidate.edge
   if(![hit.edge.a,hit.edge.b].some(v=>v===a||v===b)&&distance(candidate.point,hit.point)>4)return null
  }
  return hit
 }
 // Dijkstra from a temporary point on the matched OSM segment. The gap is never drawn.
 from(hit,allowed,targets=this.stops){
  if(!hit)return []
  // At a shared vertex an exact match can also start on the other incident leg.
  if(!allowed.has(hit.edge.key)){
   const joint=[hit.edge.a,hit.edge.b].find(v=>distance(v,hit.point)<.01)
   const edge=joint&&this.edges.find(e=>allowed.has(e.key)&&(e.a===joint||e.b===joint))
   if(!edge)return []
   hit={...hit,edge,point:joint}
  }
  const frontier=new Map(),closed=new Map()
  for(const v of [hit.edge.a,hit.edge.b]){
   const gap=distance(hit.point,v)
   frontier.set(v.id,{length:gap,points:gap<.01?[v]:[hit.point,v],keys:gap<.01?[]:[hit.edge.key]})
  }
  while(frontier.size){
   const [id,route]=[...frontier].sort((a,b)=>a[1].length-b[1].length)[0]
   frontier.delete(id);closed.set(id,route)
   for(const edge of this.edges){
    if(!allowed.has(edge.key))continue
    const next=edge.a.id===id?edge.b:edge.b.id===id?edge.a:null
    if(!next||closed.has(next.id))continue
    const length=route.length+edge.length
    if(length>=(frontier.get(next.id)?.length??Infinity))continue
    frontier.set(next.id,{length,points:route.points.concat(next),keys:route.keys.concat(edge.key)})
   }
  }
  return [...targets].filter(s=>closed.has(s.node)).map(stop=>({...closed.get(stop.node),stop,gap:hit.gap})).sort((a,b)=>a.length-b.length||a.stop.node-b.stop.node)
 }
 sections(){
  // Adjacent named stops form a reviewable leg. No skipping through another stop.
  const all=new Set(this.edges.map(e=>e.key)),out=[]
  for(const start of this.stops){
   const point=this.vertices.get(start.node),edge=this.edges.find(e=>e.a===point||e.b===point)
   if(!edge)continue
   for(const route of this.from({edge,point,gap:0},all)){
    if(start.node>=route.stop.node||route.points.slice(1,-1).some(v=>this.stops.some(s=>s.node===v.id)))continue
    out.push({...route,start})
   }
  }
  return out
 }
}
