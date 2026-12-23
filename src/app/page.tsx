"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GAME_CONFIG } from "@/config/game";

const modes = [
  { id: "quest", number: "01", title: "Move Quest", caption: "เดินสำรวจจุดภารกิจ", status: "ลองแผนที่จำลองได้", tint: "bg-[#e2eadb]" },
  { id: "ready", number: "02", title: "พร้อม Move", caption: "เตรียมร่างกายก่อนเล่นกีฬา", status: "แนวคิดชุดวอร์ม", tint: "bg-[#f8e7b9]" },
  { id: "play", number: "03", title: "Move Play", caption: "เล่นเกมด้วยการขยับตัว", status: "ตัวอย่างแนวคิดเกม", tint: "bg-[#eae1ee]" },
  { id: "match", number: "04", title: "Move Match", caption: "หากิจกรรมกับเพื่อน", status: "ตัวอย่างกลุ่มสมมติ", tint: "bg-[#dcebe8]" },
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
  const [done, setDone] = useState<number[]>([]);
  // Only anonymous demo point IDs are stored in the browser. Never send them to an API.
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("movemai-demo-v1") ?? "[]");
      if (Array.isArray(saved)) {
        const valid = [...new Set(saved.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < points.length))];
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDone(valid);
      }
    } catch { /* storage denied or malformed */ }
  }, []);
  function updateDone(value: number[]) {
    setDone(value);
    try { localStorage.setItem("movemai-demo-v1", JSON.stringify(value)); } catch { /* optional storage */ }
  }
  const [sport, setSport] = useState("แบดมินตัน");
  const [example, setExample] = useState(0);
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
          <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-700">สี่รูปแบบกิจกรรมเพื่อชวนให้เริ่มเคลื่อนไหวตามความพร้อม ลองสำรวจหน้าสาธิตได้โดยไม่ต้องสมัครหรือเปิดตำแหน่ง</p>
        </div>
        <div className="rounded-3xl bg-brand-900 p-6 text-white">
          <p className="text-sm text-brand-100">ความคืบหน้าทดลองในเครื่องนี้</p>
          <p className="mt-2 text-4xl font-bold">{done.length}<span className="ml-2 text-lg">/ {points.length} จุด</span></p>
          <p className="mt-3 leading-relaxed text-brand-100">เป็นภารกิจจำลอง ไม่ใช่การวัดเวลาออกกำลังกาย และไม่ให้เหรียญจริง</p>
          <button type="button" onClick={() => { updateDone([]); setStarted(false); }} className="mt-2 min-h-11 underline text-brand-100">ล้างความคืบหน้าในเครื่อง</button>
        </div>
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
        {active === "quest" && <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <div>
            <svg viewBox="0 0 400 205" role="img" aria-label="ภาพแผนที่สมมติ 3 จุด ไม่ใช่สถานที่จริง" className="w-full rounded-xl bg-[#edf0e2]">
              <path d="M10 170Q100 20 204 111T390 38" fill="none" stroke="#d2dbc4" strokeWidth="30"/>
              <path d="M70 142Q120 110 184 67Q260 62 322 122" fill="none" stroke="#8a9d71" strokeWidth="4" strokeDasharray="8 8"/>
              {points.map((p,i)=><g key={p.name}><circle cx={p.x} cy={p.y} r={point === i ? 17 : 12} fill={done.includes(i) ? "#42634a" : "#b42d0e"}/><text x={p.x} y={p.y+5} fill="white" textAnchor="middle" fontSize="12">{done.includes(i) ? "✓" : i+1}</text></g>)}
              <text x="16" y="190" fill="#526342" fontSize="12">แผนที่สมมติ ไม่ใช่ Google Maps</text>
            </svg>
            <p className="mt-2 text-sm text-gray-600">แผนที่ตัวอย่างเท่านั้น ยังไม่ได้กำหนดจุดปลอดภัยในโรงเรียนจริง</p>
          </div>
          <div>
            <div className="space-y-2">{points.map((p,i)=><button key={p.name} type="button" aria-pressed={point === i} onClick={()=>{setPoint(i);setStarted(false)}} className={`min-h-11 w-full rounded-xl border px-3 text-left text-sm ${point===i ? "border-brand-800 bg-brand-50" : "border-gray-200"}`}>{i+1}. {p.name}{done.includes(i) ? " (ทดลองแล้ว)" : ""}</button>)}</div>
            <button type="button" disabled={done.includes(point)} onClick={()=>{if(!started){setStarted(true);return;}updateDone([...done,point]);setStarted(false)}} className="mt-4 min-h-12 w-full rounded-xl bg-brand-700 px-4 font-semibold text-white disabled:bg-gray-300 disabled:text-gray-700">{done.includes(point) ? "สำเร็จในโหมดจำลองแล้ว" : started ? "จำลองว่าถึงจุดหมาย" : "เริ่มภารกิจจำลอง"}</button>
            <p className="mt-3 text-sm text-gray-700" role="status">{started ? "กำลังสาธิต ไม่ต้องเดินตามแผนที่จริง" : done.includes(point) ? "บันทึกเฉพาะในเครื่องนี้ ไม่ได้ส่งตำแหน่ง" : "เลือกจุดเพื่อเริ่มทดลอง"}</p>
          </div>
        </div>}
        {active === "ready" && <div className="mt-4 space-y-4"><p className="leading-relaxed">แนวคิดคือเลือกกีฬา แล้วดูชุดเตรียมร่างกายที่เหมาะสม ส่วนคำแนะนำจริงและภาพเคลื่อนไหวจะตรวจร่วมกับครูพลศึกษาก่อนนำมาใช้</p><div className="flex flex-wrap gap-2">{["แบดมินตัน","บาสเกตบอล","ฟุตบอล","วิ่ง"].map(s=><button key={s} type="button" aria-pressed={sport===s} onClick={()=>setSport(s)} className={`min-h-11 rounded-full border px-4 ${sport===s?"bg-brand-800 text-white":"border-brand-200 text-brand-800"}`}>{s}</button>)}</div><p role="status" className="rounded-xl bg-brand-50 p-4">เลือก {sport} แล้ว · ชุดท่าจริงยังรอการตรวจสอบ ไม่มีการให้ทำท่าออกกำลังในฉบับนี้</p></div>}
        {active === "play" && <div className="mt-4 space-y-3"><p className="leading-relaxed">ตัวอย่างแนวคิดการเล่นเกมผ่านการเคลื่อนไหว โดยไม่ต้องซื้ออุปกรณ์เพิ่ม</p><div className="grid gap-2 sm:grid-cols-3">{["พักขยับเบา ๆ","ขยับสลับซ้ายขวา","ขยับตามเป้าหมาย"].map((s,i)=><button key={s} type="button" aria-pressed={example===i} onClick={()=>setExample(i)} className={`min-h-12 rounded-xl border p-3 ${example===i?"border-brand-800 bg-brand-50":"border-gray-200"}`}>{s}</button>)}</div><p className="rounded-xl bg-brand-50 p-4 text-sm">ฉบับนี้เป็นตัวอย่างเมนูเท่านั้น ยังไม่เปิดกล้อง ตรวจท่าทาง หรือให้คะแนนการเคลื่อนไหว</p></div>}
        {active === "match" && <div className="mt-4 space-y-3"><p className="leading-relaxed">แนวคิดค้นหากิจกรรมร่วมกันของกลุ่มโรงเรียน โดยจะไม่แสดงตำแหน่งหรือข้อมูลส่วนบุคคลของเพื่อน</p><ul className="grid gap-2 sm:grid-cols-2">{["แบดมินตันหลังเลิกเรียน","ชวนกันตีปิงปอง"].map(s=><li key={s} className="rounded-xl border border-brand-200 p-4"><b>{s}</b><p className="mt-1 text-sm text-gray-600">ตัวอย่างสมมติ ไม่ใช่กลุ่มจริง</p></li>)}</ul><p className="rounded-xl bg-brand-50 p-4 text-sm">ระบบสร้างกลุ่ม เข้าร่วม แชต และค้นหาสนามจริงยังไม่เปิดใช้</p></div>}
      </section>
      <footer className="mt-8 border-t border-brand-200 pt-5 text-sm leading-relaxed text-gray-700">
        <p>ไม่มีการขอตำแหน่ง เปิดกล้อง หรือสมัครบัญชีจากหน้าสาธิตนี้</p>
        {GAME_CONFIG.features.safePilot ? <Link href="/login" className="mt-2 inline-block min-h-11 text-brand-800 underline">เข้าสู่การทดลองด้วยบัญชีที่ผู้ดูแลจัดเตรียม</Link> : <p>การทดลองจริงยังไม่เปิดรับผู้เข้าร่วม</p>}
      </footer>
    </main>
  );
}
