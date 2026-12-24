import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
test("compiled home has actual SSR classes and matching served CSS",()=>{
 const source=fs.readFileSync(path.join(root,"src/app/page.tsx"),"utf8");
 const rendered=fs.readFileSync(path.join(root,".next/server/app/index.html"),"utf8");
 const keys=[...new Set([...source.matchAll(/styles\.([a-zA-Z][a-zA-Z0-9]*)/g)].map(m=>m[1]))];
 assert.ok(keys.length>=25);
 const classNames=[...rendered.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/));
 const checks=rendered.match(/<link[^>]+rel="stylesheet"[^>]*>/g)||[];
 const files=checks.map(s=>s.match(/href="([^"]+)"/)?.[1]).filter(Boolean).map(href=>href.split("?")[0].replace(/^\/_next\//,""));
 const css=files.map(p=>fs.readFileSync(path.join(root,".next",p),"utf8")).join("\n");
 assert.ok(css.includes("mm-relay-club"));
 for(const key of keys){
   const c="mm-relay-"+key;
   assert.ok(classNames.includes(c),c+" missing from SSR");
   assert.match(css,new RegExp("\\."+c+"(?![\\w-])"),c+" has no stylesheet rule");
 }
 assert.equal(classNames.filter(c=>c==="mm-relay-station").length,4);
});
