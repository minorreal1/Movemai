import {paths,labels} from './demo-paths.mjs'
import {distance,project,unproject} from './quest-walk.mjs'
export function route(index,reverse=false){
 const [a,b,coords]=paths[index]
 const points=coords.map(([lon,lat])=>({lon,lat}))
 if(reverse)points.reverse()
 let meters=0
 points.forEach((p,i)=>{if(i)meters+=distance(points[i-1],p);p.at=meters})
 return {index,points,meters,origin:reverse?b:a,destination:reverse?a:b,start:labels[reverse?b:a],end:labels[reverse?a:b]}
}
export function frameRoute(trip,width,height){
 // Keep both flags below the top controls and above the attribution.
 const projected=trip.points.map(p=>project(p,19))
 const bounds=i=>{
  const values=projected.map(p=>p[i])
  return [Math.min(...values),Math.max(...values)]
 }
 const [l,r]=bounds(0),[t,b]=bounds(1)
 let zoom=19
 while(zoom>15&&((r-l)*2**(zoom-19)>width-60||(b-t)*2**(zoom-19)>height-140))zoom--
 return {zoom,center:unproject((l+r)/2,(t+b)/2-32*2**(19-zoom),19)}
}
// Begin anywhere on the screened graph. Each next leg starts where the
// previous simulation finished. No arbitrary coordinates or straight-line hops.
export function randomRoute(previous){
 if(!previous)return route(Math.floor(Math.random()*paths.length),Math.random()<.5)
 const choices=[]
 paths.forEach(([a,b],i)=>{
  if(i!==previous.index&&(a===previous.destination||b===previous.destination))choices.push(i)
 })
 // A future path revision might introduce a dead end. Walk back along the
 // known path in that case, never jump to an unrelated part of the map.
 const index=choices.length?choices[Math.floor(Math.random()*choices.length)]:previous.index
 return route(index,paths[index][1]===previous.destination)
}
export function progress(route,fraction){
 const at=Math.max(0,Math.min(fraction,1))*route.meters
 const i=route.points.findIndex((p,i)=>i>0&&p.at>=at)
 const a=route.points[i-1],b=route.points[i],f=(at-a.at)/(b.at-a.at)
 const left=route.meters-at
 return {i,left,seconds:Math.ceil(left/1.2),marker:{lon:a.lon+(b.lon-a.lon)*f,lat:a.lat+(b.lat-a.lat)*f}}
}
export function trace(ctx,point,route,fraction){
 const {i,marker}=progress(route,fraction)
 const path=route.points.map(point),dot=point(marker)
 function stroke(pts,color,w){
  ctx.beginPath();ctx.moveTo(...pts[0])
  for(const p of pts.slice(1))ctx.lineTo(...p)
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
 }
 stroke(path,'#11273e',10);stroke(path,'#89efff',6)
 stroke([...path.slice(0,i),dot],'#75ef88',6)
 // Hollow start circle and a chequered finish flag. Both remain visible
 // under the moving marker. No selectable quiz pins.
 const [sx,sy]=path[0],[fx,fy]=path.at(-1)
 ctx.beginPath();ctx.arc(sx,sy,11,0,Math.PI*2);ctx.lineWidth=5;ctx.strokeStyle='#142237';ctx.stroke()
 ctx.lineWidth=3;ctx.strokeStyle='#bcfc9c';ctx.stroke()
 stroke([[fx,fy],[fx,fy-31]],'#142237',5)
 stroke([[fx,fy],[fx,fy-31]],'#fff5d9',2)
 ctx.fillStyle='#142237';ctx.fillRect(fx,fy-32,24,17)
 ctx.fillStyle='#ffb587'
 for(let x=0;x<4;x++)for(let y=0;y<3;y++)if((x+y)%2===0)ctx.fillRect(fx+2+x*5,fy-31+y*5,5,5)
 ctx.beginPath();ctx.arc(...dot,7,0,Math.PI*2);ctx.fillStyle='#0072ef';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke()
}
