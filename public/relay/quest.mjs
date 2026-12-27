import {readLang,useLang} from './match-language.mjs'
import {googlePlace} from './map-links.mjs'
import {randomRoute,progress,trace,frameRoute} from './route-demo.mjs'
import {project,unproject,osmLayer} from './map-layer.mjs'
import {features} from './campus.mjs'
const $=id=>document.getElementById(id)
function txt(id,s){if($(id).textContent!==s)$(id).textContent=s}
let en=readLang()==='en'
useLang(en?'en':'th')
const t=(th,eng)=>en?eng:th
const map=$('map'),tiles=$('tiles'),canvas=$('trail'),ctx=canvas.getContext('2d')

const zone=features.find(([k])=>k==='zone')[2]
const midpoint=pts=>{
 const [x,y]=[0,1].map(i=>pts.map(p=>p[i]))
 const mid=a=>(Math.min(...a)+Math.max(...a))/2
 return {lon:mid(x),lat:mid(y)}
}
const home=midpoint(zone)
const fit=()=>Math.max(15,Math.min(18,Math.floor(Math.log2(Math.min(map.clientWidth,map.clientHeight)/.00335))))
let center=home,z=fit(),online=false,mapFailed=false,drag=null
function offline(){
 if(!online)return
 online=false;mapFailed=true;recenter();render()
}
const layer=osmLayer(tiles,offline)
window.addEventListener('offline',offline)
window.addEventListener('pagehide',()=>{online=false;mapFailed=false;layer.clear()})
window.addEventListener('pageshow',e=>{if(e.persisted){recenter();render()}})
let trip=randomRoute(),fraction=0,loop=null
const timeLabel=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
function updateTrip(){
 const {left,seconds}=progress(trip,fraction)
 $('travel').value=Math.floor(fraction*1000)
 $('next').hidden=fraction!==1
 txt('heading',fraction===1?t('จบเส้นทางจำลอง','SIMULATION FINISHED'):t('จุดหมายสุ่ม','RANDOM DESTINATION'))
 txt('estimate',Math.ceil(left)+' / '+Math.ceil(trip.meters)+t(' ม. ที่เหลือ',' m left')+' · ETA '+timeLabel(seconds))
 txt('play',loop!==null?t('พัก','Pause'):fraction===1?t('เล่นซ้ำ','Replay'):t('ดูเส้นทาง ×10','Play route ×10'))
}
function pauseDemo(){clearInterval(loop);loop=null;updateTrip()}
$('play').onclick=()=>{
 if(loop!==null)return pauseDemo()
 if(fraction===1)fraction=0
 let prior=performance.now()
 loop=setInterval(()=>{
  const now=performance.now()
  fraction=Math.min(1,fraction+Math.min(now-prior,300)*.012/trip.meters)
  prior=now
  if(fraction===1)pauseDemo()
  else updateTrip()
  draw()
 },100)
 updateTrip();draw()
}
$('next').onclick=()=>{
 if(fraction!==1)return
 trip=randomRoute(trip);fraction=0;recenter();render()
 $('play').focus({preventScroll:true})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseDemo()})
window.addEventListener('pagehide',pauseDemo)
function recenter(){
 const frame=frameRoute(trip,map.clientWidth,map.clientHeight)
 center=frame.center;z=frame.zoom
 draw()
}
function draw(){
 const w=map.clientWidth,h=map.clientHeight,dpr=Math.min(devicePixelRatio||1,2)
 const [cx,cy]=project(center,z),n=2**z,left=Math.round(cx-w/2),top=Math.round(cy-h/2)
 layer.draw({left,top,w,h,z},online)
 $('failed').hidden=!mapFailed
 $('credit').hidden=false
 $('minus').disabled=z<=(online?12:fit());$('plus').disabled=z>=19
 canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr)
 const point=p=>{const [x,y]=project(p,z),width=256*n;return [x-left-Math.round((x-cx)/width)*width,y-top]}

 const fallback=!online
 const colors={road:'#9097b4',foot:'#ffeeae',pitch:'#478775',water:'#276084',building:'#525f86',zone:'#ff9b55'}
 if(fallback){ctx.fillStyle='#172d3b';ctx.fillRect(0,0,w,h)}
 ctx.lineCap='round';ctx.lineJoin='round'
 for(const [k,id,pts] of features){
  if(k!=='zone'&&!fallback)continue
  ctx.beginPath()
  for(const [lon,lat] of pts)ctx.lineTo(...point({lon,lat}))
  ctx.strokeStyle=colors[k];ctx.fillStyle=colors[k]
  ctx.lineWidth=k==='zone'?3:k==='road'?Math.max(2,6*2**(z-17)):1.25
  if(k==='zone'){ctx.fillStyle='#ff922616';ctx.fill()}
  else if(!['road','foot'].includes(k)){ctx.fill();ctx.strokeStyle='#bad4dc7a'}
  ctx.stroke()
 }
 trace(ctx,point,trip,fraction)
}
function shift(dx,dy){
 const [x,y]=project(center,z)
 center=unproject(x+dx,y+dy,z)
 if(!online){center.lat=Math.min(16.4821,Math.max(16.4782,center.lat));center.lon=Math.min(102.8323,Math.max(102.8286,center.lon))}
 draw()
}
function zoom(d){z=Math.min(19,Math.max(online?12:fit(),z+d));draw()}
$('plus').onclick=()=>zoom(1);$('minus').onclick=()=>zoom(-1)
$('follow').onclick=recenter
map.onkeydown=e=>{
 const delta={ArrowLeft:[-90,0],ArrowRight:[90,0],ArrowUp:[0,-90],ArrowDown:[0,90]}[e.key]
 if(delta)shift(...delta)
 else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?-1:1)
 else return
 e.preventDefault()
}
map.onpointerdown=e=>{if(e.isPrimary&&e.button===0){map.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}}
map.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 tiles.style.transform=canvas.style.transform='translate('+(e.clientX-drag[0])+'px,'+(e.clientY-drag[1])+'px)'
}
function release(){drag=null;tiles.style.transform=canvas.style.transform=''}
map.onpointerup=e=>{
 if(!drag||!e.isPrimary)return
 const dx=drag[0]-e.clientX,dy=drag[1]-e.clientY
 release();if(Math.hypot(dx,dy)>3)shift(dx,dy)
}
map.onpointercancel=map.onlostpointercapture=release
let oldWidth=map.clientWidth,oldHeight=map.clientHeight
new ResizeObserver(()=>{
 if(oldWidth!==map.clientWidth||oldHeight!==map.clientHeight){
  oldWidth=map.clientWidth;oldHeight=map.clientHeight;recenter()
 }else draw()
}).observe(map)
function modal(title,copy,label,action){
 if(loop!==null)pauseDemo()
 txt('title',title);txt('details',copy);txt('agree',label);txt('cancel',t('ยกเลิก','Cancel'))
 $('cancel').hidden=!action
 $('agree').onclick=()=>{$('dialog').close();action?.()}
 $('dialog').showModal()
}
$('cancel').onclick=()=>$('dialog').close()

$('online').onclick=()=>{
 if(online){online=false;recenter();render();return}
 modal('OpenStreetMap',t('แผนที่โรงเรียนเปิดจากข้อมูลในเครื่องได้ การเปิดแผนที่ออนไลน์จะส่งคำขอรูปแผนที่ไปยัง OpenStreetMap ซึ่งจะเห็น IP และบริเวณที่เปิดดู ไม่มีการขอตำแหน่งของคุณ','The local school map works without requests. Online tiles reveal your IP and map area to OpenStreetMap. We do not request your location.'),t('เปิดออนไลน์','Go online'),enableMap)
}
function enableMap(){
 online=true;mapFailed=false
 if(navigator.onLine===false)return offline()
 render()
}
$('failed').onclick=enableMap
$('info').onclick=()=>modal('Move Quest',t(
 'เส้นสีส้มคือขอบเขตโรงเรียนจาก OpenStreetMap วงสีเขียวคือจุดเริ่มจำลอง ธงคือจุดหมายสุ่มใกล้สถานที่ เส้นทางถัดไปจะเริ่มจากธงเดิมหลังดูจบรอบ ครูยังไม่ได้ตรวจเส้นทาง ห้ามใช้เดินจริง',
 'The orange line marks the school boundary in OpenStreetMap. Follow the on-screen marker from the green circle to a random flag near a landmark. The next simulation starts at that flag. Routes await staff review. Do not walk these routes.'
),t('ปิด','Close'))
$('lang').onclick=()=>{en=!en;useLang(en?'en':'th');render()}
function render(){
 document.documentElement.lang=en?'en':'th';$('home').href='/?lang='+document.documentElement.lang
 txt('lang',t('EN','ไทย'))
 $('lang').setAttribute('aria-label',t('เปลี่ยนเป็นภาษาอังกฤษ','Switch to Thai'))
 $('online').setAttribute('aria-pressed',String(online))
 $('google').href=googlePlace(home,'map')
 txt('google',t('พื้นที่โรงเรียน · Google Maps ↗','Campus · Google Maps ↗'))
 txt('online',online?t('ใช้แผนที่ในเครื่อง','Local map'):t('เปิดแผนที่ออนไลน์','Online map'))
 txt('failed',t('แผนที่ในเครื่อง · ลองออนไลน์อีกครั้ง','Local map · Retry online'))
 for(const [id,label] of Object.entries({plus:t('ขยาย','Zoom in'),minus:t('ย่อ','Zoom out'),follow:t('ดูเส้นทางทั้งหมด','Fit route'),info:t('เกี่ยวกับแผนที่','About this map'),map:t('เลื่อนแผนที่ด้วยปุ่มลูกศร ใช้บวกและลบเพื่อซูม','Pan with arrow keys, zoom with plus and minus')}))$(id).setAttribute('aria-label',label)
 txt('key',t('ขอบเขตโรงเรียนจาก OpenStreetMap','School boundary from OpenStreetMap'))
 txt('gps',t('ฝึกแผนที่บนจอ · ปิด GPS','Map practice · GPS off'))
 txt('quality','Preview')
 txt('goal',trip.end[en?1:0])
 txt('start',t('เริ่มใกล้','From near')+' '+trip.start[en?1:0])
 $('travel').setAttribute('aria-label',t('ความคืบหน้าจำลอง','Simulated route progress'))
 txt('next',t('สุ่มจุดถัดไป','Next random goal'))
 txt('warning',t('เส้นทางยังไม่ผ่านการตรวจ ห้ามใช้เดินจริง ฝึกบนจอเท่านั้น ไม่มีเหรียญ · คิดเวลาที่ 1.2 ม./วินาที','Screen simulation only. Routes are unverified. Do not follow in person. No coins. ETA assumes 1.2 m/s.'))
 updateTrip();draw()
}
recenter()
render()
