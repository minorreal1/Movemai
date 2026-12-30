import {gameRate} from '/relay/economy.mjs'
import {mountStats,priceTable} from './stats.mjs'
import {today,wallet,offer,goal,beginRound,finishRound,receipt} from '/relay/practice.mjs'
import {STARTERS,progress,available} from '/relay/buddy-room/life.mjs'
import {trial,balanceLabel,switchControl,PREF,VERSION,wearing,KEY,BUDDIES,derive,read,choose,transact,buddyProgress,DAY_CAP} from '/relay/buddy-room/save-slot.mjs'
import {portrait,profile,storageKey} from '/relay/buddy-room/nursery.mjs'
function buddyArt(b){
 const style=profile(b),save=state(),data=derive(save.events)
 const level=progress(style,data.experience[b],data.care[b]).stage
 if(!available(style.variant,level))style.variant=0
 const svg=portrait(b,style,wearing(save,b)).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
const $=id=>document.getElementById(id), park=$('park'), panel=$('panel'), root=document.documentElement
const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
const put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
const L='mm-club-language',B=PREF
let lang=(new URLSearchParams(location.search).get('lang')||get(L))==='en'?'en':'th'
let id=BUDDIES.includes(get(B))?get(B):read(get(KEY)).buddy,clearGame,timeout
const t=(th,en)=>lang==='th'?th:en
const names=[['ไมโล','Milo'],['บริติช','British'],['คอร์กี','Corgi'],['ชิบะ','Shiba'],['แมวสลิด','Tabby'],['จิ้งจอก','Fox'],['ฮอลแลนด์ลอป','Holland Lop'],['ค็อกคาเทล','Cockatiel'],['หงส์หยก','Budgie'],['แฮมสเตอร์','Hamster'],['คาปิบาร่า','Capybara'],['ลิง','Monkey'],['เต่า','Turtle']]
const name=b=>t(...names[BUDDIES.indexOf(b)]),route=p=>'/'+p+'?lang='+lang
const state=()=>choose(read(get(KEY),id),id)
const intro=KEY+'-intro'
const quickRate=gameRate('bloom',false,false)
const bloomIcon='<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#f16a7c" d="M5 1h6v3h3v2h2v5h-4v3h-2v2H6v-2H4v-3H0V6h2V4h3z"/><path fill="#ffc2bf" d="M6 1h4v5H6zM1 6h5v4H1zm9 0h5v4h-5zm-5 5h6v3H5z"/><path fill="#812f54" d="M6 4h4v2h2v4h-2v2H6v-2H4V6h2z"/><path fill="#ffd85d" d="M6 6h4v4H6z"/><path fill="#fffce4" d="M6 6h2v2H6z"/></svg>'
function quick(){
 const href=$('launchNow').href
 function go(){put(intro,'done');location.assign(href)}
 if(get(intro)||get(B)||get(KEY)){go();return}
 const trialHelp=trial&&wallet()
 show('Bloom Reach',
  '<div class="quickGuide"><div class="quickBrief"><div class="quickRule">'+bloomIcon+
  '<span>'+t('เก็บ 8 ดอก แตะที่ดอกไม้หรือกดลูกศรซ้ายขวาตามตำแหน่ง','Tap 8 flowers or press the arrow on the flower’s side.')+'</span></div>'+
  '<div id="quickPay"></div>'+
  '<button id="skip">'+t('เล่นเลย','Play now')+' <span aria-hidden="true">▶︎</span></button>'+
  (trialHelp?'<button id="quickSave">'+t('อยากเก็บเหรียญ? ดูเซฟฝึกซ้อม','Want coins? View practice save')+'</button>':'')+
  '</div><div class="quickPals"><p id="pickHint">'+t('หรือแตะคู่หูเพื่อเริ่มเล่น','Or tap a buddy to start')+'</p>'+
  '<div class="roster" role="group" aria-labelledby="pickHint">'+STARTERS.map(b=>'<button data-id="'+b+'" aria-label="'+t('เล่นกับ ','Play with ')+name(b)+'"><img alt="" src="'+buddyArt(b)+'">'+name(b)+'</button>').join('')+'</div></div></div>')
 refreshMission()
 if(trialHelp)$('quickSave').onclick=()=>$('wallet').click()
 panel.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{put(B,btn.dataset.id);go()})
 $('skip').onclick=go
}
$('launchNow').onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();quick()}}
let refreshStats
function refreshMission(){
 const w=wallet(),en=lang==='en',bonus=offer(en,quickRate)
 refreshStats?.(w)
 $('coins').textContent=w?.balance??t('ดูไม่ได้','Unavailable')
 $('wallet').ariaLabel=t('สถิติของฉัน','Personal stats')+' · '+(trial?t('เหรียญทดสอบ','Test coins'):t('เหรียญฝึกซ้อม','Practice coins'))+' '+$('coins').textContent
 const count=w?t('วันนี้ ','Today ')+w.count:t('บันทึกไม่ได้','Not saved')
 $('daily-count').textContent=count
 $('daily').ariaLabel=t('สถิติของฉัน','Personal stats')+' · '+count+(w?t(' รอบ',w.count===1?' round':' rounds'):'')
 $('nowNote').textContent=t('แตะดอกไม้ 8 ดอก · ไม่ใช้กล้อง · ','Tap 8 flowers · No camera · ')+bonus
 if($('quickPay'))$('quickPay').textContent=t('ไม่ใช้กล้อง · ','No camera · ')+bonus
 $('goal').textContent=goal(en)
 for(const link of document.querySelectorAll('[data-earns]'))link.textContent=link.dataset[lang]+' · '+offer(en,link.closest('a').href.includes('warmup')?'32–56':link.closest('a').href.includes('gift')?20:'8–26')
}
setInterval(refreshMission,30000)
window.addEventListener('mm-balance',refreshMission)
function show(title,html){
 refreshStats=null
 $('close').ariaLabel=t('ปิด','Close')
 panel.querySelector('h2').textContent=title;$('body').innerHTML=html
 if(!panel.open)panel.showModal()
 else $('close').focus({preventScroll:true})
 panel.scrollTop=0;$('body').scrollTop=0
}
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel)panel.close()}
panel.onclose=()=>{if(!panel.open){refreshStats=null;$('body').replaceChildren()}}
function render(){
 root.lang=lang;$('lang').ariaLabel=t('เปลี่ยนเป็นภาษาอังกฤษ','Switch to Thai');root.classList.toggle('calm',get('mm-calm')==='yes');put(L,lang)
 const s=state(),p=buddyProgress(s);
 for(const el of document.querySelectorAll('[data-th]'))el.textContent=el.dataset[lang];
 for(const el of document.querySelectorAll('[data-route]')){const u=new URL(el.getAttribute('href'),location.origin);u.searchParams.set('lang',lang);el.href=u.pathname+u.search+u.hash;}
 $('avatar').src=$('pet').src=buddyArt(id);$('petname').textContent=name(id);$('lv').textContent='Lv. '+p.level;$('xp').value=p.progress; $('buddyLevel').textContent=name(id)+' · Lv. '+p.level; $('buddyXp').textContent=p.progress+' / '+p.max+' XP'
 refreshMission()
 const caption=$('wallet').querySelector('small')
 if(caption&&trial)caption.textContent=t('ทดสอบ','TEST')
 $('lang').textContent=t('EN','TH');$('settings').ariaLabel=t('ตั้งค่า','Settings');$('profile').ariaLabel=t('เปลี่ยนคู่หู','Switch buddy');
 $('buddy').ariaLabel=t('ทักทาย ','Greet ')+name(id);
 $('model').textContent='MoveMate'
 $('start').onclick=play
}
window.addEventListener('storage',e=>{if(e.key===null||[KEY,B,storageKey(id)].includes(e.key)){if(BUDDIES.includes(get(B)))id=get(B);render()}})
$('lang').onclick=()=>{lang=t('en','th');const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);render()}
$('switch').onclick=$('profile').onclick=()=>{
 show(t('เลือกคู่หู','Pick a buddy'),'<div class="roster">'+STARTERS.map(b=>'<button aria-pressed="'+(b===id)+'" data-id="'+b+'"><img alt="" src="'+buddyArt(b)+'">'+name(b)+'</button>').join('')+'</div>')
 panel.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{id=btn.dataset.id;put(B,id);panel.close();render();$('buddy').click()})
}
$('buddy').onclick=()=>{
 const b=$('buddy');b.classList.remove('hop');void b.offsetHeight;b.classList.add('hop')
 $('reaction').textContent=[t('ไปกันเลย!','Let’s go!'),t('ไฮไฟว์!','High five!'),t('เล่นกันไหม?','Play a round?'),'♥'][Math.floor(Math.random()*4)]
 clearTimeout(timeout);timeout=setTimeout(()=>{$('reaction').textContent='';b.classList.remove('hop')},1350)
}
$('daily').onclick=$('wallet').onclick=()=>{
 const en=lang==='en'
 show(t('สถิติของฉัน','Personal stats'),'<div class="statsBlock"><p role="status" id="statsSummary"></p>'+
 '<section id="activityStats"></section><p>'+t('เฉพาะรอบรับเครดิตในเซฟนี้ · วันตามเวลาไทย · นาที:วินาที ไม่รวมช่วงพัก · — ไม่มีข้อมูล','Credited rounds on this save · Bangkok dates · min:sec excluding breaks · — unavailable')+'</p>'+
 '<details><summary>'+t('เหรียญต่อรอบ','Practice coin rates')+'</summary>'+priceTable(en)+
 '<p>'+t('Move Play ครบ 8 ท่า · Prompt Move จับเวลาครบ 4 / 7:45 / 10 นาที รับ 32 / 48 / 56 M · Gift Catch รับอย่างน้อย 1 ชิ้นแล้วเล่นจบ และเกมคลาสสิกที่จบ รับ 20 M','Move Play · 8 moves. Prompt Move · finish 4 / 7:45 / 10 min for 32 / 48 / 56 M. Complete Gift Catch with a catch or finish Classic for 20 M.')+'</p>'+
 '<p>'+t('สูงสุด 6 รอบต่อวัน ไม่ต้องรีบหรือฝืน · GPS ทดลองและการนัดหมายไม่มีรางวัล · เหรียญใช้ได้เฉพาะในเกม','Up to six rounds a day. Rest whenever needed. GPS pilot and plans earn no coins. No cash value.')+'</p></details>'+
 '<button class="row" id="launch">'+t('เริ่มเล่น','Start playing')+' ▶</button><a class="row" id="statsGoal" href="'+route('relay/buddy-room/index.html')+'#upgrade"></a></div>')
 // Keep the selected period and focus when another tab updates the ledger.
 const updateHistory=mountStats($('activityStats'),en,trial)
 let last
 refreshStats=w=>{
  const day=today()
  if(last&&last.raw===w?.raw&&last.id===id&&last.day===day)return
  last={raw:w?.raw,id,day}
  $('statsGoal').textContent=goal(en)+' ↗'
  $('statsSummary').textContent=w
   ? name(id)+' · '+buddyProgress(w.state,id).xp+' XP · '+t('รอบวันนี้ ','Today ')+w.count+' / '+DAY_CAP
   : t('อ่านเซฟไม่ได้ กรุณาตรวจสิทธิ์จัดเก็บ','Cannot read save. Check storage access.')
  $('activityStats').hidden=!w
  updateHistory(w?.data.history??[],day)
 }
 refreshStats(wallet())
 const slot=document.createElement('p'),button=document.createElement('button')
 slot.setAttribute('role','status');button.className='row'
 switchControl(t,slot,button)
 $('body').prepend(slot,button)
 $('launch').onclick=quick
}
$('settings').onclick=()=>{
 show(t('ตั้งค่า','Settings'),'<a class="row" id="deviceCheck" href="'+route('island/device-check.html')+'">'+t('เช็กอุปกรณ์ · GPS เข็มทิศ กล้อง','Device Check · GPS, compass, camera')+' ›</a><button class="row" id="calm">'+t('ลดการเคลื่อนไหว','Reduce motion')+' · '+(root.classList.contains('calm')?t('เปิด','On'):t('ปิด','Off'))+'</button><a class="row" href="'+route('island/field-motion/index.html')+'">'+t('เล่นผ่านกล้อง','Camera games')+' ›</a><a class="row" href="/privacy.html">'+t('ความเป็นส่วนตัว','Privacy')+' ›</a><a class="row" href="/relay/credits.txt">'+t('เครดิต','Credits')+' ›</a>')
 $('calm').onclick=()=>{put('mm-calm',root.classList.contains('calm')?'no':'yes');render();$('settings').onclick()}
}
$('model').onclick=()=>{location.href=route('relay/buddy-room/index.html')}
async function play(){
 if(panel.open)panel.close()
 try{await import('/island/play.js');if(park.hidden)return;park.hidden=true;$('arcade').hidden=false
 let ticket
 clearGame=window.openPlay($('arcade'),exit,()=>receipt(finishRound(ticket),lang==='en'),()=>{ticket=beginRound('classic')},()=>offer(lang==='en'))
 history.pushState({arcade:true},'','#play')
 }catch{location.href=route('island/field-motion/index.html')}
}
function exit(){if(history.state?.arcade)history.back();else closeGame()}
function closeGame(){clearGame?.();clearGame=null;$('arcade').replaceChildren();$('arcade').hidden=true;park.hidden=false;render();$('start').focus({preventScroll:true})}
window.addEventListener('popstate',()=>{if(park.hidden)closeGame();else if(location.hash==='#play'){history.replaceState(null,'',location.pathname+location.search);play()}})
window.addEventListener('pageshow',()=>{if(!park.hidden){if(BUDDIES.includes(get(B)))id=get(B);render()}})
render()
if(location.hash==='#play'){history.replaceState(null,'',location.pathname+location.search);play()}
