// Both screens use the same Web Mercator pixels as their pins and trails.
export {project,unproject} from './quest-walk.mjs'
const tileSize=256
// Explicit, per-page opt-in. Normal browser caching only, no preload or background downloads.
export function osmLayer(host,onUnavailable){
 const visible=new Map()
 let previous=''
 function remove(key,im){
  im.onerror=im.onload=null
  clearTimeout(im.timer)
  im.remove()
  visible.delete(key)
 }
 function clear(){
  previous=''
  for(const [key,im] of visible)remove(key,im)
  host.hidden=true
 }
 function draw({left,top,w,h,z},enabled=false){
  if(!enabled||!Number.isInteger(z)||z<0||z>19||!(w>0&&h>0)||![left,top,w,h].every(Number.isFinite)){
   clear();return
  }
  const signature=[left,top,w,h,z].join('/')
  if(previous===signature)return
  previous=signature
  const keep=new Set(),n=2**z
  host.hidden=false
  for(let i=Math.floor(left/tileSize);i<Math.ceil((left+w)/tileSize);i++){
   for(let j=Math.max(0,Math.floor(top/tileSize));j<Math.min(n,Math.ceil((top+h)/tileSize));j++){
    const key=z+'/'+i+'/'+j
    keep.add(key)
    let im=visible.get(key)
    if(!im){
     im=host.ownerDocument.createElement('img')
     im.referrerPolicy='strict-origin-when-cross-origin'
     im.alt='';im.draggable=false
     visible.set(key,im)
     im.onerror=()=>{
      if(visible.get(key)!==im)return
      clear()
      onUnavailable()
     }
     im.timer=setTimeout(im.onerror,15000)
     im.onload=()=>clearTimeout(im.timer)
     im.src='https://tile.openstreetmap.org/'+z+'/'+((i%n+n)%n)+'/'+j+'.png'
     host.append(im)
    }
    im.style.left=i*tileSize-left+'px'
    im.style.top=j*tileSize-top+'px'
   }
  }
  for(const [key,im] of visible)if(!keep.has(key))remove(key,im)
 }
 return {draw,clear}
}
