import {earned} from '../economy.mjs'
// MoveMAI Buddy HQ: deterministic, local-only, nonredeemable practice currency.
export const KEY='movemai-buddy-room-v1';
export const BUDDIES=['milo','british','corgi','shiba','tabby','fox','lop','cockatiel','budgie','hamster','capybara','monkey','turtle'];
export const THEMES=[
 {id:'sunny',th:'แดดอุ่น',en:'Sunny',colors:['#fff3be','#ffcf88','#ffdc94','#df9b5a','#9fd7fc','#d7ecf1']},
 {id:'lagoon',th:'ทะเล',en:'Lagoon',colors:['#d9fcff','#87e1df','#d4ede8','#78b6cf','#028fbd','#a8eeef']},
 {id:'peach',th:'ซากุระ',en:'Sakura',colors:['#ffe3e8','#ffb0bb','#ffe6d6','#e6a6a7','#ffc2ce','#fff0f8']},
 {id:'forest',th:'ใบไม้',en:'Forest',colors:['#e2f4b5','#9ed5a8','#f5dd9f','#ba8959','#6ac6ac','#d3efb9']},
 {id:'sky',th:'ดวงดาว',en:'Starlight',colors:['#c7bdff','#8487d8','#d1d4ec','#989bc6','#36396a','#9567a7']}
];
export const ITEMS=[
 {id:'bandana',th:'ผ้าผูกคอเชอร์รี',en:'Cherry bandana',price:25,color:'#ed5864',slot:'neck'},
 {id:'round',th:'แว่นกลมทะเล',en:'Lagoon frames',price:40,color:'#3bc6bb',slot:'eyes'},
 {id:'beanie',th:'หมวกไหมพรมพลัม',en:'Plum beanie',price:50,color:'#a577cc',slot:'head'},
 {id:'blossom',th:'กิ๊บดอกซากุระ',en:'Sakura clip',price:45,color:'#ffa6cc',slot:'head'},
 {id:'ribbon',th:'ริบบิ้นลาเวนเดอร์',en:'Lavender ribbon',price:55,color:'#baa0ff',slot:'neck'},
 {id:'scarf',th:'ผ้าพันคอ Explorer',en:'Explorer scarf',price:35,color:'#ff755b',slot:'neck'},
 {id:'cap',th:'หมวก Field Club',en:'Field Club cap',price:50,color:'#73b6ef',slot:'head'},
 {id:'medal',th:'เหรียญดาว',en:'Star medal',price:45,color:'#f7bd4b',slot:'neck'},
 {id:'visor',th:'แว่นกันแดด',en:'Sun visor',price:60,color:'#b9a4f5',slot:'eyes'},
 {id:'bow',th:'โบว์ Sunshine',en:'Sunshine bow',price:40,color:'#ffd56b',slot:'neck'},
 {id:'crown',th:'มงกุฎ Club',en:'Club crown',price:75,color:'#f9a355',slot:'head'},
 {id:'beret',th:'เบเรต์เชอร์รี',en:'Cherry beret',price:70,color:'#f6a0aa',slot:'head'},
 {id:'shades',th:'แว่นเลมอน',en:'Lemon shades',price:80,color:'#ffdb62',slot:'eyes'},
 {id:'sailor',th:'ปกกะลาสี',en:'Sailor collar',price:85,color:'#88ccef',slot:'neck'},
 {id:'sprout',th:'หมวกต้นกล้า',en:'Sprout hat',price:95,color:'#a7e395',slot:'head'}
];
export const DECORS=[
 {id:'lamp',th:'โคมไฟเห็ด',en:'Mushroom lamp',price:25,color:'#f5b889',slot:'decor'},
 {id:'plant',th:'ต้นไม้กระถาง',en:'House plant',price:30,color:'#a2d49d',slot:'decor'},
 {id:'pillow',th:'เบาะดาว',en:'Star cushion',price:35,color:'#e7bcf5',slot:'decor'},
 {id:'clock',th:'นาฬิกาหมี',en:'Bear clock',price:45,color:'#ffd294',slot:'decor'},
 {id:'fish',th:'ตู้ปลาจิ๋ว',en:'Mini aquarium',price:55,color:'#86d9f9',slot:'decor'},
 {id:'cake',th:'เค้กสตรอว์เบอร์รี',en:'Berry cake',price:60,color:'#ffb7c4',slot:'decor'}
];
const districts=[['สวนผลไม้','Orchard'],['ริมทะเล','Seaside'],['ภูเขา','Alpine'],['แสงดาว','Starry']];
const extensions=[['ซุ้มต้อนรับ','Gate'],['น้ำพุ','Fountain'],['หอพัก','Lodge'],['สวนสน','Grove'],['ลานเกม','Play court'],['เวที','Stage'],['สวนดอกไม้','Bloom garden'],['หอชมวิว','Tower'],['คาเฟ่','Café'],['ลานถ้วยรางวัล','Trophy plaza']];
const originalLevels=[
 {level:1,th:'มุมพักคู่หู',en:'Buddy nook',price:0,color:'#a6d8f2'},
 {level:2,th:'คลับเฮาส์',en:'Clubhouse',price:60,color:'#ffd88d'},
 {level:3,th:'ห้องสวน',en:'Garden studio',price:100,color:'#9ce1b0'},
 {level:4,th:'ห้องแชมป์',en:'Champion loft',price:160,color:'#c6aeea'},
 ...[
 ['ระเบียง','Terrace'],['ห้องครัว','Kitchen wing'],['สวนเรือนกระจก','Greenhouse'],['ห้องสมุด','Library wing'],
 ['ชั้นลอย','Mezzanine'],['สระหน้าบ้าน','Courtyard pool'],['หอชมดาว','Observatory'],['ห้องดนตรี','Music studio'],
 ['สวนดาดฟ้า','Roof garden'],['โรงฝึก','Training hall'],['ห้องจัดแสดง','Gallery'],['เรือนรับรอง','Guesthouse'],
 ['หอคอย','Lookout tower'],['ลานสนาม','Sports court'],['สวนสาธารณะ','Neighborhood park'],['คฤหาสน์คู่หู','Buddy estate']
 ].map(([th,en],i)=>({level:i+5,th,en,price:Math.min(120,80+i*5),color:['#aadbc1','#b9d8ea','#f4c59a','#ccbce8'][i%4]})),
 ...districts.flatMap(([dth,den],zone)=>extensions.map(([th,en],i)=>({
   level:21+10*zone+i,th:th+' • '+dth,en:den+' '+en,price:140+zone*40+Math.floor(i/2)*10,
   color:['#9fd589','#8dcfea','#9ad8c9','#c3aff9'][zone]
 })))
];
// Receipts without a rate version replay at the exact price paid through v4.9.
export const LEVELS=originalLevels.map(item=>{
 const n=item.level
 const price=n<3?item.price:n<5?40+n*10:n<=20?80+5*Math.floor((n-5)/4):100+5*Math.floor((n-21)/2)
 return {...item,price}
})
export const START_COINS=100, PRACTICE_REWARD=20, DAY_CAP=6, EVENT_LIMIT=2500;
export const CARE_TRACKS=[
 {id:'nutrition',th:'อาหาร',en:'Nutrition',levels:['Starter bowl','Fresh produce','Mix-and-match','Chef counter','Meal station','Pantry','Garden harvest','Club kitchen'],color:'#f7a36d'},
 {id:'rest',th:'พักผ่อน',en:'Rest',levels:['Soft blanket','Cushion','Sleep nook','Quiet corner','Rest cabin','Calm garden','Hammock','Retreat'],color:'#8fb8ef'},
 {id:'play',th:'กิจกรรม',en:'Play',levels:['Ball','Puzzle','Play tunnel','Agility yard','Play deck','Training lawn','Adventure course','Play park'],color:'#88cda9'}
];
export const CARE_MAX=8;
export function carePrice(track,level){if(!CARE_TRACKS.some(t=>t.id===track)||!Number.isInteger(level)||level<1||level>CARE_MAX)return null;return 20+(level-1)*15;}
const byItem=new Map([...ITEMS,...DECORS].map(x=>[x.id,x]));const byLevel=new Map(LEVELS.map(x=>[x.level,x]));
const idOK=id=>typeof id==='string'&&/^[a-z0-9-]{8,80}$/i.test(id);
const dayOK=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day);
export function wearing(state,b=state.buddy){
 return state.layers?.[b]??(state.outfits[b]?[state.outfits[b]]:[])
}
export function choose(state,buddy){return BUDDIES.includes(buddy)?{...state,buddy,equipped:state.outfits?.[buddy]??null}:state;}

// Distinct schema versions prevent accidental imports across storage slots.
// Balance is always derived in memory. It is never saved as Infinity or as a grant.
function ledger(version,openingBalance){
const blank=(buddy='milo')=>({version,buddy:BUDDIES.includes(buddy)?buddy:'milo',equipped:null,outfits:{},decor:[],theme:'sunny',events:[]});
function derive(events){
 let balance=openingBalance,level=1,last=0;const owned=new Set(),ids=new Set(),counts=new Map(),history=[],experience=Object.fromEntries(BUDDIES.map(b=>[b,0]));
 const care=Object.fromEntries(BUDDIES.map(b=>[b,Object.fromEntries(CARE_TRACKS.map(t=>[t.id,0]))]));
 if(!Array.isArray(events)||events.length>EVENT_LIMIT)return null;
 for(const ev of events){
  if(!ev||typeof ev!=='object'||!idOK(ev.id)||ids.has(ev.id)||!dayOK(ev.day))return null;
  let delta=0;
  if(ev.type==='practice'){
    if('round' in ev){
     if(Object.keys(ev).length!==5||!BUDDIES.includes(ev.buddy))return null
     delta=earned(ev)
     if(delta===null)return null
    }else{
     if(Object.keys(ev).length!==3 && !(Object.keys(ev).length===4&&BUDDIES.includes(ev.buddy)))return null
     delta=PRACTICE_REWARD
    }
    if ('buddy' in ev) {if(!BUDDIES.includes(ev.buddy))return null; experience[ev.buddy]+=10;}
    let n=counts.get(ev.day)||0;if(n>=DAY_CAP)return null;counts.set(ev.day,n+1);
  }else if(ev.type==='buy'){
    if(Object.keys(ev).length!==4)return null;
    const it=byItem.get(ev.item);if(!it||owned.has(it.id))return null;delta=-it.price;owned.add(it.id);
  }else if(ev.type==='upgrade'){
    const legacy=!('rate' in ev)
    if(!legacy&&ev.rate!==2)return null
    if(Object.keys(ev).length!==(legacy?4:5)||ev.level!==level+1||!byLevel.has(ev.level))return null
    level=ev.level;delta=-(legacy?originalLevels[level-1]:byLevel.get(level)).price
  }else if(ev.type==='care'){
    if(Object.keys(ev).length!==6||!BUDDIES.includes(ev.buddy)||!CARE_TRACKS.some(t=>t.id===ev.track)||ev.level!==care[ev.buddy][ev.track]+1)return null;
    const price=carePrice(ev.track,ev.level);if(price===null)return null;delta=-price;care[ev.buddy][ev.track]=ev.level;
  }else return null;
  if(balance+delta<0)return null;balance+=delta;ids.add(ev.id);last++;history.push({...ev,delta,balance});
 }
 return {balance,level,owned:[...owned],counts:Object.fromEntries(counts),history,count:last,experience,care};
}
function read(raw,buddy='milo'){
 try{const x=typeof raw==='string'?JSON.parse(raw):raw;if(!x||x.version!==version||!BUDDIES.includes(x.buddy))return blank(buddy);const st=derive(x.events);if(!st)return blank(buddy);
 const outfitOK=i=>ITEMS.some(t=>t.id===i)&&st.owned.includes(i);
 const outfits=Object.fromEntries(BUDDIES.filter(b=>outfitOK(x.outfits?.[b])).map(b=>[b,x.outfits[b]]));
 if(outfitOK(x.equipped))outfits[x.buddy]=x.equipped;
 // Older clients still use outfits[buddy] for the last equipped item.
 const layers={}
 for(const b of BUDDIES){
  const list=Array.isArray(x.layers?.[b])?x.layers[b].slice(0,3):[]
  const slots=new Map()
  for(const i of [...list,outfits[b]])if(outfitOK(i))slots.set(byItem.get(i).slot,i)
  if(slots.size>1)layers[b]=[...slots.values()]
 }
 const decor=DECORS.filter(d=>Array.isArray(x.decor)&&x.decor.includes(d.id)&&st.owned.includes(d.id)).map(d=>d.id);
 return {version,buddy:x.buddy,equipped:outfits[x.buddy]??null,outfits,...(Object.keys(layers).length?{layers}:{}),decor,theme:THEMES.some(t=>t.id===x.theme)?x.theme:'sunny',events:x.events.map(e=>({...e}))};
 }catch{return blank(buddy);}
}
function transact(state,event){
 if(state.version!==version)return {ok:false,code:"invalid"};
 const cur=derive(state.events);if(!cur)return {ok:false,code:'invalid'};
 if(!event||!idOK(event.id)||!dayOK(event.day))return {ok:false,code:'invalid'};
 if(state.events.some(e=>e.id===event.id))return {ok:false,code:'duplicate'};
 if(state.events.length>=EVENT_LIMIT)return {ok:false,code:'log-full'};
 if(event.type==='buy'){
  const i=byItem.get(event.item);if(!i)return {ok:false,code:'invalid'};
  if(cur.owned.includes(i.id))return {ok:false,code:'owned'};
  if(cur.balance<i.price)return {ok:false,code:'funds'};
 }else if(event.type==='upgrade'){
  if('rate' in event)return {ok:false,code:'invalid'}
  event={...event,rate:2}
  const nxt=byLevel.get(cur.level+1);if(!nxt||event.level!==nxt.level)return {ok:false,code:'locked'};
  if(cur.balance<nxt.price)return {ok:false,code:'funds'};
 }else if(event.type==='care'){
  if(!BUDDIES.includes(event.buddy)||!CARE_TRACKS.some(t=>t.id===event.track)||event.level!==cur.care[event.buddy][event.track]+1)return {ok:false,code:'locked'};
  const price=carePrice(event.track,event.level);if(price===null)return {ok:false,code:'locked'};if(cur.balance<price)return {ok:false,code:'funds'};
 }else if(event.type==='practice'){
  if((cur.counts[event.day]||0)>=DAY_CAP)return {ok:false,code:'cap'};
 }else return {ok:false,code:'invalid'};
 const next={...state,events:[...state.events,{...event}]};if(!derive(next.events))return {ok:false,code:'invalid'};
 return {ok:true,state:next};
}
function equip(state,item){
 const s=derive(state.events)
 if(!s||item!==null&&(!ITEMS.some(i=>i.id===item)||!s.owned.includes(item)))return state
 const layers={...state.layers},outfits={...state.outfits},b=state.buddy
 const items=item===null?[]:wearing(state).filter(i=>byItem.get(i).slot!==byItem.get(item).slot)
 if(item&&!wearing(state).includes(item))items.push(item)
 if(items.length>1)layers[b]=items
 else delete layers[b]
 if(items.length)outfits[b]=items.at(-1)
 else delete outfits[b]
 return {...state,equipped:outfits[b]??null,outfits,layers}
}
function reset(state){return blank(state?.buddy);}

function buddyProgress(state,buddy=state.buddy){const xp=derive(state.events)?.experience[buddy]??0, level=1+Math.floor(xp/30);return {xp,level,progress:xp%30,max:30};}
function toggleDecor(state,item){const s=derive(state.events);if(!s||!DECORS.some(d=>d.id===item)||!s.owned.includes(item))return state;const decor=new Set(state.decor||[]);if(decor.has(item))decor.delete(item);else decor.add(item);return {...state,decor:[...decor]};}

 return Object.freeze({read,derive,transact,equip,reset,toggleDecor,buddyProgress})
}
export const {read,derive,transact,equip,reset,toggleDecor,buddyProgress}=ledger(1,START_COINS)
export const testLedger=ledger(42,Infinity)
