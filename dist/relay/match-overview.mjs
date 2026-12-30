// Draw only a geographic overview. Never use these incomplete ways for directions.
import {project} from './map-layer.mjs'
import {ways} from './match-context.mjs'
const layers={}
function pixels(path){
 const xy=[]
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
 for(let i=0;i<path.length;i+=2){
  const [x,y]=project({lon:102.8+path[i]/1e6,lat:16.4+path[i+1]/1e6},16)
  xy.push(x,y)
  left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)
 }
 return {xy,left,right,top,bottom}
}
export function overview(canvas,v,z,density=1){
 const ctx=canvas.getContext('2d')
 if(!ctx||!v.w||!v.h)return false
 const dpr=Math.max(1,Math.min(2,density)),scale=2**(z-16)
 const width=Math.round(v.w*dpr),height=Math.round(v.h*dpr)
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 ctx.setTransform(dpr,0,0,dpr,0,0)
 ctx.fillStyle='#f1e8d9';ctx.fillRect(0,0,v.w,v.h)
 ctx.lineCap='round';ctx.lineJoin='round'
 let visible=false
 function draw(key,fill,road=0){
  const paths=layers[key]??=ways[key].map(pixels)
  ctx.beginPath()
  for(const {xy,left,right,top,bottom} of paths){
   if(left*scale>v.cx+v.w+8||right*scale<v.cx-8||top*scale>v.cy+v.h+8||bottom*scale<v.cy-8)continue
   visible=true
   ctx.moveTo(xy[0]*scale-v.cx,xy[1]*scale-v.cy)
   for(let j=2;j<xy.length;j+=2)ctx.lineTo(xy[j]*scale-v.cx,xy[j+1]*scale-v.cy)
   if(!road){ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.beginPath()}
  }
  if(!road)return
  const w=road*(1+(z-12)*.42)
  ctx.lineWidth=w+1;ctx.strokeStyle='#cfbaaa';ctx.stroke()
  ctx.lineWidth=w;ctx.strokeStyle=fill;ctx.stroke()
 }
 draw('campus','#cce3d4');draw('park','#90d6a1');draw('water','#8bcbea');draw('sports','#e8ae88')
 draw('minor','#fffdf6',1.25);draw('main','#fffdf6',2.4);draw('arterial','#ffd26b',3.25)
 return visible
}

// Anchor area captions to known venue pins, never to an invented geographic point.
const captions={
 'kku-basket4':['สนามกีฬา มข.','KKU Sports'],
 'kk-paostadium':['สนามกีฬา อบจ.','Provincial Stadium'],
 'kaen-park':['บึงแก่นนคร','Kaen Nakhon'],
 'thung-sang':['บึงทุ่งสร้าง','Thung Sang'],
 'sithan':['บึงสีฐาน','Si Than'],
 'nong-waeng':['บึงหนองแวง','Nong Waeng']
}
export function areaLabels(canvas,v,groups,en){
 const c=canvas.getContext('2d')
 if(!c)return
 const placed=[]
 c.textAlign='center';c.textBaseline='middle';c.font='700 13px Thai,system-ui,sans-serif'
 c.lineWidth=4;c.strokeStyle='#fffcf2';c.fillStyle='#463552'
 for(const group of groups){
  const id=group.rows.find(r=>captions[r.id])?.id
  if(!id)continue
  const name=captions[id][en?1:0],w=c.measureText(name).width/2+5
  const x=Math.max(w+6,Math.min(v.w-w-6,group.x))
  // The pin tip marks the coordinate. Its badge rises 51px above the tip.
  for(const y of [group.y+17,group.y-66]){
   if(y<188||y>v.h-100||groups.some(p=>p!==group&&Math.abs(x-p.x)<w+24&&y>p.y-64&&y<p.y+13))continue
   if(placed.some(p=>Math.abs(x-p.x)<w+p.w&&Math.abs(y-p.y)<20))continue
   c.strokeText(name,x,y);c.fillText(name,x,y);placed.push({x,y,w});break
  }
 }
}
