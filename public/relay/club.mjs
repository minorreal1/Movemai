import {readLang,useLang} from './match-language.mjs'
import {downloadCalendar} from './match-calendar.mjs'
import {localStamp, instant} from './match-schedule.mjs'
const query=new URLSearchParams(location.search), en=readLang()==='en', lang=en?'en':'th'
const t=(th,eng)=>en?eng:th, $=id=>document.getElementById(id)
useLang(lang)
const allowed=new Map([
 ['kk-paostadium','Khon Kaen Provincial Stadium'],['thung-sang','Bueng Thung Sang Public Park'],
 ['sithan','Bueng Sithan Walkway, KKU'],['kku-basket4','KKU Basketball Courts (4 Courts)'],
 ['kku-tennis','KKU Kan Kalapaphruek Tennis Courts']
])
const sports={football:'ฟุตบอล',walking:'เดิน',running:'วิ่ง',basketball:'บาสเกตบอล',cycling:'จักรยาน',tennis:'เทนนิส'}
const sportName=k=>en?k[0].toUpperCase()+k.slice(1):sports[k]
const label=v=>en?(v.nameEN||allowed.get(v.id)):v.nameTH
const selected=query.get('venue')
const initialSport=query.get('sport')
const venueQuery=allowed.has(selected)?'&venue='+selected:''
const alt=(en?'th':'en')+venueQuery+(Object.hasOwn(sports,initialSport)?'&sport='+initialSport:'')
$('app').innerHTML=`
<nav><a href="/relay/match.html?lang=${lang}${venueQuery}">← Move Match</a><a href="/?lang=${lang}">${t('หน้าหลัก','Home')}</a><a href="?lang=${alt}">${t('EN','ไทย')}</a></nav>
<header>
<svg aria-hidden="true" viewBox="0 0 240 300" fill="none" stroke="currentColor" stroke-width="3">
<rect x="6" y="4" width="228" height="292" rx="6"/><path d="M6 150h228M34 4v292M206 4v292M34 62h172M34 238h172M120 62v176" /><circle cx="120" cy="150" r="43"/></svg>
<span class="badge">Preview</span><h1>Move Match</h1>
<p>${t('ตารางส่วนตัวนี้ซิงก์กับบัญชีเจ้าของเท่านั้น แยกจากกลุ่มทดลองในเครื่อง คนอื่นเข้าร่วมไม่ได้ อย่าแชร์รหัสหรือข้อมูลนัด','This private schedule syncs to the owner account. Local practice groups stay separate. Others cannot join. Keep codes and sessions private.')}</p>
<a href="/privacy.html?lang=${lang}">${t('ข้อมูลที่ซิงก์','What gets synced')} ↗</a></header>
<p id="status" role="status" tabindex="-1"></p>
<div id="secret" hidden class="secret" tabindex="-1">
<div class="row"><strong id="token"></strong><button id="hide">${t('ซ่อนรหัส','Dismiss')}</button></div>
<p>${t('แสดงครั้งเดียว ห้ามแชร์ รหัสหมดอายุใน 24 ชั่วโมงหรือเมื่อเริ่มนัด แล้วแต่ว่าอย่างใดถึงก่อน','Shown once. Do not share. Expires in 24 hours or at the start, whichever comes first.')}</p></div>
<div class="shortcuts"><a href="#create">+ ${t('สร้างนัด','Create')}</a><a href="#join">${t('ทดสอบรหัส','Code test')}</a><a href="#agenda">${t('ตารางนัด','My schedule')}</a></div>
<div class="grid"><div class="col">
<form id="create" autocomplete="off">
<h2>${t('สร้างนัดส่วนตัว','Plan a session')}</h2>
<p class="hint">${t('นัดทดลองล่วงหน้าได้ 30 วัน ไม่ใช่การจองสนาม โปรดตรวจเวลาเปิดกับสถานที่','Plan up to 30 days ahead. No venue booking. Check opening times with the facility.')}</p>
<label>${t('สถานที่','Venue')}<select id="venue" required></select></label>
<label>${t('กีฬา','Sport')}<select id="sport" required></select></label>
<div class="when"><label>${t('วันที่','Date')}<input type="date" id="date" required></label>
<label>${t('เวลาไทย','Time')} · ICT<input type="time" id="time" required></label></div>
<label>${t('จำนวนคนที่วางแผนไว้ (2–20)','Planned group size (2–20)')}<input type="number" id="capacity" inputmode="numeric" value="4" min="2" max="20" required></label>
<button class="primary" disabled>${t('สร้างนัดส่วนตัว','Create private session')}</button></form>
<form id="join" autocomplete="off"><h2>${t('ตรวจรหัสของฉัน','Check my code')}</h2>
<p class="hint">${t('ตรวจว่ารหัสของนัดที่สร้างไว้ยังใช้ได้หรือไม่ ไม่มีการเข้ากลุ่มหรือส่งคำเชิญ','Check whether a code from your own schedule is still active. No one joins or gets invited.')}</p>
<label>${t('รหัส 12 ตัว','12-character code')}<input name="code" id="code" autocomplete="off" spellcheck="false" autocapitalize="characters" pattern="[a-fA-F0-9]{12}" maxlength="12" minlength="12" required></label>
<button disabled>${t('ตรวจรหัส','Check code')}</button></form>
</div><section id="agenda"><div class="row"><h2>${t('ตารางส่วนตัว','My schedule')}</h2><button id="reload">${t('โหลดใหม่','Reload')}</button></div>
<p class="hint">${t('เวลาไทย · สูงสุด 12 นัด · ไฟล์ .ics เก็บนัด 1 ชั่วโมง ไม่มีรหัสเชิญและไม่ซิงก์การแก้ไข','Thailand time · Up to 12 sessions. One-hour .ics copies exclude codes and won’t sync changes.')}</p><div id="list"></div></section></div>`

let venues=[], busy=false, online=false
const find=id=>venues.find(v=>v.id===id)
const day=86400000
function bounds(){
 $('date').min=localStamp(Date.now()).slice(0,10)
 $('date').max=localStamp(Date.now()+30*day).slice(0,10)
}
bounds()
$('date').value=localStamp(Date.now()+day).slice(0,10)
$('time').value='17:00'
function choices(){
 const v=find($('venue').value)
 if(!v)return
 $('sport').replaceChildren(...v.sports.map(k=>new Option(sportName(k),k)))
}
$('venue').onchange=choices
const errors={
 auth:t('กรุณาเข้าสู่ระบบด้วยบัญชีเจ้าของ','Sign in with the owner account.'),
 offline:t('ยืนยันข้อมูลไม่ได้ โหลดรายการใหม่ก่อนทำซ้ำ','Could not confirm changes. Reload before trying again.'),
 duplicate:t('มีนัดนี้แล้ว','This session already exists.'),
 invalid:t('ตรวจสถานที่ กีฬา จำนวน และเวลาใน 30 วันข้างหน้า','Check the venue, sport, group size and start within 30 days.'),
 rate:t('ลองบ่อยเกินไป กรุณารอหนึ่งนาที','Too many attempts. Wait a minute.'),
 unavailable:t('นัดหรือรหัสนี้ไม่พร้อมใช้ อาจหมดอายุหรือปิดรับแล้ว','Session or code unavailable, expired or locked.'),
 self:t('รหัสของคุณยังใช้ได้ ไม่มีการเพิ่มผู้ร่วม','Your code is active. No guests were added.'),
 full:t('นัดนี้เต็มแล้ว','This session is full.'),
 conflict:t('ข้อมูลขัดกัน โปรดโหลดใหม่และตรวจตาราง','Conflict. Reload and check the schedule.'),
 forbidden:t('บัญชีนี้ไม่มีสิทธิ์ทำรายการ','This account cannot perform that action.'),
 limit:t('ถึงจำนวนสูงสุด 12 นัดแล้ว','The 12-session limit has been reached.')
}
const actions={lock:t('ปิดรหัส','Lock code'),unlock:t('เปิดรหัส','Unlock code'),rotate:t('ออกรหัสใหม่','Replace code'),
 cancel:t('ยกเลิกนัด','Cancel session'),report:t('รายงานและออก','Report and leave'),leave:t('ออกจากนัด','Leave')}
const confirmText={
 cancel:t('ยกเลิกนัดนี้สำหรับทุกคนหรือไม่?','Cancel this session for everyone?'),
 rotate:t('รหัสเดิมจะใช้ไม่ได้ ต้องการออกรหัสใหม่หรือไม่?','Replace and invalidate the current code?'),
 leave:t('ออกจากนัดนี้หรือไม่?','Leave this session?'),
 report:t('รายงานแล้วจะออกจากนัดและปิดรับสมาชิกถาวร ยืนยันหรือไม่?','Report, leave, and permanently lock admission?')}
function elem(tag,content,cls){
 const el=document.createElement(tag);if(content)el.textContent=content;if(cls)el.className=cls;return el
}
function display(rows){
 const list=$('list')
 list.replaceChildren()
 if(!rows.length){
  const card=elem('div',null,'empty')
  card.append(elem('h3',t('ยังไม่มีนัด','Nothing scheduled')),elem('p',t('เลือกสนามและเวลาเพื่อสร้างนัดแรก','Choose a venue and time to create your first session.'),'hint'))
  list.append(card);return
 }
 for(const p of rows.slice().sort((a,b)=>instant(a)-instant(b))){
  const v=find(p.venue)
  if(!v?.sports.includes(p.sport)||!Number.isFinite(instant(p)))throw Error('offline')
  const card=elem('article'),when=elem('div',null,'day'),about=elem('div'),controls=elem('div',null,'controls')
  const start=new Date(instant(p))
  when.append(elem('b',p.date.slice(-2)),start.toLocaleDateString(en?'en-GB':'th-TH',{month:'short',year:'2-digit',timeZone:'Asia/Bangkok'}),elem('span',p.time))
  about.append(elem('small',p.host?t('ผู้จัด','Host'):t('สมาชิก','Member')),elem('h3',label(v)),elem('p',sportName(p.sport)+' · '+t('วางแผน '+p.capacity+' คน','Planned for '+p.capacity)+' · '+(p.locked?t('ปิดรหัส','Code locked'):t('เฉพาะฉัน','Private'))))
  const download=elem('button',t('ปฏิทิน .ics','Calendar .ics'),'calendar')
  const feedback=elem('small',null,'calendar-result')
  feedback.setAttribute('role','status')
  download.onclick=()=>downloadCalendar({date:p.date,time:p.time,sportName:sportName(p.sport),venueName:label(v),kind:'owner',en},feedback)
  controls.append(download)
  for(const action of p.host?[p.locked?'unlock':'lock','rotate','cancel']:['leave','report']){
   const b=elem('button',actions[action],['cancel','report'].includes(action)?'warn':'')
   b.onclick=()=>{if(!confirmText[action]||window.confirm(confirmText[action]))sync({action,id:p.id})}
   controls.append(b)
  }
  controls.append(feedback)
  card.append(when,about,controls);list.append(card)
 }
}
function note(text,error=false){
 $('status').textContent=text;$('status').className=error?'error':''
 if(error)$('status').focus()
}
function clearCode(){
 $('code').value='';$('token').textContent='';$('secret').hidden=true
}
$('hide').onclick=clearCode
window.addEventListener('pagehide',clearCode)
function enable(){
 for(const btn of document.querySelectorAll('.grid button'))btn.disabled=busy||(!online&&btn.id!=='reload')
 $('list').setAttribute('aria-busy',String(busy))
}
async function sync(body){
 if(busy)return
 clearCode();busy=true;enable();note(t('กำลังซิงก์…','Syncing…'))
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000)
 const request={signal:controller.signal,credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store'}
 try{
  if(!venues.length){
   const res=await fetch('/relay/venues.json',request)
   if(!res.ok)throw Error('offline')
   venues=(await res.json()).filter(v=>allowed.has(v.id))
   if(!venues.length)throw Error('offline')
   $('venue').replaceChildren(...venues.map(v=>new Option(label(v),v.id)))
   if(find(selected))$('venue').value=selected
   choices()
   if(find(selected)?.sports.includes(initialSport))$('sport').value=initialSport
  }
  const res=await fetch('/api/club',body?{...request,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:request)
  const data=await res.json()
  if(Object.hasOwn(errors,data?.error))throw Error(data.error)
  if(!res.ok||!Array.isArray(data?.parties))throw Error('offline')
  display(data.parties);online=true;bounds()
  note(body?t('บันทึกตารางส่วนตัวแล้ว','Private schedule updated.'):t('ซิงก์กับบัญชีแล้ว','Synced with this account.'))
  if(['create','rotate'].includes(body?.action)&&/^[A-F0-9]{12}$/.test(data.code)){
   $('token').textContent=data.code;$('secret').hidden=false;$('secret').focus()
  }else if(body)$('status').focus()
 }catch(e){
  const key=Object.hasOwn(errors,e.message)?e.message:'offline'
  if(['auth','offline','forbidden','conflict'].includes(key)||!body){online=false;$('list').replaceChildren()}
  if(key==='self'&&body?.action==='join'){note(errors.self);$('status').focus()}
  else note(errors[key],true)
 }finally{clearTimeout(timer);busy=false;enable()}
}
$('reload').onclick=()=>sync()
$('create').onsubmit=e=>{
 e.preventDefault()
 const data={action:'create',venue:$('venue').value,sport:$('sport').value,date:$('date').value,time:$('time').value,capacity:$('capacity').valueAsNumber}
 const ms=instant(data)-Date.now()
 if(!(ms>0&&ms<=30*day)){bounds();note(errors.invalid,true);return}
 if(online)sync(data)
}
$('join').onsubmit=e=>{e.preventDefault();if(online)sync({action:'join',code:$('code').value.toUpperCase()})}
sync()
