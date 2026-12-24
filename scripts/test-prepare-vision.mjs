import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,copyFileSync,rmSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=['vision_bundle.mjs','LICENSE','NOTICE','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm','wasm/vision_wasm_module_internal.js','wasm/vision_wasm_module_internal.wasm'];
const rel='public/relay/arcade/vendor';
const sha256=x=>createHash('sha256').update(x).digest('hex');
test('build-materialized SDK is byte-identical to lock-pinned package and audited manifest',()=>{
 const m=JSON.parse(readFileSync(join(root,rel,'manifest.json'),'utf8'));
 for(const f of files){
  const output=readFileSync(join(root,rel,f));
  const source=readFileSync(join(root,'node_modules/@mediapipe/tasks-vision',f));
  assert(source.equals(output),f);assert.equal(output.length,m.files[f].bytes);assert.equal(sha256(output),m.files[f].sha256);
 }
});
test('prepare refuses corrupt/mismatched SDK before copying any asset',()=>{
 const dir=mkdtempSync(join(tmpdir(),'mm-prepare-test-'));
 const write=(f,v)=>{mkdirSync(dirname(join(dir,f)),{recursive:true});writeFileSync(join(dir,f),typeof v==='string'?v:JSON.stringify(v))};
 try{
  mkdirSync(join(dir,'scripts'));copyFileSync(join(root,'scripts/prepare-vision-assets.mjs'),join(dir,'scripts/prepare-vision-assets.mjs'));
  const pkg='node_modules/@mediapipe/tasks-vision',pin='https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-1.5.0.tgz',sri='xO/MMBsBGxJAdFMWOh4B95tPC4sP1p7qIYL3M3Is69r/h7/Vc0dfYAj4+MQRXQDG8TwwPzflgldiH/2FGrX6EQ==';
  write('package.json',{dependencies:{'@mediapipe/tasks-vision':'1.5.0'}});write('package-lock.json',{packages:{[pkg]:{version:'1.5.0',resolved:pin,integrity:'sha512-'+sri}}});write(pkg+'/package.json',{version:'1.5.0'});
  const m={sdk:'@mediapipe/tasks-vision@1.5.0',sdk_url:pin,sdk_sha512:sri,files:{}};
  for(const f of files){write(pkg+'/'+f,'expected bytes');m.files[f]={bytes:14,sha256:sha256('expected bytes')}}
  const model={bytes:5,sha256:sha256('model')};m.files['hand_landmarker.task']=model;write(rel+'/hand_landmarker.task','model');write(rel+'/face_landmarker.task','model');write(rel+'/manifest.json',m);write(rel+'/face-manifest.json',model);
  write(pkg+'/wasm/vision_wasm_internal.wasm','altered bytes!');
  const r=spawnSync(process.execPath,[join(dir,'scripts/prepare-vision-assets.mjs')],{encoding:'utf8'});
  assert.notEqual(r.status,0);assert.match(r.stderr,/Asset integrity mismatch/);assert(!existsSync(join(dir,rel,'vision_bundle.mjs')));
 }finally{rmSync(dir,{recursive:true,force:true})}
});
