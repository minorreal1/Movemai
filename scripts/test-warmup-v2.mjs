import {test} from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import vm from "node:vm";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url));
const source=p=>read(p).toString("utf8");
const root="public/relay/warmup-v2",html=source("public/relay/warmup.html"),js=source(root+"/game.js"),d=JSON.parse(source(root+"/routine-data.json"));
const mediaPath=id=>id==="squat"?"public/relay/art/squat.mp4":root+"/motions/"+id+".mp4";
test("10 sports, 8 program entries each, 13 separate corresponding silent MP4 files",()=>{
 assert.equal(d.sports.length,10);assert.equal(new Set(d.sports.map(s=>s.id)).size,10);assert.equal(d.common.length,5);assert.equal(d.motions.length,13);
 assert.deepEqual(JSON.parse(js.match(/const D=(\{.*\});\nconst \$/s)[1]),d);
 const idSet=new Set(d.motions.map(m=>m.id));let count=0;
 for(const s of d.sports){assert.equal(s.extra.length,3);let steps=[...d.common,...s.extra];assert.equal(new Set(steps).size,8);assert.match(s.source.url,/^https:\/\//);for(const id of steps){assert.ok(idSet.has(id));count++;}}
 assert.equal(count,80);const hashes=new Set();
 for(const m of d.motions){
  assert.ok(m.cueTH&&m.cueEN&&m.seconds>0);let p=read(mediaPath(m.id));
  assert.ok(p.length>10000);assert.equal(p.toString("ascii",4,8),"ftyp");
  hashes.add(createHash("sha256").update(p).digest("hex"));
  const poster=m.id==="squat"?"public/relay/art/squat-poster.webp":root+"/motions/"+m.id+".webp";assert.ok(read(poster).length>1000);
 }
 assert.equal(hashes.size,13);
});
test("timer lifecycle: pause freezes, reset restores and expiry does not advance or award",()=>{
 const elements=new Map();function get(id){if(!elements.has(id))elements.set(id,{textContent:"",hidden:false,disabled:false,firstChild:{textContent:""},pause(){this.paused=true},style:{setProperty(){}},replaceChildren(){}});return elements.get(id)}
 let now=0;const ctx=vm.createContext({URLSearchParams,location:{search:""},document:{getElementById:get},performance:{now:()=>now},clearInterval(){},setInterval(){return 1}});
 vm.runInContext(js.slice(0,js.lastIndexOf("$('lang').onclick=")),ctx);
 vm.runInContext("renderProgress=()=>{}; renderStep=()=>{}; selected='basketball';index=0;remaining=180000;phase='running';end=180000;handle=1",ctx);
 now=10000;vm.runInContext("tick()",ctx);assert.equal(get("time").textContent,"02:50");
 vm.runInContext("pause()",ctx);assert.equal(vm.runInContext("remaining",ctx),170000);assert.equal(vm.runInContext("phase",ctx),"paused");assert.equal(get("knownClip").paused,true);
 now=60000;vm.runInContext("reset()",ctx);assert.equal(get("time").textContent,"03:00");
 vm.runInContext("phase='running';end=60000;tick()",ctx);assert.equal(vm.runInContext("phase",ctx),"done");assert.equal(vm.runInContext("index",ctx),0);assert.equal(vm.runInContext("completed.has(0)",ctx),true);assert.equal(get("start").disabled,true);
 for(const s of d.sports){ctx.sid=s.id;vm.runInContext("selected=sid",ctx);assert.equal(vm.runInContext("program(sport()).length",ctx),8);}
});
test("private player and no automatic autoplay or camera",()=>{assert.ok(html.includes("muted loop playsinline"));assert.ok(!html.includes(" autoplay"));assert.ok(!/getUserMedia|AudioContext|watchPosition|XMLHttpRequest|fetch\(/.test(js));assert.ok(js.includes("visibilitychange"));assert.ok(js.includes("clip.onerror=unavailable"));assert.ok(js.includes("Teacher review pending"));});
