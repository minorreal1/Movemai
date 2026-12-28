import {today,wallet,offer,goal,beginRound,finishRound,receipt,activity} from '/relay/practice.mjs'
import {STARTERS,progress,available} from '/relay/buddy-room/life.mjs'
import {trial,balanceLabel,switchControl,PREF,VERSION,wearing,KEY,BUDDIES,derive,read,choose,transact,buddyProgress,DAY_CAP,PRACTICE_REWARD} from '/relay/buddy-room/save-slot.mjs'
import {portrait,profile,storageKey} from '/relay/buddy-room/nursery.mjs'
function buddyArt(b){
 const style=profile(b)
 if(!get(storageKey(b))||STARTERS.includes(b)&&!style.coat&&!style.iris&&!style.gaze&&!style.charm)return img(b)
 const svg=portrait(b,profile(b)).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
const $=id=>document.getElementById(id), park=$('park'), panel=$('panel'), root=document.documentElement
const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
const put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
const L='mm-club-language',B=PREF
let lang=(new URLSearchParams(location.search).get('lang')||get(L))==='en'?'en':'th'
let id=BUDDIES.includes(get(B))?get(B):read(get(KEY)).buddy,dispose,clearGame,timeout
const t=(th,en)=>lang==='th'?th:en
const names=[['ไมโล','Milo'],['บริติช','British'],['คอร์กี','Corgi'],['ชิบะ','Shiba'],['แมวสลิด','Tabby'],['จิ้งจอก','Fox'],['ฮอลแลนด์ลอป','Holland Lop'],['ค็อกคาเทล','Cockatiel'],['หงส์หยก','Budgie'],['แฮมสเตอร์','Hamster']]
const name=b=>t(...names[BUDDIES.indexOf(b)]),img=b=>(STARTERS.includes(b)?'/relay/buddy-room/models/':'/island/')+b+'.webp',route=p=>'/'+p+'?lang='+lang
const state=()=>choose(read(get(KEY),id),id)
const intro=KEY+'-intro'
function quick(){
 const href=$('launchNow').href
 function go(){put(intro,'done');location.assign(href)}
 if(get(intro)||get(B)||get(KEY)){go();return}
 show(t('เลือกคู่หูแล้วเล่นเลย','Pick a MoveMate and play'),'<p>'+t('แตะตามเป้า 8 ครั้ง ไม่ต้องใช้กล้อง เปลี่ยนคู่หูทีหลังได้','Tap 8 targets. No camera. Switch buddies any time.')+'</p><div class="roster">'+STARTERS.map(b=>'<button data-id="'+b+'"><img alt="" src="'+img(b)+'">'+name(b)+'</button>').join('')+'</div><button id="skip" class="row">'+t('ข้าม ไปเล่นเลย','Skip and play')+' ▶</button>')
 panel.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{put(B,btn.dataset.id);go()})
 $('skip').onclick=go
}
$('launchNow').onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();quick()}}
function refreshMission(){
 const w=wallet(),en=lang==='en',bonus=offer(en)
 $('coins').textContent=w?.balance??t('ดูไม่ได้','Unavailable')
 $('daily-count').textContent=w?(w.count?'1 / 1 ✓':'0 / 1'):t('บันทึกไม่ได้','Not saved')
 $('nowNote').textContent=t('วันนี้ ','Today ')+(w?.count?'1/1 ✓':'0/1')+t(' · แตะ 8 เป้า ไม่ใช้กล้อง · ',' · Tap 8 targets, no camera · ')+bonus
 $('goal').textContent=goal(en)
 for(const link of document.querySelectorAll('[data-earns]'))link.textContent=link.dataset[lang]+' · '+bonus
}
setInterval(refreshMission,30000)
window.addEventListener('mm-balance',refreshMission)
function show(title,html){
 $('close').ariaLabel=t('ปิด','Close')
 panel.querySelector('h2').textContent=title;$('body').innerHTML=html
 if(!panel.open)panel.showModal()
}
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel)panel.close()}
panel.onclose=()=>{dispose?.();dispose=null;if(!panel.open)$('body').replaceChildren()}
function render(){
 root.lang=lang;$('lang').ariaLabel=t('เปลี่ยนเป็นภาษาอังกฤษ','Switch to Thai');root.classList.toggle('calm',get('mm-calm')==='yes');put(L,lang)
 const s=state(),p=buddyProgress(s);
 for(const el of document.querySelectorAll('[data-th]'))el.textContent=el.dataset[lang];
 for(const el of document.querySelectorAll('[data-route]')){const u=new URL(el.getAttribute('href'),location.origin);u.searchParams.set('lang',lang);el.href=u.pathname+u.search+u.hash;}
 $('avatar').src=$('pet').src=buddyArt(id);$('petname').textContent=name(id);$('lv').textContent='Lv. '+p.level;$('xp').value=p.progress; $('buddyLevel').textContent=name(id)+' · Lv. '+p.level; $('buddyXp').textContent=p.progress+' / '+p.max+' XP'
 refreshMission()
 const caption=$('wallet').querySelector('small')
 if(caption&&trial)caption.textContent=t('ทดสอบ','TEST')
 $('wallet').ariaLabel=(trial?t('เหรียญทดสอบไม่จำกัด','Unlimited test coins'):t('เหรียญฝึกซ้อม','Practice coins'))+' '+$('coins').textContent
 $('lang').textContent=t('EN','TH');$('settings').ariaLabel=t('ตั้งค่า','Settings');$('profile').ariaLabel=t('เปลี่ยนคู่หู','Switch buddy');
 $('buddy').ariaLabel=t('ทักทาย ','Greet ')+name(id);
 $('model').textContent=STARTERS.includes(id)?'3D':'MoveMate'
 $('start').onclick=play
}
window.addEventListener('storage',e=>{if([KEY,B,storageKey(id)].includes(e.key)){if(BUDDIES.includes(get(B)))id=get(B);render()}})
$('lang').onclick=()=>{lang=t('en','th');const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);render()}
$('switch').onclick=$('profile').onclick=()=>{
 show(t('เลือกคู่หู','Pick a buddy'),'<div class="roster">'+STARTERS.map(b=>'<button aria-pressed="'+(b===id)+'" data-id="'+b+'"><img alt="" src="'+img(b)+'">'+name(b)+'</button>').join('')+'</div>')
 panel.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{id=btn.dataset.id;put(B,id);panel.close();render();$('buddy').click()})
}
$('buddy').onclick=()=>{
 const b=$('buddy');b.classList.remove('hop');void b.offsetHeight;b.classList.add('hop')
 $('reaction').textContent=[t('ไปกันเลย!','Let’s go!'),t('ไฮไฟว์!','High five!'),t('เล่นกันไหม?','Play a round?'),'♥'][Math.floor(Math.random()*4)]
 clearTimeout(timeout);timeout=setTimeout(()=>{$('reaction').textContent='';b.classList.remove('hop')},1350)
}
$('daily').onclick=$('wallet').onclick=()=>{
 const s=state(),d=derive(s.events),n=d.counts[today()]||0
 const rows=s.events.filter(e=>e.type==='practice').slice(-10).reverse()
 show(t('ภารกิจวันนี้','Daily mission'),'<p>'+t('จบ Move Play 1 รอบ หรือรับของขวัญอย่างน้อย 1 ชิ้นแล้วเล่นให้จบ · รีเซ็ตเที่ยงคืนเวลาไทย','Finish a Move Play round or finish Gift Catch with at least one catch. Resets at midnight in Bangkok.')+'</p><strong>'+t('วันนี้ ','Today ')+(n?'1/1 ✓':'0/1')+' · '+offer(lang==='en')+'</strong><p>'+t('รับรางวัลแล้ว ','Rewarded ')+n+' / '+DAY_CAP+' · '+name(id)+' '+buddyProgress(s).xp+' XP</p><button class="row" id="launch">'+t('เริ่มเล่น','Start playing')+' ▶</button><a class="row" href="'+route('relay/buddy-room/index.html')+'#upgrade">'+goal(lang==='en')+' ↗</a><p>'+t('เซฟฝึกซ้อมเริ่มที่ 100 M จบรอบรับ 20 M และ 10 XP สูงสุด 6 รอบต่อวัน ไม่มีมูลค่าเงินจริง','Practice starts at 100 M. Earn 20 M and 10 XP per round, up to six daily. No cash or prize value.')+'</p><strong>'+t('ประวัติในเครื่อง','On this device')+'</strong><ul>'+ (rows.map(e=>'<li>'+e.day+' · '+activity(e)+'</li>').join('')||'<li>'+t('ยังไม่มีรอบที่ได้รางวัล','No rewarded rounds yet')+'</li>')+'</ul>')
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
$('model').onclick=async()=>{
 if(!STARTERS.includes(id)){location.href=route('relay/buddy-room/index.html');return}
 show(name(id)+' · 3D','<div id="viewer"></div><p>'+t('ลากหรือใช้ลูกศรเพื่อหมุน','Drag or use arrows to rotate')+'</p>')
 const v=$('viewer'),s=state(),style=profile(id),data=derive(s.events)
 const stage=progress(style,data.experience[id],data.care[id]).stage
 if(!available(style.variant,stage))style.variant=0
 const fallback=()=>{
  if(!v.isConnected)return
  v.innerHTML='<img alt="" style="height:85%;max-width:90%;object-fit:contain" src="'+img(id)+'">'
  v.nextElementSibling.textContent=t('3D ไม่พร้อม กำลังแสดงภาพคู่หู','3D unavailable. Showing your buddy portrait.')
 }
 try{
  const {mountPet}=await import('/relay/buddy-room/pet-view.mjs')
  if(!v.isConnected||!panel.open)return
  const model=mountPet(v,{id,style,stage,equipped:wearing(s),onError:fallback})
  dispose=()=>model.destroy()
 }catch{fallback()}
}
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
