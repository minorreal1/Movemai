import {games,timerRates} from './economy.mjs'
// Practice only. No device identity, camera data or assertions of exercise.
import {trial,selected,KEY,PREF,VERSION,BUDDIES,read,choose,derive,transact,DAY_CAP,PRACTICE_REWARD,balanceLabel,LEVELS} from './buddy-room/save-slot.mjs'
import {names} from './buddy-room/estate.mjs'
const zone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'})
export const today=(date=new Date())=>zone.format(date)
const titles={warmup:'Prompt Move',touch:'Move Play',camera:'Move Play',gift:'Gift Catch',classic:'Touch Arcade'}
const pending=new WeakMap()
export function wallet(){
 try{
  const raw=localStorage.getItem(KEY),pref=localStorage.getItem(PREF)
  if(raw!==null){
   const old=JSON.parse(raw)
   if(old?.version!==VERSION||!BUDDIES.includes(old.buddy)||!derive(old.events))return null
  }
  const state=choose(read(raw,pref),pref),data=derive(state.events)
  return {raw,state,data,count:data.counts[today()]||0,balance:balanceLabel(data.balance)}
 }catch{return null}
}
export function beginRound(source,game=null,hard=false){
 if(source==='warmup'||!Object.hasOwn(titles,source))return null
 const ticket={},buddy=wallet()?.state.buddy
 pending.set(ticket,{source,buddy,game,hard})
 return ticket
}
// Bind a resumed timer to the same pet, save slot and one-use event ID.
export function timerTicket(){
 const buddy=wallet()?.state.buddy
 try{return buddy?{uuid:crypto.randomUUID(),trial,buddy}:null}catch{return null}
}
export function finishTimers(key,seconds,left){
 if(!key||key.trial!==trial||!BUDDIES.includes(key.buddy)||!Object.hasOwn(timerRates,seconds)||
  !/^[a-f0-9-]{36}$/.test(key.uuid)||!Array.isArray(left)||left.length<5||!left.every(n=>n===0))return {ok:false,code:'save'}
 const ticket={}
 pending.set(ticket,{source:'warmup',buddy:key.buddy,uuid:key.uuid,seconds})
 return finishRound(ticket)
}
export function finishRound(ticket,series){
 const info=pending.get(ticket)
 if(!info)return {ok:false,code:'duplicate'}
 pending.delete(ticket)
 const w=wallet()
 if(!w||!info.buddy||selected()!==trial||info.buddy!==w.state.buddy)return {ok:false,code:'save'}
 try{
  const id=info.source+'-'+(info.uuid||crypto.randomUUID())
  const event={type:'practice',day:today(),id,buddy:info.buddy}
  if(info.source==='warmup')event.round={v:1,seconds:info.seconds}
  else if(info.game){
   if(series?.count!==8||series.id!==info.game||series.hard!==info.hard)return {ok:false,code:'incomplete'}
   event.round={v:1,game:info.game,hard:info.hard,score:series.points,seconds:Math.floor(series.elapsed/1000)}
  }
  return settle(w,event,!!info.game&&['camera','touch'].includes(info.source))
 }catch{return {ok:false,code:'save'}}
}
// Reuse the exact validated round. A failed write exposes one in-memory retry,
// never a fresh ticket. Refuse a replaced save, slot, buddy or Bangkok day.
function settle(w,event,game){
 try{
  const tx=transact(w.state,event)
  if(!tx.ok)return tx
  if(localStorage.getItem(KEY)!==w.raw)return {ok:false,code:'save'}
  try{localStorage.setItem(KEY,JSON.stringify(tx.state))}
  catch{
   if(!game)return {ok:false,code:'save'}
   let used=false
   return {ok:false,code:'save',retry(){
    if(used)return {ok:false,code:'duplicate'}
    used=true
    const current=wallet()
    if(!current||current.raw!==w.raw||current.state.buddy!==event.buddy||
       selected()!==trial||today()!==event.day)return {ok:false,code:'changed'}
    return settle(current,event,true)
   }}
  }
  if(typeof window!=='undefined'&&window.dispatchEvent)window.dispatchEvent(new Event('mm-balance'))
  const data=derive(tx.state.events)
  return {ok:true,trial,coins:trial?0:data.history.at(-1).delta,xp:10,balance:balanceLabel(data.balance)}
 }catch{return {ok:false,code:'save'}}
}
export function activity(ev){return games[ev.round?.game]?.[0]||titles[ev.id.split('-')[0]]||'Touch Arcade'}
export function offer(en,amount=PRACTICE_REWARD){
 const w=wallet()
 if(!w)return en?'Play without saving':'เล่นได้ แต่บันทึกไม่ได้'
 if(w.count>=DAY_CAP)return en?'Daily limit · 0 M':'ครบโควตาวันนี้ · 0 M'
 return trial?(en?'Test ∞ · +10 XP':'ทดสอบ ∞ · +10 XP') : '+'+amount+' M · +10 XP'
}
export function receipt(result,en){
 if(result?.ok)return (result.trial?(en?'Test ∞':'ทดสอบ ∞'):'+'+result.coins+' M')+' · +10 XP · '+(en?'Balance ':'ยอด ')+result.balance+' M'
 if(result?.code==='cap')return en?'Daily limit · +0 M · Take a break':'ครบโควตาวันนี้ · +0 M · พักสักหน่อย'
 if(result?.code==='incomplete')return en?'Finish eight moves · +0 M':'ทำให้ครบ 8 ครั้ง · +0 M'
 if(result?.code==='duplicate')return en?'Already counted · +0 M':'นับรอบนี้แล้ว · +0 M'
 return en?'Could not save · Check device storage · +0 M':'บันทึกไม่ได้ ตรวจพื้นที่จัดเก็บ · +0 M'
}
export function goal(en){
 const w=wallet()
 if(!w)return en?'Check device storage':'ตรวจสิทธิ์บันทึกข้อมูล'
 const n=LEVELS[w.data.level]
 if(!n)return en?'Home complete!':'บ้านครบทุกระดับแล้ว!'
 const need=Math.max(0,n.price-w.data.balance)
 return (en?'Next · ':'ต่อไป · ')+names[n.level-1][+en]+' · '+n.price+' M'+(need?(en?' · Need ':' · ขาดอีก ')+need+' M':(en?' · Ready!':' · อัปได้เลย'))
}
