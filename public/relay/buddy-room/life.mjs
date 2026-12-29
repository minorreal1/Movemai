import {growth,dayId,tend} from './nursery.mjs'
export const STARTERS=['milo','british','hamster','lop','cockatiel','capybara','monkey','turtle']
export const ACTIONS=['feed','bath','play','rest']
// Game choices, not animal husbandry instructions.
const needs={
 milo:[['อาหารสุนัข','Dog bowl'],['แปรงขน','Brush coat'],['คาบบอล','Fetch'],['นอนบนเบาะ','Cushion nap']],
 british:[['อาหารแมว','Cat bowl'],['หวีขน','Groom'],['ล่าไม้ขนนก','Feather chase'],['งีบริมหน้าต่าง','Window nap']],
 hamster:[['ธัญพืช','Forage mix'],['เปลี่ยนรองกรง','Fresh bedding'],['มุดอุโมงค์','Tunnel run'],['ซุกในรัง','Nest nap']],
 lop:[['หญ้าแห้ง','Hay rack'],['แปรงขนนุ่ม','Soft brush'],['กระโดดข้ามขอน','Hop trail'],['พักในโพรง','Burrow rest']],
 cockatiel:[['อาหารนก','Parrot pellets'],['ล้างถาด','Clean tray'],['เล่นตัวต่อ','Puzzle toy'],['เกาะคอนพัก','Perch rest']],
 capybara:[['หญ้าสด','Fresh grass'],['แช่น้ำ','Soak'],['ว่ายน้ำ','Swim'],['พักริมบ่อ','Pond break']],
 monkey:[['ผลไม้และใบไม้','Fruit & leaves'],['สางขน','Groom fur'],['โหนกิ่งไม้','Swing'],['นอนบนกิ่ง','Branch nap']],
 turtle:[['ผักใบเขียว','Leafy greens'],['ล้างกระดอง','Rinse shell'],['เดินข้ามขอนไม้','Log walk'],['อาบแดด','Bask']]
}
const families={shiba:'milo',corgi:'milo',fox:'milo',tabby:'british',budgie:'cockatiel'}
export const tasks=id=>needs[families[id]||id]||needs.milo
export function care(s,action,day=dayId()){
 if(!ACTIONS.includes(action)||s[action]>=day)return s
 const next=tend(s,action,day)
 if(action==='play'||action==='rest'){
  next[action]=day
  if(next.play===day&&next.rest===day)next.playDays=Math.min(999,next.playDays+1)
 }
 return next
}
export function progress(s,xp,tracks){
 const facilitySteps=Math.floor(Object.values(tracks).reduce((x,y)=>x+y,0)/3)
 return growth({...s,days:s.days+(s.playDays||0)+facilitySteps},xp)
}
export const colorways=['Classic','Berry','Midnight']
export const available=(variant,stage)=>Number.isInteger(variant)&&variant>=0&&variant<=stage&&variant<3
