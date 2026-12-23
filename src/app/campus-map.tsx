"use client";

import { useState } from "react";

// Broad public campus context only. Not a campus boundary, surveyed waypoints,
// personal coordinates or approved walking route. Provider can be changed here.
const publicMap = {
  label: "บริเวณมหาวิทยาลัยขอนแก่น",
  provider: "OpenStreetMap",
  embed: "https://www.openstreetmap.org/export/embed.html?bbox=102.816%2C16.464%2C102.848%2C16.498&layer=mapnik",
  link: "https://www.openstreetmap.org/#map=15/16.481/102.832",
  copyright: "https://www.openstreetmap.org/copyright",
  privacy: "https://osmfoundation.org/wiki/Privacy_Policy",
};

export function CampusMap() {
  const [open, setOpen] = useState(false);
  return <section className="overflow-hidden rounded-2xl border border-brand-200 bg-[#f3f6ec]" aria-labelledby="campus-map-heading">
    <div className="p-4 sm:p-5">
      <p className="text-xs font-semibold tracking-wide text-brand-800">แผนที่สาธารณะ · สำรวจพื้นที่</p>
      <h3 id="campus-map-heading" className="mt-1 text-xl font-bold text-brand-900">{publicMap.label}</h3>
      <p className="mt-2 text-sm leading-relaxed text-gray-700">เลื่อนและซูมดูถนน อาคาร และบริเวณโดยรอบได้ ยังไม่มีจุดเช็กอินหรือเส้นทางผ่านการรับรองจากครู จึงไม่ใช้แผนที่นี้ยืนยันการเดินหรือให้เหรียญ</p>
    </div>
    {!open ? <div className="mx-4 rounded-xl border border-brand-200 bg-white p-4 sm:mx-5">
      <p className="font-semibold text-brand-900">เปิดแผนที่เมื่อคุณพร้อม</p>
      <p className="mt-2 text-sm leading-relaxed text-gray-700">เมื่อเปิด แผนที่จะเชื่อมต่อกับ OpenStreetMap ซึ่งอาจได้รับ IP address และข้อมูลเบราว์เซอร์ ไม่ใช้ GPS หรือส่งตำแหน่งของคุณจาก Movemai</p>
      <a href={publicMap.privacy} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm text-brand-800 underline">อ่านนโยบายผู้ให้บริการแผนที่</a>
      <button type="button" onClick={()=>setOpen(true)} className="mt-1 min-h-12 w-full rounded-xl bg-brand-800 px-4 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800">เปิดแผนที่จริง</button>
    </div> : <div className="mx-4 overflow-hidden rounded-xl border border-brand-200 bg-white sm:mx-5">
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <span className="text-xs font-semibold text-brand-900">{publicMap.provider} · ไม่ใช้ GPS</span>
        <button type="button" onClick={()=>setOpen(false)} className="min-h-11 rounded-lg border border-brand-200 px-3 text-sm font-semibold text-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-800">ปิดแผนที่</button>
      </div>
      <iframe title="แผนที่สาธารณะมหาวิทยาลัยขอนแก่นจาก OpenStreetMap" src={publicMap.embed} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="geolocation 'none'; camera 'none'; microphone 'none'" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" className="h-[340px] w-full border-y border-brand-200 sm:h-[420px]" />
      <p className="px-3 pt-2 text-xs leading-relaxed text-gray-700">หากแผนที่ไม่โหลด ให้ปิดแผนที่และใช้โหมดฝึกด้านล่าง หรือเปิดแผนที่ที่เว็บไซต์ผู้ให้บริการโดยตรง</p>
      <a href={publicMap.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-3 text-sm text-brand-800 underline">เปิดที่ OpenStreetMap</a>
    </div>}
    <div className="flex flex-wrap items-center justify-between gap-1 px-4 py-2 sm:px-5">
      <a href={publicMap.copyright} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs text-brand-800 underline">© OpenStreetMap contributors</a>
      <span className="text-xs text-gray-600">แผนที่อาจคลาดเคลื่อนจากสถานที่จริง</span>
    </div>
  </section>;
}
