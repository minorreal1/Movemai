import {icon} from './pixels.mjs'
import {coatsFor,eyesFor} from './coats.mjs'
import {sunset} from './sunset.mjs'
import {today,activity} from '../practice.mjs'
import {trial,balanceLabel,switchControl,PREF,VERSION,STYLE,wearing,CARE_TRACKS,CARE_MAX,carePrice,THEMES,KEY,BUDDIES,ITEMS,DECORS,LEVELS,START_COINS,PRACTICE_REWARD,DAY_CAP,derive,transact,read,equip,choose,reset,buddyProgress,toggleDecor} from './save-slot.mjs';
import {STARTERS,ACTIONS,tasks,care,progress,available,colorways} from './life.mjs'
import {estate,names as parts} from './estate.mjs';
import {storageKey,profile,storeStyle,options,dayId,portrait,sprite} from './nursery.mjs';
const $=id=>document.getElementById(id),text=(id,s)=>$(id).textContent=s;
const buddies=[
 {id:'milo',th:'ไมโล',en:'Milo'},
 {id:'british',th:'บริติช ชอร์ตแฮร์',en:'British Shorthair'},
 {id:'corgi',th:'คอร์กี',en:'Corgi'},
 {id:'shiba',th:'ชิบะอินุ',en:'Shiba Inu'},
 {id:'tabby',th:'แมวลายสลิด',en:'Tabby Cat'},
 {id:'fox',th:'จิ้งจอกแดง',en:'Red Fox'},
 {id:'lop',th:'ฮอลแลนด์ลอป',en:'Holland Lop'},
 {id:'cockatiel',th:'นกค็อกคาเทล',en:'Cockatiel'},
 {id:'budgie',th:'นกหงส์หยก',en:'Budgerigar'},
 {id:'hamster',th:'แฮมสเตอร์ซีเรียน',en:'Syrian Hamster'},
 {id:'capybara',th:'คาปิบาร่า',en:'Capybara'},
 {id:'monkey',th:'ลิง',en:'Monkey'},
 {id:'turtle',th:'เต่า',en:'Turtle'}];
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

try{document.documentElement.classList.toggle('calm',localStorage.getItem('mm-calm')==='yes')}catch{}
let en=new URLSearchParams(location.search).get('lang')==='en';
let state=read(null),snapshot,preference,issue='';
try{if(!new URLSearchParams(location.search).has('lang'))en=localStorage.getItem('mm-club-language')==='en'}catch{}
const tr=(th,eng)=>en?eng:th, name=o=>en?o.en:o.th;
const current=()=>derive(state.events), id=()=>globalThis.crypto?.randomUUID?.()||('demo-'+Date.now()+'-'+Math.random().toString(36).slice(2,10)), day=today;
const itemBy=x=>[...ITEMS,...DECORS].find(i=>i.id===x),buddyBy=x=>buddies.find(b=>b.id===x)||buddies[0],lvl=x=>parts[x-1]&&{...LEVELS[x-1],th:parts[x-1][0],en:parts[x-1][1]};
// Keep a failed read separate from an empty wallet. Never write over unreadable data.
function loadWallet(){
 try{
  const raw=localStorage.getItem(KEY),preferred=localStorage.getItem(PREF);
  if(raw!==null){
   let wallet;
   try{wallet=JSON.parse(raw)}catch{}
   if(wallet?.version!==VERSION||!BUDDIES.includes(wallet.buddy)||!derive(wallet.events)){
    issue='invalid';return false;
   }
  }
  state=choose(read(raw,preferred),preferred);
  snapshot=raw;preference=preferred;issue='';return true;
 }catch{issue='unavailable';return false}
}
function fresh(before=snapshot,buddy=preference){
 if(!loadWallet()){render();say('ยังบันทึกไม่ได้ ข้อมูลเดิมยังอยู่','Save blocked. Existing data untouched.');return false}
 if(before!==snapshot||buddy!==preference){
  render();say('ข้อมูลเปลี่ยนแล้ว ตรวจสอบแล้วลองอีกครั้ง','Progress changed. Review and try again.');return false;
 }
 return true;
}
function save(next){
 if(!fresh())return false;
 const raw=JSON.stringify(next);
 try{localStorage.setItem(KEY,raw)}
 catch{issue='write';render();say('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง','Save failed. Try again.');return false}
 snapshot=raw;state=next;
 if(preference!==next.buddy){
  try{localStorage.setItem(PREF,next.buddy);preference=next.buddy}
  catch{issue='preference'}
 }
 render();return true;
}
loadWallet();
function say(th,eng=th){text('toast',tr(th,eng));$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2800)}
let toastTimer=0;
function avatar(b,items=wearing(state,b.id),s=profile(b.id)){
 const stats=current(),g=progress(s,stats.experience[b.id],stats.care[b.id])
 return portrait(b.id,{...s,variant:available(s.variant,g.stage)?s.variant:0},items)
}
const gear=it=>icon(it.id)
let pending=null,view='room',shop='outfits',lastLevel=0;
function showMission(){
 const remaining=Math.max(0,DAY_CAP-(current().counts[day()]||0));
 text('practiceTitle',tr('Move Play','Move Play'));
 text('practiceCopy',trial?tr('เหรียญทดสอบไม่จำกัด · เล่นเพื่อเก็บ XP ได้ 6 รอบต่อวัน','Unlimited test coins · Play up to six rounds a day for XP.'):remaining?tr('ครบ 8 ท่า รับ 8–26 เหรียญตามเกมและโหมด +10 XP','8 moves · 8–26 coins by game and mode, plus 10 XP.'):tr('วันนี้รับเหรียญครบแล้ว เล่นต่อได้ตามสบาย','Daily coin limit reached. Keep playing for fun.'));
 text('practiceCount',tr('รอบรับเหรียญวันนี้ ','Rewarded rounds today ')+(DAY_CAP-remaining)+' / '+DAY_CAP);
 text('practiceBtn',tr('ไปเล่นเกม','Play games'));
 $('practiceBtn').href='/island/field-motion/index.html?lang='+(en?'en':'th');
}
function error(code){const messages={funds:['เหรียญฝึกซ้อมไม่พอ','Not enough practice coins'],owned:['มีไอเทมนี้แล้ว','Already unlocked'],duplicate:['รับรางวัลรอบนี้แล้ว','This round was already collected'],cap:['ครบ 6 รอบจำลองวันนี้แล้ว','Six demo rounds today completed'],locked:['ต้องอัปเกรดระดับก่อน','Upgrade previous level first'],'log-full':['ทดลองครบแล้ว รีเซ็ตได้ที่ประวัติ','Demo log full; reset in the ledger'],invalid:['รายการไม่ถูกต้อง ลองใหม่','Invalid transaction. Try again.']};say(...(messages[code]||messages.invalid))}
function commit(type,extra={},apply=next=>next){
 if(!fresh())return false;
 const result=transact(state,{id:id(),day:day(),type,...extra});
 if(!result.ok){error(result.code);render();return false}
 return save(apply(result.state));
}
function confirm(msg,action,preview='',affordable=true){
 $('preview').innerHTML=preview;
 $('confirmBtn').hidden=!affordable;
const before=snapshot,buddy=preference;
pending=()=>{if(fresh(before,buddy))action()};text('confirmText',msg);text('confirmTitle',trial?tr('∞ ยืนยันในเซฟทดสอบ','∞ Confirm in test save'):tr('ยืนยันการใช้เหรียญ','Confirm changes'));text('abort',affordable?tr('ยกเลิก','Cancel'):tr('กลับ','Back'));text('confirmBtn',tr('ยืนยัน','Confirm'));$('confirm').showModal()}
const roomColors={sunny:['ส้มอ่อน','Apricot'],lagoon:['ฟ้าอมเขียว','Aqua'],peach:['ชมพู','Pink'],forest:['เขียวอ่อน','Green'],sky:['คราม','Indigo']}
function themes(){
 const t=THEMES.find(v=>v.id===state.theme)||THEMES[0];
 $('themes').hidden=view!=='room';$('themes').ariaLabel=tr('ธีมห้อง','Room themes')
 $('stage').dataset.theme=t.id
 const key=t.id+$('stage').dataset.level
 if($('sunset').dataset.key!==key){
  $('sunset').innerHTML=sunset(t,Number($('stage').dataset.level))
  $('sunset').dataset.key=key
 }
 const roomTitle=document.createElement('strong')
 roomTitle.textContent=tr('สีห้อง','Room color')
 $('themes').replaceChildren(roomTitle,...THEMES.map(v=>{
   const b=document.createElement('button');b.dataset.theme=v.id;b.setAttribute('aria-pressed',String(t.id===v.id));b.textContent=tr(...roomColors[v.id])
   b.style.setProperty('--chip',v.colors[1]);b.onclick=()=>{if(!fresh())return;save({...state,theme:v.id});$('themes').querySelector('[data-theme="'+v.id+'"]').focus({preventScroll:true})};return b
 }))
}
let zoom=1
function scale(value){
 zoom=Math.max(1,Math.min(4,value));$('townArt').style.width=zoom*100+'%';text('scale',zoom*100+'%');$('smaller').disabled=zoom===1;$('bigger').disabled=zoom===4
}
$('enlarge').onclick=()=>{
 text('townName',name(lvl(current().level)));$('townArt').setAttribute('viewBox',$('estateArt').getAttribute('viewBox'))
 $('townArt').innerHTML=Array.from($('estateArt').children).slice(1).map(el=>el.outerHTML).join('');scale(1);$('town').showModal()
}
$('smaller').onclick=()=>scale(zoom-.5);$('bigger').onclick=()=>scale(zoom+.5);$('closeTown').onclick=()=>$('town').close()
const house=level=>estate(level,en?'en':'th',({sunny:'#ef8042',lagoon:'#378ebd',peach:'#f8999f',forest:'#87ac58',sky:'#a589ea'})[state.theme])
function renderEstate(c){
 themes();$('enlarge').ariaLabel=tr('ขยายแผนผัง','Enlarge property');$('closeTown').ariaLabel=tr('ปิด','Close');$('smaller').ariaLabel=tr('ย่อ','Zoom out');$('bigger').ariaLabel=tr('ขยาย','Zoom in');
 if(lastLevel!==c.level+state.theme){

 const e=house(c.level);$('estateArt').setAttribute('viewBox',e.box);$('estateArt').innerHTML='<title id="estateTitle">'+esc(name(lvl(c.level)))+'</title>'+e.art;
 $('estateScene').classList.remove('build');requestAnimationFrame(()=>$('estateScene').classList.add('build'));lastLevel=c.level+state.theme}
 text('estateTitle',name(lvl(c.level)));$('estateScene').hidden=view!=='estate';$('stage').hidden=view!=='room';$('estateView').setAttribute('aria-pressed',String(view==='estate'));$('roomView').setAttribute('aria-pressed',String(view==='room'));text('estateView',tr('บ้านและพื้นที่','Property'));text('roomView',tr('ห้องคู่หู','MoveMate room'));text('houseScale',String(c.level).padStart(2,'0')+' / '+LEVELS.length);text('estateLabel',name(lvl(c.level)));
 text('planLabel',tr('ดูแผนขยายบ้านทั้ง 60 ระดับ','See all 60 home levels'));
 $('closeBuddy').ariaLabel=tr('ปิด','Close');
 for (const el of [$('petbox'), $('estateBuddy')])el.ariaLabel=tr('เล่นกับ ','Play with ')+name(buddyBy(state.buddy));
}
const careArt=icon
function renderCare(c){
 const b=state.buddy, progress=c.care[b];
 text('careTitle','Care & Grow');
 text('facilityNote',tr('อัปแยกสำหรับคู่หูแต่ละตัว • ไม่ลดระดับเมื่อพัก','Separate for every buddy • no decay or penalty'));
 const props={nutrition:'◒',rest:'▰',play:'✦'};
 const namesTH={nutrition:['ถ้วยอาหาร','ผักผลไม้','อาหารหลากหลาย','มุมเชฟ','สถานีอาหาร','ตู้เสบียง','สวนเก็บเกี่ยว','ครัวคลับ'],rest:['ผ้าห่ม','เบาะนุ่ม','มุมนอน','มุมเงียบ','ห้องพัก','สวนสงบ','เปลพัก','รีทรีต'],play:['ลูกบอล','เกมปริศนา','อุโมงค์','ลานซ้อม','ลานเล่น','สนามฝึก','เส้นทางผจญภัย','สวนกิจกรรม']};
 const tierName=(t,lv)=>en?t.levels[lv-1]:namesTH[t.id][lv-1];
 $('careTracks').innerHTML=CARE_TRACKS.map(t=>{
 const lv=progress[t.id],price=carePrice(t.id,lv+1);
 const action=price?tr('สร้าง ','Build ')+price+' M':tr('ครบแล้ว','Maxed')
 const accessible=action+' · '+name(t)+(price?' · '+tierName(t,lv+1):'')
 const bars=Array.from({length:CARE_MAX},(_,i)=>'<i class="'+(i<lv?'fill':'')+'"></i>').join('');
 return '<article class="careTrack" style="--care:'+t.color+'"><div class="careHeading"><span class="careGlyph">'+props[t.id]+'</span><strong>'+name(t)+'</strong><span>'+lv+'/'+CARE_MAX+'</span></div><div class="careBars" aria-hidden="true">'+bars+'</div><div class="careBottom"><span>'+esc(lv?tierName(t,lv):tr('ยังไม่ได้สร้าง','Not built'))+(price?' → '+esc(tierName(t,lv+1)):'')+'</span><button data-care="'+t.id+'" aria-label="'+esc(accessible)+'" '+(!price?'disabled':'')+'>'+action+'</button></div></article>';
 }).join('');
 $('careProp').innerHTML=CARE_TRACKS.filter(t=>progress[t.id]).map(t=>'<div class="careProp prop-'+t.id+' tier-'+Math.ceil(progress[t.id]/2)+'" style="--care:'+t.color+'">'+careArt(t.id,progress[t.id])+'<b>'+progress[t.id]+'</b></div>').join('');
 $('careTracks').querySelectorAll('button[data-care]').forEach(btn=>btn.onclick=()=>{
 if(!fresh())return;const buddy=state.buddy, t=CARE_TRACKS.find(t=>t.id===btn.dataset.care), latest=current(),lv=latest.care[buddy][t.id]+1,price=carePrice(t.id,lv);if(price===null)return;
 const need=price-latest.balance, label=tierName(t,lv);
 confirm(need>0?tr('ขาดอีก '+need+' เหรียญฝึกซ้อม','Need '+need+' more practice coins'):tr('สร้าง '+label+' ให้ '+name(buddyBy(buddy))+' · '+price+' เหรียญฝึกซ้อม?', 'Build '+label+' for '+name(buddyBy(buddy))+' · '+price+' practice coins?'),()=>{
 if(commit('care',{buddy,track:t.id,level:lv})){view='room';render();say('สร้างสำเร็จ!','Care upgrade built!')
  const same=$('careTracks').querySelector('[data-care="'+t.id+'"]')
  const next=$('careTracks').querySelector('button:not(:disabled)')
  ;(same&&!same.disabled?same:next||$('roomView')).focus()
 }
 },'<div class="carePreview" style="--care:'+t.color+'">'+careArt(t.id,lv)+'<strong>'+esc(label)+'</strong></div>',need<=0)
 });
}
// Save errors and cross-tab refreshes rebuild both button lists. Keep the
// logical keyboard target without moving focus out of a dialog or toolbar.
function render(){
 const active=document.activeElement
 const careId=active?.dataset?.care
 const itemId=active?.dataset?.item
 for(const pet of [$('petbox'),$('estateBuddy')])delete pet.dataset.response
 const c=current(),r=lvl(c.level),next=lvl(c.level+1),b=buddyBy(state.buddy),it=itemBy(state.equipped);
 document.documentElement.lang=en?'en':'th';try{localStorage.setItem('mm-club-language',document.documentElement.lang)}catch{} document.querySelector('.back').href='/?lang='+document.documentElement.lang;text('home',tr('หน้าหลัก','Home'));text('lang',en?'ไทย':'EN');text('balance',issue?tr('ดูไม่ได้','N/A'):balanceLabel(c.balance));text('demoLabel',trial?tr('ทดสอบ','TEST'):tr('ฝึกซ้อม','Practice'));switchControl(tr,$('slotLabel'),$('slotSwitch'));text('roomLvl',tr('บ้าน Lv. ','Home Lv. ')+String(c.level).padStart(2,'0'));text('roomName',name(r));text('yourBuddy',tr('คู่หูของคุณ','Your companion'));text('buddyName',name(b));text('switchBuddy',tr('เลือกคู่หู','Pick buddy'));$('stage').dataset.level=String(Math.min(c.level,4));$('petbox').dataset.buddy=b.id;$('petbox').dataset.type='pixel';text('buddyStyle','MoveMate');text('equippedLabel',it?wearing(state).map(i=>name(itemBy(i))).join(' · '):tr('ตัวเริ่มต้น','Starter outfit'));renderEstate(c);
 const bp=buddyProgress(state);$('buddyGrowth').innerHTML='<div><strong>'+esc(name(b))+'</strong><b>LV. '+bp.level+'</b></div><progress aria-label="Buddy XP" value="'+bp.progress+'" max="30"></progress><small>'+tr('รอบที่ได้รางวัลให้ +10 XP','Rewarded rounds give +10 XP')+' · '+bp.progress+'/30 XP</small>';
 renderCare(c);
 $('decorArt').innerHTML=(state.decor||[]).map(i=>'<div class="decorPlaced decor-'+i+'">'+gear(itemBy(i))+'</div>').join('');
 $('outfitTab').setAttribute('aria-pressed',String(shop==='outfits'));$('decorTab').setAttribute('aria-pressed',String(shop==='decor'));text('outfitTab',tr('เสื้อผ้า','Outfits'));text('decorTab',tr('ของแต่งบ้าน','Decor'));
 text('buildProgressLabel',next?tr('เหรียญสำหรับขยายบ้าน','Home upgrade fund'):tr('ครบ 60 ระดับแล้ว','All 60 expansions built'));text('buildBalance',next?Math.min(c.balance,next.price)+' / '+next.price+' M':'60 / 60');$('buildProgressBar').max=next?.price||1;$('buildProgressBar').value=next?Math.min(c.balance,next.price):1;
 $('buildRoadmap').innerHTML=LEVELS.map(({level})=>lvl(level)).map(l=>'<span class="roadStep '+(l.level<=c.level?'built':l.level===c.level+1?'next':'locked')+'" title="'+esc(name(l))+'"><b>'+String(l.level).padStart(2,'0')+'</b><small>'+esc(name(l))+'</small></span>').join('');

 text('nextLvlText',tr('สร้างต่อไป','Up next'));text('nextRoom',next?name(next):tr('ระดับสูงสุด','Max level'));$('upgrade').disabled=!next;text('upgradeText',next?tr('ขยายบ้าน','Expand home'):tr('ครบทุกระดับ','Fully upgraded'));text('upgradePrice',next?next.price:'—');
 text('wardrobeTitle',shop==='decor'?tr('แต่งบ้าน','Decor'):tr('แต่งคู่หู','Wardrobe'));text('wardrobeCopy',shop==='decor'?tr('แตะเพื่อวางหรือเก็บของในห้อง','Tap to place or remove decor'):tr('ซื้อครั้งเดียวใช้ได้ทุกตัว • ใส่พร้อมกันได้ที่หัว ตา และคอ','Shared across all buddies · head, eyes and neck. Tap again to remove.'));text('unequip',tr('ถอดของแต่ง','Unequip'));$('unequip').disabled=!it;$('unequip').hidden=shop==='decor';
 $('wardrobe').innerHTML=(shop==='decor'?DECORS:ITEMS).map(i=>{let owned=c.owned.includes(i.id),wear=i.slot==='decor'?(state.decor||[]).includes(i.id):wearing(state).includes(i.id);return '<button class="item" data-item="'+i.id+'" aria-pressed="'+wear+'" style="--tone:'+i.color+'88"><span class="art">'+gear(i)+'</span><b>'+esc(name(i))+'</b><span class="state">'+(wear?(shop==='decor'?tr('วางแล้ว','Placed'):tr('สวมอยู่','Equipped')):owned?(shop==='decor'?tr('จัดวาง','Place'):tr('สวมใส่','Equip')):tr('ปลดล็อก','Unlock')+' <span class="coin">M</span>'+i.price)+'</span></button>'}).join('');
 $('wardrobe').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
   if(!fresh())return;
   const i=itemBy(btn.dataset.item),d=current(),dec=i.slot==='decor';
   const keyboard=btn.matches(':focus-visible')
   // Keep the purchase and its visible result in a single wallet write.
   const owned=d.owned.includes(i.id)
   const apply=next=>dec?toggleDecor(next,i.id):equip(next,i.id)
   const showItem=()=>{
     view='room';
     const saved=owned?save(apply(state)):commit('buy',{item:i.id},apply)
     if(!saved)return false;
     if(!keyboard&&matchMedia('(max-width:850px)').matches)$('roomView').scrollIntoView({block:'start'});
     return true;
   };
   if(owned){showItem();return}
   const preview=dec?'<div class="previewDecor">'+gear(i)+'</div>':
    '<div class="tryOn" data-buddy="'+state.buddy+'">'+avatar(buddyBy(state.buddy),[...wearing(state).filter(x=>itemBy(x).slot!==i.slot),i.id])+'</div>';
   const price=tr('ปลดล็อก '+i.th+' ด้วย '+i.price+' เหรียญฝึกซ้อม?', 'Unlock '+i.en+' for '+i.price+' practice coins?');
   const need=i.price-d.balance;
   confirm(need>0?tr(i.th+' · ขาดอีก '+need+' เหรียญฝึกซ้อม',i.en+' · You need '+need+' more practice coins.'):price,()=>{
     if(showItem())say(dec?'จัดวางในห้องแล้ว':'ใส่ให้คู่หูแล้ว',dec?'Placed in your room!':'Equipped!');
   },preview,need<=0)

 });
 showMission();
 const warning=$('saveWarning');
 warning.hidden=!issue;
 warning.textContent=issue==='invalid'?tr('ข้อมูลเดิมอ่านไม่ได้ ยอดที่แสดงอาจไม่ตรง ระบบหยุดบันทึกเพื่อป้องกันข้อมูลสูญหาย','Saved data is unreadable. Balance may be outdated. Saving is paused to protect your data.'):issue==='preference'?tr('บันทึกบ้านแล้ว แต่เปลี่ยนคู่หูหน้าหลักไม่ได้','Room saved, but the lobby buddy could not be updated.'):tr('บันทึกไม่ได้ ตรวจพื้นที่จัดเก็บและสิทธิ์ของเบราว์เซอร์','Saving unavailable. Check browser storage and permissions.');
 text('ledgerTitle',tr('ประวัติเหรียญฝึกซ้อม','Practice coin history'));text('ledgerNote',trial?tr('เซฟทดสอบ · ประวัติแสดงราคาปกติ ยอดยังคงเป็น ∞','Test save · History shows normal prices. Balance stays at ∞.'):tr('ยอดเริ่มต้น 100 เหรียญ • ไม่แลกเงินหรือรางวัลจริง','100 starting practice coins • no cash or real rewards'));text('reset',trial?tr('รีเซ็ตกระเป๋าทดสอบเท่านั้น','Reset test wallet only'):tr('รีเซ็ตเซฟฝึกซ้อม','Reset practice save'));text('privateText',tr('ข้อมูลอยู่ในเครื่องเท่านั้น • เหรียญไม่มีมูลค่าเงินจริง • ไม่เปิด GPS หรือกล้อง'+(!issue?'':' • เครื่องนี้บันทึกข้ามการรีเฟรชไม่ได้'),'Local only • no cash or prize value • no GPS or camera'+(!issue?'':' • persistence unavailable on this device')));
 $('history').innerHTML=[...c.history].reverse().slice(0,30).map(e=>'<div class="ledgerRow"><span>'+esc(e.type==='practice'?e.day+' · '+activity(e):e.type==='buy'?name(itemBy(e.item)):e.type==='care'?name(CARE_TRACKS.find(t=>t.id===e.track))+' · '+name(buddyBy(e.buddy))+' '+e.level:tr('อัปเกรดห้อง ','Room upgrade ')+e.level)+'</span><b class="'+(e.delta>0?'positive':'negative')+'">'+(e.delta>0?'+':'')+e.delta+' M</b></div>').join('')||'<p>'+tr('ยังไม่มีรายการ','No transactions yet')+'</p>';
 dailyCare();
 if(careId||itemId){
  const group=$(careId?'careTracks':'wardrobe')
  const buttons=[...group.querySelectorAll('button:not(:disabled)')]
  const same=buttons.find(b=>careId?b.dataset.care===careId:b.dataset.item===itemId)
  const target=same||buttons[0]||$('roomView')
  target.focus({preventScroll:true})
  if(target.matches(':focus-visible'))target.scrollIntoView({block:'nearest'})
 }
}
$('lang').onclick=()=>{en=!en;history.replaceState(null,'',location.pathname+'?lang='+(en?'en':'th'));try{localStorage.setItem('mm-club-language',en?'en':'th')}catch{}render()};$('buddyBtn').onclick=()=>openWizard(0);$('closeBuddy').onclick=()=>$('buddyDialog').close();$('buddyDialog').onclose=()=>$('buddyBtn').focus();$('abort').onclick=()=>$('confirm').close();$('confirmBtn').onclick=()=>{let act=pending;pending=null;$('confirm').close();act?.()};// A queued close can arrive after the player opens another confirmation.
$('confirm').onclose=()=>{if(!$('confirm').open)pending=null};
$('unequip').onclick=()=>{if(!fresh())return;save(equip(state,null))};
$('upgrade').onclick=()=>{
 if(!fresh())return;
 const d=current(),n=lvl(d.level+1);if(!n)return;
 const need=n.price-d.balance,p=house(n.level);
 const preview='<svg class="planPreview" viewBox="'+p.box+'" aria-hidden="true">'+p.art+'</svg>';
 const msg=need>0?tr(n.th+' · ขาดอีก '+need+' เหรียญฝึกซ้อม',n.en+' · You need '+need+' more practice coins.'):tr('สร้าง'+n.th+' ด้วย '+n.price+' เหรียญฝึกซ้อม?', 'Build '+n.en+' for '+n.price+' practice coins?');
 confirm(msg,()=>{
   if(commit('upgrade',{level:n.level})){
     view='estate';render();
     $('estateScene').classList.remove('build');
     requestAnimationFrame(()=>$('estateScene').classList.add('build'));
     say('สร้าง'+n.th+'เสร็จแล้ว!',n.en+' is ready!');
   }
 },preview,need<=0)
};
let responseTimer
function respond(pet,action){
 if(pet.hidden)return
 clearTimeout(responseTimer)
 pet.dataset.response=action
 responseTimer=setTimeout(()=>delete pet.dataset.response,1200)
}
for(const pet of [$('estateBuddy'),$('petbox')])pet.onclick=()=>{
 if(pet.querySelector('.hearts'))return
 respond(pet,'greet')
 say(...reactions[profile(state.buddy).mood])
 const hearts=document.createElement('span');
 hearts.className='hearts'; hearts.ariaHidden='true';hearts.textContent=['✦','♥','☁'][profile(state.buddy).mood];
 pet.append(hearts);setTimeout(()=>hearts.remove(),1050);
};
$('reset').onclick=()=>confirm(tr('ล้างเหรียญ ประวัติ XP ระดับดูแล ไอเทมและบ้านของเซฟนี้? คู่หูตัวปัจจุบันจะยังอยู่','Clear this save’s wallet, history, XP, care upgrades, items and house? Keep your current buddy.'),()=>{if(save(reset(state)))say('รีเซ็ตแล้ว','Save reset')});
$('estateView').onclick=()=>{view='estate';render()};$('roomView').onclick=()=>{view='room';render()};$('outfitTab').onclick=()=>{shop='outfits';render()};$('decorTab').onclick=()=>{shop='decor';view='room';render()};
function refreshWallet(){loadWallet();render()}
window.addEventListener('storage',e=>{if(e.key===null||e.key===KEY||e.key===PREF||e.key?.startsWith(STYLE))refreshWallet()});
window.addEventListener('pageshow',refreshWallet);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshWallet()});
const label=pair=>tr(...pair)
const ages=[['วัยจิ๋ว','Baby'],['วัยซน','Junior'],['โตเต็มวัย','Grown']]
const coatLabel=id=>['budgie','cockatiel'].includes(id)?['สีและลายขน','Plumage']:id==='turtle'?['ลายกระดองและผิว','Shell & skin']:['สีและลายขน','Coat & markings']
const groups={iris:['สีตา','Eye color'],gaze:['ดวงตา','Eyes'],size:['ขนาด','Size'],mood:['นิสัย','Personality'],charm:['ของเทศกาล','Festive charms']}
const reactions=[['เจออะไรใหม่ ๆ ไปดูกัน!','Let’s explore!'],['มาเล่นกันอีกนะ','Let’s play again!'],['ขอพักใต้ต้นไม้สักหน่อย','A nap under the trees…']]
let step=0,chosen,draft,launchBuddy
function openWizard(at){
 step=at;chosen=state.buddy;draft=profile(chosen);launchBuddy=state.buddy
 showStep();$('buddyDialog').showModal()
}
function careCard(){
 const index=STARTERS.indexOf(chosen)
 $('careCard').hidden=step!==0||index<0
 if($('careCard').hidden)return
 $('cardSprite').innerHTML=avatar(buddyBy(chosen))
 const stats=current(),g=progress(draft,stats.experience[chosen],stats.care[chosen])
 const remaining=ACTIONS.findIndex(action=>draft[action]<dayId())
 const careTasks=tasks(chosen)
 text('selectedName',name(buddyBy(chosen))+' · '+label(ages[g.stage]))
 text('selectedRoutine',tr('มื้อโปรดและเวลาเล่น','Food & play')+' · '+[0,2].map(i=>label(careTasks[i])).join(' / '))
 text('selectedNext',remaining<0?tr('วันนี้ดูแลครบแล้ว','All cared for today'):tr('วันนี้ลอง','Try today')+' · '+label(careTasks[remaining]))
}
function showStep(){
 careCard()
 text('designError','')
 text('chooseTitle',(step+1)+' / 3 · '+[tr('เลือกคู่หู','Pick a buddy'),tr('ออกแบบลุค','Choose a look'),tr('เติมความเป็นตัวเอง','Add personality')][step])
 text('chooseNote',[tr('เลือกเพื่อนวัยจิ๋ว 8 ชนิดฟรี กลับมาเปลี่ยนได้เสมอ','Eight little friends. Switch for free anytime.'),tr('เลือกสี ลวดลาย ดวงตา และขนาดได้ฟรี','Choose colors, markings, eyes and size for free.'),tr('นิสัยเปลี่ยนท่าทางและคำทักทาย ลองเลือกของเทศกาลให้คู่หู','Personality changes movement and greetings. Try a festival charm.')][step])
 $('legacy').hidden=$('roster').hidden=step!==0;$('design').hidden=step===0
 $('closeBuddy').ariaLabel=tr('ปิด','Close')
 text('previous',step?tr('ย้อนกลับ','Back'):tr('ข้าม','Skip'))
 text('continue',step===2?tr('เข้าบ้านด้วยกัน','Enter MoveMate'):tr('ถัดไป','Next'))
 if(step===0){
  const card=b=>'<button data-buddy="'+b.id+'" aria-pressed="'+(b.id===chosen)+'"><div class="mini">'+avatar(b)+'</div>'+esc(name(b))+'</button>'
  $('roster').innerHTML=STARTERS.map(id=>card(buddyBy(id))).join('')
  text('legacyTitle',tr('คลังเพื่อนรุ่นเดิม · 2D','Classic collection · 2D'))
  const classic=buddies.filter(({id})=>{
   if(STARTERS.includes(id))return false
   if(state.buddy===id||chosen===id||state.outfits?.[id]||state.layers?.[id]||state.events.some(e=>e.buddy===id))return true
   try{return !!localStorage.getItem(storageKey(id))}catch{return false}
  })
  $('legacy').hidden=!classic.length
  $('legacyList').innerHTML=classic.map(card).join('')
  $('legacy').open=!STARTERS.includes(chosen)
  const buttons=$('buddyDialog').querySelectorAll('[data-buddy]')
  for(const btn of buttons)btn.onclick=()=>{
   if(chosen!==btn.dataset.buddy){chosen=btn.dataset.buddy;draft=profile(chosen);careCard()}
   for(const other of buttons)other.setAttribute('aria-pressed',String(other===btn))
  }
 }else{
  const looks={coat:coatsFor(chosen),iris:eyesFor(chosen)}
  $('choices').innerHTML=(step===1?['coat','gaze','iris','size']:['mood','charm']).map(key=>{
   const title=key==='coat'?coatLabel(chosen):groups[key]
   const entries=looks[key]?.map(c=>c.label)??options[key]
   return '<fieldset><legend>'+label(title)+'</legend><div>'+entries.map((pair,i)=>{
    const swatch=key==='coat'?'<span class="coatChip" aria-hidden="true">'+portrait(chosen,{coat:i})+'</span>':
     key==='iris'?'<i aria-hidden="true" style="background:'+looks.iris[i].color+'"></i>':
     key==='charm'&&i?'<svg aria-hidden="true" viewBox="0 0 9 11">'+sprite(i)+'</svg>':''
    return '<button data-key="'+key+'" data-value="'+i+'">'+swatch+label(pair)+'</button>'
   }).join('')+'</div></fieldset>'
  }).join('')
  for(const btn of $('choices').querySelectorAll('button'))btn.onclick=()=>{draft[btn.dataset.key]=Number(btn.dataset.value);previewBuddy()}
  previewBuddy()
 }
 $('buddyDialog').scrollTop=0
}
function previewBuddy(){
 const g=progress(draft,buddyProgress(state,chosen).xp,current().care[chosen])
 $('look').innerHTML='<div style="scale:'+g.scale+'">'+avatar(buddyBy(chosen),wearing(state,chosen),draft)+'</div><p><strong>'+esc(name(buddyBy(chosen)))+'</strong><br>'+label(ages[g.stage])+' · '+label(options.mood[draft.mood])+'<br>'+label(reactions[draft.mood])+'</p>'
 for(const b of $('choices').querySelectorAll('button'))b.setAttribute('aria-pressed',String(draft[b.dataset.key]===Number(b.dataset.value)))
}
$('previous').onclick=()=>{if(step===0)return $('buddyDialog').close();step--;showStep()}
$('continue').onclick=()=>{
 if(step<2){step++;showStep();$('choices').querySelector('button').focus({preventScroll:true});return}
 if(!fresh()||state.buddy!==launchBuddy){text('designError',tr('ข้อมูลเปลี่ยน กรุณาปิดแล้วเลือกใหม่','Progress changed. Close and try again.'));return}
 const style=Object.fromEntries(Object.keys(options).map(k=>[k,draft[k]]))
 if(!storeStyle(chosen,style)||!save(choose(state,chosen))){text('designError',tr('บันทึกไม่สำเร็จ ตรวจพื้นที่ในเครื่อง','Could not save. Check device storage.'));return}
 view='room';render();$('buddyDialog').close()
 say('ยินดีต้อนรับ '+buddyBy(chosen).th,'Welcome, '+buddyBy(chosen).en+'!')
}

function dailyCare(){
 const id=state.buddy,s=profile(id),c=current(),g=progress(s,c.experience[id],c.care[id])
 for(const key of ['estateBuddy','petbox'])$(key).style.scale=String(g.scale)
 text('age',label(ages[g.stage])+' · '+label(options.mood[s.mood]))
 const today=dayId(),done=ACTIONS.filter(a=>s[a]===today).length
 $('pairGoals').replaceChildren(...[0,2].map(start=>{
  const remaining=ACTIONS.slice(start,start+2).filter(a=>s[a]!==today)
  const tag=document.createElement('span')
  const title=start?tr('เล่นและพัก','Play & rest'):tr('กินและดูแล','Food & care')
  tag.classList.toggle('complete',!remaining.length)
  tag.textContent=title+' · '+(2-remaining.length)+'/2 '+(remaining.length?'→ '+label(tasks(id)[ACTIONS.indexOf(remaining[0])]):'✓ +1')
  return tag
 }))
 text('bond',tr('วันนี้ ','Today ')+done+'/4')
 text('custom',tr('แต่งลุค','Style'))
 $('growing').value=Math.min(8,g.steps)
 text('careNote',g.left?tr('อีก '+g.left+' ขั้นจะโตขึ้น · อาหาร + ดูแลความสะอาด หรือ เล่น + พัก ได้คู่ละ 1 ขั้นต่อวัน · ทุก 10 XP หรือสร้างสิ่งอำนวยความสะดวก 3 ขั้น ได้อีก 1 ขั้น พักได้ ไม่มีหัก',g.left+(g.left===1?' step':' steps')+' to grow. Food + cleaning and play + rest each add one daily. Every 10 XP or 3 facility upgrades adds one too. No decay.'):label(reactions[s.mood]))
 for(const [i,action] of ACTIONS.entries()){
  const completed=s[action]>=today
  text(action,label(tasks(id)[i])+(completed?' ✓':''))
  const badge=document.createElement('span')
  badge.innerHTML=icon(action==='feed'?'nutrition':action)
  $(action).append(badge)
  $(action).disabled=completed
 }
 const variant=available(s.variant,g.stage)?s.variant:0
 const art=portrait(id,{...s,variant},wearing(state))
 for(const key of ['petArt','estateBuddy']){
  const target=$(key)
  if(target.lastSprite!==art){target.innerHTML=art;target.lastSprite=art}
 }
 text('tip',tr('แตะคู่หูเพื่อทักทาย','Tap your buddy to say hello'))
 $('palettes').hidden=shop!=='outfits'
 $('palettes').innerHTML=colorways.map((x,i)=>'<button data-paint="'+i+'" aria-pressed="'+(variant===i)+'" '+(available(i,g.stage)?'':'disabled')+'>'+x+(i>g.stage?' · '+label(ages[i]):'')+'</button>').join('')

}
$('palettes').onclick=e=>{
 const b=e.target.closest('[data-paint]')
 if(!b||!fresh())return
 const variant=Number(b.dataset.paint),id=state.buddy,c=current()
 if(!available(variant,progress(profile(id),c.experience[id],c.care[id]).stage))return
 if(!storeStyle(id,{variant}))return say('บันทึกไม่ได้','Could not save')
 dailyCare();$('palettes').children[variant].focus({preventScroll:true})
}
$('custom').onclick=()=>openWizard(1)
for(const action of ACTIONS)$(action).onclick=()=>{
 if(!fresh())return
 const before=profile(state.buddy),next=care(before,action)
 if(next===before)return dailyCare()
 if(!storeStyle(state.buddy,next))return say('บันทึกการดูแลไม่ได้','Could not save care progress')
 const earned=next.days+next.playDays>before.days+before.playDays
 dailyCare()
 const fx=document.createElement('span')
 fx.className='buddyFx';fx.ariaHidden='true'
 fx.textContent=({feed:'♥',bath:'✧',play:'★',rest:'z Z'})[action]
 const scene=$(view==='estate'?'estateScene':'stage')
 scene.querySelector('.buddyFx')?.remove()
 scene.append(fx);setTimeout(()=>fx.remove(),1600)
 respond($(view==='estate'?'estateBuddy':'petbox'),action)
 const list=tasks(state.buddy),i=ACTIONS.indexOf(action),other=i%2?i-1:i+1
 const paired=next[ACTIONS[other]]===next[action]
 const note=earned?tr('เติบโต +1','Growth +1'):paired?tr('ครบคู่แล้ว','Pair complete'):tr('ต่อไป ','Next ')+label(list[other])
 say(label(list[i])+' ✓ · '+note)
}

render()
$('buddyBtn').disabled=false
if(new URLSearchParams(location.search).get('setup')==='1'){
 history.replaceState(null,'',location.pathname+'?lang='+(en?'en':'th'))
 openWizard(0)
}
