import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("compiled game lobby has real SSR hooks and an actual CSS rule for each",()=>{
 const rendered=read(".next/server/app/index.html");
 const classNames=[...rendered.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(/\s+/));
 const links=rendered.match(/<link[^>]+rel="stylesheet"[^>]*>/g)||[];
 const css=links.map(s=>s.match(/href="([^"]+)"/)?.[1]).filter(Boolean).map(href=>read(".next/"+href.split("?")[0].replace(/^\/_next\//,""))).join("\n");
 const keys="mm-hub mm-head mm-wrap mm-brand mm-room mm-language mm-field mm-world mm-scene-inner mm-scene-label mm-companion mm-title mm-nameplate mm-island mm-figure mm-buddy-button mm-console mm-console-inner mm-nav-label mm-mode-keys mm-key-icon mm-ticket mm-ticket-icon mm-details mm-go mm-foot mm-book mm-roster mm-launch mm-splash-inner".split(" ");
 for(const c of keys){assert.ok(classNames.includes(c),c+" missing from SSR");assert.match(css,new RegExp("\\."+c+"(?![\\w-])"),c+" has no stylesheet rule")}
 assert.equal(classNames.filter(c=>c==="mm-key-icon").length,4);
 assert.equal((rendered.match(/data-mm-launch=/g)||[]).length,2);
 assert.match(rendered,/<title>MoveMAI · Sunbreak Park<\/title>/);
 assert.match(rendered,/prefers-reduced-motion|mm-splash-inner/);
 assert.match(css,/prefers-reduced-motion/);
});
