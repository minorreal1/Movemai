"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { GAME_CONFIG } from "@/config/game";
import { ReadyMove, MovePlay, MoveMatch } from "./demo-tools";
import { CampusMap } from "./campus-map";
import { balance, earn, hasReward, normalizeProgress, plant, EMPTY_PROGRESS, MAX_PLANTS, PLANT_COST, type RewardKey, type Progress, type Pet } from "@/lib/local-demo";

type Mode = "quest" | "ready" | "play" | "match";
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

function ModeIcon({name}: {name:Mode | "garden" | "coin"}) {
  const paths: Record<Mode | "garden" | "coin", React.ReactNode> = {
    quest: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15m6-12v15"/></>,
    ready: <><circle cx="12" cy="4.5" r="2"/><path d="m4 10 8-2 8 2m-8-2v6m0 0-4 7m4-7 4 7"/></>,
    play: <><path d="M8 8h8l4 5 1 5-3 2-5-4h-2l-5 4-3-2 1-5 4-5Z"/><path d="M7 12v4m-2-2h4m7-1h.01m2 3h.01"/></>,
    match: <><circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3m3-13a3 3 0 0 1 0 6m2 7v-3a6 6 0 0 0-2.3-4.7"/></>,
    garden: <><path d="M12 21v-9M12 15C4 15 4 9 4 5c7 0 8 4 8 10Zm0-3c0-6 3-9 8-9 0 7-4 9-8 9Z"/></>,
    coin: <><circle cx="12" cy="12" r="9"/><path d="M12 7v10m-3-8h5a2 2 0 0 1 0 4H9m5 0a2 2 0 0 1 0 4H9"/></>,
  };
  return <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function HomePage() {
  const [active, setActive] = useState<Mode | "garden">("quest");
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
  const current = modes.find(m => m.id === active);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousMode = useRef(active);
  useEffect(()=>{
    if(previousMode.current!==active){previousMode.current=active;window.scrollTo(0,0);headingRef.current?.focus({preventScroll:true});}
  },[active]);

  return (
    <div className="mm-app">
      <a className="mm-skip" href="#mm-main">ข้ามไปยังเนื้อหา</a>
      <header className="mm-header">
        <div className="mm-head-inner">
          <button className="mm-brand" type="button" onClick={()=>setActive("quest")} aria-label="Movemai กลับ Move Quest"><span className="mm-brandmark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 17 10 6l4 8 4-6 3 9" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg></span>Movemai<span className="mm-demo">ทดลอง</span></button>
          <button type="button" className="mm-garden-link" aria-label={"เปิดสวนของฉัน "+coins+" เหรียญทดลอง"} aria-pressed={active==="garden"} onClick={()=>setActive("garden")}><ModeIcon name="garden"/><span className="mm-coin"><ModeIcon name="coin"/><strong>{coins}</strong></span></button>
        </div>
      </header>
      <main id="mm-main" className="mm-main">
        <div className="mm-page-head"><div><p className="mm-kicker">{active==="garden"?"คู่หูของฉัน":"MOVEMAI / "+(current?.number??"")}</p><h1 ref={headingRef} tabIndex={-1}>{active==="garden"?"สวนของฉัน":current?.title}</h1></div>{active==="quest"&&<div className="mm-progress"><strong>{done.length}<span>/3</span></strong><small>ภารกิจจำลอง</small></div>}</div>
        {active==="quest"&&<div className="mm-quest-layout">
          <CampusMap/>
          <section className="mm-quest-sheet" aria-labelledby="quest-training-heading">
            <div className="mm-sheet-head"><div><p className="mm-kicker">โหมดฝึกเล่น · ไม่ต้องออกเดิน</p><h2 id="quest-training-heading">ภารกิจจำลอง</h2></div><span className="mm-reward">+5 เหรียญ</span></div>
            <p className="mm-sheet-desc">จุดสมมติ ใช้ทดลองกติกาเท่านั้น ไม่เชื่อมกับแผนที่จริง</p>
            <div className="mm-training-map">
              <svg viewBox="0 0 400 115" role="img" aria-label="แผนผังเกมสมมติสามจุด ไม่ใช่สถานที่จริง">
                <path d="M36 93 Q88 83 106 37 T211 64 T357 42" fill="none" stroke="#cbd5be" strokeWidth="25" strokeLinecap="round"/>
                <path d="M70 82 Q130 25 184 33 Q260 35 322 75" fill="none" stroke="#74876b" strokeWidth="3" strokeDasharray="5 6"/>
                {points.map((p,i)=><g key={p.name}><circle cx={p.x} cy={[82,33,75][i]} r={point===i?17:13} fill={done.includes(i)?"#395945":point===i?"#b42d0e":"#fdfcf7"} stroke={point===i?"#b42d0e":"#82917a"} strokeWidth="2"/><text x={p.x} y={[82,33,75][i]+4.5} fill={point===i||done.includes(i)?"white":"#395945"} textAnchor="middle" fontSize="12" fontWeight="600">{done.includes(i)?"✓":i+1}</text></g>)}
              </svg><span>แผนผังเกมเท่านั้น</span>
            </div>
            <div className="mm-point-list" aria-label="เลือกจุดสมมติ">{points.map((p,i)=><button key={p.name} type="button" aria-pressed={point===i} onClick={()=>{setPoint(i);setStarted(false)}}><span className="mm-point-num">{done.includes(i)?"✓":i+1}</span><span>{p.name}</span>{point===i&&<span className="mm-point-selected">เลือก</span>}</button>)}</div>
            <button type="button" className="mm-primary" disabled={done.includes(point)} onClick={()=>{if(!started){setStarted(true);return;}onEarn(("q"+point) as RewardKey);setStarted(false)}}>{done.includes(point)?"สำเร็จในโหมดจำลองแล้ว":started?"จำลองว่าถึงจุดหมาย +5 เหรียญ":"เริ่มภารกิจจำลอง"}</button>
            <p className="mm-quest-status" role="status">{started?"กำลังสาธิต ไม่ต้องเดินตามแผนที่จริง":done.includes(point)?"บันทึกเฉพาะในเครื่องนี้ ไม่ได้ส่งตำแหน่ง":"เลือกจุดเพื่อเริ่มทดลอง"}</p>
          </section>
        </div>}
        {active==="ready"&&<section className="mm-mode-content" aria-label="พร้อม Move"><ReadyMove onEarn={onEarn} earned={id=>hasReward(progress,id)}/></section>}
        {active==="play"&&<section className="mm-mode-content" aria-label="Move Play"><MovePlay onEarn={onEarn} earned={id=>hasReward(progress,id)}/></section>}
        {active==="match"&&<section className="mm-mode-content" aria-label="Move Match"><MoveMatch/></section>}
        {active==="garden"&&<div className="mm-garden-wrap">        <section aria-labelledby="garden-heading" className="mm-garden overflow-hidden rounded-2xl bg-brand-900 text-white">
          <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-5"><div><p className="text-xs tracking-wide text-brand-100">สวนของฉัน</p><h2 id="garden-heading" className="mt-1 text-xl font-bold">{petNames[progress.pet]}</h2></div><span className="rounded-full bg-white/15 px-3 py-2 font-bold tabular-nums">{coins} เหรียญ</span></div>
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
        </section><p className="mm-garden-note">สัตว์และต้นไม้เป็นความคืบหน้าจำลอง เก็บเฉพาะในเบราว์เซอร์นี้</p><button type="button" className="mm-secondary" onClick={()=>setActive("quest")}>กลับไปทำภารกิจ</button></div>}
        <footer className="mm-footer"><p>ไม่ขอตำแหน่ง ไม่เปิดกล้อง ความคืบหน้าบันทึกในเครื่องนี้เท่านั้น</p><Link href="/privacy">ความเป็นส่วนตัว</Link>
          {GAME_CONFIG.features.safePilot ? <Link href="/login">เข้าสู่การทดลองด้วยบัญชีที่ผู้ดูแลจัดเตรียม</Link> : <span>การทดลองจริงยังไม่เปิดรับผู้เข้าร่วม</span>}
        </footer>
      </main>
      <nav className="mm-nav" aria-label="โหมดการใช้งาน"><div className="mm-nav-inner">{modes.map(m=><button key={m.id} type="button" onClick={()=>setActive(m.id)} aria-pressed={active===m.id} aria-label={m.title}><ModeIcon name={m.id}/><span>{m.id==="quest"?"Quest":m.id==="ready"?"พร้อม Move":m.id==="play"?"Play":"Match"}</span></button>)}</div></nav>
    </div>
  );
}
