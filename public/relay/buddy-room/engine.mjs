// MoveMAI Buddy HQ: deterministic, local-only, nonredeemable practice currency.
export const KEY='movemai-buddy-room-v1';
export const BUDDIES=['milo','british','corgi','shiba','tabby','fox','lop','cockatiel','budgie','hamster'];
export const ITEMS=[
 {id:'scarf',th:'ผ้าพันคอ Explorer',en:'Explorer scarf',price:35,color:'#ff755b',slot:'neck'},
 {id:'cap',th:'หมวก Field Club',en:'Field Club cap',price:50,color:'#73b6ef',slot:'head'},
 {id:'medal',th:'เหรียญดาว',en:'Star medal',price:45,color:'#f7bd4b',slot:'neck'},
 {id:'visor',th:'แว่นกันแดด',en:'Sun visor',price:60,color:'#b9a4f5',slot:'eyes'},
 {id:'bow',th:'โบว์ Sunshine',en:'Sunshine bow',price:40,color:'#ffd56b',slot:'neck'},
 {id:'crown',th:'มงกุฎ Club',en:'Club crown',price:75,color:'#f9a355',slot:'head'}
];
export const LEVELS=[
 {level:1,th:'มุมพักคู่หู',en:'Buddy nook',price:0,color:'#a6d8f2'},
 {level:2,th:'คลับเฮาส์',en:'Clubhouse',price:60,color:'#ffd88d'},
 {level:3,th:'ห้องสวน',en:'Garden studio',price:100,color:'#9ce1b0'},
 {level:4,th:'ห้องแชมป์',en:'Champion loft',price:160,color:'#c6aeea'}
];
export const START_COINS=100, PRACTICE_REWARD=20, DAY_CAP=6, EVENT_LIMIT=180;
const byItem=new Map(ITEMS.map(x=>[x.id,x]));const byLevel=new Map(LEVELS.map(x=>[x.level,x]));
const idOK=id=>typeof id==='string'&&/^[a-z0-9-]{8,80}$/i.test(id);
const dayOK=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day);
const blank=(buddy='milo')=>({version:1,buddy:BUDDIES.includes(buddy)?buddy:'milo',equipped:null,events:[]});
export function derive(events){
 let balance=START_COINS,level=1,last=0;const owned=new Set(),ids=new Set(),counts=new Map(),history=[];
 if(!Array.isArray(events)||events.length>EVENT_LIMIT)return null;
 for(const ev of events){
  if(!ev||typeof ev!=='object'||!idOK(ev.id)||ids.has(ev.id)||!dayOK(ev.day))return null;
  let delta=0;
  if(ev.type==='practice'){
    if(Object.keys(ev).length!==3)return null;
    let n=counts.get(ev.day)||0;if(n>=DAY_CAP)return null;counts.set(ev.day,n+1);delta=PRACTICE_REWARD;
  }else if(ev.type==='buy'){
    if(Object.keys(ev).length!==4)return null;
    const it=byItem.get(ev.item);if(!it||owned.has(it.id))return null;delta=-it.price;owned.add(it.id);
  }else if(ev.type==='upgrade'){
    if(Object.keys(ev).length!==4||ev.level!==level+1||!byLevel.has(ev.level))return null;
    level=ev.level;delta=-byLevel.get(level).price;
  }else return null;
  if(balance+delta<0)return null;balance+=delta;ids.add(ev.id);last++;history.push({...ev,delta,balance});
 }
 return {balance,level,owned:[...owned],counts:Object.fromEntries(counts),history,count:last};
}
export function read(raw,buddy='milo'){
 try{const x=typeof raw==='string'?JSON.parse(raw):raw;if(!x||x.version!==1||!BUDDIES.includes(x.buddy))return blank(buddy);const st=derive(x.events);if(!st)return blank(buddy);
 return {version:1,buddy:x.buddy,equipped:st.owned.includes(x.equipped)?x.equipped:null,events:x.events.map(e=>({...e}))};
 }catch{return blank(buddy);}
}
export function transact(state,event){
 const cur=derive(state.events);if(!cur)return {ok:false,code:'invalid'};
 if(!event||!idOK(event.id)||!dayOK(event.day))return {ok:false,code:'invalid'};
 if(state.events.some(e=>e.id===event.id))return {ok:false,code:'duplicate'};
 if(state.events.length>=EVENT_LIMIT)return {ok:false,code:'log-full'};
 if(event.type==='buy'){
  const i=byItem.get(event.item);if(!i)return {ok:false,code:'invalid'};
  if(cur.owned.includes(i.id))return {ok:false,code:'owned'};
  if(cur.balance<i.price)return {ok:false,code:'funds'};
 }else if(event.type==='upgrade'){
  const nxt=byLevel.get(cur.level+1);if(!nxt||event.level!==nxt.level)return {ok:false,code:'locked'};
  if(cur.balance<nxt.price)return {ok:false,code:'funds'};
 }else if(event.type==='practice'){
  if((cur.counts[event.day]||0)>=DAY_CAP)return {ok:false,code:'cap'};
 }else return {ok:false,code:'invalid'};
 const next={...state,events:[...state.events,{...event}]};if(!derive(next.events))return {ok:false,code:'invalid'};
 return {ok:true,state:next};
}
export function equip(state,item){const s=derive(state.events);if(!s)return state;if(item===null||s.owned.includes(item))return {...state,equipped:item};return state;}
export function choose(state,buddy){return BUDDIES.includes(buddy)?{...state,buddy}:state;}
export function reset(state){return blank(state?.buddy);}
