import {journal,summary,dayKey,bookKey} from './journal.mjs'
import {readLang,useLang} from '../match-language.mjs'
const $=id=>document.getElementById(id)
const book=journal()
const fmt=n=>[Math.floor(n/60),n%60].map(i=>String(i).padStart(2,'0')).join(':')
let lang=readLang(),budget=book.read().goal,selectedDay=dayKey(),problem=false
const t=(th,en)=>lang==='th'?th:en
const label=(id,th,en)=>{$(id).textContent=t(th,en)}
const loc=()=>t('th-TH','en-GB')
const short=k=>new Date(k+'T12:00:00').toLocaleDateString(loc(),{day:'numeric',month:'short'})
function tag(name,copy=''){const item=document.createElement(name);item.textContent=copy;return item}
function render(){
 const data=book.read(),{days,today,total}=summary(data)
 const done=data.on&&today.seconds>=budget
 const allowed=$('ready').checked
 for(const b of document.querySelectorAll('[data-time]'))b.setAttribute('aria-pressed',String(Number(b.dataset.time)===budget))
 label('language','EN','ไทย')
 $('home').href='/?lang='+lang
 $('privacy').href='/privacy.html?lang='+lang
 $('warm').href='/relay/warmup.html?lang='+lang+'&daily='+budget
 $('play').href='/island/field-motion/index.html?lang='+lang
 $('mate').href='/relay/buddy-room/index.html?lang='+lang
 $('together').href='/relay/match.html?lang='+lang+'#together'
 $('stamp').textContent='AFTER CLASS  /  '+short(dayKey())
 label('lead','วันนี้มีเวลาเท่าไร เลือกเป้าเล็ก ๆ แล้วพักเมื่อพอ','Pick a time that fits today. Rest when you need to.')
 label('choose','เวลาที่อยากขยับ','Time to move')
 label('restNote','เวลาที่เลือกไม่รวมพัก มีรอบวอร์มค้างอยู่ให้เลือกทำต่อได้','Breaks are extra. You can resume a saved warm-up.')
 label('safe','พร้อมขยับและมีพื้นที่ปลอดภัย','I feel ready and have room to move')
 $('actions').hidden=!allowed||done
 if(done)label('suggestion','ครบเวลาฝึกที่เลือกแล้ว พักหรือแวะไปเล่นกับคู่หูได้เลย','Practice time reached. Take a break or visit your companion.')
 else if(!allowed)label('suggestion','วันพักก็ได้ ดูแลคู่หูหรือวางแผนนัดครั้งหน้าได้ ไม่มีการหักแต้ม','Taking a day off is fine. Visit your companion or plan ahead. No penalties.')
 else label('suggestion','เลือกวอร์มตามกีฬาหรือเล่นกล้องเป็นรอบสั้น ๆ หยุดเมื่อเจ็บหรือเวียนหัว','Choose a warm-up or short camera rounds. Stop if you feel pain or dizziness.')
 $('warmTime').textContent=t('วอร์ม ','Warm up ')+fmt(budget)+' →'
 label('camera','กล้อง · ตามกำลัง →','Camera · at your pace →')
 label('limit','ไม่บังคับให้ครบเวลา ไม่เพิ่มเหรียญจากการตั้งเป้า','No need to finish. Setting a goal adds no coins.')
 label('chill','พักกับคู่หู →','Visit my pet →')
 label('schedule','นัดในเครื่อง →','Plan locally →')
 label('description','เลือกเปิดเพื่อเก็บเป้ากับยอดเวลารายวันย้อนหลัง 30 วันในเบราว์เซอร์นี้ คนที่ใช้เครื่องเดียวกันอาจเห็นได้','Opt in to keep 30 days of goals and totals in this browser. Others using this device may see them.')
 $('enable').hidden=data.error||data.on&&data.goal===budget
 if(data.on)label('enable','เปลี่ยนเป้าเป็น '+fmt(budget),'Change goal to '+fmt(budget))
 else label('enable','เปิดสมุด · เป้า '+fmt(budget),'Enable journal · '+fmt(budget))
 $('log').hidden=!data.on
 $('erase').hidden=!data.on&&!data.error
 label('erase','ปิดและล้างสมุด','Disable & erase journal')
 if(problem||data.error)label('status','เก็บหรืออ่านข้อมูลไม่ได้ ตรวจการตั้งค่าพื้นที่จัดเก็บ บันทึกเดิมจะไม่ถูกเขียนทับ','Storage unavailable or unreadable. Check browser settings. Existing data is left alone.')
 else if(!data.on)label('status','สมุดปิดอยู่ · เล่นได้ตามปกติ','Journal off · Play as usual')
 else label('status','เปิดอยู่ · นับเวลาตั้งแต่เปิดสมุด','Enabled · Timing starts after opt-in')
 if(data.on){
  $('elapsed').textContent=fmt(today.seconds)
  $('goal').textContent=t('วันนี้ / ','Today / ')+fmt(data.goal)
  $('bar').value=today.percent;$('bar').ariaLabel=$('goal').textContent
  $('totals').replaceChildren(...['warm','camera'].map((k,i)=>{
   const box=tag('div',i?t('กล้องติดตามได้','Camera tracking'):t('ตัวจับเวลาวอร์ม','Warm-up timer'))
   box.append(tag('b',fmt(Math.floor(today[k]/1000))));return box
  }))
  label('week','7 วันล่าสุด','Last 7 days')
  $('weekTime').textContent=fmt(total)
  const select=k=>{
   selectedDay=k
   const row=days.find(d=>d.key===k)||today
   for(const b of $('days').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.day===row.key))
   $('legend').textContent=short(row.key)+' · '+(row.seconds?fmt(row.seconds)+' / '+fmt(row.goal)+' · '+row.percent+'%':t('ยังไม่มีเวลาบันทึก','No time logged'))
  }
  $('days').replaceChildren(...days.map(row=>{
   const li=tag('li'),b=tag('button',new Date(row.key+'T12:00:00').toLocaleDateString(loc(),{weekday:'short'}))
   b.dataset.day=row.key;b.ariaLabel=short(row.key)+' · '+fmt(row.seconds)+' / '+fmt(row.goal)
   const bar=tag('progress');bar.max=100;bar.value=row.percent;bar.setAttribute('aria-hidden','true')
   b.append(bar,tag('span',row.percent+'%'));b.onclick=()=>select(row.key);li.append(b);return li
  }))
  select(selectedDay)
  label('earlier','ประวัติ 30 วัน','30-day history')
  const dated=Object.entries(data.days).sort(([a],[b])=>b.localeCompare(a))
  $('older').replaceChildren(...dated.map(([key,r])=>{
   const line=tag('p',short(key))
   line.append(tag('strong',fmt(Math.floor((r.camera+r.warm)/1000))+' / '+fmt(r.goal)))
   return line
  }))
  if(!dated.length)$('older').append(tag('p',t('ยังไม่มีรายการ','No entries yet')))
 }
 label('distance','เวลาเป็นนาที:วินาที นับเมื่อหน้าจอทำงานและจับเวลาวอร์มหรือกล้องติดตามได้ ไม่นับพัก ฝึกแตะ และระยะเดินที่ยังยืนยันไม่ได้ เวลานี้ใช้ดูการฝึกเท่านั้น','Minutes:seconds of focused warm-up timers or usable camera tracking. Excludes breaks, touch practice and unverified distance. This measures app time, not exercise quality.')
 label('privacy','ความเป็นส่วนตัว','Privacy')
 label('question','ลบประวัติและปิดสมุดบนเครื่องนี้ไหม? สัตว์และเหรียญจะอยู่เหมือนเดิม','Erase the local journal and turn it off? Pets and balances stay unchanged.')
 label('cancel','ยกเลิก','Cancel');label('confirm','ล้างสมุด','Erase journal')
 label('demoLabel','ตัวอย่างจำลองเท่านั้น','Sample only')
 label('demoIntro','สาธิตรูปแบบรายงานรวมด้วยตัวเลขแต่งขึ้น ไม่มีข้อมูลนักเรียน ไม่อ่านสมุดของคุณ การใช้ข้อมูลจริงต้องได้รับความยินยอมและตรวจความเป็นส่วนตัวก่อน','Fictional group totals illustrate a report format. No student data or journal entries are used. Real pilots require consent and privacy review.')
 label('prepare','แสดงตัวอย่างจำลอง','Show sample report')
 label('exampleTitle','DEMO · ตัวเลขสมมติ','DEMO · Fictional numbers')
 label('exampleHint','ไฟล์ตัวอย่างนี้ไม่มีผลการวิจัย','Example format only. No research results.')
 label('export','โหลด CSV ตัวอย่าง','Download sample CSV')
 if(!$('example').hidden)sample()
}
function sample(){
 const header=tag('tr')
 header.append(...[t('กลุ่มจำลอง','Sample group'),t('รอบ','Rounds'),t('นาทีรวม','Total minutes')].map(s=>tag('th',s)))
 $('fields').replaceChildren(header)
 $('rows').replaceChildren(...demo.map(row=>{const tr=tag('tr');tr.append(...row.map(v=>tag('td',v)));return tr}))
 $('prepare').hidden=true;$('example').hidden=false
}
const demo=[['DEMO A',12,48],['DEMO B',15,65]]
$('prepare').onclick=sample
$('export').onclick=()=>{
 const data=['FICTIONAL_SAMPLE_ONLY,rounds,total_minutes',...demo.map(row=>row.join(','))].join('\r\n')
 const href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}))
 const link=tag('a');link.download='movemai-FICTIONAL-DEMO.csv';link.href=href;link.click()
 setTimeout(()=>URL.revokeObjectURL(href),1000)
}
$('ready').onchange=render
for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>{budget=Number(b.dataset.time);render()}
$('language').onclick=()=>{lang=lang==='th'?'en':'th';useLang(lang);render()}
$('enable').onclick=()=>{problem=!book.enable(budget);render();$('journal').focus()}
$('erase').onclick=()=>{$('dialog').showModal();$('cancel').focus()}
$('cancel').onclick=()=>$('dialog').close()
$('confirm').onclick=()=>{problem=!book.erase();$('dialog').close();render();$('journal').focus()}
addEventListener('storage',e=>{if(!e.key||e.key===bookKey)render()})
addEventListener('pageshow',e=>{if(e.persisted){$('ready').checked=false;render()}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
useLang(lang);render()
