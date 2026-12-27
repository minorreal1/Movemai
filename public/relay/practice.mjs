// Practice only. No device identity, camera data or assertions of exercise.
import {trial,selected,KEY,PREF,VERSION,BUDDIES,read,choose,derive,transact,DAY_CAP,PRACTICE_REWARD,balanceLabel,LEVELS} from './buddy-room/save-slot.mjs'
import {names} from './buddy-room/estate.mjs'
const zone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'})
export const today=(date=new Date())=>zone.format(date)
const titles={touch:'Move Play',camera:'Move Play',gift:'Gift Catch',classic:'Touch Arcade'}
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
export function beginRound(source){
 if(!Object.hasOwn(titles,source))return null
 const ticket={},buddy=wallet()?.state.buddy
 pending.set(ticket,{source,buddy})
 return ticket
}
export function finishRound(ticket){
 const info=pending.get(ticket)
 if(!info)return {ok:false,code:'duplicate'}
 pending.delete(ticket)
 const w=wallet()
 if(!w||!info.buddy||selected()!==trial||info.buddy!==w.state.buddy)return {ok:false,code:'save'}
 try{
  const id=info.source+'-'+crypto.randomUUID()
  const tx=transact(w.state,{type:'practice',day:today(),id,buddy:info.buddy})
  if(!tx.ok)return tx
  if(localStorage.getItem(KEY)!==w.raw)return {ok:false,code:'save'}
  localStorage.setItem(KEY,JSON.stringify(tx.state))
  if(typeof window!=='undefined'&&window.dispatchEvent)window.dispatchEvent(new Event('mm-balance'))
  return {ok:true,trial,coins:trial?0:PRACTICE_REWARD,xp:10,balance:balanceLabel(derive(tx.state.events).balance)}
 }catch{return {ok:false,code:'save'}}
}
export function activity(ev){return titles[ev.id.split('-')[0]]||'Touch Arcade'}
export function offer(en){
 const w=wallet()
 if(!w)return en?'Play without saving':'เล่นได้ แต่บันทึกไม่ได้'
 if(w.count>=DAY_CAP)return en?'Daily limit · 0 M':'ครบโควตาวันนี้ · 0 M'
 return trial?(en?'Test ∞ · +10 XP':'ทดสอบ ∞ · +10 XP'):'+20 M · +10 XP'
}
export function receipt(result,en){
 if(result?.ok)return (result.trial?(en?'Test ∞':'ทดสอบ ∞'):'+20 M')+' · +10 XP · '+(en?'Balance ':'ยอด ')+result.balance+' M'
 if(result?.code==='cap')return en?'Daily limit · +0 M · Take a break':'ครบโควตาวันนี้ · +0 M · พักสักหน่อย'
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
