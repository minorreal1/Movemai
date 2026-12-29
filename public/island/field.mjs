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
function quick(){
 const href=$('launchNow').href
 function go(){put(intro,'done');location.assign(href)}
 if(get(intro)||get(B)||get(KEY)){go();return}
 show(t('เลือกคู่หูแล้วเล่นเลย','Pick a MoveMate and play'),'<p>'+t('แตะตามเป้า 8 ครั้ง ไม่ต้องใช้กล้อง เปลี่ยนคู่หูทีหลังได้','Tap 8 targets. No camera. Switch buddies any time.')+'</p><div class="roster">'+STARTERS.map(b=>'<button data-id="'+b+'"><img alt="" src="'+buddyArt(b)+'">'+name(b)+'</button>').join('')+'</div><button id="skip" class="row">'+t('ข้าม ไปเล่นเลย','Skip and play')+' ▶</button>')
 panel.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{put(B,btn.dataset.id);go()})
 $('skip').onclick=go
}
$('launchNow').onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();quick()}}
let refreshStats
function refreshMission(){
 const w=wallet(),en=lang==='en',bonus=offer(en,'8–14')
 refreshStats?.(w)
 $('coins').textContent=w?.balance??t('ดูไม่ได้','Unavailable')
 $('wallet').ariaLabel=t('สถิติของฉัน','Personal stats')+' · '+(trial?t('เหรียญทดสอบ','Test coins'):t('เหรียญฝึกซ้อม','Practice coins'))+' '+$('coins').textContent
 $('daily-count').textContent=w?(w.count?'1 / 1 ✓':'0 / 1'):t('บันทึกไม่ได้','Not saved')
 $('nowNote').textContent=t('วันนี้ ','Today ')+(w?.count?'1/1 ✓':'0/1')+t(' · แตะ 8 เป้า ไม่ใช้กล้อง · ',' · Tap 8 targets, no camera · ')+bonus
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
 show(t('ตั้งค่า','Settings'),'<button class="row" id="calm">'+t('ลดการเคลื่อนไหว','Reduce motion')+' · '+(root.classList.contains('calm')?t('เปิด','On'):t('ปิด','Off'))+'</button><a class="row" href="'+route('island/field-motion/index.html')+'">'+t('เล่นผ่านกล้อง','Camera games')+' ↗</a><a class="row" href="/privacy.html">'+t('ความเป็นส่วนตัว','Privacy')+' ↗</a><a class="row" href="/relay/credits.txt">'+t('เครดิต','Credits')+' ↗</a>')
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
