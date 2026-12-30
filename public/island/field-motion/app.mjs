import {gameRate} from '../../relay/economy.mjs'
import {framingFor,missingPair,trackFrame,badge} from './framing.mjs'
import {gameStage} from './stage.mjs'
import {beginRound,finishRound,offer,receipt,goal} from '../../relay/practice.mjs'
const rewards=document.documentElement.dataset.practice==='on'
let ticket
import {setProgress,playlists} from './sets.mjs'
import {cover} from './art.mjs'
import {RunnerLive,RunnerPractice} from './runner.mjs'
import {CourtLive,CourtPractice} from './court.mjs'
const games=[{id:'runner',name:'Skyline Run'},base[0],{id:'court',name:'Court Rush'},base[1],base[3],base[4],base[2]]
import {arena} from './arena.mjs'
import {Series,LiveRound,Practice} from './rounds.mjs'
import{orbitGoal,TrackingStats,games as base,FrameGate}from './engine.mjs';
let language=new URLSearchParams(location.search).get('lang')
if(rewards)try{
 if(!['en','th'].includes(language))language=localStorage.getItem('mm-club-language')==='en'?'en':'th'
 localStorage.setItem('mm-club-language',language)
}catch{}
const $=s=>document.querySelector(s),th=language!=='en',t=(e,h)=>th?h:e;document.documentElement.lang=th?'th':'en';$('#language').textContent=t('TH','EN');$('#language').onclick=()=>{
 if(['camera','practice','loading'].includes(mode))pause()
 if(mode==='paused'&&!confirm(t('Changing language restarts this round. Continue?','เปลี่ยนภาษาจะเริ่มรอบนี้ใหม่ ต้องการเปลี่ยนไหม')))return
 location.search='?lang='+t('th','en')
};
if(rewards)$('#summary strong').textContent=t('ROUND CLEAR','ผ่านแล้ว!')
$('#intro').textContent=t('6 games · 8 moves · Camera or touch practice','6 เกม รอบละ 8 ท่า เล่นด้วยกล้องหรือฝึกแตะ')+' · '+offer(!th,'8–26');
$('#privacy').textContent=t('Clear space, move comfortably, stop if pain or dizziness occurs. Camera frames stay on this device. No microphone, uploads or recordings. Practice only.','เว้นพื้นที่ให้โล่ง ขยับเท่าที่สบาย หยุดเมื่อปวดหรือเวียนหัว ภาพกล้องอยู่ในเครื่อง ไม่ใช้ไมค์ ไม่ส่งหรือบันทึกวิดีโอ เป็นการฝึกเท่านั้น');
$("#home").href="/?lang="+t("en","th"); $("#legacy").textContent=t("Classic arcade practice (previous games)","เกมฝึกเล่นแบบเดิม"); $("#legacy").href="/relay/arcade/index.html?lang="+t("en","th");

$('#gift').href+='?lang='+t('en','th')
const root=document.documentElement.classList
function theme(){
 $('#theme').textContent=root.contains('day')?t('Night','มืด'):t('Day','สว่าง')
}
$('#theme').onclick=()=>{
 root.toggle('day');theme()
 try{localStorage.setItem('mm-sky',root.contains('day')?'day':'night')}catch{}
}
theme()
let audio
const sound=$('#sound')
sound.textContent=t('Sound off','ปิดเสียง')
sound.onclick=async()=>{
 try{
  audio??=new AudioContext()
  await audio.resume()
  const on=sound.getAttribute('aria-pressed')!=='true'
  sound.setAttribute('aria-pressed',String(on))
  sound.textContent=on?t('Sound on','เปิดเสียง'):t('Sound off','ปิดเสียง')
  ping(550)
 }catch{sound.textContent=t('No audio','เสียงไม่พร้อม');sound.disabled=true}
}
function ping(hz){
 if(!audio||sound.getAttribute('aria-pressed')!=='true')return
 const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
 tone.frequency.setValueAtTime(hz,now);tone.frequency.exponentialRampToValueAtTime(hz*1.45,now+.08)
 gain.gain.setValueAtTime(.032,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.13)
 tone.connect(gain).connect(audio.destination);tone.start();tone.stop(now+.14)
}
let detachCamera,worker,stream,raf,videoCallback,watchdog,mode='off',round,id,epoch=0,practice,pose=null,returnFocus;
const video=$('video'),canvas=$('.arena canvas'),ctx=canvas.getContext('2d');
const difficulty=document.createElement('div')
difficulty.id='difficulty'
const metrics=document.createElement('p')
metrics.id='metrics'
metrics.hidden=true
$('#actions').before(difficulty)
$('#actions').after(metrics)
let hard=false,animation,stats,lastStats=0,lastScore=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let series
const plays=new Map()
function rotateCourse(){
 const played=plays.get(id)||0
 series.mirrored=played%2===1
 plays.set(id,played+1)
}
function makeRound(){
 series=new Series(id,hard,reduced.matches||root.contains('calm'))
 return id==='court'?new CourtLive(series):id==='runner'?new RunnerLive(series):new LiveRound(id,series)
}
const cues={
 runner:t('Shift lanes, lift one knee or dip slightly. Return to center for each point. No jumping needed.','เปลี่ยนเลน ยกเข่าหรือย่อเล็กน้อย แล้วกลับมายืนกลางเพื่อรับแต้ม ไม่ต้องกระโดด'),
 court:t('Shift and reach sideways at shoulder height or lift both hands to block. Center and lower hands. No ball tracking.','ขยับตัวพร้อมเอื้อมข้างระดับไหล่ หรือยกสองมือบล็อก กลับกลางแล้วลดมือ เกมนี้ไม่ตรวจลูกบาส'),
 orbit:t('Sweep one palm from center as the rings align. Reset to center.','กวาดมือเดียวจากกลางเมื่อวงซ้อนกัน แล้วกลับตรงกลาง'),
 bloom:t('Touch a drifting flower with either wrist. Lower both hands to reset.','ใช้ข้อมือข้างใดก็ได้แตะดอกไม้ที่ลอยอยู่ แล้วลดมือทั้งสองข้าง'),
 skyline:t('Shift toward the open lane, then return to center. No ball needed.','ย้ายน้ำหนักไปเลนที่เปิด แล้วกลับมากลาง ไม่ต้องใช้ลูกบอล'),
 lift:t('Stand in full view. Bend a little, then stand up. Choose touch if bending is uncomfortable.','ยืนให้เห็นทั้งตัว ย่อเล็กน้อยแล้วยืนตรง หากไม่สะดวกให้เลือกฝึกแบบแตะ'),
 relay:t('Mirror the silhouette. Hold briefly, then lower your hands.','ทำท่าตามเงาเหมือนส่องกระจก ค้างสั้น ๆ แล้วลดมือ')
}
const levelNote={
 runner:t('New order, longer holds. Keep the same range.','เปลี่ยนลำดับและค้างนานขึ้น ไม่ต้องย่อลึกกว่าเดิม'),
 court:t('Show both ankles. Add a small step toward the ball.','ให้เห็นข้อเท้าทั้งสอง แล้วก้าวสั้น ๆ ไปทางลูกบอล'),
 orbit:t('Only mint windows count. Try again on the next pulse.','นับเมื่อวงเป็นสีเขียวเท่านั้น พลาดแล้วรอจังหวะถัดไป'),
 bloom:t('Smaller flowers move faster.','ดอกไม้เล็กลงและเคลื่อนเร็วขึ้น'),
 skyline:t('Show your feet. Take one small step to the open lane, then return.','ให้เห็นเท้าทั้งสองข้าง ก้าวสั้น ๆ ไปที่เลนเปิด แล้วกลับเข้ากลาง'),
 lift:t('Hold a little longer, without bending further.','ค้างนานขึ้นอีกนิด ไม่ต้องย่อลึกกว่าเดิม'),
 relay:t('Mirror the highlighted pose. Hold until the bar fills.','ทำตามท่าที่สว่าง ทำค้างจนแถบเต็ม')
}
const stage=gameStage(document,()=>{if(['camera','practice','loading'].includes(mode))pause()})
$('#rotate').textContent=t('↻ Rotate for a wider field or keep playing upright.','↻ หมุนจอแนวนอนเพื่อขยายสนาม หรือเล่นแนวตั้งได้')
$('#safety').textContent=t('Clear space first. Stop if you feel pain or dizziness.','เว้นที่ให้โล่ง หยุดถ้าปวดหรือเวียนหัว')
const setup=t('Prop your device securely and leave room to move.','ตั้งเครื่องให้มั่นคง เว้นพื้นที่ให้ขยับได้')
const copy={
 runner:t('Switch lanes, duck & lift','หลบข้ามเลน ย่อ แล้วยกเข่า'),
 court:t('Defend the hoop','ก้าวข้าง ชูมือบล็อก'),
 orbit:t('Swipe to the pulse','กวาดมือให้ตรงจังหวะ'),
 bloom:t('Chase drifting flowers','เอื้อมเก็บดอกไม้ลอยฟ้า'),
 skyline:t('Read the court and shift lanes','สลับเลนฝึกฟุตเวิร์ก'),
 lift:t('Bend and rise to grow a garden','ย่อแล้วยืนให้สวนเติบโต'),
 relay:t('Mirror a sequence of poses','จำท่าแล้วทำตาม')
}
const bonus={
 orbit:t('on the mint beat','ตรงจังหวะวงสีเขียว'),
 lift:t('for a 1–6 s rep','เมื่อย่อแล้วยืนใน 1–6 วินาที'),
 relay:t('on a clean pose','เมื่อทำท่าถูกโดยไม่พลาด')
}
const lesson=document.createElement('div')
lesson.id='lesson'
$('#panel').prepend(lesson)
const framing={
 orbit:t('Show one open palm in the center. Keep your fingers in frame.','วางฝ่ามือข้างเดียวตรงกลาง ให้เห็นครบทุกนิ้ว'),
 bloom:t('Face the camera, hands down. Leave reaching room on each side.','หันเข้ากล้อง ลดมือ เว้นที่ทั้งสองข้างให้เอื้อมได้'),
 relay:t('Show shoulders, hands and hips. Start with both arms down.','ให้เห็นไหล่ มือ และสะโพก เริ่มจากลดแขนสองข้าง'),
 court:t('Center your hips and shoulders. Lower hands beside your hips.','ให้ไหล่และสะโพกอยู่กลางภาพ ลดมือไว้ข้างสะโพก'),
 skyline:t('Center your shoulders and hips. Make space on both sides.','ยืนให้ไหล่กับสะโพกอยู่กลางภาพ เว้นที่ทั้งสองข้าง')
}
function tutorial(){
 const title=document.createElement('b'),icon=document.createElement('canvas')
 const frame=framingFor(id,hard)
 icon.width=icon.height=32
 icon.setAttribute('aria-hidden','true')
 badge(icon.getContext('2d'),frame)
 title.textContent=frame==='palm'?t('PALM • SEATED OR STANDING','ฝ่ามือ · นั่งหรือยืน'):
  frame==='full'?t('FULL BODY • STAND CENTER','เต็มตัว · ยืนกลางภาพ'):
  ['relay','bloom'].includes(id)?t('UPPER BODY • SEATED OR STANDING','ช่วงบน · นั่งหรือยืน'):t('UPPER BODY • STAND CENTER','ช่วงบน · ยืนกลางภาพ')
 const guidance=frame==='full'&&['court','skyline'].includes(id)?
  t('Lower hands. Keep both ankles visible.','ลดมือ ให้เห็นข้อเท้าทั้งสองข้าง'):
  framing[id]??t('Stand still with shoulders, knees and ankles visible.','ยืนนิ่งให้เห็นไหล่ เข่า และข้อเท้าทั้งสองข้าง')
 lesson.replaceChildren(icon,title,' '+guidance)
 lesson.hidden=false
}
const strip=document.createElement('div')
strip.id='strip'
$('.arena').after(strip)
function scoreboard(){
 const value=mode==='off'&&!difficulty.hidden
  ?t('8 moves · Camera stays local','ครบ 8 ครั้ง · ภาพกล้องอยู่ในเครื่อง')
  :t('Stage ','ด่าน ')+series.stage+' / 3   ·   '+series.points+t(' pts',' แต้ม')+'   ·   ×'+series.streak
 if(strip.textContent!==value)strip.textContent=value
}
function modeOffer(camera){
 const rate=gameRate(id,camera,hard)
 return rate==null?t('Drill · No coins','ฝึกเลน · ไม่มีเหรียญ'):offer(!th,rate)
}
function explain(){
 delete $('#panel').dataset.failure
 tutorial()
 if(rewards)for(const [i,button] of Array.from($('#actions').children).entries()){
  const amount=modeOffer(i===0)
  button.dataset.rate=amount
  button.setAttribute('aria-label',button.textContent+' · '+amount)
 }
 $('#hint').textContent=cues[id]
 $('#status').textContent=(hard?levelNote[id]:setup)+t(' · 100 pts, 150 ',' · 100 แต้ม หรือ 150 ')+(bonus[id]??t('within ','ภายใน ')+(series.interval*1.25/1000).toFixed(2)+t(' s in stage 1',' วิ ในด่านแรก'))
 scoreboard()
}
function levels(){
 difficulty.replaceChildren()
 difficulty.hidden=false
 for(const [value,name] of [[false,t('Relaxed','สบาย ๆ')],[true,t('Challenge','ท้าทาย')]]){
  const button=document.createElement('button')
  button.textContent=name
  button.setAttribute('aria-pressed',String(hard===value))
  button.onclick=()=>{
   hard=value
   round=makeRound()
   for(const b of difficulty.children)b.setAttribute('aria-pressed',String(b===button))
   draw()
   explain()
  }
  difficulty.append(button)
 }
 if(!following&&(id==='runner'||id==='skyline')){
  const alt=document.createElement('button')
  alt.textContent=id==='runner'?t('Lanes only','เฉพาะเลน'):t('Full run','ด่านเต็ม')
  alt.onclick=()=>choose(games.find(g=>g.id===(id==='runner'?'skyline':'runner')))
  difficulty.append(alt)
 }
}
function report(now){
 const {hz,p95,skipped,stale}=stats.report(now)
 metrics.hidden=false
 metrics.textContent=(id==='orbit'?'HAND 21':'POSE 33')+' · '+hz+' Hz · p95 '+p95+' ms · '+t('busy skips ','ข้าม ')+skipped+' · '+t('stale ','ช้า ')+stale
}
function stop(){stage.leave();lesson.hidden=true;delete $('#label').dataset.phase;cancelAnimationFrame(animation);difficulty.hidden=true;++epoch;mode='off';clearInterval(watchdog);if(videoCallback!=null)video.cancelVideoFrameCallback?.(videoCallback);videoCallback=null;canvas.style.pointerEvents='none';cancelAnimationFrame(raf);worker?.terminate();worker=null;detachCamera?.();detachCamera=null;stream?.getTracks().forEach(track=>track.stop());stream=null;video.pause();video.srcObject=null;video.hidden=true;pose=null;ctx.clearRect(0,0,640,480);}
function action(label,cb,primary=false){let b=document.createElement('button');b.textContent=label;b.onclick=cb;if(primary)b.className='primary';$('#actions').append(b);}
const sets=setProgress(()=>sessionStorage)
let following=false
const playlist=$('#playlist')
function openSet(){
 if(!sets.now)return
 following=true
 choose(games.find(g=>g.id===sets.now.id))
}
function listSets(){
 playlist.replaceChildren()
 function option(label,handler){
  const button=document.createElement('button')
  button.textContent=label;button.onclick=()=>{returnFocus=button;handler()};playlist.append(button)
 }
 const title=document.createElement('strong')
 title.textContent=t('3-game set','ชุด 3 เกม')
 playlist.append(title)
 if(sets.now){
  option(t('Continue','เล่นต่อ')+' '+(sets.now.index+1)+'/3 · '+games.find(g=>g.id===sets.now.id).name,openSet)
  option(t('End set','จบชุด'),()=>{sets.clear();listSets()})
 }else{
  option(t('Stay in place','อยู่กับที่'),()=>{sets.start('small');openSet()})
  option(t('Space to step','มีที่ก้าวข้าง'),()=>{sets.start('full');openSet()})
 }
}
listSets()
function choose(g){
 stop()
 const note=$('#setNote')
 note.hidden=!following
 if(following){
  note.textContent=(sets.now.index+1)+'/3   '+playlists[sets.now.name].map(id=>games.find(g=>g.id===id).name).join(' → ')
 }
 $('#summary').hidden=true;$('#target').textContent='';id=g.id;round=makeRound();levels();metrics.hidden=true;practice=0;lastScore=0;$('#gallery').hidden=true;$('#room').hidden=false;$('#title').textContent=g.name;$('#label').textContent=t('SELECT MODE','เลือกโหมด');$('#score').textContent='00 / 08';$('#progress').style.width='0%';$('#actions').replaceChildren();action(t('Enable camera','เปิดกล้อง'),camera,true);action(t('Touch practice','ฝึกแบบแตะ'),startPractice);explain();draw();$('#actions button').focus({preventScroll:true});window.scrollTo(0,0); }
$('#back').onclick=()=>{stop();if(following){following=false;listSets();returnFocus=playlist.children[1]}$('#room').hidden=true;$('#gallery').hidden=false;returnFocus?.focus();};

const colors=['#d7ff63','#80f6ff','#ffb661','#ffa8d0','#b1fc89','#c9afff']
games.slice(0,6).forEach((g,i)=>{
 const b=document.createElement('button')
 b.className='tile'
 b.style.setProperty('--accent',colors[i])
 const title=document.createElement('b'),info=document.createElement('span'),tag=document.createElement('small'),start=document.createElement('i')
 tag.textContent=['01 / RUN','02 / RHYTHM','03 / SPORT','04 / REACH','05 / SQUAT','06 / MIRROR'][i]
 title.textContent=g.name
 info.textContent=copy[g.id]
 start.textContent=i?'▶':t('PLAY  ▶','เริ่มเกม  ▶')
 start.setAttribute('aria-hidden','true')
 b.append(cover(g.id),tag,title,info,start)
 b.onclick=()=>{returnFocus=b;choose(g)}
 $('#games').append(b)
})
const label={rise:t('Stand up comfortably to finish the rep.','กลับมายืนสบาย ๆ เพื่อจบท่า'),retry:t('Wait for the mint ring.','รอวงสีเขียวแล้วลองใหม่'),calibrate:t('Stand or sit steady; lower hands.','อยู่นิ่ง ลดมือให้สบาย'),tracking:t('Tracking paused. Bring landmarks into frame.','พักการตรวจจับ ขยับให้เห็นตัวชัด'),posture:t('Reset to a comfortable upright stance.','กลับท่าสบายก่อนเริ่มใหม่'),distance:t('Recenter after changing distance.','ตั้งท่าใหม่เมื่อเปลี่ยนระยะ'),neutral:t('Return to the starting position.','กลับสู่ท่าเริ่ม'),ready:t('Follow the target.','ทำตามจุดที่สว่าง'),hold:t('Hold briefly…','ค้างสักครู่…'),complete:t('Round completed','จบรอบแล้ว')};
const lostHint={
 shoulders:t('Face the camera with both shoulders in view.','หันเข้ากล้อง ให้เห็นไหล่ทั้งสองข้าง'),
 hips:t('Include both hips in the frame.','จัดภาพให้เห็นสะโพกทั้งสองข้าง'),
 wrists:t('Lower both hands beside your hips so the camera can see your wrists.','ลดมือข้างสะโพก ให้เห็นข้อมือทั้งสองข้าง'),
 knees:t('Keep both knees in view.','ให้กล้องเห็นเข่าทั้งสองข้าง'),
 ankles:t('Adjust the camera to include both ankles.','ปรับมุมกล้องให้เห็นข้อเท้าทั้งสองข้าง')
}
function show(s,slow=false){
 progress(s.score)
 const aligning=s.status==='calibrate',lost=s.status==='tracking'
 const blocked=lost||['posture','distance'].includes(s.status)
 const indicator=$('#label')
 if(indicator.dataset.phase!==s.status){
  indicator.dataset.phase=s.status
  indicator.textContent=blocked?t('Paused','พัก'):aligning?t('Calibrating','ตั้งท่า'):s.status==='hold'?t('Hold','ค้างไว้'):t('Camera','กล้อง')
 }
 $('#target').textContent=aligning?Math.round(s.calibration*100)+'%':blocked?t('Paused','พัก'):
  s.status==='neutral'?t('Reset','กลับจุดเริ่ม'):id==='orbit'?orbitCue(s.target,s.score):['runner','court'].includes(id)?controlName(s.target):id==='lift'?(s.target===1?t('↑ Rise','↑ ยืน'):t('↓ Bend','↓ ย่อ')):s.target<0?left:s.target>0?right:t('Both','สองมือ')
 let hint=label[s.status]
 if(s.status==='distance'&&id==='court'&&!round.baseline)hint=t('Stand centered and step back slightly.','ยืนกลางภาพและถอยเล็กน้อย')
 else if(id==='bloom'&&s.status==='neutral')hint=t('Bring both hands down near your waist.','ลดมือทั้งสองลงใกล้เอวก่อนเก็บดอกต่อไป')
 else if(id==='court'&&s.status==='neutral')hint=t('Center your feet and lower both hands.','กลับมายืนกลาง ลดมือทั้งสองข้าง')
 else if(id==='court'&&s.status==='ready')hint=s.target===0?t('Raise both hands above shoulders.','ยกสองมือเหนือไหล่'):t('Move and reach to that side at shoulder level.','ขยับตัวและเอื้อมไปด้านนั้นระดับไหล่')
 else if(id==='runner'&&s.status==='ready')hint=controlName(s.target)
 else if(id==='orbit'&&(aligning||lost||s.status==='neutral'))hint=t('Hold one palm still in the center ring.','วางฝ่ามือข้างเดียวให้นิ่งในวงกลาง')
 else if(aligning||lost){
  if(['lift','runner'].includes(id)||id==='court'&&hard)hint=t('Stand comfortably with knees and ankles visible.','ยืนสบาย ๆ ให้เห็นเข่าและข้อเท้า')
  else if(id==='skyline')hint=hard?t('Stand still with both feet visible.','ยืนนิ่งให้เห็นเท้าทั้งสองข้าง'):t('Keep shoulders and hips still in view.','อยู่นิ่งให้เห็นไหล่และสะโพก')
  else hint=t('Show shoulders, wrists and hips. Lower both hands.','ให้เห็นไหล่ ข้อมือ และสะโพก ลดมือทั้งสองข้าง')
 }
 if(aligning&&s.calibration>0)hint=t('Hold still until the bar fills.','อยู่นิ่งจนแถบเต็ม')
 if(lost)hint=slow?t('Frame delayed. Wait for the camera.','ภาพจากกล้องช้า รอภาพใหม่สักครู่'):lostHint[missingPair(id,hard,pose)]??hint
 if(blocked)hint=t('Tracking paused · ','หยุดนับชั่วคราว · ')+hint
 if($('#status').textContent!==hint)$('#status').textContent=hint
 if(s.status==='calibrate')$('#progress').style.width=s.calibration*100+'%'
 if(s.finished)finish()
}
function finish(){
 const m=mode
 if(m==='camera')report(performance.now())
 stop();stage.enter('result',false)
 arena(ctx,id,m==='practice'?practice:round,null,false)
 $('#target').textContent='8 / 8';progress(8);scoreboard()
 const summary=$('#summary')
 summary.hidden=false
 $('#summary b').textContent=series.points+' PTS'
 $('#summary span').textContent='×'+series.best+' COMBO'
 try{
  const key='mm.localBest.'+[id,m,hard].join('.')
  const best=Math.max(Number(localStorage.getItem(key))||0,series.points)
  localStorage.setItem(key,String(best))
  $('#summary span').textContent+='   ·   BEST '+best
 }catch{}
 $('#label').textContent=m==='practice'?t('TOUCH PRACTICE','ฝึกแบบแตะ'):t('CAMERA ROUND','รอบกล้อง')
 const screen=epoch
 let result=rewards?finishRound(ticket,series):null
 function showReceipt(){
  $('#hint').textContent=result?.retry
   ?t('Check storage. Retry before leaving this screen.','ตรวจพื้นที่ว่าง แล้วลองบันทึกก่อนออกจากหน้านี้')
   :t('Best combo ×','คอมโบสูงสุด ×')+series.best+(rewards?' · '+goal(!th):'')
  const message=result?.code==='changed'?t('Save or day changed · +0 M','เซฟหรือวันเปลี่ยนแล้ว · +0 M'):receipt(result,!th)
  $('#status').textContent=result?.retry
   ?t('Not saved · Retry before leaving','ยังไม่บันทึก · ลองใหม่ก่อนออก')
   :rewards?message:t('Round complete · ','จบรอบ · ')+series.points+t(' points',' แต้ม')
 }
 showReceipt()
 $('#actions').replaceChildren()
 if(result?.retry)action(t('Retry save','ลองบันทึกอีกครั้ง'),event=>{
  if(screen!==epoch||!result?.retry)return
  result=result.retry()
  showReceipt()
  if(!result.retry){
   event.currentTarget.remove()
   $('#actions button')?.focus({preventScroll:true})
  }
 },true)
 if(following&&sets.complete(id)){
  following=false
  listSets()
  $('#setNote').textContent=sets.now?t('Rest before the next game. Camera off.','พักก่อนเกมถัดไป ปิดกล้องแล้ว'):t('SET CLEAR · 3 / 3 · Rest and drink water.','ผ่านครบ 3 เกมแล้ว พักดื่มน้ำสักหน่อย')
  if(sets.now)action(t('Next · ','ต่อไป · ')+games.find(g=>g.id===sets.now.id).name,openSet,true)
  action(t('Back to games','กลับหน้าเลือกเกม'),()=>$('#back').onclick())
  $('#actions button').focus({preventScroll:true})
  return
 }
 action(m==='practice'?t('Replay touch','เล่นแบบแตะต่อ'):t('Replay with camera','เปิดกล้องเล่นต่อ'),event=>{
  $('#summary').hidden=true;lastScore=0;progress(0)
  if(m==='practice')startPractice(event)
  else camera(event)
 },true)
 action(rewards?t('Change mode','เปลี่ยนโหมด'):t('Play again','เล่นอีกครั้ง'),reset)
 if(rewards)action(t('Upgrade home','อัปบ้าน'),()=>location.assign('/relay/buddy-room/index.html?lang='+(th?'th':'en')+'#upgrade'))
 if(!hard)action(t('Challenge','ท้าทาย'),()=>{hard=true;reset()})
 action(t('Next game','เกมถัดไป'),()=>choose(games[id==='skyline'?1:(games.findIndex(g=>g.id===id)+1)%6]))
 $('#actions button').focus({preventScroll:true})
}
function draw(){
 scoreboard()
 arena(ctx,id,mode==='practice'?practice:round,pose,mode==='camera')
}
function animatePractice(){
 let last=0
 function paint(now){
  if(mode!=='practice')return
  series.advance(now)
  if(now-last>32){draw();last=now}
  animation=requestAnimationFrame(paint)
 }
 animation=requestAnimationFrame(paint)
}
$('#back').textContent=t('‹ Games','‹ เลือกเกม')
const reset=()=>choose(games.find(g=>g.id===id))
const end=()=>action(t('End','จบ'),reset)
const left=t('← Left','← ซ้าย'),right=t('Right →','ขวา →')
const instructions={
 runner:t('Match the signs and reset with Center or Space.','ตามป้ายแล้วกลับกลางด้วยปุ่มกลางหรือ Space'),
 court:t('Move left, right or block, then return to center.','เลือกซ้าย ขวา หรือบล็อก แล้วกลับกลาง'),
 orbit:t('Tap the star or swipe through it. Aim for mint on hard.','แตะดาวหรือปัดผ่านดาว วงเขียวให้โบนัสในโหมดง่าย · โหมดยากต้องตรงจังหวะเขียว'),
 bloom:t('Tap the moving flower or press its direction.','แตะดอกไม้ที่ลอยอยู่หรือกดปุ่มทิศทาง'),
 skyline:t('Visit the starred lane, then return to center.','เลือกเลนที่มีดาว แล้วกลับมาตรงกลาง'),
 lift:t('Plant a seed with ↓ and grow it with ↑.','กด ↓ เพื่อปลูก แล้วกด ↑ ให้ต้นกล้าโต'),
 relay:t('Match the raised hands. Choose the center for both.','เลือกมือที่ยกขึ้น ถ้ายกสองมือให้กดตรงกลาง')
}
function orbitCue(sign,count){
 const dy=orbitGoal(null,count,sign).y-.5
 const arrow=dy<-.035?(sign<0?'↖':'↗'):dy>.035?(sign<0?'↙':'↘'):''
 return arrow?arrow+' '+(sign<0?t('Left','ซ้าย'):t('Right','ขวา')):sign<0?left:right
}
function controlName(n){
 if(id==='runner')return n===2?t('↑ Knee','↑ เข่า'):n===-2?t('↓ Duck','↓ ย่อ'):n===0?t('Center','กลาง'):n===1?right:left
 if(id==='court'&&n===0)return (mode==='practice'?practice:round).step?t('Center','กลาง'):t('↑ Block','↑ บล็อก')
 if(id==='lift')return n<0?t('↓ Plant','↓ ปลูก'):t('↑ Grow','↑ โต')
 return n===-1?left:n===1?right:id==='relay'?t('↑ Both','↑ สองมือ'):t('↑ Center','↑ กลาง')
}
function progress(value){
 if(value>lastScore)ping(value===8?880:series.earned===150?660:430)
 if(value>lastScore&&!reduced.matches&&!root.contains('calm')){
  $('#score').animate?.([{color:'#fff',transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:330})
 }
 lastScore=value
 $('#score').textContent=String(value).padStart(2,'0')+' / 08'
 $('#progress').style.width=value/8*100+'%'
}
function updateTouch(error=false){
 progress(practice.score)
 if(practice.finished){finish();return}
 const target=practice.target
 $('#target').textContent=controlName(target)
 const paired=['runner','court','lift','skyline'].includes(id)
 const step=paired?(practice.step?'2/2':'1/2')+' · ':t('Next · ','ต่อไป · ')
 const retry=id==='orbit'&&hard?t('Wait for mint · ','รอวงสีเขียว · '):t('Try again · ','ลองอีกครั้ง · ')
 $('#status').textContent=(error?retry:'')+step+(id==='orbit'?orbitCue(target,practice.score):controlName(target))
 for(const b of document.querySelectorAll('[data-lane]')){b.textContent=controlName(Number(b.dataset.lane));b.classList.toggle('primary',Number(b.dataset.lane)===target)}
 draw()

}
function hit(input){
 if(mode==='practice'){const ok=practice.hit(input);if(!ok)ping(150);updateTouch(!ok)}
}
function startPractice(resume=false){
 stop();mode='practice';stage.enter('touch',resume!==false)
 if(resume!==true){if(rewards)ticket=beginRound('touch',id,hard);series=new Series(id,hard,reduced.matches||root.contains('calm'));practice=id==='court'?new CourtPractice(series):id==='runner'?new RunnerPractice(series):new Practice(id,series);rotateCourse()}
 $('#label').textContent=t('TOUCH','ฝึกแตะ')
 metrics.hidden=true
 $('#hint').textContent=instructions[id]
 $('#actions').replaceChildren()
 for(const n of id==='runner'?[-1,-2,0,2,1]:['relay','skyline','court'].includes(id)?[-1,0,1]:[-1,1]){
  action(controlName(n),()=>hit(n))
  $('#actions button:last-child').dataset.lane=n
 }
 canvas.style.pointerEvents='auto'
 canvas.style.cursor='pointer'
 canvas.style.touchAction=id==='orbit'?'none':'manipulation'
 action(t('Pause','พัก'),pause);end();updateTouch();animatePractice()
 $('#actions button').focus({preventScroll:true})
}
function point(e){
 const box=canvas.getBoundingClientRect()
 return {x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height}
}
let finger,swiped=false
canvas.addEventListener('pointercancel',()=>{finger=null;swiped=false})
canvas.addEventListener('pointerdown',e=>{
 if(e.isPrimary===false)return
 swiped=false
 if(mode!=='practice'||id!=='orbit')return
 finger=point(e)
 canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointerup',e=>{
 if(e.isPrimary===false||mode!=='practice'||id!=='orbit'||finger==null)return
 const from=finger,{x,y}=point(e)
 finger=null
 if(Math.hypot(x-from.x,y-from.y)>.055){
  swiped=true;updateTouch(!practice.aim(x,y,from))
 }
})
canvas.addEventListener('click',e=>{
 if(swiped){swiped=false;return}
 if(mode!=='practice')return
 const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height
 if(id==='bloom'||id==='orbit')updateTouch(!practice.aim(x,y))
 else if(id==='lift')hit(y<.475?1:-1)
 else if(id==='runner'&&Math.abs(x-.5)<.15)hit(y<.4?2:y>.56?-2:0)
 else if(['relay','skyline','court'].includes(id)&&Math.abs(x-.5)<.12)hit(0)
 else hit(x<.5?-1:1)
})
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
 if(e.key==='Escape'&&['camera','practice'].includes(mode)){pause();return}
 if(mode!=='practice')return
 // Space still activates Pause, End and Back when tabbing through the game.
 if(e.key===' '&&e.target?.closest?.('button:not([data-lane]),a'))return
 const keys=id==='runner'?{ArrowDown:-2,ArrowUp:2,ArrowLeft:-1,ArrowRight:1,' ':0}:id==='lift'?{ArrowDown:-1,ArrowUp:1}:{ArrowLeft:-1,ArrowUp:0,ArrowRight:1}
 if(Object.hasOwn(keys,e.key)){e.preventDefault();hit(keys[e.key])}
})
function pause(){
 if(!['loading','camera','practice'].includes(mode))return
 const touch=mode==='practice';if(mode==='camera')report(performance.now())
 stop();mode='paused';stage.enter('paused',false);series.freeze()
 if(!touch)round.recenter()
 arena(ctx,id,touch?practice:round,null,false);$('#label').textContent=t('PAUSED','พักเกม')
 $('#target').textContent=''
 $('#status').textContent=touch?t('Your round is paused.','พักรอบนี้ไว้แล้ว'):t('Camera off. Resume to recalibrate.','ปิดกล้องแล้ว เมื่อเล่นต่อจะตั้งท่าใหม่')
 $('#actions').replaceChildren()
 action(t('Resume','เล่นต่อ'),()=>touch?startPractice(true):camera(true),true)
 end()
 $('#actions button').focus({preventScroll:true})
}
function fail(reason){
 // Keep a partially played round on this page. Never auto-request camera permission.
 if((mode==='camera'||mode==='loading')&&series.count>0){
  pause()
  $('#status').textContent=t('Camera stopped. Your score is safe. Resume to reconnect and calibrate.','กล้องหยุดทำงาน เก็บคะแนนรอบนี้ไว้แล้ว กดเล่นต่อเพื่อเชื่อมใหม่และตั้งท่า')
  return
 }
 reset()
 $('#panel').dataset.failure='camera'
 $('#actions').children[1].focus({preventScroll:true})
 if(reason?.message==='no-webgl'){
  $('#status').textContent=t('This browser needs WebGL to track movement. Choose touch practice.','เบราว์เซอร์นี้เปิด WebGL ไม่ได้ ลองฝึกแบบแตะได้โดยไม่ใช้กล้อง')
  return
 }
 if(reason?.name==='NotAllowedError'){
  $('#status').textContent=t('Camera denied. Allow in site settings or use touch.','กล้องถูกบล็อก เปิดสิทธิ์ในการตั้งค่าเว็บไซต์ หรือฝึกแบบแตะ')
  return
 }
 $('#status').textContent=t('Camera or tracking unavailable. Try touch practice without the camera.','กล้องหรือโมเดลไม่พร้อม ลองฝึกแบบแตะโดยไม่ใช้กล้อง')
}
// A track can end or stop delivering frames before video.play() resolves.
function guardCamera(source,interrupt){
 const tracks=source.getVideoTracks()
 const timeout=setTimeout(interrupt,8000)
 for(const track of tracks){
  track.addEventListener('ended',interrupt)
  track.addEventListener('mute',interrupt)
 }
 return {
  started(){clearTimeout(timeout)},
  detach(){
   clearTimeout(timeout)
   for(const track of tracks){
    track.removeEventListener('ended',interrupt)
    track.removeEventListener('mute',interrupt)
   }
  }
 }
}
async function camera(resume=false){
 stop()
 if(resume!==true){if(rewards)ticket=beginRound('camera',id,hard);round=makeRound();rotateCourse();if(round.body)round.body.mirrored=series.mirrored}
 stats=new TrackingStats()
 lastStats=0
 metrics.hidden=true
 $('#hint').textContent=cues[id]
 const token=epoch,gate=new FrameGate()
 mode='loading';stage.enter('camera',resume!==false);scoreboard()
 $('#actions').replaceChildren()
 action(t('Cancel','ยกเลิก'),reset)
 $('#status').textContent=t('Loading local model…','กำลังโหลดโมเดลในเครื่อง…')
 $('#label').textContent=t('CAMERA','กล้อง')
 let lastFrame=0,lastVisible=0
 try{
  if(!navigator.mediaDevices?.getUserMedia||!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)throw Error()
  // The vision SDK still needs a WebGL context for image input with the CPU delegate.
  const testCanvas=new OffscreenCanvas(1,1)
  const probe=testCanvas.getContext('webgl2')||testCanvas.getContext('webgl')
  if(!probe)throw new Error('no-webgl')
  probe.getExtension('WEBGL_lose_context')?.loseContext()
  worker=new Worker(new URL('./worker.mjs',import.meta.url))
  let resolve,reject
  const ready=new Promise((a,b)=>{resolve=a;reject=b})
  worker.onmessage=({data:m})=>{
   if(token!==epoch)return
   if(m.type==='ready')resolve()
   else if(m.type==='error'){reject(Error());if(mode==='camera')fail()}
   else if(m.type==='result'&&mode==='camera'&&gate.release(m.time)){
    lastFrame=performance.now()
    const slow=lastFrame-m.time>250
    pose=slow?null:m.pose
    const result=trackFrame(round,pose,m.time,lastFrame,lastVisible)
    const usable=!['tracking','distance','posture'].includes(result.status)&&
     (result.status!=='calibrate'||result.calibration>0)
    stats.record(m.time,lastFrame,usable)
    if(lastFrame-lastStats>=600){report(lastFrame);lastStats=lastFrame}
    if(usable)lastVisible=lastFrame
    show(result,slow)
    if(mode==='camera')draw()
   }
  }
  worker.onerror=()=>{reject(Error());if(token===epoch&&mode==='camera')fail()}
  worker.postMessage({type:'init',hand:id==='orbit'})
  const timeout=setTimeout(()=>reject(Error()),30000)
  try{await ready}finally{clearTimeout(timeout)}
  if(epoch!==token)return
  $('#status').textContent=t('Allow camera access','อนุญาตกล้อง')
  const source=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30,max:60}},audio:false})
  if(epoch!==token){source.getTracks().forEach(x=>x.stop());return}
  stream=source
  const interrupt=()=>{
   if(epoch!==token)return
   pause()
   $('#status').textContent=t('Camera interrupted. Resume to reconnect or exit for touch practice.','กล้องขาดสัญญาณ กดเล่นต่อเพื่อเชื่อมใหม่ หรือออกไปเลือกฝึกแบบแตะ')
  }
  const guard=guardCamera(source,interrupt)
  detachCamera=guard.detach
  if(!source.getVideoTracks().some(track=>track.readyState==='live'))return interrupt()
  video.srcObject=source;video.hidden=false
  await video.play()
  if(epoch!==token)return
  mode='camera';lastFrame=lastVisible=performance.now()
  guard.started()
  $('#actions').replaceChildren()
  action(t('Pause','พัก'),pause)
  action(t('Recenter','ตั้งท่าใหม่'),()=>{round.recenter();pose=null;show(round.view());draw()})
  end();show(round.view())
  watchdog=setInterval(()=>{
   if(epoch!==token)return
   const age=performance.now()-lastFrame
   if(age>3000||performance.now()-lastVisible>14000){
    pause()
    $('#status').textContent=age>3000?
     t('Camera stopped sending frames. Resume to reconnect.','กล้องหยุดส่งภาพ กดเล่นต่อเพื่อเชื่อมใหม่'):
     t('Tracking lost. Camera off. Return to the frame and press Resume.','จับท่าไม่ได้ จึงปิดกล้องแล้ว กลับเข้ากรอบแล้วกดเล่นต่อ')
    return
   }
   if(age>250&&round.status!=='tracking'){pose=null;show(round.pause(),true);draw()}
  },100)
  function schedule(){
   if(video.requestVideoFrameCallback)videoCallback=video.requestVideoFrameCallback(loop)
   else raf=requestAnimationFrame(loop)
  }
  async function loop(now,metadata){
   if(epoch!==token||mode!=='camera')return
   schedule()
   const stamp=metadata?.mediaTime??(video.getVideoPlaybackQuality?.().totalVideoFrames||video.currentTime)
   if(video.readyState<2)return
   if(stamp>gate.previous&&gate.pending!==null)stats.skipped++
   if(!gate.offer(stamp,now))return
   try{
    const bitmap=await createImageBitmap(video,{resizeWidth:480,resizeHeight:360})
    if(epoch!==token){bitmap.close();return}
    worker.postMessage({type:'frame',bitmap,time:now},[bitmap])
   }catch{if(epoch===token)fail()}
  }
  schedule()
 }catch(error){if(epoch===token)fail(error)}
}
function leave(){
 if(['practice','camera','loading'].includes(mode))pause()
}
addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})

if(new URLSearchParams(location.search).get('quick')==='1'){
 const url=new URL(location.href)
 url.searchParams.delete('quick')
 history.replaceState(null,'',url)
 choose(games.find(g=>g.id==='bloom'))
 startPractice()
}
