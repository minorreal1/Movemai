// Fictional pixel coordinates only. No real positions or rewards.
export const points=[[18,86],[48,86],[48,58],[48,30],[78,30],[108,30],[138,30],[138,58],[108,58],[78,58],[108,86],[138,86]]
export const edges=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,2],[5,8],[8,10],[10,11],[11,7]]
export const stops=[2,4,6,9,11]
export function route(start,end){
 const paths=new Map([[start,[start]]])
 for(const [here,path] of paths){
  if(here===end)return path
  for(const edge of edges){
   if(!edge.includes(here))continue
   const next=edge.find(x=>x!==here)
   if(!paths.has(next))paths.set(next,[...path,next])
  }
 }
 return []
}
export function direction(a,b){
 const [x,y]=points[a],[p,q]=points[b]
 return p<x?0:q<y?1:q>y?2:3
}
export function session(random=Math.random){
 let path=[0],status='idle'
 const read=()=>({status,path:[...path]})
 function start(){
  if(status!=='idle'&&status!=='arrived')return false
  const choices=stops.filter(s=>s!==path[0]).map(s=>route(path[0],s)).filter(p=>p.length>1)
  if(!choices.length)return false
  path=status==='idle'?choices.sort((a,b)=>a.length-b.length)[0]:choices[Math.floor(random()*choices.length)]
  status='playing'
  return true
 }
 function step(i){
  if(status!=='playing'||direction(path[0],path[1])!==i)return false
  path.shift()
  if(path.length===1)status='arrived'
  return true
 }
 return {read,start,step}
}
