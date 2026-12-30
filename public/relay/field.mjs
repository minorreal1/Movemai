import {extraSites} from './review-names.mjs'
import {Trail,anchors,sites,sections} from './pilot.mjs'
import {distance} from './quest-walk.mjs'
import {azimuth,instruction,maneuver} from './walk-network.mjs'
import {compass,coneAngle} from './north.mjs'
import {nodes as pathNodes} from './survey-data.mjs'
// OSM 822478634 joins ways 490343927 and 68312921, next to building 490343926.
// Survey reference only: not a stop, entrance or confirmation of clearance.
const junction=pathNodes.find(p=>p.id===822478634)
const s=new Trail()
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
function bounds(pts,max=19){
 const xy=pts.map(p=>project(p,max))
 const [x,y]=[0,1].map(k=>xy.map(pt=>pt[k]))
 const mid=a=>(Math.min(...a)+Math.max(...a))/2
 const span=a=>Math.max(...a)-Math.min(...a)
 const ratio=Math.max(1,span(x)/Math.max(1,map.clientWidth-(pts===area?84:118)),span(y)/Math.max(1,map.clientHeight-(pts===area?96:115)))
 // Keep the route left of the zoom stack, including its endpoint halos.
 const dz=Math.log2(ratio),rightPad=pts===area?20:17
 return {center:unproject(mid(x)+rightPad*2**dz,mid(y),max),z:Math.max(14,max-dz)}
}
const area=zone.map(([lon,lat])=>({lon,lat}))
const fit=()=>bounds(area,18).z
let center=bounds(area,18).center,z=fit(),online=false,drag=null,focused=false,inspect=null
// A survey reference can frame the map, never supply route geometry or guidance.
let step=0
function demoPath(){
 if(watch!==null||!inspect||s.target)return null
 const points=inspect.points.slice(step)
 return {points,stop:inspect.stop,length:points.slice(1).reduce((n,p,i)=>n+distance(points[i],p),0)}
}
function candidate(){return s.fix&&!s.target&&!inspect?(s.example?.stop||s.near):null}
function frame(){
 center=s.fix||s.preview||bounds(area,18).center
 if(!autoFrame)return
 z=s.fix?19:s.preview?17:fit()
 const path=s.route||demoPath()||inspect
 if(path&&!focused)({center,z}=bounds([...(s.fix||s.preview?[s.fix||s.preview]:[]),...path.points]))
 else if(!path&&!focused&&s.fix&&candidate())({center,z}=bounds([s.fix,candidate()]))
}
function recenter(){
 follow=autoFrame=true;focused=false;inspect=null;frame();draw()
}
let bearing=null,mode='off',rotation=null
function bearingLabel(){
 const messages={
  off:['',''],waiting:['วางมือถือราบ กำลังหาทิศ…','Hold the phone flat. Finding north…'],
  lost:['ยังอ่านทิศไม่ได้ วางมือถือราบ ระบบจะลองอีกครั้งเอง','Keep the phone flat. Waiting for heading…'],
  denied:['ไม่ได้รับสิทธิ์เข็มทิศ แผนที่หันเหนือขึ้นบน','Compass permission denied. North stays up.'],
  missing:['อุปกรณ์นี้ไม่มีเข็มทิศที่รองรับ เหนืออยู่ด้านบน','Compass unsupported. North is up.'],
  on:['กรวยฟ้า · ด้านบนจอชี้ประมาณ ','Blue cone · Screen top faces about ']
 }
 $('bearing').hidden=mode==='off'
 txt('bearing',t(...messages[mode])+(bearing===null?'':(Math.round(bearing)%360)+'° · '+t('ถือแนวราบ','keep flat')))
 $('cone').hidden=bearing===null||!s.fix
 rotation=coneAngle(rotation,bearing)
 if(rotation!==null)$('cone').style.transform='rotate('+rotation+'deg)'
}
const direction=compass(window,(status,angle)=>{bearing=angle;mode=status;bearingLabel()})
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

 const path=s.route||demoPath()||inspect
 if(path){
  const live=!!s.route,preview=!!demoPath()
  ctx.beginPath()
  for(const p of path.points)ctx.lineTo(...point(p))
  ctx.strokeStyle='#122443';ctx.lineWidth=live?12:9;ctx.stroke()
  ctx.setLineDash(live||preview?[]:[6,7])
  ctx.strokeStyle=live?'#5ccaff':'#ffce65';ctx.lineWidth=live||preview?8:5;ctx.stroke()
  ctx.setLineDash([])
  if((live||preview)&&!s.arrived)for(let i=1;i<path.points.length;i++){
   const [x,y]=point(path.points[i-1]),[x2,y2]=point(path.points[i])
   const length=Math.hypot(x2-x,y2-y)
   if(length<27)continue
   const count=Math.ceil(length/64)
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y2-y,x2-x))
   ctx.strokeStyle='#17152c';ctx.lineWidth=2.5;ctx.lineJoin='round'
   for(let k=0;k<count;k++){
    const dx=length*(k+.5)/count
    ctx.beginPath();ctx.moveTo(dx-3,-4);ctx.lineTo(dx+2,0);ctx.lineTo(dx-3,4);ctx.stroke()
   }
   ctx.restore()
  }
 }
 const ring=(p,r,bg,edge)=>{
  ctx.beginPath();ctx.arc(...point(p),r,0,Math.PI*2)
  ctx.fillStyle=bg;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=2;ctx.stroke()
 }
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 13px system-ui'
 if(junction&&!path&&!s.fix&&!s.preview){
  ring(junction,7,'#392b58','#c9abff')
  ctx.fillStyle='#fff';ctx.fillText('?',...point(junction))
 }
 const selected=a=>a===candidate()||a===s.target||a===path?.stop||(a===inspect?.start&&!demoPath())
 for(const a of [...anchors].sort((a,b)=>Number(selected(a))-Number(selected(b)))){
  const active=selected(a),[x,y]=point(a)
  if(active)ring(a,17,'#ffdf7840','#ffd465')
  const compact=!active&&(path||z<16.7)
  ring(a,compact?5:11,s.checked.has(a)?'#8bfeb6':active?'#ffdc73':'#fff4db','#19162c')
  if(compact)continue
  ctx.fillStyle='#181530';ctx.fillText(a.n,x,y)
  if(active&&y>48){
   ctx.font='bold 14px Thai,system-ui';ctx.lineWidth=4;ctx.strokeStyle='#172039'
   const label=a[en?'en':'th'],pad=Math.min(w*.33,(ctx.measureText(label)?.width||108)/2+6)
   const tx=Math.max(pad,Math.min(w-pad-49,x)),ty=y<92?y+30:y-31
   ctx.strokeText(label,tx,ty);ctx.fillStyle='#fff7d4';ctx.fillText(label,tx,ty)
  }
 }
 // Position the turn cue on the bearing change, never on a GPS-to-pin chord.
 const cue=nextTurn(s.route||demoPath())
 if(cue?.corner){
  const [x,y]=point(cue.corner)
  const overlaps=p=>{const [px,py]=point(p);return Math.hypot(x-px,y-py)<30}
  if(!overlaps(s.fix||path.points[0])&&!overlaps(path.stop)){
   ring(cue.corner,12,'#ff6753','#21172e')
   ctx.fillStyle='#21172e';ctx.font='bold 17px system-ui'
   ctx.fillText(turnIcons[maneuver(cue.turn)],x,y)
  }else ring(cue.corner,6,'#ff6753','#21172e')
 }
 if(demoPath()){
  ring(path.points[0],10,'#ff9651','#22142a')
  ring(path.points[0],4,'#fff6df','#22142a')
 }
 const unit=156543*Math.cos(center.lat*Math.PI/180)/2**z
 const length=[100,50,25,10,5].find(n=>n/unit<74)||5
 $('scale').style.width=Math.round(length/unit)+'px';txt('scale',metres(length))
 const marker=s.fix||s.preview
 $('cone').hidden=!s.fix||bearing===null
 if(marker){
  const [mx,my]=point(marker)
  $('cone').style.left=mx+'px';$('cone').style.top=my+'px'
  ring(marker,marker.a*2**z/(156543*Math.cos(marker.lat*Math.PI/180)),s.fix?'#48bdff50':'#ffd46535',s.fix?'#68cdff':'#ffd465')
  ring(marker,8,s.fix?'#017fe4':'#da7a00','#fff')
  const label=s.fix?t('คุณ','YOU'):t('โดยประมาณ','Approx.')
  const dx=mx>w*.6?-1:1
  ctx.font='bold 13px Thai,system-ui';ctx.lineWidth=4;ctx.strokeStyle='#10162f'
  ctx.fillStyle=s.fix?'#92e6ff':'#ffd58c'
  ctx.textAlign=dx>0?'left':'right'
  ctx.strokeText(label,mx+dx*15,my+14);ctx.fillText(label,mx+dx*15,my+14)
 }
}
function shift(dx,dy){
 follow=false
 const [x,y]=project(center,z)
 center=unproject(x+dx,y+dy,z)
 if(!online){center.lat=Math.min(16.4821,Math.max(16.4782,center.lat));center.lon=Math.min(102.8323,Math.max(102.8286,center.lon))}
 draw()
}
function zoom(d){autoFrame=false;follow=false;z=Math.min(19,Math.max(fit(),z+d));draw()}
$('plus').onclick=()=>zoom(1);$('minus').onclick=()=>zoom(-1)
$('follow').onclick=()=>{if(demoPath()){fitLeg();return}$('dashboard').scrollTop=0;follow=autoFrame=true;focused=true;inspect=null;paint()}
$('overview').onclick=()=>{
 // Overview must show the campus even with an active fix. Follow restores GPS.
 follow=false;autoFrame=false;focused=false;if(!demoPath())inspect=null
 center=bounds(area,18).center;z=fit();paint()
}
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
 $('cone').style.translate=(e.clientX-drag[0])+'px '+(e.clientY-drag[1])+'px'
 tiles.style.transform=canvas.style.transform='translate('+(e.clientX-drag[0])+'px,'+(e.clientY-drag[1])+'px)'
}
function release(){drag=null;$('cone').style.translate='';$('cone').hidden=!s.fix||bearing===null;tiles.style.transform=canvas.style.transform=''}
map.onpointerup=e=>{
 if(!drag||!e.isPrimary)return
 const dx=drag[0]-e.clientX,dy=drag[1]-e.clientY
 release();if(Math.hypot(dx,dy)>3)shift(dx,dy)
}
map.onpointercancel=map.onlostpointercapture=release
let oldWidth=map.clientWidth,oldHeight=map.clientHeight
new ResizeObserver(()=>{
 if(oldWidth!==map.clientWidth||oldHeight!==map.clientHeight){
  oldWidth=map.clientWidth;oldHeight=map.clientHeight;if(demoPath())fitLeg();else recenter()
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
 insecure:['ให้เปิดลิงก์ HTTPS โดยตรงใน Chrome หรือ Safari','Open the HTTPS link directly in Chrome or Safari.'],
 blocked:['หน้านี้ถูกจำกัดสิทธิ์ GPS เปิดลิงก์ใน Chrome หรือ Safari โดยตรง','Location blocked in this view. Open directly in Chrome or Safari.'],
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
const safety=()=>t('หยุดก่อนดูจอ ตรวจทุกช่วงกับครู ไม่มีเหรียญหรือการรับรองจากโรงเรียน','Stop to look. Check the path with staff. No rewards or school certification.')
const name=a=>a.n+' · '+a[en?'en':'th']
const metres=n=>Math.round(n)+t(' ม.',' m')
function cardinal(angle){
 const face=en?['N','NE','E','SE','S','SW','W','NW']:['เหนือ','ตะวันออกเฉียงเหนือ','ตะวันออก','ตะวันออกเฉียงใต้','ใต้','ตะวันตกเฉียงใต้','ตะวันตก','ตะวันตกเฉียงเหนือ']
 return face[Math.round(angle/45)%8]
}
function referenceText(point){
 const hint=s.example?metres(s.example.length)+t(' ตามแนว OSM',' on mapped footways')
  :metres(s.range)+t(' แนวตรง',' straight-line')
 // No bearing when the location uncertainty could include the reference.
 const bearing=distance(s.fix,point)>s.fix.a?cardinal(azimuth(s.fix,point)):null
 return hint+(bearing?t(' · หมุดอยู่ทาง',' · Pin to ')+bearing:'')+t(' · อ้างอิงเท่านั้น ห้ามเดินตาม',' · Reference only. Do not follow.')
}
function directions(path){
 const {heading,turn,metres:amount}=instruction(path.points)
 if(heading===null||path.length<4)return t('หยุดในจุดปลอดภัยเพื่อเช็ก GPS','Stop safely for the GPS check.')
 const action=maneuver(turn)==='uturn'?t(' แล้วกลับตัว',' then turn around'):turn?(turn<0?t(' แล้วเลี้ยวซ้าย',' then turn left'):t(' แล้วเลี้ยวขวา',' then turn right')):''
 return ['↑','↗','→','↘','↓','↙','←','↖'][Math.round(heading/45)%8]+t(' ไปทาง',' Head ')+cardinal(heading)+' '+metres(amount)+action
}
const turnIcons={left:'↰',right:'↱',uturn:'↶',straight:'↑',end:'◎'}
function nextTurn(path){
 return path&&!s.arrived&&path.length>=4?instruction(path.points):null
}
function renderTurn(path,demo){
 $('turnCard').hidden=!path
 $('demoActions').hidden=!demo
 if(!path)return
 const cue=nextTurn(path)
 const key=cue?.heading==null?'end':maneuver(cue.turn)
 const {heading,metres:amount}=cue||{}
 const labels={
  left:['เลี้ยวซ้าย','Turn left'],right:['เลี้ยวขวา','Turn right'],
  uturn:['กลับตัว','Turn around'],straight:['ตรงไป','Straight'],
  end:['หยุดตรวจตำแหน่ง','Stop to check position']
 }
 const [th,eng]=labels[key]
 $('turnIcon').setAttribute('data-corner',cue?.corner?'yes':'no')
 $('turnCard').setAttribute('data-mode',demo?'demo':'gps')
 txt('turnIcon',turnIcons[key])
 const action=t(th,eng)
 txt('turnTitle',key==='end'?(demo?t('จบตัวอย่าง','End of demo'):action):key==='straight'?action+' '+metres(amount):t('อีก ','In ')+metres(amount)+' · '+action)
 txt('turnHint',(demo?t('จำลอง','Demo'):t('เส้นทาง','Route'))+(key==='end'?'':t(' · ตอนนี้ไปทาง',' · Now head ')+cardinal(heading))+' · '+metres(path.length)+t(' ถึงจุดหมาย',' left'))
 txt('advance',key==='end'?t('เล่นซ้ำ','Replay'):t('จำลองช่วงถัดไป','Next demo step'))
 txt('exitDemo',t('ออกจากเดโม','Exit demo'))
}
function fitLeg(){
 $('dashboard').scrollTop=0
 focused=false;follow=autoFrame=true;paint()
 $('map').scrollIntoView?.({block:'center'})
}
$('advance').onclick=()=>{
 if(!demoPath())return
 step=(step+1)%inspect.points.length
 fitLeg()
}
$('exitDemo').onclick=()=>{inspect=null;step=0;fitLeg()}
function review(leg){
 if(s.approved.has(leg)){s.remove(leg);recenter();labels();return}
 if(!s.canReview(leg)||!s.fix)return
 modal(name(leg.start)+' ↔ '+name(leg.stop),t('ยืนยันเฉพาะเมื่อเดินตรวจครบทั้งช่วงกับครูแล้ว ตรงกับแนวเส้นบนแผนที่ เดินได้ทั้งสองทิศ ไม่มีถนนตัด ทางต่างระดับ ประตูปิดหรือจุดเสี่ยง และอนุญาตให้ใช้วันนี้ หากไม่แน่ใจให้ยกเลิก','Only after walking the mapped path with staff in both directions. Confirm permission today, safe stops, no crossings, level changes, gates or hazards. Cancel if unsure.'),t('ตรวจครบกับครูแล้ว','Walked with staff'),()=>{s.approve(leg);recenter();labels();if(s.route){$('survey').open=false;fitLeg()}})
}
$('sample').onclick=()=>{
 if(s.target)return
 $('dashboard').scrollTop=0
 step=0;inspect=sections[sections.indexOf(inspect)+1]||null
 focused=false;follow=autoFrame=true;paint()
 $('map').scrollIntoView?.({block:'center'})
}
const controls=sections.map(leg=>{
 const view=document.createElement('button'),check=document.createElement('button')
 view.onclick=()=>{
  if(s.target)return
  step=0;inspect=leg;focused=false;follow=autoFrame=true;paint()
  $('map').scrollIntoView?.({block:'center'})
 }
 check.onclick=()=>review(leg)
 return {leg,view,check}
})
$('paths').replaceChildren(...controls.flatMap(c=>[c.view,c.check]))
// A map reference is never a mission target. Keep the reason beside the action,
// including while a confirmed visit waits for a new fix after a background pause.
function mission(live,demo,gps){
 const {fix,quality,arrived,target,route,ready,since,samples}=s
 const canDraw=arrived&&s.choices().length>0
 const retry=live&&!fix&&['stale','unavailable'].includes(quality)
 const resume=!!target||quality==='paused'
 $('mission').hidden=!!demo
 $('gpsStart').hidden=!!demo||(live&&!retry)
 txt('gpsStart',retry?t('เชื่อมต่อ GPS ใหม่','Retry GPS'):resume?t('เปิด GPS เพื่อเล่นต่อ','Resume GPS'):
  quality==='off'?t('เริ่ม','Start'):t('ขอตำแหน่งอีกครั้ง','Retry GPS'))
 $('checkPath').hidden=!live||!!target||!fix
 txt('checkPath',s.reviewing&&s.options.length?t('เริ่มที่จุดใกล้สุด','Nearest first'):t('ตรวจทางกับครู','Check with staff'))
 $('arrive').hidden=!live||!target||arrived||retry
 $('arrive').disabled=!live||!ready||!route||arrived
 txt('arrive',t('ยืนยันว่าถึงแล้ว','Confirm arrival'))
 $('another').hidden=!live||!arrived||retry
 $('another').disabled=!live||!canDraw
 txt('another',t('สุ่มจุดถัดไป','Random next'))
 let hint=''
 if(!fix){
  const state=quality==='off'&&resume?t('GPS ปิดอยู่','GPS off'):t(...states[quality])
  if(quality==='off'&&!resume)hint=t('ไปจุดแรกที่มีทางตรวจแล้ว ยืนยันถึงก่อนสุ่ม','Nearest checked stop first. Confirm to unlock the draw.')
  else if(quality==='weak'&&s.preview)hint=gps+t(' · ต้องแม่นยำ ±10 ม. หรือน้อยกว่า รอในที่ปลอดภัย',' · Need ±10 m or better. Wait somewhere safe.')
  else hint=state
  if(arrived)hint=t('ยืนยันแล้ว · ','Confirmed · ')+hint
 }else if(!target){
  if(s.reviewing&&s.options.length)hint=t('มีทางที่ตรวจแล้ว เริ่มจากจุดใกล้สุด','Checked route available. Start at the nearest stop.')
  else if(!s.approved.size)hint=t('หมุดอ้างอิงเท่านั้น ยังสุ่มไม่ได้ ต้องตรวจกับครูทั้งสองจุดและทางเชื่อม','Reference only. Check both stops and their path with staff before playing.')
  else hint=t('ยังไม่ตรงทางที่ตรวจแล้ว หยุดในที่ปลอดภัย ห้ามเดินลัด','No checked path here. Stop safely. Never take a shortcut.')
 }else if(!route){
  hint=(arrived?t('ยืนยันแล้ว · ','Confirmed · '):'')+t('GPS ไม่ตรงทางที่ตรวจแล้ว หยุดรอสัญญาณ ห้ามเดินลัด','No checked path match. Stop safely and wait for GPS.')
 }else if(arrived){
  hint=canDraw?t('ยืนยันแล้ว · ','Confirmed · ')+name(target)+t(' · สุ่มได้ 1 ครั้ง',' · One draw ready'):
   t('ยืนยันแล้ว ยังไม่มีจุดอื่นที่เชื่อมถึงและไกลพอ ให้ครูตรวจทางเพิ่ม','Confirmed. No other connected stop far enough away. Review paths with staff.')
 }else if(ready){
  hint=name(target)+t(' · ถึงแล้วใช่ไหม? ยืนยันเพื่อสุ่มต่อ',' · Confirm in person to unlock the draw.')
 }else if(since!==null){
  hint=t('ยืนนิ่ง · ','Stay still · ')+Math.min(3,samples)+'/3 GPS · '+Math.min(6,Math.floor((fix.time-since)/1000))+'/6 '+t('วินาที','s')
 }else if(Math.max(route.length,s.range)+fix.a>18){
  hint=t('เหลือ ','Remaining ')+metres(Math.max(route.length,s.range))+' · '+gps+t(' · รวมกันต้องไม่เกิน 18 ม.',' · Total must be ≤18 m.')
 }else hint=t('หยุดนิ่งในจุดปลอดภัย รอ GPS 3 ครั้งในอย่างน้อย 6 วินาที','Stop safely. Wait for 3 fixes over at least 6 s.')
 txt('stepHint',hint)
}
function paint(){
 const {fix,near,arrived,target,quality,checked,ready,samples,since,route,example}=s
 const live=watch!==null
 if(target)inspect=null
 const ref=candidate(),demo=demoPath()
 renderTurn(demo||(!arrived&&!ready&&route),demo)
 txt('count',t('ทดสอบส่วนตัว · ตรวจทางแล้ว ','Private test · Checked ')+s.approved.size+'/'+sections.length+' · '+t('ถึงแล้ว ','Visits ')+s.completed)
 txt('pilot',demo?t('จำลอง · ห้ามเดินตาม','Demo · Do not follow'):route?t('ทางที่ตรวจกับครู · GPS','Checked path · GPS'):inspect?t('แนวสำรวจ · ห้ามเดินตาม','Survey only · Do not follow'):fix?t('ยังไม่นำทาง','No guidance'):'SMD · FIELD TEST')
 txt('overview',t('ดูภาพรวม','Overview'))
 $('sample').hidden=!!target||live&&!fix
 txt('sample',demo&&inspect!==sections.at(-1)?t('สลับไปเส้นทางที่ 2','Switch to route 2'):!live&&!inspect?t('ลองนำทางจำลอง','Try directions demo'):!inspect?t('ดูแนวทางเท้า','View footways'):inspect===sections.at(-1)?t('ปิดตัวอย่าง','Close preview'):t('ดูช่วงถัดไป','Next section'))
 $('follow').disabled=!s.fix&&!s.preview&&!demo
 $('follow').ariaLabel=demo?t('จัดเส้นจำลองให้อยู่กลางจอ','Fit demo path'):t('กลับมาตรงฉัน','Recenter')
 txt('place',target?(arrived?'✓ ':'')+name(target):inspect?inspect.start[en?'en':'th']+' ↔ '+inspect.stop[en?'en':'th']:ref?(example?t('ใกล้สุดตามแนวสำรวจ','Closest on mapped paths'):t('หมุดใกล้สุดทางตรง','Closest by air'))+' · '+name(ref):t('สาธิตมอดินแดง','Satit Modindang'))
 const gps=Number.isFinite(accuracy)?'GPS ±'+Math.ceil(accuracy)+t(' ม.',' m'):'GPS'
 txt('signal',demo?t('เส้นจำลอง ','Demo ')+(sections.indexOf(inspect)+1)+'/'+sections.length:fix?gps+' · '+(route?t('ตรงแนวทางเท้า','On path'):example?t('แนวสำรวจ ','Survey ')+name(example.stop):t('หมุดอ้างอิง ','Reference ')+name(near)):(live&&Number.isFinite(accuracy)?gps+' · ':'')+t(...states[quality]))
 txt('guide',demo?t('ตัวอย่างบนแนว OSM · ยังไม่ผ่านการตรวจ ห้ามเดินตาม','OSM demo only · awaiting review. Do not follow.'):arrived?(s.choices().length?t('ยืนยันแล้ว เลือกสุ่มเมื่อพร้อม','Confirmed. Draw again when ready.'):t('ถึงแล้ว · รอเส้นทางถัดไป','Confirmed · Waiting for a reachable leg.')):
  route&&ready?t('อยู่ในรัศมีแล้ว ตรวจชื่อจุดก่อนกดยืนยัน','In range. Check the stop name before confirming.'):route?t('เหลือ ','Remaining ')+metres(route.length)+' · '+t('ประมาณ ','about ')+(route.length<4?0:Math.ceil(route.length/72))+t(' นาที',' min')+' · '+directions(route):
  target?t('พักการนำทาง รอ GPS ที่ตรงกับทางที่ตรวจแล้ว','Guidance paused. Waiting for a match on a checked path.'):
  inspect?metres(inspect.length)+t(' ตามแนวทางเท้า OSM · ยังไม่ผ่านการตรวจ',' along OSM footways · awaiting review'):
  ref?referenceText(ref):
  live?t('ยังไม่มีตำแหน่งที่ใช้จับคู่ทางเท้าได้','Waiting for a usable location.'):
  t('GPS แสดงหมุดใกล้สุดก่อน ตรวจทางกับครูเพื่อเปิดนำทาง ยืนยันถึงแล้วจึงสุ่มได้','GPS shows a nearby reference. Check a path with staff for guidance. Confirm arrival to unlock random.'))
 const active=!!route&&!arrived
 $('leg').hidden=!active||s.initial<1
 $('leg').ariaLabel=t('ความคืบหน้าตามระยะทาง','Walking progress')
 $('leg').value=Math.max(0,100*(1-(route?.length||0)/Math.max(1,s.initial||1)))
 txt('detail',demo?t('จุดส้มคือตัวจำลอง · ปิด GPS · ไม่มีรางวัล','Orange dot is simulated · GPS off · No rewards'):s.preview?t('วงสีส้มคือตำแหน่งโดยประมาณ เปิดตำแหน่งที่แม่นยำและรอในที่โล่งปลอดภัย','Amber means approximate only. Enable precise location and wait in a safe open space.'):
  arrived&&s.choices().length?t('สุ่มได้หนึ่งครั้งจากจุดที่มีทางต่อในรอบนี้','Draw once from connected stops in this session.'):
  active?(ready?t('ตำแหน่งนิ่งแล้ว กดยืนยันเมื่อถึงจริง','Stable fix. Confirm only if you have arrived.'):t('หยุดภายใน 18 ม. รวมค่าคลาดเคลื่อน รอ 3 ครั้งอย่างน้อย 6 วินาที','Stand still within 18 m including uncertainty for 3 fixes over ≥6 s.')):
  arrived&&!s.choices().length?t('รอ GPS บนเส้นเดิม หรือตรวจทางเชื่อมเพิ่มกับครู','Wait for GPS on this path or check another section with staff.'):
  live&&fix&&!target?(s.reviewing&&s.approved.size?t('พักสำรวจอยู่ กดเริ่มที่จุดใกล้สุดในแผงตรวจทาง','Survey paused. Select Nearest first in the review panel.'):
   !s.approved.size?t('ยังไม่มีทางที่ตรวจแล้ว ให้ครูตรวจหมุดทั้งสองและทางทั้งช่วงก่อน','No checked paths. Check both ends and the entire section with staff.'):
   t('GPS ไม่ตรงทางที่ตรวจแล้ว หยุดในจุดปลอดภัย ห้ามเดินลัด','Not on a checked path. Stop safely. Do not take a shortcut.')):
  live?t('ต้องแม่นยำ ±10 ม. หรือดีกว่า แนวเส้นประยังใช้นำทางไม่ได้','Accuracy must be ±10 m or better. Dashed lines are for survey only.'):
  t('พิกัดอยู่บนเครื่อง ไม่เก็บประวัติ หยุดเมื่อสลับแอป','Location stays on this page. No log. Stops when hidden.'))
 const holding=!!fix&&!arrived&&since!==null
 $('lock').hidden=!holding||!active
 if(holding&&active){
  const secs=Math.min(6,Math.floor((fix.time-since)/1000))
  txt('detail',ready?t('ตำแหน่งนิ่งแล้ว ยืนยันเมื่อถึงจริง','Stable fix. Confirm only at the stop.'):
   t('หยุดนิ่ง · ','Stand still · ')+secs+'/6 '+t('วินาที','s')+' · GPS '+Math.min(3,samples)+'/3')
 }
 $('lock').value=since===null?0:100*Math.min(1,(fix.time-since)/6000,samples/3)
 $('lock').ariaLabel=t('ความนิ่งของตำแหน่ง','Position stability')
 mission(live,demo,gps)
 $('stop').hidden=!live
 txt('stop',t('หยุด GPS','Stop GPS'))
 bearingLabel()
 $('mark').hidden=!live||!!target||checked.has(near)
 $('mark').disabled=!ready
 txt('mark',holding?t('ตรวจจุดที่ยืนอยู่','Check this spot')+' · '+name(near):t('รอยืนนิ่งตรงหมุดที่ตรวจกับครู','Wait at a staff-checked stop'))
 if(holding&&!ready&&!target)txt('mark',$('mark').textContent+' · '+Math.min(3,samples)+'/3 GPS · '+Math.min(6,Math.floor((fix.time-since)/1000))+'/6 '+t('วิ','s'))
 $('begin').hidden=!live||!s.approved.size
 $('begin').disabled=!fix&&!target
 txt('begin',s.reviewing?t('เริ่มที่จุดใกล้สุด','Nearest first'):t('หยุดภารกิจเพื่อตรวจทาง','Stop to survey'))
 $('unsafe').hidden=!target
 txt('unsafe',t('จุดนี้ใช้ไม่ได้ · ถอนจุด','Unsafe or inaccessible · Remove stop'))
 $('handoff').hidden=!target||arrived||!fix||!!route
 if(!$('handoff').hidden)$('handoff').href=googlePlace(target,'walk')
 else $('handoff').removeAttribute('href')
 txt('handoff',t('ตรวจทางใน Google Maps ↗ ส่งเฉพาะจุดหมาย','Open Google Maps ↗ Destination only'))
 txt('warning',safety())
 txt('staff',t('ตรวจจุดและเส้นทางกับครู','Check stops & paths with staff')+' · '+checked.size+'/'+anchors.length)
 txt('rules',t('เลือกคู่ 3 ↔ 16 หรือ 10 ↔ 16 เท่านั้น หมุดอื่นยังไม่มีทางเชื่อม ยืนนิ่งตรงหมุดที่ตรวจแล้วกับครูทั้งสองปลายทาง รอ GPS คลาดเคลื่อน ≤10 ม. อย่างน้อย 6 วินาที กดยืนยันทีละหมุด แล้วตรวจทางทั้งช่วงก่อนเปิดนำทาง ปิดหน้านี้เพื่อล้างผล','Only 3 ↔ 16 and 10 ↔ 16 connect. At each endpoint checked with staff, stand still for at least 6 s with accuracy ≤10 m and mark it. Check the full section before enabling guidance. Closing the page clears checks.'))
 for(const {leg,view,check} of controls){
  const pair=leg.start[en?'en':'th']+' ↔ '+leg.stop[en?'en':'th']
  view.hidden=!!target;view.textContent=t('ดูแนว · ','Inspect · ')+pair+' · '+metres(leg.length)
  check.disabled=!s.approved.has(leg)&&(!s.canReview(leg)||!fix)
  check.textContent=s.approved.has(leg)?t('ถอนทาง · ','Revoke · ')+pair:s.canReview(leg)?t('ตรวจทาง · ','Check · ')+pair:t('รอตรวจหมุด ','Check stops ')+leg.start.n+' + '+leg.stop.n
 }
 txt('legend',(nextTurn(route||demo)?.corner?t('วงแดง = จุดเลี้ยวถัดไป · ','Red circle = next turn · '):'')+(demo?t('ลูกศรบนเส้นคือทิศทางจำลอง','Chevrons show simulated travel'):t('ลูกศรบนเส้นบอกทางเดิน · กรวยฟ้าบอกทิศมือถือเมื่อเปิดเข็มทิศ · ','Chevrons show travel · Cone shows phone heading with compass on · ')+t('ฟ้า = คุณ · ส้ม = โดยประมาณ · ✓ = ตรวจในรอบนี้ เส้นประใช้สำรวจเท่านั้น','Blue = you · Amber = approximate · ✓ checked this session. Dashed lines are survey only.')))
 if(follow)frame()
 draw()
}
function labels(){
 useLang(en?'en':'th')
 $('home').href='/?lang='+(en?'en':'th');$('practice').href='/relay/quest.html?lang='+(en?'en':'th')
 txt('lang',t('EN','ไทย'))
 for(const [id,th,eng] of [['plus','ขยาย','Zoom in'],['minus','ย่อ','Zoom out'],['follow','กลับมาตรงฉัน','Recenter'],['map','แผนที่โรงเรียน ใช้ลูกศรเลื่อน','Pan campus with arrows'],['info','วิธีสำรวจ','Survey instructions']])$(id).ariaLabel=t(th,eng)
 txt('listTitle',t('หมุดสำรวจ ','Survey pins ')+anchors.length+t(' · รายชื่ออ้างอิง ',' · References ')+(sites.length+extraSites.length))
 txt('practice',t('ฝึกเส้นทางบนจอโดยไม่ใช้ GPS →','Screen practice without GPS →'))
 $('places').replaceChildren(...anchors.map(a=>{
  const li=document.createElement('li')
  li.value=a.n;li.textContent=a[en?'en':'th']+(s.checked.has(a)?' ✓':'')
  if(s.checked.has(a)){
   const remove=document.createElement('button')
   remove.textContent=t('ถอนจุด','Remove')
   remove.ariaLabel=remove.textContent+' '+a[en?'en':'th']
   remove.onclick=()=>withdraw(a)
   li.append(remove)
  }
  return li
 }))
 txt('junction',t('? ทางแยกข้างอาคารประถม ป.1–4 · รอตรวจพื้นที่ยืนกับครู ยังใช้เป็นจุดหมายไม่ได้','? Footpath junction by P1–4 · Standing space needs staff review. Not a destination.'))
 txt('indoor',t('ในอาคาร · ไม่มีหมุดหรือเส้นทาง · ','Indoor references only · ')+extraSites.map(a=>a[en?'en':'th']).join(', '))
 txt('unmapped',t('ยังไม่ปักหมุด · ','Unpinned · ')+sites.filter(a=>!a.node).map(a=>a[en?'en':'th']).join(', '))
 paint()
}
function stop(reason){
 direction.stop();++epoch
 if(watch!==null)navigator.geolocation.clearWatch(watch)
 watch=null;accuracy=null;clearInterval(timer);release()
 s.clear(reason);recenter();paint()
 if($('dialog').open)$('dialog').close()
}
function start(){
 if(watch!==null||document.hidden)return
 if(!window.isSecureContext)return stop('insecure')
 const policy=document.permissionsPolicy||document.featurePolicy
 if(policy?.allowsFeature?.('geolocation')===false)return stop('blocked')
 if(!navigator.geolocation)return stop('unavailable')
 const token=++epoch;let lastFix=0,lastSeen=-Infinity
 inspect=null;s.clear('waiting')
 // Ask from the consent gesture for WebKit.
 direction.start()
 function found(pos){
  if(token!==epoch||document.hidden)return
  // An old one-shot callback must not displace a newer watch sample.
  const shown=s.fix||s.preview
  if(pos.timestamp<=lastSeen&&Date.now()-lastSeen<=8000)return
  if(Number.isFinite(pos.timestamp)&&pos.timestamp<=Date.now()+1000)lastSeen=pos.timestamp
  if(!shown)inspect=null
  const first=!shown;lastFix=Date.now()
  accuracy=pos.coords.accuracy;s.update(pos)
  if(first||!(s.fix||s.preview)){follow=true;autoFrame=true}
  paint()
 }
 try{
  const id=navigator.geolocation.watchPosition(found,e=>{
   if(token!==epoch)return
   if(e.code===1)return stop('denied')
   s.clear(e.code===3?'stale':'unavailable');accuracy=null;recenter();paint()
  },{maximumAge:0,enableHighAccuracy:true,timeout:20000})
  if(token!==epoch){navigator.geolocation.clearWatch(id);return}
  watch=id
  let pending=false,last=Date.now();lastFix=last
  timer=setInterval(()=>{
   if(token!==epoch||document.hidden)return
   if(!s.fix&&!s.preview&&Date.now()-lastFix>=25000&&s.quality==='waiting'){s.clear('stale');paint()}
   if(s.preview&&Date.now()-s.preview.time>8000){s.clear('stale');accuracy=null;recenter();paint()}
   if(s.fix&&!s.fresh(Date.now())){accuracy=null;recenter();paint()}
   // Some devices only emit watch updates when moving.
   if(navigator.geolocation.getCurrentPosition&&!pending&&Date.now()-last>=3500&&(!s.fix||Date.now()-s.fix.time>=3000)){
    last=Date.now();pending=true
    try{navigator.geolocation.getCurrentPosition(p=>{pending=false;found(p)},e=>{
     pending=false
     if(token===epoch&&e.code===1)stop('denied')
    },{maximumAge:0,enableHighAccuracy:true,timeout:6000})}catch{pending=false}
   }
  },1000)
  paint()
 }catch{stop('unavailable')}
}
$('info').onclick=()=>modal('Move Quest',t('1. เฉพาะเจ้าของ ให้ครูตรวจทางเท้าหน้างาน\n2. เปิด GPS ตรวจสองปลายทางและยืนยันทางทั้งช่วงกับครู\n3. เริ่มจากจุดใกล้สุด ยืนยันเมื่อถึงก่อนสุ่มต่อ\n4. หยุด GPS เมื่อจบ ปิดหน้าเพื่อล้างจุดที่ตรวจ','1. Check the footway with school staff.\n2. Use GPS to check both stops and confirm the whole path with staff.\n3. Start at the nearest. Confirm arrival before a random next stop.\n4. Stop GPS, then close this page to clear the checklist.'),t('ปิด','Close'))
$('gpsStart').onclick=()=>modal(t('ใช้ GPS และทิศมือถือไหม','Use location and heading?'),safety()+t(' อ่านทิศเมื่ออุปกรณ์รองรับ ปฏิเสธเข็มทิศได้ ตำแหน่งอยู่ในหน้านี้เท่านั้น หยุดได้ทุกเมื่อ',' Heading is optional. Location stays on this page. Stop any time.'),t('ขอตำแหน่ง','Request location'),()=>{if(watch!==null)stop('paused');start()})
$('checkPath').onclick=()=>{
 if(s.reviewing&&s.options.length){s.start();fitLeg();return}
 $('survey').open=true
 $('staff').focus()
 $('survey').scrollIntoView?.({block:'start'})
}
$('mark').onclick=()=>{
 const a=s.near
 if(!a||!s.ready)return
 modal(a[en?'en':'th'],t('ยืนยันเฉพาะเมื่อคุณและครูตรวจหน้างานแล้วว่าตรงกับสถานที่ เป็นทางเท้าที่เข้าถึงได้ หยุดยืนได้อย่างปลอดภัย และได้รับอนุญาต','Only confirm if you and staff verified the landmark, pedestrian access, permission and safe stopping space here in person.'),t('ตรวจร่วมกับครูแล้ว','Checked with staff'),()=>{s.verify(a);labels()})
}
$('begin').onclick=()=>{if(s.reviewing)s.start();else s.survey();recenter();paint()}
function withdraw(a){
 if(!a||!s.checked.has(a))return
 modal(a[en?'en':'th'],t('หยุดเดินและกลับไปจุดปลอดภัยกับครู ถอนจุดนี้ออกจากรายชื่อที่ใช้สุ่มในรอบนี้ได้ทันที','Stop and return to safety with staff. Remove this spot from this session’s checked list.'),t('ถอนจุดนี้','Remove stop'),()=>{
  s.withdraw(a);recenter();labels()
 })
}
$('unsafe').onclick=()=>withdraw(s.target)
$('arrive').onclick=()=>{
 const accepted=s.confirm()
 paint()
 if(accepted&&!$('another').disabled)$('another').focus({preventScroll:true})
}
$('another').onclick=()=>{if(s.next())fitLeg();else paint()}
$('stop').onclick=()=>stop('off')
$('lang').onclick=()=>{en=!en;labels()}
addEventListener('pagehide',()=>stop('paused'))
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('paused')})
recenter();labels()
if(new URLSearchParams(location.search).get('demo')==='1')$('sample').onclick()
