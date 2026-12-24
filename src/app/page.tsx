"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import "./clubhouse.css";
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
  {id:"quest", title:"Move Quest", theme:"#d7ee79", th:"เปิดแผนที่ ดูเขตภารกิจ แล้วเลือกจุดที่จะไป", en:"Open the map, check the play area and choose a destination.", goTh:"เปิดแผนที่", goEn:"Open map", url:"/move-quest"},
  {id:"warm", title:"Prompt Move", theme:"#ffb897", th:"เลือกกีฬาที่จะเล่น แล้ววอร์มไปพร้อมท่าสาธิต", en:"Pick your sport and follow its warm-up moves.", goTh:"เลือกกีฬา", goEn:"Choose a sport", url:"/prompt-move"},
  {id:"play", title:"Move Play", theme:"#cfb8ff", th:"จีบนิ้วเก็บผลไม้ หรือขยับศีรษะรับจดหมาย เล่นผ่านกล้องเมื่ออนุญาต", en:"Pinch fruit in Pocket Orchard or steer Cloud Courier with your head. Camera is opt-in.", goTh:"เข้าอาร์เคด", goEn:"Enter arcade", url:"/move-play"},
  {id:"match", title:"Move Match", theme:"#9be0db", th:"ค้นสนามกีฬาจริงในขอนแก่น แล้วดูรายละเอียดก่อนออกไปเล่น", en:"Find a sports venue in Khon Kaen and check its details before you go.", goTh:"ค้นหาสนาม", goEn:"Find a venue", url:"/move-match"},
] as const;
type IconId = "quest"|"warm"|"play"|"match"|"room"|"change"|"arrow"|"globe"|"sun"|"brand";
function Icon({name}:{name:IconId}) {
 const glyph: Record<IconId, React.ReactNode> = {
  quest:<><path d="m3 7 6-3 6 3 6-3v13l-6 3-6-3-6 3z"/><path d="M9 4v13m6-10v13"/></>,
  warm:<><path d="M3 16h5l3-11 3 15 3-9 2 5h2"/></>,
  play:<><path d="M8 7h8q3 0 4 4l1 5q.7 4-3 3l-3-3H9l-3 3q-4 1-3-3l1-5q1-4 4-4Z"/><path d="M8 10v4m-2-2h4m5-1h.1m2.5 2h.1"/></>,
  match:<><path d="M12 21s7-6.5 7-13A7 7 0 0 0 5 8c0 6.5 7 13 7 13Z"/><circle cx="12" cy="8" r="2.3"/></>,
  room:<><path d="m2 11 10-8 10 8M5 10v11h14V10M9 21v-7h6v7"/></>,
  change:<><path d="M4 9h15l-3-3m4 9H5l3 3"/></>,
  arrow:<><path d="M4 12h15m-6-6 6 6-6 6"/></>,
  globe:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
  sun:<><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2 2m11.6 11.6 2 2M4.2 19.8l2-2M17.8 6.2l2-2"/></>,
  brand:<><path d="M3 14.2 7.4 5c.6-1.3 2.5-1.1 2.8.4l1.6 7.8 3.7-7.8c.6-1.3 2.5-1.1 2.8.4l2.2 9.1"/><path d="M6.6 16.4q4 6.2 11.5.6"/></>,
 };
 return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name==="brand"?2.8:1.85} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{glyph[name]}</svg>;
}
function Portrait({b,launch=false}:{b:Buddy;launch?:boolean}){
  if(b.image)return <Image data-mm-launch={launch?"":undefined} unoptimized width={b.id==="milo"?657:620} height={b.id==="milo"?780:620} loading="eager" className={"mm-portrait"} src={b.image} alt="" draggable={false}/>;
  const bird=["cockatiel","budgie"].includes(b.kind),round=b.kind==="hamster",lop=b.kind==="lop",cat=b.kind==="tabby",corgi=b.kind==="corgi",fox=b.kind==="fox";
  return <svg className={"mm-portrait"} viewBox="0 0 160 160" aria-hidden="true">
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
function LaunchGate({lang}:{lang:Lang}){
 const dialog=useRef<HTMLDialogElement>(null);
 const progress=useRef<HTMLProgressElement>(null);
 useEffect(()=>{
   const d=dialog.current;if(!d||typeof d.showModal!=="function"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
   try{if(sessionStorage.getItem("mm-sunbreak-ready")==="1")return}catch{}
   const targets=Array.from(document.querySelectorAll<HTMLImageElement>("[data-mm-launch]"));
   const waiting=targets.filter(img=>!img.complete);if(!waiting.length||!targets.length)return;
   const disposed=new Set<HTMLImageElement>();
   function done(img:HTMLImageElement){
     if(disposed.has(img))return; disposed.add(img);const count=targets.length-waiting.length+disposed.size;
     if(progress.current) progress.current.value=count;
     if(count===targets.length){d?.close();try{sessionStorage.setItem("mm-sunbreak-ready","1")}catch{}}
   }
   const off=waiting.map(img=>{const cb=()=>done(img);img.addEventListener("load",cb);img.addEventListener("error",cb);return ()=>{img.removeEventListener("load",cb);img.removeEventListener("error",cb)}});
   if(progress.current){progress.current.max=targets.length;progress.current.value=targets.length-waiting.length}d.showModal();
   waiting.forEach(img=>{if(img.complete)done(img)});
   return ()=>{off.forEach(f=>f());d.close()};
 },[]);
 return <dialog ref={dialog} className="mm-launch" aria-labelledby="mm-splash-title">
   <div className="mm-splash-inner"><div className="mm-splash-orbit"><Icon name="brand"/></div><p>MOVE<span>MAI</span></p><h2 id="mm-splash-title">SUNBREAK PARK</h2>
   <progress ref={progress} aria-label={lang==="th"?"กำลังเตรียมฉาก":"Loading the park"}/><small>{lang==="th"?"กำลังเตรียมฉากและคู่หู":"Loading scenery and companion"}</small>
   <button type="button" onClick={()=>dialog.current?.close()}>{lang==="th"?"ข้ามไปล็อบบี้":"Skip to lobby"} <Icon name="arrow"/></button></div>
 </dialog>;
}
export default function HomePage(){
 const lang=useSyncExternalStore(subscribePreferences,currentLang,defaultLang);
 const buddy=useSyncExternalStore(subscribePreferences,currentBuddy,defaultBuddy);
 const dialog=useRef<HTMLDialogElement>(null), buddyButton=useRef<HTMLButtonElement>(null);
 const [mode,setMode]=useState(0);
 const [cheer,setCheer]=useState(false);
 useEffect(()=>{if(!cheer)return;const timeout=window.setTimeout(()=>setCheer(false),1650);return()=>window.clearTimeout(timeout)},[cheer]);
 const b=buddies.find(x=>x.id===buddy)||buddies[0],s=stations[mode],en=lang==="en",t=(th:string,eng:string)=>en?eng:th;
 useEffect(()=>{document.documentElement.lang=lang},[lang]);
 function language(){const l=en?"th":"en",u=new URL(location.href);if(u.searchParams.has("lang")){u.searchParams.set("lang",l);history.replaceState(history.state,"",u)}changePreference("mm-club-language",l);}
 const route=(url:string)=>url+"?lang="+lang;
 return <div className="mm-hub" style={{"--mode":s.theme} as React.CSSProperties}>
 <a className="mm-skip" href="#station-select">{t("ข้ามไปเลือกโหมด","Skip to modes")}</a>
 <header className="mm-head"><div className="mm-wrap">
  <Link href="/" prefetch={false} className="mm-brand" aria-label={t("หน้าแรก MoveMAI","MoveMAI home")}><i><Icon name="brand"/></i><span>Move<span>MAI</span></span></Link>
  <div className="mm-head-divider"/><span className="mm-head-id">KHON KAEN <b>/</b> CLUBHOUSE</span>
  <div className="mm-head-actions"><a href={route("/buddy-room")} className="mm-room"><Icon name="room"/><span>Buddy Room</span></a><button className="mm-language" type="button" onClick={language} aria-label={t("Switch to English","เปลี่ยนเป็นภาษาไทย")}><Icon name="globe"/>{en?"ไทย":"EN"}</button></div>
 </div></header>
 <main><section className="mm-field" aria-labelledby="park-title">
  <Image unoptimized data-mm-launch="" preload width={1536} height={656} src="/relay/art/sunbreak-park.svg" alt="" className="mm-world" />
  <div className="mm-scene-inner">
   <div className="mm-scene-label"><i/><span>KHON KAEN</span><b>/</b>{t("ล็อบบี้","GAME LOBBY")}</div>
   <div className="mm-title"><div className="mm-nameplate"><Icon name="sun"/> {t("ลานรวมพล","MEETING GROUNDS")}</div><h1 id="park-title">SUNBREAK<br/><strong>PARK</strong><i>.</i></h1><p>{t("วันนี้จะชวนคู่หูไปไหน?","Where will you take your buddy?")}</p></div>
   <div className="mm-scene-marker" aria-hidden="true"><span/> <small>THE FIELD CLUB</small><i/></div>
   <div className="mm-companion">
    <div className="mm-island"><i/><b/></div>
    <div className="mm-prop" key={s.id} aria-hidden="true"><Image unoptimized width={200} height={135} src={"/relay/art/"+s.id+".webp"} alt=""/></div>
    <button key={b.id} type="button" className={"mm-figure"+(cheer?" mm-cheer":"")} onClick={()=>setCheer(true)} aria-label={t("ทักทาย"+b.th,"Say hello to "+b.en)}><Portrait b={b} launch/></button>
    {cheer?<span className="mm-emote" role="status">{t("ไปกันเลย!","Let's go!")}</span>:null}
    <button type="button" className="mm-buddy-button" ref={buddyButton} onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog" aria-label={t("เปลี่ยนคู่หู ตอนนี้คือ "+b.th,"Switch buddy, currently "+b.en)}><i/><span>{en?b.en:b.th}</span><Icon name="change"/></button>
   </div>
  </div>
 </section>
 <section className="mm-console" id="station-select" aria-labelledby="mode-title"><div className="mm-console-inner">
 <div className="mm-nav-label"><span><i/>{t("เลือกโหมด","SELECT MODE")}</span><b>{String(mode+1).padStart(2,"0")} <i/> 04</b></div>
 <div className="mm-mode-keys" role="group" aria-label={t("เลือกโหมดเกม","Select a game mode")}>{stations.map((item,index)=><button key={item.id} type="button" aria-pressed={index===mode} onClick={()=>setMode(index)} style={{"--key-color":item.theme} as React.CSSProperties}><span className="mm-key-icon"><Icon name={item.id}/></span><b>{item.title}</b><small>{'0'+(index+1)}</small></button>)}</div>
 <div className="mm-ticket"><div className="mm-ticket-icon" aria-hidden="true"><Icon name={s.id}/></div><div className="mm-details" aria-live="polite" aria-atomic="true"><h2 id="mode-title">{s.title}</h2><p>{en?s.en:s.th}</p></div><a href={route(s.url)} className="mm-go">{en?s.goEn:s.goTh}<Icon name="arrow"/></a></div>
 </div></section>
 <noscript><nav className="mm-noscript" aria-label="Game modes">{stations.map(st=><a key={st.id} href={route(st.url)}>{st.title}</a>)}</nav></noscript>
 </main>
 <footer className="mm-foot"><span><i/> MOVE<b>MAI</b> <span> / </span> SUNBREAK PARK</span><div className="mm-foot-links"><Link href="/privacy">{t("ความเป็นส่วนตัว","Privacy")}</Link><a href="/relay/credits.txt">{t("เครดิตงานภาพ","Art credits")}</a></div></footer>
 <dialog ref={dialog} className="mm-book" onClose={()=>buddyButton.current?.focus()} onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}} aria-labelledby="mm-book-title"><header><div><small>MOVE<span>MAI</span> / COMPANIONS</small><h2 id="mm-book-title">{t("เลือกคู่หู","Pick a buddy")}</h2></div><button autoFocus type="button" aria-label={t("ปิด","Close")} onClick={()=>dialog.current?.close()}>×</button></header><p>{t("เลือกได้ทั้ง 10 ตัว เปลี่ยนเมื่อไหร่ก็ได้","All ten are yours to choose. Switch whenever you like.")}</p><div className="mm-roster">{buddies.map((pet,i)=><button type="button" key={pet.id} aria-pressed={b.id===pet.id} onClick={()=>{changePreference("mm-club-buddy",pet.id);dialog.current?.close()}}><span style={{backgroundColor:pet.color+"55"}}><small>{String(i+1).padStart(2,"0")}</small><Portrait b={pet}/></span><b>{en?pet.en:pet.th}</b><small>{pet.image?t("ภาพเรนเดอร์","Studio render"):t("ภาพวาด","Illustrated")}</small></button>)}</div></dialog>
 <LaunchGate lang={lang}/>
 </div>;
}
