// Only used in the private preview build. Both slots stay on this device.
// Namespacing is a convenience, never authentication or proof of activity.
import * as practice from './engine.mjs'
export * from './engine.mjs'
export const MODE_KEY='movemai-preview-save-choice-v42'
export function selected(){
 try{return localStorage.getItem(MODE_KEY)!=='practice'}catch{return true}
}
// Pin namespace and ledger for the whole document lifetime, including async callbacks.
export const trial=selected()
const prefix=trial?'movemai-test-42:':''
export const KEY=prefix+practice.KEY
export const PREF=prefix+'mm-club-buddy'
export const STYLE=prefix+'mm-buddy-style-v1-'
export const VERSION=trial?42:1
export const {read,derive,transact,equip,reset,toggleDecor,buddyProgress}=trial?practice.testLedger:practice
export const balanceLabel=amount=>trial?'∞':String(amount)

export function changeSlot(){
 try{
  localStorage.setItem(MODE_KEY,trial?'practice':'test')
  return selected()!==trial
 }catch{return false}
}
export function switchControl(t,slot,button){
 slot.textContent=trial?t('∞ เซฟทดสอบ · ซื้อได้ไม่จำกัด แยกจากเซฟฝึกซ้อม','∞ Test save · Unlimited spending, separate from your practice save'):
  t('เซฟฝึกซ้อม · เริ่มที่ 100 M บันทึกในเครื่อง','Practice save · Starts at 100 M on this device')
 button.textContent=trial?t('ใช้เซฟฝึกซ้อม','Use practice save'):t('ทดสอบ ∞','Try ∞ coins')
 button.onclick=()=>{
  if(changeSlot())location.reload()
  else slot.textContent=t('สลับไม่ได้ โปรดตรวจสิทธิ์จัดเก็บข้อมูล','Cannot switch. Check browser storage permissions.')
 }
}
if(typeof window!=='undefined'){
 const check=()=>{if(selected()!==trial)location.reload()}
 window.addEventListener('storage',e=>{if(!e.key||e.key===MODE_KEY)check()})
 window.addEventListener('pageshow',check)
}
