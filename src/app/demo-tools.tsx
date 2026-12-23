"use client";
import { useEffect, useState } from "react";
import { inviteText, type RewardKey } from "@/lib/local-demo";

type Pose="march"|"heel"|"knee"|"shoulder"|"bend"|"side"|"arms";
type Step={title:string; description:string; seconds:number; pose?:Pose};
const warmSteps: Step[]=[
  {title:"ย่ำเท้าอยู่กับที่",description:"เดินย่ำเท้าสบาย ๆ ให้แขนแกว่งตามจังหวะ งอศอกเล็กน้อย",seconds:180,pose:"march"},
  {title:"แตะส้นเท้าสลับข้าง",description:"ยื่นส้นเท้าข้างหนึ่งไปด้านหน้า ยกปลายเท้าขึ้น และสลับข้างตามจังหวะที่สบาย",seconds:60,pose:"heel"},
  {title:"ยกเข่าสลับข้าง",description:"ยืนหลังตรง ยกเข่าสลับซ้ายขวาเท่าที่สบาย ไม่จำเป็นต้องยกสูง",seconds:30,pose:"knee"},
  {title:"หมุนหัวไหล่",description:"คลายแขนข้างตัว หมุนหัวไหล่ไปหน้าและหลังอย่างเบามือ รวมประมาณ 2 ชุด",seconds:45,pose:"shoulder"},
  {title:"งอเข่าเล็กน้อย",description:"ยืนแยกเท้าประมาณช่วงไหล่ งอเข่าเล็กน้อยแล้วกลับมายืนตรง ทำช้า ๆ ตามความพร้อม",seconds:45,pose:"bend"},
];
const challenges=[
  {id:"break" as const,title:"พักขยับ",description:"ลุกจากที่นั่งหรือขยับแขนเบา ๆ ในท่านั่ง เลือกท่าที่สบาย",seconds:30},
  {id:"step" as const,title:"ก้าวสลับ",description:"ก้าวข้างเบา ๆ ในพื้นที่โล่ง ไม่รีบ ไม่ฝืน",seconds:60},
  {id:"march" as const,title:"เดินอยู่กับที่",description:"ขยับเท้าสบาย ๆ ในพื้นที่โล่ง หยุดพักได้ตลอดเวลา",seconds:90},
];
const button="min-h-12 rounded-xl px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800";
const outline=button+" border border-brand-200 bg-white text-brand-800";
const fill=button+" bg-brand-800 text-white disabled:bg-gray-200 disabled:text-gray-600";

// Optional short, low-effort adaptations inspired by governing-body guidance.
const sports: {name:string;source:string;url:string;step:Step; extras:Step[]}[]=[
 {name:"บาสเกตบอล",source:"USA Basketball",url:"https://www.usab.com/news/2014/01/the-basic-shuffle-dribble",step:{title:"ก้าวข้างเบา ๆ",description:"ก้าวออกด้านข้างทีละก้าว แล้วกลับมายืนสบาย ๆ ไม่ไขว้เท้าหรือเร่งความเร็ว",seconds:30,pose:"side" as const},extras:[{title:"ถอยหลังอย่างระวัง",description:"ในพื้นที่โล่ง มองตรวจทางก่อนแล้วถอยก้าวสั้นสองสามก้าว ไม่เร่ง ไม่ชนผู้อื่น",seconds:30},{title:"ซ้อมท่าเลี้ยงบอล",description:"ย่อเข่าเพียงเล็กน้อย ทำท่าควบคุมลูกบอลเบา ๆ โดยไม่ต้องใช้บอลถ้าพื้นที่ไม่พอ",seconds:30}]},
 {name:"ฟุตบอล",source:"Football Australia",url:"https://footballaustralia.com.au/performance/perform/warm-up",step:{title:"เดินย่ำเท้าเบา ๆ",description:"เดินหรือย่ำเท้าในพื้นที่โล่ง เพิ่มจังหวะเล็กน้อยถ้ารู้สึกสบาย ก่อนเริ่มฝึกกับลูกฟุตบอลภายใต้ครู",seconds:30,pose:"march" as const},extras:[{title:"เปิดและหุบสะโพก",description:"จับราวหรือพนักเก้าอี้มั่นคง ยกเข่าเล็กน้อย ขยับออกด้านข้างแล้วคืนตำแหน่ง สลับข้าง",seconds:30},{title:"ซ้อมการส่งบอล",description:"ขยับเท้าสลับแล้วทำท่าส่งบอลระยะสั้นอย่างช้า ๆ ในพื้นที่โล่ง ไม่เตะจริงในห้อง",seconds:30}]},
 {name:"วอลเลย์บอล",source:"USA Volleyball",url:"https://usavolleyball.org/resource/warming-up-with-the-u-s-womens-national-team/",step:{title:"ก้าวข้างช้า ๆ",description:"ขยับด้านข้างระยะสั้น เข่างอในช่วงที่สบาย แล้วกลับมายืน ไม่กระโดดหรือเปลี่ยนทิศฉับพลัน",seconds:30,pose:"side" as const},extras:[{title:"ยกส้นเท้า",description:"จับที่พยุงมั่นคง ยกส้นเท้าทั้งสองเล็กน้อยแล้วลดลงช้า ๆ",seconds:30},{title:"ซ้อมท่ารับลูก",description:"ประกบแขนเบา ๆ งอเข่าตื้นแล้วคืนท่ายืน ไม่กระโดดหรือรับลูกแรง",seconds:30}]},
 {name:"แบดมินตัน",source:"Badminton England",url:"https://www.badmintonengland.co.uk/news/2026/december/16/a-guide-to-getting-ready-for-competition/",step:{title:"แกว่งแขนในช่วงที่สบาย",description:"ยืนมั่นคง ค่อย ๆ เคลื่อนแขนและหัวไหล่ในช่วงที่ทำได้ ไม่ฝืนถึงปลายช่วง",seconds:30,pose:"arms" as const},extras:[{title:"ก้าวข้างสั้น ๆ",description:"ก้าวด้านข้างแล้วกลับสู่ท่าเริ่ม สลับข้างโดยไม่ไขว้เท้า",seconds:30,pose:"side"},{title:"ก้าวหน้าเบา ๆ",description:"ก้าวไปด้านหน้าระยะสั้น งอเข่าเล็กน้อย แล้วกลับท่ายืน ไม่ย่อลึก",seconds:30}]},
 {name:"วิ่ง",source:"NHS · Running injuries",url:"https://www.nhs.uk/live-well/exercise/knee-pain-and-other-running-injuries/",step:{title:"เดินเบา ๆ ก่อนวิ่ง",description:"เริ่มเดินในพื้นที่ปลอดภัยก่อนค่อยเพิ่มความเร็วตามความพร้อม ควรวอร์มเบาต่อให้เหมาะกับระยะวิ่ง ไม่ใช่เร่งทันทีเมื่อหมดเวลา",seconds:30,pose:"march" as const},extras:[{title:"แกว่งขาเบา ๆ",description:"จับที่พยุงมั่นคง แกว่งขาไปหน้าและหลังในช่วงเล็ก ๆ สลับด้าน ไม่ฝืน",seconds:30},{title:"ยกเข่าสลับ",description:"ยกเข่าเบา ๆ ทีละข้าง หลังตรง ไม่เร่งจังหวะ",seconds:30,pose:"knee"}]},
 {name:"ว่ายน้ำ",source:"Swim England",url:"https://www.swimming.org/sport/land-warm-up-swimmers/",step:{title:"เคลื่อนไหวหัวไหล่บนบก",description:"ขยับแขนและไหล่เบา ๆ บนพื้นแห้งที่ปลอดภัย ไม่ใช่ท่าฝึกในน้ำ ลงสระเมื่อมีผู้ดูแลเท่านั้น",seconds:30,pose:"arms" as const},extras:[{title:"ย่ำเท้าบนบก",description:"เดินย่ำเบา ๆ บนพื้นแห้งที่ไม่ลื่น",seconds:30,pose:"march"},{title:"ซ้อมจังหวะแขน",description:"บนบก ขยับแขนจำลองจังหวะว่ายน้ำช้า ๆ โดยไม่ฝืนช่วงไหล่ ลงสระเมื่อมีผู้ดูแล",seconds:30}]},
 {name:"ปิงปอง",source:"Table Tennis England",url:"https://newsarchive.tabletennisengland.co.uk/news/archived/footworkdrills-regular-and-irregular/",step:{title:"ก้าวสั้นซ้ายขวา",description:"ก้าวข้างสั้น ๆ แล้วกลับมายืนพร้อม ไม่ต้องเหยียดไกลหรือแข่งขันความเร็ว",seconds:30,pose:"side" as const},extras:[{title:"ซ้อมวงแขนโฟร์แฮนด์",description:"ซ้อมวงแขนตีลูกเบา ๆ โดยไม่ใช้ไม้ในพื้นที่แคบ",seconds:30},{title:"ซ้อมวงแขนแบ็กแฮนด์",description:"ซ้อมจังหวะแขนอีกด้านอย่างช้า ๆ ไม่บิดข้อมือแรง",seconds:30}]},
 {name:"เทนนิส",source:"USTA",url:"https://www.usta.com/en/home/improve/tips-and-instruction/national/dynamic-warm-up-and-flexibility-training.html",step:{title:"เคลื่อนไหวไหล่และแขน",description:"แกว่งแขนช้า ๆ ในระยะที่สบาย ไม่ถือไม้เทนนิสและไม่ตีลูกในพื้นที่แคบ",seconds:30,pose:"arms" as const},extras:[{title:"ก้าวข้างทีละก้าว",description:"เดินก้าวสั้นด้านข้างแล้วกลับท่าเริ่ม ไม่เร่ง",seconds:30,pose:"side"},{title:"ซ้อมวงแขนตีลูก",description:"ทำท่าตีลูกเบา ๆ ไม่ใช้ไม้หรือลูกในพื้นที่แคบ",seconds:30}]},
 {name:"กอล์ฟ",source:"PGA",url:"https://www.pga.com/story/five-warm-up-tips-for-cool-golf-days",step:{title:"เคลื่อนไหวหัวไหล่",description:"ค่อย ๆ หมุนไหล่และแกว่งแขนโดยไม่ถือไม้กอล์ฟ เพื่อเริ่มเตรียมช่วงบน ก่อนฝึกสวิงกับผู้ดูแลในพื้นที่ปลอดภัย",seconds:30,pose:"shoulder" as const},extras:[{title:"หมุนลำตัวช่วงสบาย",description:"แยกเท้าเล็กน้อย หมุนลำตัวช้า ๆ เท่าที่สบาย ไม่ฝืน",seconds:30},{title:"ซ้อมครึ่งวงสวิง",description:"ทำท่าสวิงครึ่งวงโดยไม่ถือไม้ ในพื้นที่โล่ง ไม่เร่งหรือบิดตัวแรง",seconds:30}]},
 {name:"ปั่นจักรยาน",source:"British Cycling",url:"https://www.britishcycling.org.uk/knowledge/article/20250115-getinvolved-Small-habits-0",step:{title:"เดินเบาก่อนขึ้นจักรยาน",description:"เดินย่ำหรือขยับขาสบาย ๆ บนพื้นเรียบ ตรวจจักรยานและหมวกก่อนเริ่มปั่นเบา ๆ ในบริเวณปลอดภัยที่ได้รับอนุญาต",seconds:30,pose:"march" as const},extras:[{title:"ขยับขาเบา ๆ",description:"จับที่พยุงมั่นคง งอเข่าตื้นแล้วกลับมายืนตรง",seconds:30,pose:"bend"},{title:"ตรวจจักรยานก่อนเริ่ม",description:"ตรวจหมวก เบรก ยาง และเกียร์ก่อนปั่น เริ่มเกียร์เบาในพื้นที่ปลอดภัยที่ได้รับอนุญาต ไม่จำเป็นต้องปั่นในช่วงนาฬิกานี้",seconds:30}]},
];
function WarmFigure({pose,playing}:{pose:Pose;playing:boolean}){
 return <figure className="mt-4 rounded-xl bg-[#e8eddd] p-3">
   <svg viewBox="0 0 320 190" role="img" aria-label="ภาพเคลื่อนไหวตัวอย่างจังหวะการขยับร่างกาย" className="mx-auto h-44 w-full max-w-xs">
     <ellipse cx="160" cy="166" rx="72" ry="7" fill="#cbd4bb"/>
     <g className={`warm-figure pose-${pose} ${playing?"warm-playing":"warm-paused"}`}>
       <g className="warm-body">
        <circle cx="160" cy="29" r="15" fill="#c98768"/><path d="M145 26Q145 8 160 9Q174 8 175 25L166 18Q152 25 145 26" fill="#393f37"/>
        <path d="M160 48L160 103" stroke="#52765d" strokeWidth="24" strokeLinecap="round"/>
        <g className="warm-arm left"><path d="M150 53L125 78L115 96" stroke="#c98768" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none"/></g>
        <g className="warm-arm right"><path d="M170 53L195 78L205 96" stroke="#c98768" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none"/></g>
       </g>
       <g className="warm-leg left"><path d="M154 101L143 132L139 160" stroke="#40554b" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M139 160L126 160" stroke="#343c35" strokeWidth="10" strokeLinecap="round"/></g>
       <g className="warm-leg right"><path d="M166 101L177 132L181 160" stroke="#40554b" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M181 160L194 160" stroke="#343c35" strokeWidth="10" strokeLinecap="round"/></g>
     </g>
   </svg>
   <figcaption className="text-center text-xs leading-relaxed text-gray-700">ภาพเคลื่อนไหวแสดงแนวการขยับเบื้องต้น ไม่ใช้ตรวจท่าและไม่ใช่การสาธิตทางคลินิก</figcaption>
 </figure>;
}
export function Timer({steps,reward,onEarn,earned}:{steps:Step[];reward:RewardKey;onEarn:(id:RewardKey)=>void;earned:boolean}) {
  const total=steps.reduce((a,s)=>a+s.seconds,0);
  const [elapsed,setElapsed]=useState(0);
  const [running,setRunning]=useState(false);
  const complete=elapsed>=total;
  // Each visible second advances the optional timer; pause when tab is not visible.
  useEffect(()=>{
    if(!running||complete)return;
    const tick=window.setInterval(()=>setElapsed(v=>Math.min(total,v+1)),1000);
    const hide=()=>{if(document.hidden)setRunning(false)};
    document.addEventListener("visibilitychange",hide);
    return ()=>{window.clearInterval(tick);document.removeEventListener("visibilitychange",hide)};
  },[running,total,complete]);
  let start=0,index=0;
  for(let i=0;i<steps.length;i++){if(elapsed<start+steps[i].seconds || i===steps.length-1){index=i;break;} start+=steps[i].seconds;}
  const step=steps[index], left=Math.max(0,step.seconds-(elapsed-start));
  const time=`${Math.floor(left/60).toString().padStart(2,"0")}:${(left%60).toString().padStart(2,"0")}`;
  return <div className="mt-4 rounded-2xl border border-brand-200 bg-[#fffbf5] p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 max-w-md"><p className="text-sm font-medium text-brand-800">ท่า {index+1} / {steps.length}</p><h3 className="mt-1 text-xl font-bold text-brand-900">{complete?"จบเวลาที่ตั้งไว้":step.title}</h3><p className="mt-2 leading-relaxed text-gray-700">{complete?"พักได้ตามความพร้อม หากยังไม่พร้อมให้พักต่อ":step.description}</p></div>
      <div role="timer" aria-label="เวลาของท่านี้ที่เหลือ" className="shrink-0 text-5xl font-bold tabular-nums text-brand-900">{time}</div>
    </div>
    {!complete&&(step.pose?<WarmFigure key={step.pose} pose={step.pose} playing={running}/>:<p className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-gray-700">ท่านี้ใช้คำอธิบายแทนภาพ เพื่อไม่ให้เข้าใจท่าผิด ควรให้ครูสาธิตก่อนลอง</p>)}
    <progress aria-label="ความคืบหน้าตัวจับเวลา" value={elapsed} max={total} className="mt-4 h-3 w-full overflow-hidden rounded-full accent-brand-700"/>
    <div className="mt-4 grid grid-cols-2 gap-2">
      <button type="button" className={fill} disabled={complete} onClick={()=>setRunning(v=>!v)}>{running&&!complete?"พัก":elapsed?"ทำต่อ":"เริ่มจับเวลา"}</button>
      <button type="button" className={outline} onClick={()=>{setRunning(false);setElapsed(0)}}>เริ่มใหม่</button>
      {complete&&<button type="button" className={fill} disabled={earned} onClick={()=>{setRunning(false);onEarn(reward)}}>{earned?"รับเหรียญทดลองแล้ว":"รับเหรียญทดลอง 5 เหรียญ"}</button>}
    </div>
    <p className="mt-3 text-sm leading-relaxed text-gray-600">ใช้นาฬิกาเป็นแนวทางเท่านั้น ไม่ตรวจท่าหรือยืนยันว่าคุณออกกำลังกาย รับเหรียญได้ครั้งเดียวต่อกิจกรรม</p>
  </div>;
}

export function ReadyMove({onEarn,earned}:{onEarn:(id:RewardKey)=>void;earned:(id:RewardKey)=>boolean}){
 const [preset,setPreset]=useState<"full"|"single">("full");
 const [step,setStep]=useState(0);
 const [sport,setSport]=useState(sports[0].name);
 const chosen=sports.find(s=>s.name===sport)!;
 const routine=[...warmSteps,chosen.step,...chosen.extras];
 const reward=preset==="full"?"warm":"warm-single";
 return <div className="mt-4">
   <p className="leading-relaxed text-gray-700">เลือกชุดวอร์มพื้นฐานตามเวลาที่มี สำหรับเตรียมความพร้อมก่อนกิจกรรมกีฬา เป็นตัวอย่างทั่วไปกับท่าเสริมที่ดัดแปลง ไม่ใช่ชุดฝึกเฉพาะบุคคลหรือโปรแกรมการแข่งขัน</p>
   <label htmlFor="ready-sport" className="mt-4 block font-medium text-brand-900">เลือกกีฬา</label>
   <select id="ready-sport" value={sport} onChange={e=>{setSport(e.target.value);setStep(0)}} className="mt-1 min-h-12 w-full rounded-xl border border-brand-200 bg-white px-3">{sports.map(s=><option key={s.name}>{s.name}</option>)}</select>
   <p className="mt-2 text-sm leading-relaxed text-gray-700">เลือก {sport} แล้ว · ชุดพื้นฐานจาก NHS ตามด้วยตัวอย่างเตรียมกีฬาเบา ๆ อีก 3 ท่า ท่าละ 30 วินาทีที่ดัดแปลงจากแนวทางอ้างอิง ไม่ใช่เวลาที่หน่วยงานกีฬากำหนด</p>
   <div className="mt-4 flex flex-wrap gap-2">
    <button aria-pressed={preset==="full"} type="button" className={preset==="full"?fill:outline} onClick={()=>setPreset("full")}>เต็มชุด 7 นาที 30 วินาที</button>
    <button aria-pressed={preset==="single"} type="button" className={preset==="single"?fill:outline} onClick={()=>setPreset("single")}>ลองทีละท่า</button>
   </div>
   {preset==="single"&&<><label htmlFor="warm-step" className="mt-4 block font-medium text-brand-900">เลือกท่า</label><select id="warm-step" className="mt-1 min-h-12 w-full rounded-xl border border-brand-200 bg-white px-3" value={step} onChange={e=>setStep(Number(e.target.value))}>{routine.map((s,i)=><option value={i} key={s.title}>{s.title}</option>)}</select><p className="mt-2 text-sm text-gray-600">การทำท่าเดียวไม่แทนการวอร์มอัปทั้งชุด</p></>}
   {preset==="full"&&<div className="mt-4 rounded-xl border border-brand-200 bg-white p-4"><h3 className="font-semibold text-brand-900">ลำดับการวอร์มอัป</h3><ol className="mt-2 space-y-2 text-sm leading-relaxed text-gray-700">{routine.map((s,i)=><li className="flex items-baseline gap-2" key={i}><span className="w-6 shrink-0 font-semibold tabular-nums text-brand-800">{i+1}.</span><span className="flex-1">{s.title}{i>=warmSteps.length&&<span className="ml-2 text-xs text-brand-800">เฉพาะกีฬา</span>}</span><span className="shrink-0 tabular-nums">{s.seconds>=60?s.seconds/60+" นาที":s.seconds+" วิ"}</span></li>)}</ol></div>}
   <Timer key={sport+preset+step} steps={preset==="full"?routine:[routine[step]]} reward={reward} onEarn={onEarn} earned={earned(reward)}/>
   <p className="mt-4 text-sm leading-relaxed text-gray-700">ดัดแปลงจากแนวทางวอร์มอัปทั่วไปของ NHS โดยแบ่งช่วงเวลาไหล่และเข่าเพื่อใช้จับเวลา ไม่ใช่คำสั่งว่าต้องทำให้ครบจำนวนในเวลาที่กำหนด หยุดเมื่อเจ็บหรือรู้สึกไม่สบาย หากมีอาการบาดเจ็บหรือไม่แน่ใจควรให้ครูหรือผู้เชี่ยวชาญประเมินก่อน</p>
   <a className="mt-2 inline-block min-h-11 text-sm text-brand-800 underline" href="https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/" target="_blank" rel="noopener noreferrer">อ่านภาพตัวอย่างท่าและแหล่งอ้างอิง NHS</a>
   <a className="ml-3 mt-2 inline-block min-h-11 text-sm text-brand-800 underline" href={chosen.url} target="_blank" rel="noopener noreferrer">แนวทางกีฬา {chosen.source}</a>
 </div>;
}
export function MovePlay({onEarn,earned}:{onEarn:(id:RewardKey)=>void;earned:(id:RewardKey)=>boolean}){
 const [selected,setSelected]=useState(0);
 const c=challenges[selected];
 return <div className="mt-4"><p className="leading-relaxed text-gray-700">ตั้งเวลาท้าทายตัวเองแบบเบา ๆ ทำในพื้นที่ปลอดภัยตามความพร้อม ไม่ต้องเปิดกล้องและไม่มีระบบตัดสินการเคลื่อนไหว</p>
  <div className="mt-4 grid gap-2 sm:grid-cols-3">{challenges.map((v,i)=><button key={v.id} type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)} className={selected===i?fill:outline}>{v.title} · {v.seconds} วิ</button>)}</div>
  <Timer key={c.id} steps={[c]} reward={c.id} onEarn={onEarn} earned={earned(c.id)}/>
  <p className="mt-3 text-sm text-gray-600">หยุดเมื่อเจ็บ เวียนศีรษะ หรือไม่สบาย ไม่ต้องแข่งความเร็วหรือชดเชยเวลาที่ขาด</p></div>;
}
export function MoveMatch(){
 const [activity,setActivity]=useState("แบดมินตัน");
 const [date,setDate]=useState(""); const [time,setTime]=useState(""); const [seats,setSeats]=useState(4); const [notice,setNotice]=useState("");
 const valid=Boolean(date&&time&&Number.isInteger(seats)&&seats>=2&&seats<=20);
 const draft=valid?inviteText(activity,date,time,seats):"เลือกวันและเวลาก่อนร่างข้อความ";
 async function copy(){if(!valid)return;try{await navigator.clipboard.writeText(draft);setNotice("คัดลอกแล้ว คุณต้องส่งให้เพื่อนเอง")}catch{setNotice("คัดลอกอัตโนมัติไม่ได้ เลือกข้อความเพื่อคัดลอกด้วยตนเอง")}}
 return <div className="mt-4"><p className="leading-relaxed text-gray-700">ร่างคำชวนเพื่อนที่รู้จักให้เล่นกีฬาด้วยกัน เลือกกิจกรรม วัน เวลา และจำนวนคน ไม่ค้นหาบุคคลจริงหรือบันทึกข้อมูลลงระบบ</p>
 <div className="mt-4 grid gap-3 sm:grid-cols-2">
  <label className="font-medium text-brand-900" htmlFor="match-activity">กิจกรรม<select id="match-activity" value={activity} onChange={e=>{setActivity(e.target.value);setNotice("")}} className="mt-1 block min-h-12 w-full rounded-xl border border-brand-200 bg-white px-3">{["แบดมินตัน","บาสเกตบอล","ฟุตบอล","ปิงปอง","เดินเล่น","วอลเลย์บอล"].map(x=><option key={x}>{x}</option>)}</select></label>
  <label className="font-medium text-brand-900" htmlFor="match-seats">จำนวนคน<input id="match-seats" type="number" min={2} max={20} value={seats.toString()} onChange={e=>{setSeats(Number(e.target.value));setNotice("")}} className="mt-1 block min-h-12 w-full rounded-xl border border-brand-200 bg-white px-3"/></label>
  <label className="font-medium text-brand-900" htmlFor="match-date">วันที่<input id="match-date" type="date" value={date} onChange={e=>{setDate(e.target.value);setNotice("")}} className="mt-1 block min-h-12 w-full min-w-0 rounded-xl border border-brand-200 bg-white px-3"/></label>
  <label className="font-medium text-brand-900" htmlFor="match-time">เวลา<input id="match-time" type="time" value={time} onChange={e=>{setTime(e.target.value);setNotice("")}} className="mt-1 block min-h-12 w-full min-w-0 rounded-xl border border-brand-200 bg-white px-3"/></label>
 </div>
 <label htmlFor="invite-draft" className="mt-4 block font-semibold text-brand-900">ข้อความเชิญแบบร่าง</label>
 <textarea id="invite-draft" readOnly value={draft} rows={5} className="mt-2 w-full rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm leading-relaxed text-gray-800"/>
 <button type="button" disabled={!valid} onClick={copy} className={fill+" mt-3"}>คัดลอกข้อความเชิญ</button><p role="status" className="mt-2 text-sm text-gray-700">{notice}</p>
 <p className="mt-3 text-sm text-gray-600">ไม่ส่งข้อความแทน ไม่จองสนาม ไม่ขอพิกัด ไม่เก็บแผนกิจกรรมเมื่อออกจากหน้านี้</p></div>;
}
