"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import "./relay-home.css";
// Global selectors are intentionally namespaced; the existing CSS loader does not export CSS Modules.
const styles = {
  "portrait": "mm-relay-portrait",
  "club": "mm-relay-club",
  "skip": "mm-relay-skip",
  "mast": "mm-relay-mast",
  "logo": "mm-relay-logo",
  "edition": "mm-relay-edition",
  "lang": "mm-relay-lang",
  "stage": "mm-relay-stage",
  "land": "mm-relay-land",
  "intro": "mm-relay-intro",
  "stamp": "mm-relay-stamp",
  "lead": "mm-relay-lead",
  "primary": "mm-relay-primary",
  "figure": "mm-relay-figure",
  "pass": "mm-relay-pass",
  "sunbadge": "mm-relay-sunbadge",
  "stripe": "mm-relay-stripe",
  "stations": "mm-relay-stations",
  "sectionTitle": "mm-relay-sectionTitle",
  "modes": "mm-relay-modes",
  "station": "mm-relay-station",
  "no": "mm-relay-no",
  "arrow": "mm-relay-arrow",
  "foot": "mm-relay-foot",
  "book": "mm-relay-book",
  "roster": "mm-relay-roster",
  "rosterArt": "mm-relay-rosterArt",
  "slot": "mm-relay-slot"
} as const;

type Lang = "th" | "en";
type Buddy = { id: string; th: string; en: string; color: string; ink: string; kind: string; image?: string };
const buddies: Buddy[] = [
  {id:"milo",th:"ไมโล",en:"Milo",color:"#f5bd70",ink:"#83441d",kind:"golden",image:"/relay/art/milo.webp"},
  {id:"british",th:"บริติช ชอร์ตแฮร์",en:"British Shorthair",color:"#b3c1dc",ink:"#414e74",kind:"cat",image:"/relay/art/british.webp"},
  {id:"corgi",th:"คอร์กี",en:"Corgi",color:"#eaaa65",ink:"#7e482c",kind:"corgi"},
  {id:"shiba",th:"ชิบะอินุ",en:"Shiba Inu",color:"#dc9253",ink:"#60382a",kind:"shiba"},
  {id:"tabby",th:"แมวลายสลิด",en:"Tabby Cat",color:"#c3b89e",ink:"#5d574a",kind:"tabby"},
  {id:"fox",th:"จิ้งจอกแดง",en:"Red Fox",color:"#f88d55",ink:"#7c4331",kind:"fox"},
  {id:"lop",th:"ฮอลแลนด์ลอป",en:"Holland Lop",color:"#ecb6b4",ink:"#774f5a",kind:"lop"},
  {id:"cockatiel",th:"นกค็อกคาเทล",en:"Cockatiel",color:"#f6da78",ink:"#645638",kind:"cockatiel"},
  {id:"budgie",th:"นกหงส์หยก",en:"Budgerigar",color:"#83c6ab",ink:"#355d5c",kind:"budgie"},
  {id:"hamster",th:"แฮมสเตอร์ซีเรียน",en:"Syrian Hamster",color:"#d7aa74",ink:"#765b40",kind:"hamster"},
];
const stations = [
  {id:"quest",n:"01",label:"Move Quest",th:"สำรวจแผนที่และฝึกอ่านจุดภารกิจ",en:"Explore the map and practise a route",url:"/move-quest",c:"#b6d4ed"},
  {id:"warm",n:"02",label:"Prompt Move",th:"เลือกกีฬาและเปิดนาฬิกาวอร์มอัป",en:"Pick a sport and set a warm-up timer",url:"/prompt-move",c:"#ffd486"},
  {id:"play",n:"03",label:"Move Play",th:"ลองเกมจังหวะ เป้าหมาย และความจำ",en:"Play rhythm, target and memory games",url:"/move-play",c:"#d4b2d9"},
  {id:"match",n:"04",label:"Move Match",th:"ค้นสนาม กีฬา และสวนในขอนแก่น",en:"Find courts, sports and parks in Khon Kaen",url:"/move-match",c:"#a7dbb7"}
];

function Portrait({b}:{b:Buddy}){
  if(b.image)return <Image unoptimized width={b.id==="milo"?657:620} height={b.id==="milo"?780:620} loading="eager" className={styles.portrait} src={b.image} alt="" draggable={false}/>;
  const bird=["cockatiel","budgie"].includes(b.kind),round=b.kind==="hamster",lop=b.kind==="lop",cat=b.kind==="tabby",corgi=b.kind==="corgi",fox=b.kind==="fox";
  return <svg className={styles.portrait} viewBox="0 0 160 160" aria-hidden="true">
    <ellipse cx="82" cy="144" rx="44" ry="7" fill="#163b33" opacity=".12"/>
    <g stroke={b.ink} strokeWidth="2.9" strokeLinejoin="round">
      {bird?<><path d="M53 91q-3-27 15-42 15-12 38-5 25 10 19 38l-12 38-40 17-24-11z" fill={b.color}/><path d="M60 90q-5 28-24 37 20 5 37-7" fill={b.color}/><path d="M105 78l22 9-20 11" fill="#e6a04c"/>
      {b.kind==="cockatiel"?<path d="M75 49 64 19 79 35 80 12 90 41" fill={b.color}/>:<g fill="none"><path d="m71 48 5 7 6-3m-15 2 6 8 7-3m-15 2 6 8"/></g>}
      <circle cx="96" cy="77" r="5" fill={b.ink}/><circle cx="90" cy="91" r="7" fill={b.kind==="cockatiel"?"#f48d57":"#d6ceff"} stroke="none"/><path d="M68 92q-6 14-17 19" fill="none"/>
      </>:<>{round?<><circle cx="41" cy="56" r="18" fill={b.color}/><circle cx="115" cy="56" r="18" fill={b.color}/></>:lop?<><path d="M57 52q-18-17-31 7-14 42 1 50 14 3 22-41" fill={b.color}/><path d="M102 54q24-20 30 13 8 42-4 46-13 0-22-37" fill={b.color}/></>:<><path d={corgi?"M35 69Q17 3 51 24l21 28":"M33 71 32 23q3-5 39 29"} fill={b.color}/><path d={corgi?"M93 54q22-45 36-34 10 14-5 56":"m94 52 34-30 1 49"} fill={b.color}/><path d="m40 51-2-16 16 17m54-1 14-16-1 20" stroke="#d98c82" fill="#d98c82"/></>}
      <path d={fox?"M29 79Q37 44 79 45q40 0 55 34l-8 19-45 34-47-29z":"M30 84q0-39 49-40 51 0 51 43 1 41-51 42-51-2-49-45Z"} fill={b.color}/>
      {cat?<g fill="none" strokeWidth="4"><path d="m61 49 6 10m9-12 4 11m12-10-3 11m-50 30 11 5m66-5-10 5"/></g>:null}
      <path d={fox?"m32 86 36 13 12 7 12-7 35-15q-4 27-47 47-41-18-48-45":"M47 97q13-11 26-3l7 3 8-3q14-6 26 4-6 27-34 28-27-2-33-29"} fill="#fff0d2" stroke="none"/>
      <ellipse cx="55" cy="83" rx="4.2" ry="5.4" fill={b.ink}/><ellipse cx="105" cy="83" rx="4.2" ry="5.4" fill={b.ink}/>
      <path d="m73 98 14 0-7 6Z" fill={b.ink}/><path d="M80 104q-3 9-10 5m10-5q4 9 10 4" fill="none"/>
      <path d="M52 123q26 12 54-2l3 11-27 11-34-10z" fill="#f46243"/><circle cx="81" cy="137" r="6" fill="#fada74"/>
      </>}
    </g></svg>;
}

type PrefKey = "mm-club-language" | "mm-club-buddy";
const memoryPrefs: Partial<Record<PrefKey,string>> = {};
function preference(key:PrefKey){try{return localStorage.getItem(key) ?? memoryPrefs[key]}catch{return memoryPrefs[key]}}
function changePreference(key:PrefKey,value:string){memoryPrefs[key]=value;try{localStorage.setItem(key,value)}catch{}window.dispatchEvent(new Event("mm-club-change"))}
function subscribePreferences(notify:()=>void){
  const names=["mm-club-change","storage","popstate"] as const;
  names.forEach(n=>window.addEventListener(n,notify));
  return ()=>names.forEach(n=>window.removeEventListener(n,notify));
}
function currentLang():Lang{
  const q=new URLSearchParams(location.search).get("lang");return q==="en"||q==="th"?q:preference("mm-club-language")==="en"?"en":"th";
}
function currentBuddy(){const id=preference("mm-club-buddy");return buddies.some(b=>b.id===id)?id!:"milo"}
const defaultLang=():Lang=>"th",defaultBuddy=()=>"milo";
export default function HomePage(){
  const lang=useSyncExternalStore(subscribePreferences,currentLang,defaultLang);
  const buddy=useSyncExternalStore(subscribePreferences,currentBuddy,defaultBuddy);
  const dialog=useRef<HTMLDialogElement>(null), buddyButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{document.documentElement.lang=lang},[lang]);
  const b=buddies.find(x=>x.id===buddy)||buddies[0],en=lang==="en",t=(th:string,eng:string)=>en?eng:th;
  function language(){
    const l=en?"th":"en",u=new URL(location.href);
    if(u.searchParams.has("lang")){u.searchParams.set("lang",l);history.replaceState(history.state,"",u)}
    changePreference("mm-club-language",l);
  }
  function select(id:string){changePreference("mm-club-buddy",id);dialog.current?.close()}
  const route=(url:string)=>url+"?lang="+lang;
  return <div className={styles.club}>
    <a className={styles.skip} href="#stations">{t("ข้ามไปเลือกโหมด","Skip to stations")}</a>
    <header className={styles.mast}><Link prefetch={false} className={styles.logo} href="/" aria-label="MoveMind Home"><svg viewBox="0 0 45 32" aria-hidden="true"><path d="M4 26 14 5 18 21 30 4 34 21 41 9"/></svg>MoveMind</Link><span className={styles.edition}>FIELD DEPT. / KHON KAEN</span><button className={styles.lang} type="button" onClick={language} aria-label={t("Switch to English","เปลี่ยนเป็นภาษาไทย")}>{en?"ไทย":"EN"}</button></header>
    <main><section className={styles.stage} aria-labelledby="club-title">
      <Image unoptimized width={1440} height={580} loading="eager" className={styles.land} src="/relay/art/land.svg" alt="" />
      <div className={styles.intro}><p className={styles.stamp}><i/> {t("สโมสรขยับตัว · ขอนแก่น","Movement club · Khon Kaen")}</p>
        <h1 id="club-title">RELAY<br/><span>CLUB</span><em>.</em></h1>
        <p className={styles.lead}>{t("คู่หูพร้อมแล้ว วันนี้จะไปไหนกัน?","Your buddy is ready. Where to today?")}</p>
        <a href={route("/move-quest")} className={styles.primary}>{t("เข้า Move Quest","Enter Move Quest")} <span aria-hidden="true">↗</span></a>
      </div>
      <div className={styles.figure} key={b.id}><Portrait b={b}/></div>
      <button type="button" ref={buddyButton} className={styles.pass} onClick={()=>dialog.current?.showModal()}><span>{t("คู่หูของฉัน","MY COMPANION")}</span><strong>{en?b.en:b.th}</strong><i>{t("เปลี่ยนคู่หู","Switch buddy")} ↗</i></button>
      <div className={styles.sunbadge} aria-hidden="true"><span>FIELD SERIES</span>RC<span>CLUB / 01</span></div>
    </section>
    <div className={styles.stripe}><span>MM / RELAY CLUB</span><span>KHON KAEN · THAILAND</span></div>
    <section id="stations" className={styles.stations}><div className={styles.sectionTitle}><h2>{t("เลือกโหมด","Choose a station")}</h2><span>01—04 / FIELD GUIDE</span></div>
      <nav className={styles.modes} aria-label={t("เลือกโหมดของ MoveMind","MoveMind stations")}>{stations.map(s=><a className={styles.station} key={s.id} href={route(s.url)} style={{backgroundColor:s.c}}><span className={styles.no}>Nº {s.n}</span><Image unoptimized width={s.id==="warm"?364:s.id==="play"?390:400} height={s.id==="warm"?156:s.id==="play"?266:s.id==="quest"?200:273} src={"/relay/art/"+s.id+".webp"} alt="" loading="lazy"/><div><h3>{s.label}</h3><p>{en?s.en:s.th}</p></div><span className={styles.arrow} aria-hidden="true">↗</span></a>)}</nav>
    </section></main>
    <footer className={styles.foot}><span>{t("เล่นในเครื่องของคุณ ไม่ต้องสร้างบัญชี","Play on your device. No account needed.")}</span><a href="/relay/credits.txt">{t("เครดิต","Credits")}</a></footer>
    <dialog className={styles.book} ref={dialog} onClose={()=>buddyButton.current?.focus()} onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}} aria-labelledby="buddy-title">
      <header><div><small>RELAY CLUB / BUDDY BOOK</small><h2 id="buddy-title">{t("เลือกคู่หู","Pick your buddy")}</h2></div><button type="button" onClick={()=>dialog.current?.close()} aria-label={t("ปิด","Close")}>×</button></header>
      <p>{t("เลือกได้ฟรีทั้ง 10 ตัว เปลี่ยนได้ทุกเมื่อ","All ten companions are free. Switch at any time.")}</p>
      <div className={styles.roster}>{buddies.map((pet,i)=><button key={pet.id} type="button" onClick={()=>select(pet.id)} aria-pressed={b.id===pet.id}><span className={styles.rosterArt} style={{backgroundColor:pet.color+"55"}}><span className={styles.slot}>{String(i+1).padStart(2,"0")}</span><Portrait b={pet}/></span><b>{en?pet.en:pet.th}</b><small>{pet.image?t("โมเดลเรนเดอร์","Studio render"):t("ภาพคู่หู","Illustrated buddy")}</small></button>)}</div>
    </dialog>
  </div>;
}
