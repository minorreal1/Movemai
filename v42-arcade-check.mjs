import {test} from 'node:test'
import assert from 'node:assert/strict'
// Browser-independent smoke test of the actual UI handlers with synthetic browser APIs.
// No detector inference, frame capture, or real permission request here.
const noop=()=>{}
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop})
function element(){
 return {children:[],style:{setProperty:noop},dataset:{},classList:{toggle:noop,contains:()=>false},
  append(...items){this.children.push(...items)},replaceChildren(...items){this.children=items},
  getContext:()=>ctx,addEventListener:noop,after:noop,before:noop,prepend:noop,setAttribute:noop,
  focus:noop,pause:noop,play:noop,requestVideoFrameCallback:()=>1,cancelVideoFrameCallback:noop}
}
const nodes=new Map(),storage=new Map(),events={}
function $(key){
 if(key==='#actions button')return $('#actions').children[0]
 if(key==='#actions button:last-child')return $('#actions').children.at(-1)
 if(!nodes.has(key))nodes.set(key,element())
 return nodes.get(key)
}
let requests=0,stops=0,terminated=0,deny=false
class Detector{
 postMessage({type}){if(type==='init')this.onmessage({data:{type:'ready'}})}
 terminate(){terminated++}
}
const track=Object.assign(new EventTarget(),{readyState:'live',stop(){stops++}})
Object.assign(globalThis,{
 location:{search:'?lang=en'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 document:{documentElement:element(),createElement:element,querySelector:$,
  querySelectorAll:()=>$('#actions').children.filter(b=>b.dataset.lane!==undefined),
  addEventListener:(key,f)=>events[key]=f},
 requestAnimationFrame:()=>1,cancelAnimationFrame:noop,addEventListener:noop,matchMedia:()=>({matches:true}),
 Worker:Detector,OffscreenCanvas:class{getContext(){return {getExtension:()=>null}}},
 createImageBitmap:noop,window:globalThis,scrollTo:noop
})
Object.defineProperty(globalThis,'navigator',{value:{mediaDevices:{async getUserMedia({audio}){
 requests++
 assert.equal(audio,false)
 if(deny)throw Object.assign(Error('denied'),{name:'NotAllowedError'})
 return {getTracks:()=>[track],getVideoTracks:()=>[track]}
}}},configurable:true})
await import('./public/island/field-motion/app.mjs')
const press=name=>$('#actions').children.find(b=>b.textContent===name).onclick()
test('UI: all 6 cards run to a separate practice result without accessing the camera or wallet',()=>{
 assert.equal($('#games').children.length,6)
 for(const card of $('#games').children){
  card.onclick()
  press('Touch practice')
  for(let i=0;i<16&&$('#summary').hidden;i++){
   if(i===3){
    const score=$('#score').textContent,next=$('#target').textContent
    press('Pause')
    assert.equal($('#label').textContent,'PAUSED')
    assert.equal(document.documentElement.dataset.playing,'paused')
    press('Resume')
    assert.equal($('#score').textContent,score)
    assert.equal($('#target').textContent,next)
   }
   press($('#target').textContent)
  }
  assert.equal($('#score').textContent,'08 / 08')
  assert.equal($('#summary').hidden,false)
  assert.match($('#summary b').textContent,/^\d+ PTS$/)
  assert.equal(document.documentElement.dataset.playing,'result')
  press('Replay touch')
  assert.equal($('#score').textContent,'00 / 08')
  press('End')
  assert.equal(document.documentElement.dataset.playing,undefined)
  assert.equal($('#summary').hidden,true)
  $('#back').onclick()
 }
 assert.equal(storage.size,6)
 for(const k of storage.keys())assert.match(k,/^mm\.localBest\.\w+\.practice\.false$/)
 assert.equal(requests,0)
})
test('UI: denied camera leaves practice available, hiding a live round stops camera and worker',async()=>{
 $('#games').children[0].onclick()
 deny=true
 await press('Enable camera')
 assert.match($('#status').textContent,/denied/)
 assert.ok($('#actions').children.some(b=>b.textContent==='Touch practice'))
 deny=false
 await press('Enable camera')
 assert.equal($('video').hidden,false)
 assert.equal(stops,0)
 document.hidden=true
 events.visibilitychange()
 assert.equal(stops,1)
 assert.equal(terminated,2)
 assert.equal($('video').hidden,true)
 assert.equal($('video').srcObject,null)
 assert.equal($('#label').textContent,'PAUSED')
 assert.equal(requests,2)
})
