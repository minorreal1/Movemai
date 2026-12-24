// Deterministically materialize the audited SDK from the package-lock dependency.
// All browser assets remain same-origin. There are no network calls here.
import {createHash} from 'node:crypto';
import {copyFileSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const target=join(root,'public/relay/arcade/vendor');
const pkg=join(root,'node_modules/@mediapipe/tasks-vision');
const manifest=JSON.parse(readFileSync(join(target,'manifest.json'),'utf8'));
const face=JSON.parse(readFileSync(join(target,'face-manifest.json'),'utf8'));
const locked=JSON.parse(readFileSync(join(root,'package-lock.json'),'utf8')).packages['node_modules/@mediapipe/tasks-vision'];
const declared=JSON.parse(readFileSync(join(root,'package.json'),'utf8')).dependencies['@mediapipe/tasks-vision'];
const sdkVersion=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8')).version;
const sdkFiles=['vision_bundle.mjs','LICENSE','NOTICE','wasm/vision_wasm_internal.js','wasm/vision_wasm_internal.wasm','wasm/vision_wasm_module_internal.js','wasm/vision_wasm_module_internal.wasm'];
if(declared!=='1.5.0'||sdkVersion!==declared||manifest.sdk!=='@mediapipe/tasks-vision@'+declared||locked?.version!==declared||locked?.resolved!==manifest.sdk_url||locked?.integrity!=='sha512-'+manifest.sdk_sha512)throw new Error('Unexpected MediaPipe dependency pin.');
function verify(path,expected){
 if(!expected||!Number.isSafeInteger(expected.bytes)||!/^([a-f0-9]{64})$/.test(expected.sha256)||!statSync(path).isFile())throw new Error('Invalid asset metadata: '+path);
 const bytes=readFileSync(path),sha256=createHash('sha256').update(bytes).digest('hex');
 if(bytes.length!==expected.bytes||sha256!==expected.sha256)throw new Error('Asset integrity mismatch: '+path);
}
for(const file of sdkFiles)verify(join(pkg,file),manifest.files[file]);
verify(join(target,'hand_landmarker.task'),manifest.files['hand_landmarker.task']);
verify(join(target,'face_landmarker.task'),face);
// Copy only after every source and both checked-in model files pass.
for(const file of sdkFiles){
 const out=join(target,file);
 mkdirSync(dirname(out),{recursive:true});
 copyFileSync(join(pkg,file),out);
 verify(out,manifest.files[file]);
}
console.log('Prepared and verified 7 pinned SDK files and 2 local model files.');
