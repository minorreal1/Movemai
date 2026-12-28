import {Survey,anchors,sites} from './field-session.mjs'
const s=new Survey()
let follow=true,autoFrame=true
import {readLang,useLang} from './match-language.mjs'
import {googlePlace} from './map-links.mjs'
import {project,unproject} from './map-layer.mjs'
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
let center=home,z=fit(),online=false,drag=null

function frame(){
 center=s.fix||home
 if(!autoFrame)return
 z=s.fix?18:fit()
 if(!s.target||!s.fix)return
 // Keep both markers visible on narrow screens. Never infer a path between them.
 const a=project(s.fix,z),b=project(s.target,z)
 center=unproject((a[0]+b[0])/2,(a[1]+b[1])/2,z)
 const ratio=Math.max(Math.abs(a[0]-b[0])/Math.max(1,map.clientWidth-118),Math.abs(a[1]-b[1])/Math.max(1,map.clientHeight-116))
 if(ratio>1)z=Math.max(14,z-Math.ceil(Math.log2(ratio)))
}
function recenter(){
 follow=autoFrame=true;frame();draw()
}
function draw(){
 const w=map.clientWidth,h=map.clientHeight,dpr=Math.min(devicePixelRatio||1,2)
 const [cx,cy]=project(center,z),n=2**z,left=Math.round(cx-w/2),top=Math.round(cy-h/2)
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

 const ring=(p,r,bg,edge)=>{
  ctx.beginPath();ctx.arc(...point(p),r,0,Math.PI*2)
  ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke()
 }
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 13px system-ui'
 for(const a of anchors){
  if(a===s.target)ring(a,17,'#ffdf7840','#ffd465')
  ring(a,11,s.checked.has(a)?'#8bfeb6':'#fff4db','#19162c')
  ctx.fillStyle='#181530';ctx.fillText((s.checked.has(a)?'✓':'')+a.n,...point(a))
 }
 if(s.fix){
  ring(s.fix,s.fix.a*2**z/(156543*Math.cos(s.fix.lat*Math.PI/180)),'#48bdff50','#68cdff')
  ring(s.fix,6,'#017fe4','#fff')
 }
}
function shift(dx,dy){
 follow=false
 const [x,y]=project(center,z)
 center=unproject(x+dx,y+dy,z)
 if(!online){center.lat=Math.min(16.4821,Math.max(16.4782,center.lat));center.lon=Math.min(102.8323,Math.max(102.8286,center.lon))}
 draw()
}
function zoom(d){autoFrame=false;z=Math.min(19,Math.max(online?12:fit(),z+d));draw()}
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

 txt('title',title);txt('details',copy);txt('agree',label);txt('cancel',t('ยกเลิก','Cancel'))
 $('cancel').hidden=!action
 $('agree').onclick=()=>{$('dialog').close();action?.()}
 $('dialog').showModal();if(action)$('cancel').focus()
}
$('cancel').onclick=()=>$('dialog').close()

let watch=null,epoch=0,timer,accuracy=null
const states={
 off:['GPS ปิดอยู่ · แผนที่ในเครื่อง','GPS off · Local map'],
 waiting:['กำลังหาตำแหน่ง…','Waiting for a fix…'],
 paused:['หยุด GPS เมื่อซ่อนหน้าแล้ว','GPS stopped when you left the page.'],
 weak:['สัญญาณยังไม่ชัด หยุดรอในที่โล่งที่ปลอดภัย','Weak signal. Wait in a safe open area.'],
 jump:['ตำแหน่งกระโดด รอตำแหน่งใหม่','Position jumped. Waiting for a stable fix.'],
 edge:['วง GPS ทับแนวเขต หยุดรอในจุดปลอดภัยด้านในโรงเรียน','GPS uncertainty overlaps the boundary. Wait safely inside campus.'],
 outside:['อยู่นอกเขตโรงเรียน จึงซ่อนตำแหน่ง','Outside the mapped campus. Position hidden.'],
 denied:['ไม่ได้รับสิทธิ์ เปิดตำแหน่งในการตั้งค่าเว็บ หรือฝึกบนจอ','Permission denied. Enable location in site settings or use screen practice.'],
 stale:['ข้อมูลไม่อัปเดต ลองหยุดแล้วเปิดใหม่','Fix expired. Try restarting GPS.'],
 unavailable:['อ่านตำแหน่งไม่ได้ ตรวจสิทธิ์เบราว์เซอร์และการตั้งค่า GPS','GPS unavailable. Check browser permissions and precise location settings.']
}
const safety=()=>t('ตรวจจุดกับครูก่อนใช้ ไม่เดินตามเส้นจำลอง หยุดเดินก่อนดูจอ ไม่มีรางวัล ไม่มีเส้นทางหรือเวลาเดินที่โรงเรียนรับรอง','Check each spot with staff. Stop before looking at the screen. No coins, approved routes or validated walking times.')
function paint(){
 const {fix,range,near,arrived,target,quality,checked,ready,samples,since}=s
 const live=watch!==null,name=a=>a.n+' · '+a[en?'en':'th'],m=t(' ม.',' m')
 txt('count',t('เจ้าของทดสอบ · ตรวจแล้ว ','Owner test · Checked ')+checked.size+'/'+anchors.length+' · 0 M')
 const distinct=checked.size>=2
 txt('guide',arrived?t('3 / 3 · ถึงแล้ว ยืนพักก่อนสุ่มต่อ','3 / 3 · Rest, then draw another stop'):
  target?t('2 / 3 · ตามทางที่ครูตรวจแล้วเท่านั้น หยุดก่อนยืนยัน','2 / 3 · Use only a staff-checked path. Stop to confirm.'):
  distinct?t('1 / 3 · พร้อมเริ่มที่จุดใกล้สุด','1 / 3 · Start with the nearest checked spot'):
  checked.size?t('1 / 3 · ตรวจอีกจุดกับครูเพื่อปลดล็อกการสุ่ม','1 / 3 · Survey a second spot with staff to enable random stops'):
  t('1 / 3 · หยุดที่ทางเท้ากับครู ตรวจ 2 จุดในแท็บเดียวกัน','1 / 3 · With staff, check two footpaths in this tab. Stop first.'))
 txt('place',target?(arrived?t('ถึงแล้ว · ','Arrived · '):t('เป้าทดสอบ · ','Test stop · '))+name(target):t('สำรวจทางเท้า','Footpath survey'))
 txt('signal',(fix?(target?t('ยืนยันแล้ว ','Confirmed ')+s.completed:t('ใกล้สุด ','Nearest ')+name(near)):t(...states[quality]))+(live&&Number.isFinite(accuracy)?' · GPS ±'+Math.ceil(accuracy)+m:''))
 const held=since===null?0:Math.max(0,Math.floor((fix.time-since)/1000))
 const dwell=since===null||ready?'':' · '+Math.min(samples,3)+'/3 GPS · '+Math.min(held,6)+'/6 '+t('วิ','s')
 txt('detail',fix?(t('ระยะตรง ','Air distance ')+Math.ceil(range)+m+dwell+' · '+(arrived?t('ยืนยันแล้ว','Confirmed'):ready?t('ตำแหน่งนิ่งพร้อมยืนยัน','Ready to confirm'):t('หยุดนิ่งในวง 18 ม. รวมความคลาดเคลื่อน GPS ไม่เกิน ±10 ม. ต้องได้ 3 ครั้งใน 6 วินาทีขึ้นไป','Stand still inside 18 m including uncertainty, accuracy ≤10 m, 3 fixes over at least 6 s.'))):t('ขอสิทธิ์เมื่อกดเปิด ใช้พิกัดในหน้านี้เท่านั้น ไม่บันทึกหรืออัปโหลด หยุดเมื่อสลับแอป','Location starts on request, stays on this page and stops when hidden. No location log or upload.'))
 $('lock').hidden=!fix
 $('lock').value=since===null?0:100*Math.min(1,(fix.time-since)/6000,samples/3)
 $('lock').ariaLabel=t('ความนิ่งของตำแหน่ง','Position stability')
 $('gpsStart').hidden=live;$('stop').hidden=!live
 txt('gpsStart',t('เปิด GPS ทดสอบ','Start GPS test'));txt('stop',t('หยุด GPS','Stop GPS'))
 $('mark').hidden=!live||!!target||checked.has(near)
 $('mark').disabled=!ready
 txt('mark',t('ตรวจจุดที่ยืนอยู่','Check this spot'))
 $('begin').hidden=!live||!checked.size
 $('begin').disabled=!fix&&!target
 txt('begin',target?t('กลับไปสำรวจ','Survey more'):t('เริ่มที่จุดใกล้สุด','Nearest first'))
 $('arrive').hidden=!live||!target||arrived;$('arrive').disabled=!ready
 txt('arrive',t('ยืนยันว่าถึงแล้ว','Confirm arrival'))
 $('another').hidden=!live||!arrived;$('another').disabled=!s.choices().length
 txt('another',t('สุ่มจุดถัดไป','Random next'))
 $('unsafe').hidden=!target
 txt('unsafe',t('จุดนี้ใช้ไม่ได้ · ถอนจุด','Unsafe or inaccessible · Remove stop'))
 $('handoff').hidden=!target||arrived||!fix
 if(!$('handoff').hidden)$('handoff').href=googlePlace(target,'walk')
 else $('handoff').removeAttribute('href')
 txt('handoff',t('ตรวจทางเดินด้วย Google Maps ↗','Check walk in Google Maps ↗'))
 txt('warning',arrived&&!s.choices().length?t('ต้องมีจุดตรวจแล้วอีกจุดที่ห่างออกไป กลับไปสำรวจเพื่อเพิ่มจุด','Check another distinct spot in survey mode to continue.'):safety()+(target?t(' เปิด Maps จะส่งเฉพาะจุดหมาย',' Maps receives only the destination.'):''))
 txt('legend',t('ส้ม = เขตโรงเรียน · ฟ้า = คุณ · ตัวเลข = จุดรอตรวจ · ✓ = ตรวจในรอบนี้ รีโหลดแล้วล้าง','Orange border = campus · Blue dot = you · Numbers need review · ✓ checked until reload.'))
 if(follow)frame()
 draw()
}
function labels(){
 useLang(en?'en':'th')
 $('home').href='/?lang='+(en?'en':'th');$('practice').href='/relay/quest.html?lang='+(en?'en':'th')
 txt('lang',t('EN','ไทย'))
 for(const [id,th,eng] of [['plus','ขยาย','Zoom in'],['minus','ย่อ','Zoom out'],['follow','กลับมาตรงฉัน','Recenter'],['map','แผนที่โรงเรียน ใช้ลูกศรเลื่อน','Pan campus with arrows'],['info','วิธีสำรวจ','Survey instructions']])$(id).ariaLabel=t(th,eng)
 txt('listTitle',t('จุดสำรวจและสถานที่รอตรวจ','Survey references & pending places')+' · '+sites.length)
 txt('practice',t('ฝึกเส้นทางบนจอโดยไม่ใช้ GPS →','Screen practice without GPS →'))
 $('places').replaceChildren(...anchors.map(a=>{
  const li=document.createElement('li')
  li.textContent=a[en?'en':'th']+(s.checked.has(a)?' ✓':'')
  if(s.checked.has(a)){
   const remove=document.createElement('button')
   remove.textContent=t('ถอนจุด','Remove')
   remove.ariaLabel=remove.textContent+' '+a[en?'en':'th']
   remove.onclick=()=>withdraw(a)
   li.append(remove)
  }
  return li
 }))
 txt('unmapped',t('ยังไม่ปักหมุด · ','Unpinned · ')+sites.filter(a=>!a.node).map(a=>a[en?'en':'th']).join(', '))
 paint()
}
function stop(reason){
 ++epoch
 if(watch!==null)navigator.geolocation.clearWatch(watch)
 watch=null;accuracy=null;clearInterval(timer);release()
 s.clear(reason);recenter();paint()
 if($('dialog').open)$('dialog').close()
}
function start(){
 if(!window.isSecureContext||!navigator.geolocation)return stop('unavailable')
 const token=++epoch
 s.clear('waiting')
 function found(pos){
  if(token!==epoch||document.hidden)return
  const first=!s.fix
  accuracy=pos.coords.accuracy;s.update(pos)
  if(!s.fix||first&&follow){follow=true;autoFrame=true}
  paint()
 }
 try{
  watch=navigator.geolocation.watchPosition(found,e=>{
   if(token===epoch)stop(e.code===1?'denied':e.code===3?'stale':'unavailable')
  },{maximumAge:0,enableHighAccuracy:true,timeout:20000})
  let pending=false,last=Date.now()
  timer=setInterval(()=>{
   if(token!==epoch||document.hidden)return
   if(s.fix&&!s.fresh(Date.now())){accuracy=null;recenter();paint()}
   // Some devices only emit watch updates when moving.
   if(!pending&&Date.now()-last>=3500&&(!s.fix||Date.now()-s.fix.time>=3000)){
    last=Date.now();pending=true
    navigator.geolocation.getCurrentPosition(p=>{pending=false;found(p)},e=>{
     pending=false
     if(token===epoch&&e.code===1)stop('denied')
    },{maximumAge:0,enableHighAccuracy:true,timeout:6000})
   }
  },1000)
  paint()
 }catch{stop('unavailable')}
}
$('info').onclick=()=>modal('Move Quest',t('1. เฉพาะเจ้าของ ให้ครูตรวจทางเท้าหน้างาน\n2. หยุดในจุดที่ได้รับอนุญาต เปิด GPS และตรวจอย่างน้อยสองจุด\n3. เริ่มจากจุดใกล้สุด ยืนยันเมื่อถึงก่อนสุ่มต่อ\n4. หยุด GPS เมื่อจบ ปิดหน้าเพื่อล้างจุดที่ตรวจ','1. Check the footway with school staff.\n2. Stop at permitted spots and check at least two by GPS.\n3. Start at the nearest. Confirm arrival before a random next stop.\n4. Stop GPS, then close this page to clear the checklist.'),t('ปิด','Close'))
$('gpsStart').onclick=()=>modal(t('เปิด GPS ตอนนี้ไหม','Start GPS?'),safety()+t(' ตำแหน่งอยู่ในหน้านี้เท่านั้น หยุดได้ทุกเมื่อ',' Precise location stays here. Stop any time.'),t('ขอตำแหน่ง','Request location'),start)
$('mark').onclick=()=>{
 const a=s.near
 if(!a||!s.ready)return
 modal(a[en?'en':'th'],t('ยืนยันเฉพาะเมื่อคุณและครูตรวจหน้างานแล้วว่าตรงกับสถานที่ เป็นทางเท้าที่เข้าถึงได้ หยุดยืนได้อย่างปลอดภัย และได้รับอนุญาต','Only confirm if you and staff verified the landmark, pedestrian access, permission and safe stopping space here in person.'),t('ตรวจร่วมกับครูแล้ว','Checked with staff'),()=>{s.verify(a);labels()})
}
$('begin').onclick=()=>{if(s.target)s.survey();else s.start();recenter();paint()}
function withdraw(a){
 if(!a||!s.checked.has(a))return
 modal(a[en?'en':'th'],t('หยุดเดินและกลับไปจุดปลอดภัยกับครู ถอนจุดนี้ออกจากรายชื่อที่ใช้สุ่มในรอบนี้ได้ทันที','Stop and return to safety with staff. Remove this spot from this session’s checked list.'),t('ถอนจุดนี้','Remove stop'),()=>{
  s.withdraw(a);recenter();labels()
 })
}
$('unsafe').onclick=()=>withdraw(s.target)
$('arrive').onclick=()=>{s.confirm();paint()}
$('another').onclick=()=>{s.next();recenter();paint()}
$('stop').onclick=()=>stop('off')
$('lang').onclick=()=>{en=!en;labels()}
addEventListener('pagehide',()=>stop('paused'))
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('paused')})
recenter();labels()
