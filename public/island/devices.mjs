import {support,check} from './sensor-check.mjs'
const $=id=>document.getElementById(id)
const en=new URLSearchParams(location.search).get('lang')==='en'
const t=(th,eng)=>en?eng:th
document.documentElement.lang=en?'en':'th'
$('lang').textContent=t('EN','TH')
$('lang').href=t('?lang=en','?lang=th')
$('lang').ariaLabel=t('Switch to English','เปลี่ยนเป็นภาษาไทย')
for(const key of ['home','quest','play'])$(key).href+='?lang='+document.documentElement.lang
$('intro').textContent=t('แตะเช็กทีละอย่าง ระบบจะขอสิทธิ์แล้วหยุดเมื่อจบ ไม่บันทึกหรือส่งภาพและพิกัด','Check one at a time. Each test asks for access and stops automatically. No images or coordinates are saved or sent.')
$('limits').textContent=t('ผลเฉพาะตอนเช็ก ไม่ยืนยันเส้นทางหรือการจับท่า เดินกับครูเท่านั้น หรือเลือกเล่นแบบแตะได้','One-time readings only. Routes and pose tracking are not verified. Walk with a teacher or use touch play.')
const names={gps:'GPS',heading:t('เข็มทิศ','Compass'),camera:t('กล้อง','Camera')}
const hints={
 gps:t('Move Quest · ยืนในที่โล่งและปลอดภัย','Move Quest · Stand still in a safe open area.'),
 heading:t('Move Quest · ถือโทรศัพท์ราบ ห่างจากโลหะ','Move Quest · Hold the phone flat away from metal.'),
 camera:t('Move Play · รับภาพหนึ่งครั้ง ไม่ใช้ไมค์','Move Play · Check for video without a microphone.')
}
const denied={
 gps:t('ไม่ได้รับสิทธิ์ เปิดตำแหน่งแบบแม่นยำให้เบราว์เซอร์และเว็บนี้','Allow precise location for the browser and this site.'),
 heading:t('ไม่ได้รับสิทธิ์ เปิดการเคลื่อนไหวและทิศทางในเบราว์เซอร์','Allow motion and orientation in your browser settings.'),
 camera:t('ไม่ได้รับสิทธิ์ เปิดกล้องให้เบราว์เซอร์และเว็บนี้ หรือลองเล่นแบบแตะ','Allow camera access for the browser and site, or use touch play.')
}
function message(kind,state,m){
 const range='±'+m+t(' ม.',' m')
 return {
  idle:hints[kind],denied:denied[kind],
  checking:t('กำลังตรวจ… อนุญาตเมื่อพร้อม','Checking… Allow access when ready.'),
  insecure:t('ต้องเปิดลิงก์ HTTPS ในเบราว์เซอร์','Open the HTTPS link in your browser.'),
  missing:t('ไม่รองรับ ลองเปิดใน Chrome หรือ Safari บนมือถือ','Unsupported here. Try mobile Chrome or Safari.'),
  stopped:t('หยุดแล้ว แตะเพื่อตรวจใหม่','Stopped. Tap to try again.'),
  timeout:t('หมดเวลา ตรวจสิทธิ์ของเว็บแล้วลองอีกครั้ง','Timed out. Check site permissions and retry.'),
  oldFix:t('ตำแหน่งเก่า ลองใหม่ในที่โล่ง','Stale fix. Retry outdoors.'),
  noFix:t('หาตำแหน่งไม่ได้ เปิดบริการตำแหน่งแล้วลองใหม่','No fix. Turn on location services and retry.'),
  fix:t('รับตำแหน่งได้ ','Fix received ')+range,
  weak:range+t(' · เกิน 10 ม. รอในที่โล่งแล้วลองใหม่',' · Above 10 m. Wait outdoors and retry.'),
  north:t('อ่านทิศได้แล้ว','Compass reading received.'),
  uncertain:t('ทิศไม่นิ่ง วางเครื่องราบ ห่างจากแม่เหล็ก','Unreliable heading. Keep flat away from magnets.'),
  oldNorth:t('ค่าทิศเก่า ถือราบแล้วลองใหม่','Stale heading. Hold flat and retry.'),
  noNorth:t('ยังอ่านทิศไม่ได้ ตรวจสิทธิ์เซนเซอร์และลองบนมือถือที่มีเข็มทิศ','No compass reading. Check sensor access on a phone with a compass.'),
  frame:t('รับภาพได้แล้ว · ปิดกล้องแล้ว','Video received. Camera released.'),
  frameOnly:t('รับภาพได้ แต่เบราว์เซอร์ขาดฟังก์ชันจับท่า ใช้แบบแตะ','Video works. Tracking needs a newer browser. Use touch.'),
  noFrame:t('ไม่มีภาพ ลองปิดแอปที่ใช้กล้องแล้วตรวจใหม่','No video. Close other camera apps and retry.'),
  interrupted:t('กล้องหลุด ตรวจการเชื่อมต่อแล้วลองใหม่','Camera disconnected. Reconnect and retry.'),
  busy:t('เปิดกล้องไม่ได้ ปิดแอปที่ใช้กล้องแล้วลองอีกครั้ง','Cannot open camera. Close other camera apps and retry.'),
  absent:t('ไม่พบกล้อง ลองต่อกล้องหรือเล่นแบบแตะ','No camera detected. Connect one or play by touch.')
 }[state]
}
let active
function stop(){
 const current=active
 active=null
 current?.cancel?.()
}
for(const [kind,name] of Object.entries(names)){
 const card=$(kind),button=card.querySelector('button'),status=card.querySelector('p')
 card.querySelector('h2').textContent=name
 status.id=kind+'Result'
 button.setAttribute('aria-describedby',status.id)
 function paint(state,m){
  const checking=state==='checking'
  const label=state==='insecure'||state==='missing'?t('ใช้ไม่ได้','N/A'):checking?t('หยุด','Stop'):state==='idle'?t('เช็ก','Check'):t('เช็กอีก','Retry')
  button.disabled=state==='insecure'||state==='missing'
  button.textContent=label
  button.ariaLabel=label+' '+name
  card.dataset.state=state
  status.textContent=message(kind,state,m)
 }
 paint(support(kind,window))
 button.onclick=()=>{
  const cancelOnly=active?.kind===kind
  stop()
  if(cancelOnly||document.hidden)return
  const run={kind}
  active=run
  run.cancel=check(kind,(state,m)=>{
   paint(state,m)
   if(state!=='checking'&&active===run)active=null
  })
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',stop)
document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()})
for(const link of document.links)link.addEventListener('click',stop)

