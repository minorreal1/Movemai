// Local iCalendar snapshot. No invite method, guest list, private URLs or stored IDs.
import {instant,localStamp} from './match-schedule.mjs'

const utc=ms=>new Date(ms).toISOString().slice(0,19).replace(/[-:]/g,'')+'Z'
const escapeText=value=>value.replace(/[\x00-\x1f\x7f\u2028\u2029]+/g,' ').replace(/[\\,;]/g,'\\$&')
const encoder=new TextEncoder()
// RFC 5545 limits content lines to 75 octets, including a continuation's space.
function fold(line){
 let bytes=0,out=''
 for(const char of line){
  const size=encoder.encode(char).length
  if(bytes+size>75){out+='\r\n ';bytes=1}
  out+=char
  bytes+=size
 }
 return out
}
export function calendarText({date,time,venueName,sportName,kind,en},now=Date.now()){
 const start=instant({date,time})
 if(!Number.isFinite(start)||start<=now||localStamp(start)!==date+'T'+time)throw Error('Check session time')
 const labels={
  plan:['แผนส่วนตัว','Personal plan'],
  practice:['ปาร์ตี้ทดลองในเครื่อง','Local practice party'],
  owner:['ทดสอบเฉพาะเจ้าของ','Owner test']
 }
 if(!Object.hasOwn(labels,kind)||!venueName||!sportName)throw Error('Check session details')
 const note=en?'Thailand time (UTC+7). No venue booking. This copy does not update.':
  'เวลาไทย (UTC+7) ยังไม่ได้จองสนาม สำเนานี้ไม่อัปเดตตามแอป'
 return [
  'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MoveMAI//Move Match//EN',
  'BEGIN:VEVENT','UID:'+crypto.randomUUID(),'DTSTAMP:'+utc(now),
  'DTSTART:'+utc(start),'DTEND:'+utc(start+3600000),
  'CLASS:PRIVATE','STATUS:TENTATIVE','TRANSP:TRANSPARENT',
  'SUMMARY:MoveMAI · '+escapeText(sportName)+' · '+labels[kind][en?1:0],
  'LOCATION:'+escapeText(venueName),'DESCRIPTION:'+note,
  'END:VEVENT','END:VCALENDAR',''
 ].map(fold).join('\r\n')
}
export function downloadCalendar(event,status){
 let url,link
 try{
  const text=calendarText(event)
  url=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}))
  link=document.createElement('a')
  link.href=url
  link.download='MoveMAI-'+event.date+'-'+event.time.replace(':','')+'-ICT.ics'
  link.hidden=true
  document.body.append(link)
  link.click()
  status.textContent=event.en?'Open the .ics file in a private calendar. This copy won’t update if the session changes.':
   'เปิดไฟล์ .ics ในปฏิทินส่วนตัว หากแก้ไขหรือยกเลิกนัด ต้องปรับในปฏิทินเอง'
 }catch{
  status.textContent=event.en?'Could not export. Check that this session is still upcoming and reload.':
   'ดาวน์โหลดไม่ได้ ตรวจว่ายังไม่ถึงเวลานัด แล้วโหลดหน้าใหม่'
 }finally{
  link?.remove()
  if(url)setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
}
