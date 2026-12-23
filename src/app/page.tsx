"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GAME_CONFIG } from "@/config/game";
import { ReadyMove, MovePlay, MoveMatch } from "./demo-tools";
import { CampusMap } from "./campus-map";
import { balance, earn, hasReward, normalizeProgress, plant, EMPTY_PROGRESS, MAX_PLANTS, PLANT_COST, type RewardKey, type Progress, type Pet } from "@/lib/local-demo";

const modes = [
  { id: "quest", number: "01", title: "Move Quest", caption: "เดินสำรวจจุดภารกิจ", status: "สำรวจแผนที่และลองภารกิจ", tint: "bg-[#e2eadb]" },
  { id: "ready", number: "02", title: "พร้อม Move", caption: "เตรียมร่างกายก่อนเล่นกีฬา", status: "ชุดพื้นฐานพร้อมนาฬิกา", tint: "bg-[#f8e7b9]" },
  { id: "play", number: "03", title: "Move Play", caption: "เล่นเกมด้วยการขยับตัว", status: "เกมจับเวลาแบบเลือกเอง", tint: "bg-[#eae1ee]" },
  { id: "match", number: "04", title: "Move Match", caption: "หากิจกรรมกับเพื่อน", status: "ร่างคำชวนเพื่อน", tint: "bg-[#dcebe8]" },
] as const;

const points = [
  { name: "สวนตัวอย่าง", x: 70, y: 142 },
  { name: "ลานกิจกรรมตัวอย่าง", x: 184, y: 67 },
  { name: "สนามตัวอย่าง", x: 322, y: 122 },
];

export default function HomePage() {
  const [active, setActive] = useState<(typeof modes)[number]["id"]>("quest");
  const [point, setPoint] = useState(0);
  const [started, setStarted] = useState(false);
  const [progress,setProgress]=useState<Progress>({...EMPTY_PROGRESS,earned:[]});
  useEffect(()=>{
    try {
      const stored=localStorage.getItem("movemai-local-v2");
      const old: unknown=JSON.parse(localStorage.getItem("movemai-demo-v1")??"[]");
      const migrated=Array.isArray(old)?{earned:old.filter(i=>Number.isInteger(i)&&i>=0&&i<3).map(i=>"q"+i)}:null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProgress(normalizeProgress(stored?JSON.parse(stored):migrated));
    }catch{/* optional storage */}
  },[]);
  function save(value:Progress){
    setProgress(value);
    try{localStorage.setItem("movemai-local-v2",JSON.stringify(value));localStorage.removeItem("movemai-demo-v1")}catch{/* optional storage */}
  }
  function onEarn(id:RewardKey){save(earn(progress,id))}
  const done=[0,1,2].filter(i=>hasReward(progress,("q"+i) as RewardKey));
  const coins=balance(progress);
  const petNames:Record<Pet,string>={buffalo:"เจ้าทุ่ง · ควายไทย",elephant:"ใบบัว · ช้างไทย",cat:"มะลิ · แมววิเชียรมาศ"};
  const current = modes.find(m => m.id === active)!;

  return (
    <main className="safe-top mx-auto min-h-dvh max-w-6xl px-5 pb-12 sm:px-8">
      <header className="flex items-center justify-between border-b border-brand-200 py-4">
        <div className="text-xl font-bold tracking-tight text-brand-900">Movemai</div>
        <Link href="/privacy" className="min-h-11 flex items-center text-sm font-medium text-brand-800 underline underline-offset-4">ความเป็นส่วนตัว</Link>
      </header>
      <section className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="text-sm font-semibold tracking-wide text-brand-800">เว็บต้นแบบเพื่อการทดลอง</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight text-brand-900 sm:text-5xl">ขยับนิด<br/>โตไปด้วยกัน</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-700">กิจกรรมสั้น ๆ กับเพื่อนคู่ใจของเรา เลือกสิ่งที่อยากทำ สะสมเหรียญทดลอง และค่อย ๆ ปลูกสวนในเครื่องของตัวเอง โดยไม่ต้องสมัครหรือเปิดตำแหน่ง</p>
        </div>
        <section aria-labelledby="garden-heading" className="overflow-hidden rounded-3xl bg-brand-900 text-white">
          <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-5"><div><p className="text-xs tracking-wide text-brand-100">MY LITTLE WORLD</p><h2 id="garden-heading" className="mt-1 text-xl font-bold">{petNames[progress.pet]}</h2></div><span className="rounded-full bg-white/15 px-3 py-2 font-bold tabular-nums">{coins} เหรียญ</span></div>
          <svg viewBox="0 0 400 180" role="img" aria-label={"สวนของ "+petNames[progress.pet]+" มีต้นไม้ "+progress.plants+" ต้น"} className="mt-3 w-full bg-[#ef9b62]">
            <circle cx="310" cy="48" r="35" fill="#ffe2a2"/><path d="M0 110Q90 30 200 110T400 92V180H0" fill="#ce613c"/><path d="M0 145Q120 90 270 142T400 125V180H0" fill="#83443b"/><ellipse cx="200" cy="153" rx="65" ry="12" fill="#492d2c" opacity=".5"/>
            {Array.from({length:progress.plants},(_,i)=><g key={i} transform={`translate(${[35,365,71,330,108][i]},${[142,149,151,155,165][i]})`}><path d="M0 0V-20" stroke="#403c2a" strokeWidth="3"/><path d="M0-12Q-19-20-12-33Q0-30 0-15Q10-35 19-25Q15-14 0-12" fill="#8caa6a"/></g>)}
            {progress.pet==="buffalo"&&<g><path d="M169 99Q136 94 136 77Q153 92 176 83M231 99Q264 94 264 77Q247 92 224 83" fill="#fae0a7" stroke="#5d7769" strokeWidth="5"/><ellipse cx="200" cy="112" rx="46" ry="38" fill="#8fa99c"/><ellipse cx="200" cy="134" rx="28" ry="17" fill="#cccaad"/><circle cx="185" cy="107" r="4" fill="#253a35"/><circle cx="215" cy="107" r="4" fill="#253a35"/><circle cx="192" cy="132" r="3" fill="#57655a"/><circle cx="208" cy="132" r="3" fill="#57655a"/></g>}
            {progress.pet==="elephant"&&<g><ellipse cx="163" cy="112" rx="24" ry="29" fill="#9e99c5"/><ellipse cx="237" cy="112" rx="24" ry="29" fill="#9e99c5"/><ellipse cx="200" cy="110" rx="39" ry="39" fill="#b6afd9"/><path d="M200 128Q184 156 219 153" fill="none" stroke="#b6afd9" strokeWidth="17" strokeLinecap="round"/><circle cx="186" cy="108" r="4" fill="#38354c"/><circle cx="214" cy="108" r="4" fill="#38354c"/></g>}
            {progress.pet==="cat"&&<g><path d="M166 100L165 68 193 89H207L235 68 234 100" fill="#61463b"/><ellipse cx="200" cy="119" rx="40" ry="36" fill="#f2d8af"/><path d="M173 112Q182 102 200 109Q218 102 227 112Q223 138 200 141Q177 138 173 112" fill="#674a3f"/><circle cx="188" cy="117" r="4" fill="#b3dfe0"/><circle cx="212" cy="117" r="4" fill="#b3dfe0"/><path d="M196 131H204L200 135Z" fill="#f3a699"/></g>}
          </svg>
          <div className="space-y-3 p-5"><div className="grid grid-cols-3 gap-2">{(["buffalo","elephant","cat"] as const).map(p=><button type="button" key={p} aria-pressed={progress.pet===p} onClick={()=>save({...progress,pet:p})} className={`min-h-11 rounded-lg border px-2 text-xs font-medium ${progress.pet===p?"border-white bg-white text-brand-900":"border-brand-300 text-white"}`}>{p==="buffalo"?"ควายไทย":p==="elephant"?"ช้างไทย":"วิเชียรมาศ"}</button>)}</div>
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm">{progress.plants}/{MAX_PLANTS} ต้น</span><button type="button" onClick={()=>save(plant(progress))} disabled={coins<PLANT_COST||progress.plants>=MAX_PLANTS} className="min-h-11 rounded-xl bg-[#ffe0a7] px-4 font-semibold text-brand-900 disabled:opacity-45">ปลูกต้นไม้ · {PLANT_COST} เหรียญ</button></div>
          <p className="text-xs leading-relaxed text-brand-100">เหรียญทดลองสะสมจากการใช้เครื่องมือ ไม่ใช่คะแนนสุขภาพหรือการยืนยันกิจกรรมทางกาย</p>
          <button type="button" onClick={()=>{if(window.confirm("ล้างเหรียญ สวน และความคืบหน้าในเครื่องนี้หรือไม่?")){save({...EMPTY_PROGRESS,earned:[]});setStarted(false);}}} className="min-h-11 text-xs text-brand-100 underline">ล้างความคืบหน้าในเครื่อง</button></div>
        </section>
      </section>
      <section className="mt-10" aria-labelledby="modes-heading">
        <h2 id="modes-heading" className="text-2xl font-bold text-brand-900">วันนี้อยากทำอะไร</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {modes.map(m => <button key={m.id} type="button" aria-pressed={active === m.id} onClick={() => setActive(m.id)} className={`min-h-36 rounded-2xl p-4 text-left ring-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-800 ${m.tint} ${active === m.id ? "ring-brand-800" : "ring-transparent"}`}>
            <span className="text-sm font-semibold text-brand-800">{m.number}</span>
            <span className="mt-1 block text-lg font-bold text-brand-900">{m.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-gray-800">{m.caption}</span>
            <span className="mt-3 block text-xs font-medium text-brand-800">{m.status}</span>
          </button>)}
        </div>
      </section>
      <section className="mt-6 rounded-3xl bg-white p-5 ring-1 ring-brand-200 sm:p-7" aria-labelledby="mode-heading">
        <p className="text-sm font-semibold text-brand-800">{current.status}</p>
        <h2 id="mode-heading" className="mt-1 text-2xl font-bold text-brand-900">{current.title}</h2>
        {active === "quest" && <div className="mt-4 space-y-5"><CampusMap/>
          <div className="border-t border-brand-200 pt-5"><p className="text-xs font-semibold text-brand-800">โหมดฝึกเล่น · ไม่ต้องออกเดิน</p><h3 className="mt-1 text-xl font-bold text-brand-900">ลองเก็บเหรียญจากภารกิจจำลอง</h3></div>
          <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <svg viewBox="0 0 400 205" role="img" aria-label="ภาพแผนที่สมมติ 3 จุด ไม่ใช่สถานที่จริง" className="w-full rounded-xl bg-[#edf0e2]">
              <path d="M10 170Q100 20 204 111T390 38" fill="none" stroke="#d2dbc4" strokeWidth="30"/>
              <path d="M70 142Q120 110 184 67Q260 62 322 122" fill="none" stroke="#8a9d71" strokeWidth="4" strokeDasharray="8 8"/>
              {points.map((p,i)=><g key={p.name}><circle cx={p.x} cy={p.y} r={point === i ? 17 : 12} fill={done.includes(i) ? "#42634a" : "#b42d0e"}/><text x={p.x} y={p.y+5} fill="white" textAnchor="middle" fontSize="12">{done.includes(i) ? "✓" : i+1}</text></g>)}
              <text x="16" y="190" fill="#526342" fontSize="12">แผนที่สมมติ ไม่ใช่ Google Maps</text>
            </svg>
            <p className="mt-2 text-sm text-gray-600">แผนที่ตัวอย่างทั้งสามจุดไม่มีที่ตั้งจริง ใช้ลองกติกาเท่านั้น</p>
          </div>
          <div>
            <div className="space-y-2">{points.map((p,i)=><button key={p.name} type="button" aria-pressed={point === i} onClick={()=>{setPoint(i);setStarted(false)}} className={`min-h-11 w-full rounded-xl border px-3 text-left text-sm ${point===i ? "border-brand-800 bg-brand-50" : "border-gray-200"}`}>{i+1}. {p.name}{done.includes(i) ? " (ทดลองแล้ว)" : ""}</button>)}</div>
            <button type="button" disabled={done.includes(point)} onClick={()=>{if(!started){setStarted(true);return;}onEarn(("q"+point) as RewardKey);setStarted(false)}} className="mt-4 min-h-12 w-full rounded-xl bg-brand-700 px-4 font-semibold text-white disabled:bg-gray-300 disabled:text-gray-700">{done.includes(point) ? "สำเร็จในโหมดจำลองแล้ว" : started ? "จำลองว่าถึงจุดหมาย +5 เหรียญ" : "เริ่มภารกิจจำลอง"}</button>
            <p className="mt-3 text-sm text-gray-700" role="status">{started ? "กำลังสาธิต ไม่ต้องเดินตามแผนที่จริง" : done.includes(point) ? "บันทึกเฉพาะในเครื่องนี้ ไม่ได้ส่งตำแหน่ง" : "เลือกจุดเพื่อเริ่มทดลอง"}</p>
          </div>
        </div></div>}
        {active === "ready" && <ReadyMove onEarn={onEarn} earned={id=>hasReward(progress,id)}/>}
        {active === "play" && <MovePlay onEarn={onEarn} earned={id=>hasReward(progress,id)}/>}
        {active === "match" && <MoveMatch/>}
      </section>
      <footer className="mt-8 border-t border-brand-200 pt-5 text-sm leading-relaxed text-gray-700">
        <p>ไม่ขอตำแหน่ง ไม่เปิดกล้อง ไม่สมัครบัญชี ความคืบหน้าและสวนอยู่ในเบราว์เซอร์นี้เท่านั้น</p>
        {GAME_CONFIG.features.safePilot ? <Link href="/login" className="mt-2 inline-block min-h-11 text-brand-800 underline">เข้าสู่การทดลองด้วยบัญชีที่ผู้ดูแลจัดเตรียม</Link> : <p>การทดลองจริงยังไม่เปิดรับผู้เข้าร่วม</p>}
      </footer>
    </main>
  );
}
