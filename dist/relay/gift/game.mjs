import {Round,clamp} from './round.mjs'
import {paint} from './scene.mjs'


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
$('#privacy').textContent=t('Touch demo · No camera','เดโมแบบสัมผัส · ไม่ใช้กล้อง')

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
 $('#help').textContent=t('Drag the sleigh or use ← →.','ลากรถเลื่อนหรือใช้ปุ่ม ← →')
 status(note||t('Catch as many of the 12 gifts as you can. Each catch scores one point.','เลื่อนรถไปรับของขวัญให้ได้มากที่สุดจาก 12 กล่อง รับได้กล่องละ 1 แต้ม'))
 $('#help').textContent+=' · '+t('Finish with at least one catch for ','เล่นจบและรับได้อย่างน้อย 1 กล่องเพื่อรับ ')+offer(en)
 button(t('Touch play','เล่นแบบสัมผัส'),()=>begin('touch'),true)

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
}
function run(signal){
 actions.replaceChildren()
 button(t('Pause','พัก'),pause);exit()
 let last=performance.now()
 state='playing'
 function loop(now){
  const delta=now-last;last=now
  {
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
