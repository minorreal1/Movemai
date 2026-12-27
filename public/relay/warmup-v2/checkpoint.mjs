import {durations,breaks,plan} from './options.mjs'

// Tab-scoped, manual resume. No wall-clock timestamps, media or activity credit.
export const slot='mm-prompt-session-v1'
export const defaults={pace:1,duration:465,rest:0}
export function validSettings(x){
 return !!x&&[.5,1].includes(x.pace)&&durations.includes(x.duration)&&breaks.includes(x.rest)
}
export function decode(raw,data){
 let record
 try{record=JSON.parse(raw)}catch{}
 const settings=validSettings(record?.settings)?record.settings:defaults
 const d=record?.draft
 const result={settings,draft:null}
 if(!validSettings(d)||!Number.isInteger(d.index)||d.index<0||d.index>=8)return result
 const sport=data.sports.find(s=>s.id===d.sport)
 if(!sport||!Array.isArray(d.left)||d.left.length!==8)return result
 const steps=plan(data,sport,d.duration)
 if(d.left.some((v,i)=>!Number.isInteger(v)||v<0||v>steps[i].seconds*1000))return result
 if(!Number.isInteger(d.breakMs)||d.breakMs<0||d.breakMs>d.rest*1000)return result
 if(d.breakMs&&(d.left[d.index]||d.left.every(ms=>!ms)))return result
 return {settings,draft:d}
}
export function readSession(data){
 try{return decode(sessionStorage.getItem(slot),data)}
 catch{return {settings:defaults,draft:null}}
}
export function saveSession(settings,draft){
 try{sessionStorage.setItem(slot,JSON.stringify({settings,draft}));return true}
 catch{return false}
}
