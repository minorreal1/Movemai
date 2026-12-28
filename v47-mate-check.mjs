import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'

// Actual MoveMate UI handlers with local storage and a browser lacking WebGL.
const events={},saved=new Map(),nodes=new Map(),noop=()=>{}
function element(){
 return {dataset:{},style:{setProperty:noop},classList:{toggle:noop,remove:noop,add:noop},
  setAttribute:noop,addEventListener:noop,removeEventListener:noop,replaceChildren:noop,append:noop,remove:noop,
  getContext:()=>null,querySelectorAll:q=>q==='stop'?[element(),element()]:[],
  set innerHTML(html){this.html=html;this.img=html.startsWith('<img ')?{}:null},
  get innerHTML(){return this.html},
  querySelector(q){return q==='img'?this.img:null},contains(x){return x===this.img}}
}
function node(id){
 if(!nodes.has(id))nodes.set(id,element())
 return nodes.get(id)
}
globalThis.window=globalThis
Object.assign(globalThis,{addEventListener:(k,f)=>events[k]=f,requestAnimationFrame:noop,cancelAnimationFrame:noop,matchMedia:()=>({matches:false,addEventListener:noop}),
 location:{search:'?lang=en'},document:{documentElement:element(),getElementById:node,
 querySelector:node,addEventListener:noop,createElement:element},
 localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}})
await import('./public/relay/buddy-room/room.mjs')
const {KEY,STYLE,PREF}=await import('./public/relay/buddy-room/save-slot.mjs')
test('No WebGL: first pet reacts, paired care is counted once and a failed photo falls back to local art',async t=>{
 t.mock.method(globalThis,'setTimeout',noop)
 for(let n=0;n<50&&!node('petArt').img;n++)await sleep(10)
 assert.match(node('petArt').innerHTML,/milo\.webp/)
 const {img}=node('petArt')
 assert.equal(node('turns').hidden,true)
 const wallet=saved.get(KEY)
 node('petbox').onclick()
 assert.equal(node('petbox').dataset.response,'greet')
 assert.match(node('toast').textContent,/explore/)
 assert.equal(saved.get(STYLE+'milo'),undefined)
 node('feed').onclick()
 assert.equal(node('petbox').dataset.response,'feed')
 assert.equal(node('petArt').img,img)
 assert.match(node('toast').textContent,/Next Brush coat/)
 node('bath').onclick()
 assert.equal(node('petbox').dataset.response,'bath')
 assert.match(node('toast').textContent,/Growth \+1/)
 node('bath').onclick()
 assert.equal(JSON.parse(saved.get(STYLE+'milo')).days,1)
 img.onerror()
 assert.match(node('petArt').innerHTML,/companionRig/)
 assert.equal(saved.get(KEY),wallet)
})
test('Custom look survives care for all five species and failed saves never trigger a response',async t=>{
 t.mock.method(globalThis,'setTimeout',noop)
 for(const id of ['milo','british','hamster','lop','cockatiel']){
  saved.set(PREF,id)
  saved.set(STYLE+id,JSON.stringify({version:1,coat:2,gaze:1}))
  events.pageshow()
  await sleep(0)
  assert.match(node('petArt').innerHTML,/#73d8ba/)
  assert.equal(node('petbox').dataset.buddy,id)
  assert.equal(node('petbox').dataset.response,undefined)
  const write=localStorage.setItem
  localStorage.setItem=()=>{throw Error('Storage full')}
  node('play').onclick()
  assert.equal(node('petbox').dataset.response,undefined)
  assert.match(node('toast').textContent,/Could not save/)
  localStorage.setItem=write
  node('play').onclick()
  assert.equal(node('petbox').dataset.response,'play')
  node('rest').onclick()
  assert.equal(node('petbox').dataset.response,'rest')
  const profile=JSON.parse(saved.get(STYLE+id))
  assert.deepEqual([profile.coat,profile.gaze,profile.playDays],[2,1,1])
 }
})
