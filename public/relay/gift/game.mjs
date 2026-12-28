import {Round,clamp} from './round.mjs'
import {paint} from './scene.mjs'
import {createSensor} from '../arcade/sensor-proxy.mjs'
import {calibrate,handInput,reachCursor} from '../arcade/motion-engine.mjs'
import {beginRound,finishRound,receipt,offer,goal} from '../practice.mjs'
const $=s=>document.querySelector(s)
function language(){
 const q=new URLSearchParams(location.search).get('lang')
 if(q==='en'||q==='th')return q
 try{return localStorage.getItem('mm-club-language')==='en'?'en':'th'}catch{return 'th'}
}
const lang=language(),en=lang==='en',th=!en
try{localStorage.setItem('mm-club-language',lang)}catch{}
let ticket=null
const t=(en,thai)=>th?thai:en
const canvas=$('canvas'),ctx=canvas.getContext('2d'),video=$('video'),actions=$('#actions')
document.documentElement.lang=t('en','th')
$('#home').href='/?lang='+t('en','th')
$('#language').textContent=t('TH','EN')
const otherLanguage=new URLSearchParams(location.search)
otherLanguage.set('lang',t('th','en'))
$('#language').href='?'+otherLanguage.toString()
$('#privacy').textContent=t('Clear a little space. Sit or stand comfortably. Stop if uncomfortable. Camera processing stays here. No audio, recording or uploads.','เว้นพื้นที่ให้โล่ง นั่งหรือยืนตามสบาย หยุดเมื่อรู้สึกไม่สบาย กล้องประมวลผลในเครื่อง ไม่ใช้เสียง ไม่บันทึกหรือส่งภาพ')
const help=t('Hold one palm still in the center, then move left or right to guide the sleigh.','ชูฝ่ามือข้างเดียวนิ่ง ๆ ตรงกลาง แล้วเลื่อนซ้ายขวาเพื่อบังคับเลื่อนรับของขวัญ')
let fast=false,game,kind,state,frame,controller,sensor,stream,effect,keys=new Set()
const status=s=>{if($('#status').textContent!==s)$('#status').textContent=s}
function message(s=''){$('#message').hidden=!s;$('#message').textContent=s}
function hud(){
 $('#score').textContent=game.score+' / 12'
 $('#streak').textContent='× '+game.streak
 $('#progress i').style.width=game.count/12*100+'%'
}
function button(title,click,primary=false,host=actions){
 const b=document.createElement('button')
 b.textContent=title;b.onclick=click
 if(primary)b.className='primary'
 host.append(b);return b
}
function stop(){
 state='idle';cancelAnimationFrame(frame);keys.clear();controller?.abort();controller=null
 sensor?.close();sensor=null
 stream?.getTracks().forEach(track=>track.stop());stream=null
 video.pause();video.srcObject=null;video.hidden=true
 actions.replaceChildren();message()
 canvas.style.touchAction='manipulation'
}
function menu(note){
 stop();ticket=null;game=new Round(fast);effect=null;hud()
 $('#level').hidden=false
 $('#help').textContent=t('Touch · Drag the sleigh or use ← →. Camera · Center one palm, then move it left or right.','จอสัมผัส · ลากรถเลื่อนหรือกดปุ่ม ← → กล้อง · ชูฝ่ามือนิ่งตรงกลาง แล้วขยับซ้ายขวา')
 status(note||t('Catch as many of the 12 gifts as you can. Each catch scores one point.','เลื่อนรถไปรับของขวัญให้ได้มากที่สุดจาก 12 กล่อง รับได้กล่องละ 1 แต้ม'))
 $('#help').textContent+=' · '+t('Finish with at least one catch for ','เล่นจบและรับได้อย่างน้อย 1 กล่องเพื่อรับ ')+offer(en)
 button(t('Touch play','เล่นแบบสัมผัส'),()=>begin('touch'),true)
 button(t('Play with camera','ใช้กล้อง'),()=>begin('camera'))
 paint(ctx,game,effect)
}
for(const [value,name] of [[false,t('Steady','ปกติ')],[true,t('Fast','เร็ว')]]){
 const b=button(name,()=>{
  fast=value
  for(const x of $('#level').children)x.setAttribute('aria-pressed',String(x===b))
  menu()
 },false,$('#level'))
 b.setAttribute('aria-pressed',String(value===fast))
}
const exit=()=>button(t('End','จบเกม'),()=>menu())
function pause(){
 if(state==='idle')return
 stop()
 message(t('Paused','พักเกม'))
 status(kind==='camera'?t('Camera off. Resume to recalibrate.','ปิดกล้องแล้ว เล่นต่อเพื่อตั้งมือใหม่'):t('Practice paused','พักการฝึก'))
 button(t('Resume','เล่นต่อ'),()=>begin(kind,true),true);exit()
}
function finish(){
 if(!game.done||!ticket)return
 const eligible=game.score>=1
 const reward=eligible?finishRound(ticket):null
 ticket=null
 stop()
 const payout=eligible?receipt(reward,en):t('No catches · +0 M','รอบนี้รับไม่ได้ · +0 M')
 $('#help').textContent=goal(en)
 const link=document.createElement('a')
 link.href='/relay/buddy-room/index.html?lang='+lang+'#upgrade'
 link.textContent=t('Visit MoveMate','ไปที่ MoveMate')
 link.className='upgrade'
 actions.append(link)
 status((kind==='camera'?t('Camera round','รอบกล้อง'):t('Touch play','เล่นแบบสัมผัส'))+' · '+t('Best streak ','รับติดกันสูงสุด ')+game.best+' · '+payout)
 message(t('Caught ','รับได้ ')+game.score+' / 12')
 button(t('Play again','เล่นอีกครั้ง'),()=>begin(kind));exit()
 link.focus({preventScroll:true})
}
function failed(){
 stop();ticket=null;message(t('Camera unavailable','กล้องไม่พร้อม'))
 $('#help').textContent=t('Drag the sleigh or use ← →. Finish with at least one catch for ','ลากรถเลื่อนหรือกด ← → เล่นจบและรับได้อย่างน้อย 1 กล่องเพื่อรับ ')+offer(en)
 status(t('Check camera access and WebGL, or continue in touch practice.','ตรวจสิทธิ์กล้องและ WebGL หรือเล่นแบบสัมผัสได้เลย'))
 button(t('Touch play','เล่นแบบสัมผัส'),()=>begin('touch'),true).focus({preventScroll:true});exit()
}
function begin(mode,resume=false){
 stop();kind=mode;state='loading'
 if(!resume){game=new Round(fast);effect=null;ticket=beginRound('gift')}
 hud();paint(ctx,game,effect)
 $('#level').hidden=true
 if(kind==='touch'){
  $('#help').textContent=t('Drag the sleigh or use ← →. No camera.','ลากรถเลื่อนหรือกดปุ่ม ← → ไม่ใช้กล้อง')
  status(t('Touch · Catch the gifts','เล่นแบบสัมผัส · รับของขวัญ'))
  canvas.style.touchAction='none'
  run();canvas.focus({preventScroll:true});return
 }
 $('#help').textContent=help
 controller=new AbortController()
 status(t('Checking the local hand tracker…','กำลังตรวจโมเดลมือในเครื่อง…'))
 button(t('Cancel','ยกเลิก'),()=>menu())
 openCamera(controller.signal)
}
async function openCamera(signal){
 try{
  if(!navigator.mediaDevices?.getUserMedia||!document.createElement('canvas').getContext('webgl2'))throw Error()
  const model=await createSensor('hand',signal)
  if(signal.aborted){model.close();return}
  sensor=model
  status(t('Allow camera access to play','อนุญาตให้ใช้กล้องเพื่อเล่น'))
  const source=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}}})
  if(signal.aborted){source.getTracks().forEach(x=>x.stop());return}
  stream=source
  source.getVideoTracks()[0].onended=()=>{if(!signal.aborted)pause()}
  video.srcObject=source;video.hidden=false;await video.play()
  if(!signal.aborted)run(signal)
 }catch{if(!signal.aborted)failed()}
}
function run(signal){
 actions.replaceChildren()
 button(t('Pause','พัก'),pause);exit()
 let last=performance.now(),lastValid=last,stamp=-1,busy=false,neutral,calibration
 state=signal?'seek':'playing'
 function seek(){
  state='seek';calibration=neutral=null
  message(t('Center one palm','ชูมือเดียวตรงกลาง'))
  status(t('Paused until your palm is steady.','พักการตกของของขวัญจนกว่ามือจะนิ่ง'))
 }
 if(signal)seek()
 async function sample(now){
  if(video.readyState<2||busy)return
  const next=video.getVideoPlaybackQuality?.().totalVideoFrames||video.currentTime
  if(next<=stamp)return
  stamp=next;busy=true
  try{
   const input=sensor.path==='worker'?(await sensor.sample(video,now)).input:
    handInput(sensor.detectForVideo(video,now),video.videoWidth/video.videoHeight)
   if(signal.aborted)return
   if(!input||performance.now()-now>250){seek();return}
   lastValid=now
   if(!neutral){
    const cal=calibrate(calibration,'orchard',now,input,'reach')
    calibration=cal.state
    if(!cal.ready)return
    neutral=cal.neutral;message();state='playing'
    status(t('Camera · guide the sleigh','กล้อง · บังคับเลื่อนรับของขวัญ'))
   }
   const aim=reachCursor(input,neutral)
   if(!aim){seek();return}
   game.aim=clamp(aim.x*320,27,293)
  }catch{if(!signal.aborted)failed()}finally{busy=false}
 }
 function loop(now){
  if(signal?.aborted)return
  const delta=now-last;last=now
  if(signal){
   if(now-lastValid>10000){pause();return}
   if(now-lastValid>250&&state==='playing')seek()
   sample(now)
   if(signal.aborted)return
  }else{
   game.aim=clamp(game.aim+(keys.has('ArrowRight')-keys.has('ArrowLeft'))*Math.min(80,delta)*.25,27,293)
  }
  const event=game.tick(delta,state==='playing')
  if(event){effect={...event,at:game.time};hud()}
  paint(ctx,game,effect)
  if(game.done){finish();return}
  frame=requestAnimationFrame(loop)
 }
 frame=requestAnimationFrame(loop)
}
function aim(e){
 if(kind!=='touch'||state!=='playing')return
 const r=canvas.getBoundingClientRect()
 game.aim=clamp((e.clientX-r.left)/r.width*320,27,293)
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);aim(e)}
canvas.onpointermove=e=>{if(e.buttons)aim(e)}
addEventListener('keydown',e=>{
 if(e.key==='Escape'){pause();return}
 if(state==='playing'&&kind==='touch'&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();keys.add(e.key)
 }
})
addEventListener('keyup',e=>keys.delete(e.key))
addEventListener('blur',()=>keys.clear())
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('pagehide',pause)
menu()
