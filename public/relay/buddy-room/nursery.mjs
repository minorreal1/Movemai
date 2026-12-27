// Companion customization is a separate, typed, local preference record.
// Wallet events remain the sole source of XP and currency.
import {BUDDIES,STYLE} from './save-slot.mjs'
import {companionArt} from './companion.mjs'

export const options={
 coat:[['สีเดิม','Natural'],['พีช','Peach'],['มิ้นต์','Mint'],['ม่วง','Lilac'],['ฟ้า','Sky']],
 iris:[['เข้ม','Dark'],['น้ำผึ้ง','Amber'],['ทะเล','Ocean'],['หยก','Jade']],
 gaze:[['กลมใส','Round'],['ยิ้ม','Happy'],['ดาว','Stars']],
 size:[['จิ๋ว','Tiny'],['กลาง','Medium'],['ใหญ่','Big']],
 mood:[['ช่างสำรวจ','Curious'],['ขี้เล่น','Playful'],['ใจเย็น','Calm']],
 charm:[['ไม่ใส่','None'],['ดอกมะลิ','Jasmine'],['โคมไฟ','Lantern'],['หิมะ','Snowflake']]
}
export const coats=['','#ffae86','#73d8ba','#bca5fa','#7bc3f6']
export const storageKey=id=>STYLE+id
export function normalize(raw){
 const s={version:1}
 for(const [key,choices] of Object.entries(options)){
  const val=raw?.[key]
  s[key]=Number.isInteger(val)&&val>=0&&val<choices.length?val:key==='size'?1:0
 }
 for(const k of ['feed','bath','play','rest'])s[k]=Number.isSafeInteger(raw?.[k])&&raw[k]>0?raw[k]:0
 s.days=Number.isInteger(raw?.days)&&raw.days>=0&&raw.days<=999?raw.days:0
 s.playDays=Number.isInteger(raw?.playDays)&&raw.playDays>=0&&raw.playDays<=999?raw.playDays:0
 s.variant=[1,2].includes(raw?.variant)?raw.variant:0
 return s
}
export function profile(id){
 try{return normalize(JSON.parse(localStorage.getItem(storageKey(id))))}
 catch{return normalize()}
}
export function storeStyle(id,changes){
 if(!BUDDIES.includes(id))return false
 try{
  const key=storageKey(id),old=localStorage.getItem(key),now=JSON.parse(old)
  if(old!==null&&now?.version!==1)return false
  const merged=normalize({...now,...changes})
  if(old!==localStorage.getItem(key))return false
  localStorage.setItem(key,JSON.stringify(merged))
  return true
 }catch{return false}
}
export function dayId(date=new Date()){
 return date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate()
}
export function tend(raw,action,day=dayId()){
 const s=normalize(raw)
 if(!['feed','bath'].includes(action)||s[action]>=day)return s
 s[action]=day
 if(s.feed===day&&s.bath===day)s.days=Math.min(999,s.days+1)
 return s
}
export function growth(s,xp){
 const steps=Math.max(0,Math.floor(xp/10))+s.days
 const stage=steps>=8?2:steps>=3?1:0
 return {stage,steps,left:[3,8,steps][stage]-steps,scale:[.76,.88,1][stage]*[.84,1,1.1][s.size]}
}

// Original holiday sprites. Each character is one cell, rendered with crisp edges.
const sprites=[null,
 ['...WW...','..WCCW..','WWCCCCWW','WCWYYWCW','.WWYYWW.','WWCCCCWW','..WCCW..','...GG...','..GG.GG.'],
 ['...YY...','..OPPO..','.PPYYPP.','POYYYYOP','POYYYYOP','POYYYYOP','.PPYYPP.','..OPPO..','...YY...','...OP...','...PP...'],
 ['....C....','.C..W..C.','..CCWCC..','..C.W.C..','CWWWYWWWC','..C.W.C..','..CCWCC..','.C..W..C.','....C....']]
const palette={W:'#fffef5',C:'#68e8ff',Y:'#ffdc51',G:'#62e993',O:'#fc7027',P:'#ef365e'}
export function sprite(n){
 return (sprites[n]||[]).map((row,y)=>[...row].map((cell,x)=>cell==='.'?'':'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+palette[cell]+'"/>').join('')).join('')
}
export function portrait(id,style){
 const s=normalize(style)
 let art=companionArt(id)
 if(s.coat)art=art.replace(/class="rig-body" fill="[^"]+"/,'class="rig-body" fill="'+coats[s.coat]+'"')
 if(s.gaze){
  const eyes=[58,102].map(x=>s.gaze===1?
   '<path transform="translate('+x+' 80)" d="M-7 3Q0-9 7 3" fill="none" stroke-width="4"/>':
   '<path transform="translate('+x+' 80)" d="M0-9L3-3 9-2 4 2 6 9 0 5-6 9-4 2-9-2-3-3Z" fill="#ffed80" stroke-width="2"/>').join('')
  art=art.replace(/(<g class="rig-eyes"[^>]*>).*?<\/g>/,'$1'+eyes+'</g>')
 }
 if(s.iris){
  const color=['','#f9b831','#51bffb','#42d6a2'][s.iris]
  art=art.replace(/<g class="rig-eyes"[^>]*>.*?<\/g>/,g=>g.replace(/fill="(?!none|white)[^"]+"/g,'fill="'+color+'"').replace('stroke-width="4"','stroke="'+color+'" stroke-width="4"'))
 }
 if(s.charm)art=art.replace('</svg>','<g transform="translate(112 11) scale(4)" shape-rendering="crispEdges">'+sprite(s.charm)+'</g></svg>')
 return art.replace('class="companionRig"','class="companionRig nature-'+s.mood+'"')
}
