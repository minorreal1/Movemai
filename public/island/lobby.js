import {trial,balanceLabel,switchControl,PREF,VERSION,KEY,BUDDIES,derive,read,choose,transact,buddyProgress,DAY_CAP,PRACTICE_REWARD} from '/relay/buddy-room/save-slot.mjs'
const $=id=>document.getElementById(id), park=$('park'), panel=$('panel'), root=document.documentElement
const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
const put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
const L='mm-club-language',B=PREF
let lang=(new URLSearchParams(location.search).get('lang')||get(L))==='en'?'en':'th'
let id=BUDDIES.includes(get(B))?get(B):read(get(KEY)).buddy,dispose,clearGame,timeout
const t=(th,en)=>lang==='th'?th:en
const names=[['ไมโล','Milo'],['บริติช','British'],['คอร์กี','Corgi'],['ชิบะ','Shiba'],['แมวสลิด','Tabby'],['จิ้งจอก','Fox'],['ฮอลแลนด์ลอป','Holland Lop'],['ค็อกคาเทล','Cockatiel'],['หงส์หยก','Budgie'],['แฮมสเตอร์','Hamster']]
const name=b=>t(...names[BUDDIES.indexOf(b)]),img=b=>'/island/'+b+'.webp',route=p=>'/'+p+'?lang='+lang
const today=()=>{const d=new Date;return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const state=()=>choose(read(get(KEY),id),id)
function reward(){
 const raw=get(KEY),s=state()
 if(raw){try{const old=JSON.parse(raw);if(old.version!==VERSION||!derive(old.events)||s.events.length!==old.events.length)return null}catch{return null}}
 const tx=transact(s,{type:'practice',id:crypto.randomUUID(),day:today(),buddy:id})
 if(!tx.ok)return tx.code==='cap'?0:null
 if(get(KEY)!==raw||!put(KEY,JSON.stringify(tx.state)))return null
 return PRACTICE_REWARD
}
function show(title,html){
 $('close').ariaLabel=t('ปิด','Close')
 panel.querySelector('h2').textContent=title;$('body').innerHTML=html
 if(!panel.open)panel.showModal()
}
$('close').onclick=()=>panel.close()
panel.onclick=e=>{if(e.target===panel)panel.close()}
panel.onclose=()=>{dispose?.();dispose=null;if(!panel.open)$('body').replaceChildren()}
function render(){
 root.lang=lang;root.classList.toggle('calm',get('mm-calm')==='yes');put(L,lang)
 const s=state(),p=buddyProgress(s)
 $('avatar').src=$('pet').src=img(id);$('petname').textContent=name(id);$('lv').textContent='Lv. '+p.level;$('xp').value=p.progress
 $('coins').textContent=balanceLabel(derive(s.events).balance)
 const caption=$('wallet').querySelector('small')
 if(caption&&trial)caption.textContent=t('ทดสอบ','TEST')
 $('wallet').ariaLabel=(trial?t('เหรียญทดสอบไม่จำกัด','Unlimited test coins'):t('เหรียญฝึกเล่น','Practice coins'))+' '+$('coins').textContent
 $('lang').textContent=t('EN','ไทย');$('settings').ariaLabel=t('เมนู','Menu')
 $('buddy').ariaLabel=t('ทักทาย ','Greet ')+name(id)
 $('switch').lastElementChild.textContent=t('เปลี่ยนคู่หู','Switch buddy')
 $('house').lastElementChild.textContent=t('บ้านคู่หู','Buddy HQ');$('house').href=route('buddy-room')
 $('daily').lastElementChild.textContent=t('ภารกิจ','Daily')
 const modes=[
 ['play','Move Play',t('เล่นเกม','Mini games'),'#ffef77','#ffb838',''],
 ['quest','Move Quest',t('เดินสำรวจ','Explore'),'#bbff8c','#5ee2b1','move-quest'],
 ['warm','Prompt Move',t('วอร์มอัป','Warm up'),'#ffceab','#ff9287','prompt-move'],
 ['match','Move Match',t('หาสนาม','Find courts'),'#cceaff','#86baff','move-match']]
 $('dock').innerHTML=modes.map(([key,title,sub,a,b,path])=>{
 const tag=path?'a':'button'
 return '<'+tag+' class="tile" style="--top:'+a+';--bottom:'+b+'" '+(path?'href="'+route(path)+'"':'id="start"')+'><img alt="" src="'+img(key)+'"><span><b>'+title+'</b><small>'+sub+'</small></span></'+tag+'>'
 }).join('')
 $('start').onclick=play
}
$('lang').onclick=()=>{lang=t('en','th');history.replaceState(null,'',route(''));render()}
$('switch').onclick=$('profile').onclick=()=>{
 show(t('เลือกคู่หู','Pick a buddy'),'<div class="roster">'+BUDDIES.map(b=>'<button aria-pressed="'+(b===id)+'" data-id="'+b+'"><img alt="" src="'+img(b)+'">'+name(b)+'</button>').join('')+'</div>')
 panel.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{id=btn.dataset.id;put(B,id);panel.close();render();$('buddy').click()})
}
$('buddy').onclick=()=>{
 const b=$('buddy');b.classList.remove('hop');void b.offsetHeight;b.classList.add('hop')
 $('reaction').textContent=[t('ไปกันเลย!','Let’s go!'),t('ไฮไฟว์!','High five!'),t('เล่นกันไหม?','Play a round?'),'♥'][Math.floor(Math.random()*4)]
 clearTimeout(timeout);timeout=setTimeout(()=>{$('reaction').textContent='';b.classList.remove('hop')},1350)
}
$('daily').onclick=$('wallet').onclick=()=>{
 const s=state(),d=derive(s.events),n=d.counts[today()]||0
 show(t('ภารกิจวันนี้','Daily mission'),'<p>'+t('เก็บดาวครบใน Motion Club ทำคะแนนในเกมสัมผัส หรือเดินจบ Move Quest รับรอบละ 20 เหรียญฝึกเล่นและ 10 XP ให้คู่หู สูงสุดวันละ 6 รอบ','Finish Motion Club or Move Quest, or score in touch games for 20 practice coins and 10 buddy XP per round, up to six rounds daily.')+'</p><div class="stamps">'+Array.from({length:DAY_CAP},(_,i)=>'<i class="coin '+(i>=n?'off':'')+'">M</i>').join('')+'</div><p>'+n+' / '+DAY_CAP+' · '+name(id)+' '+buddyProgress(s).xp+' XP</p><button class="row" id="launch">Move Play <span></span>▶</button><a class="row" href="'+route('buddy-room')+'">'+t('แต่งบ้านและซื้อของ','Decorate and shop')+' ↗</a><small>'+t('บันทึกในเครื่องนี้เท่านั้น เหรียญไม่มีมูลค่าเงินจริง','Saved on this device only. Coins have no cash value.')+'</small>')
 const slot=document.createElement('p'),button=document.createElement('button')
 slot.setAttribute('role','status');button.className='row'
 switchControl(t,slot,button)
 if(trial)$('body').querySelector('p').textContent=t('ในเซฟทดสอบ เล่นเกมสัมผัสรับ 10 XP ต่อรอบได้สูงสุดวันละ 6 รอบ ยอดเหรียญคงที่ ∞','In the test save, touch games give 10 XP per scoring round, up to six daily. Coins stay at ∞.')
 $('body').prepend(slot,button)
 $('launch').onclick=play
}
$('settings').onclick=()=>{
 show(t('ตั้งค่า','Settings'),'<button class="row" id="calm">'+t('ลดการเคลื่อนไหว','Reduce motion')+' · '+(root.classList.contains('calm')?t('เปิด','On'):t('ปิด','Off'))+'</button><a class="row" href="'+route('move-play')+'">'+t('เล่นผ่านกล้อง','Camera games')+' ↗</a><a class="row" href="/privacy">'+t('ความเป็นส่วนตัว','Privacy')+' ↗</a><a class="row" href="/relay/credits.txt">'+t('เครดิต','Credits')+' ↗</a>')
 $('calm').onclick=()=>{put('mm-calm',root.classList.contains('calm')?'no':'yes');render();$('settings').onclick()}
}
$('model').onclick=async()=>{
 show(name(id)+' · 3D','<div id="viewer">'+t('กำลังโหลด…','Loading…')+'</div><p>'+t('ลากเพื่อหมุน แตะเพื่อทักทาย','Drag to rotate. Tap to say hello.')+'</p>')
 const v=$('viewer')
 try{await import('/island/model.js');if(!v.isConnected||!panel.open)return;v.replaceChildren();dispose=window.showModel(v,id);if(!dispose)throw Error()}
 catch{v.innerHTML='<img alt="" style="height:65%;max-width:90%;object-fit:contain" src="'+img(id)+'">';v.nextElementSibling.textContent=t('อุปกรณ์นี้ยังแสดง 3D ไม่ได้ จึงแสดงภาพคู่หูแทน','3D unavailable. Showing your buddy portrait.')}
}
async function play(){
 if(panel.open)panel.close()
 try{await import('/island/play.js');if(park.hidden)return;park.hidden=true;$('arcade').hidden=false
 clearGame=window.openPlay($('arcade'),exit,reward)
 history.pushState({arcade:true},'','#play')
 }catch{location.href=route('move-play')}
}
function exit(){if(history.state?.arcade)history.back();else closeGame()}
function closeGame(){clearGame?.();clearGame=null;$('arcade').replaceChildren();$('arcade').hidden=true;park.hidden=false;render();$('start').focus({preventScroll:true})}
window.addEventListener('popstate',()=>{if(park.hidden)closeGame();else if(location.hash==='#play'){history.replaceState(null,'',location.pathname+location.search);play()}})
window.addEventListener('pageshow',()=>{if(!park.hidden){if(BUDDIES.includes(get(B)))id=get(B);render()}})
render()
if(location.hash==='#play'){history.replaceState(null,'',location.pathname+location.search);play()}
