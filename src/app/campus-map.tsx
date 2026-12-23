"use client";

import { useState } from "react";

// Public campus context only; no surveyed points, boundaries or personal coordinates.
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
  return <section className="mm-campus" aria-labelledby="campus-map-heading">
    <div className="mm-map-heading">
      <div><p className="mm-kicker">แผนที่สาธารณะ</p><h2 id="campus-map-heading">{publicMap.label}</h2></div>
      <span className="mm-map-badge"><span/> ไม่ใช้ GPS</span>
    </div>
    {!open ? <div className="mm-map-closed">
      <div className="mm-map-consent">
        <svg width="38" height="38" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 7 8-4 10 4 8-4v22l-8 4-10-4-8 4Z"/><path d="M11 3v22m10-18v22"/></svg>
        <div><h3>เปิดดูแผนที่จริง</h3><p>เมื่อเปิด จะเชื่อมต่อ OpenStreetMap ซึ่งอาจได้รับ IP address และข้อมูลเบราว์เซอร์ ไม่ขอ GPS จากคุณ</p></div>
      </div>
      <button type="button" onClick={()=>setOpen(true)} className="mm-secondary mm-map-open">เปิดแผนที่จริง</button>
    </div> : <div className="mm-map-visible">
      <iframe title="แผนที่สาธารณะมหาวิทยาลัยขอนแก่นจาก OpenStreetMap" src={publicMap.embed} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="geolocation 'none'; camera 'none'; microphone 'none'" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" className="mm-map-frame"/>
      <div className="mm-map-actions"><a href={publicMap.link} target="_blank" rel="noopener noreferrer" className="mm-map-link">เปิดที่ OpenStreetMap</a><button type="button" onClick={()=>setOpen(false)} className="mm-secondary">ปิดแผนที่</button></div>
    </div>}
    <div className="mm-map-footer"><p>สำรวจพื้นที่ได้เท่านั้น ยังไม่มีจุดเช็กอินหรือเส้นทางที่ครูรับรอง ไม่ยืนยันการเดินหรือให้เหรียญ</p><div className="mm-map-footlinks"><a href={publicMap.copyright} target="_blank" rel="noopener noreferrer" className="mm-map-link">© OpenStreetMap contributors</a><a href={publicMap.privacy} target="_blank" rel="noopener noreferrer" className="mm-map-link">นโยบายแผนที่</a></div></div>
  </section>;
}
