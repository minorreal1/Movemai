import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {coatsFor,eyesFor} from './public/relay/buddy-room/coats.mjs'
import {STARTERS} from './public/relay/buddy-room/life.mjs'
import {portrait} from './public/relay/buddy-room/nursery.mjs'
import {BUDDIES,ITEMS,DECORS,THEMES} from './public/relay/buddy-room/engine.mjs'
import {icon} from './public/relay/buddy-room/pixels.mjs'
import {sunset} from './public/relay/buddy-room/sunset.mjs'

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
test('Pixel room starts without a WebGL, image or model request and paired care is counted once',async t=>{
 t.mock.method(globalThis,'setTimeout',noop)
 const art=node('petArt').innerHTML
 assert.match(art,/pixel-pet px-milo/)
 assert.doesNotMatch(art,/<img|<canvas|<image|undefined/)
 assert.equal(art,node('estateBuddy').innerHTML)
 assert.match(node('sunset').innerHTML,/px-glint/)
 const wallet=saved.get(KEY)
 node('petbox').onclick()
 assert.equal(node('petbox').dataset.response,'greet')
 assert.match(node('toast').textContent,/explore/)
 assert.equal(saved.get(STYLE+'milo'),undefined)
 node('feed').onclick()
 assert.equal(node('petbox').dataset.response,'feed')
 assert.equal(node('petArt').innerHTML,art)
 assert.match(node('toast').textContent,/Next Brush coat/)
 node('bath').onclick()
 assert.equal(node('petbox').dataset.response,'bath')
 assert.match(node('toast').textContent,/Growth \+1/)
 node('bath').onclick()
 assert.equal(JSON.parse(saved.get(STYLE+'milo')).days,1)
 node('estateView').onclick()
 assert.equal(node('estateBuddy').innerHTML,art)
 node('roomView').onclick()
 assert.equal(saved.get(KEY),wallet)
})
test('Custom look survives care for all eight species and failed saves never trigger a response',async t=>{
 t.mock.method(globalThis,'setTimeout',noop)
 for(const id of STARTERS){
  saved.set(PREF,id)
  saved.set(STYLE+id,JSON.stringify({version:1,coat:2,gaze:1}))
  events.pageshow()
  await sleep(0)
  assert.equal(node('petArt').innerHTML,portrait(id,{coat:2,gaze:1}))
  assert.doesNotMatch(node('petArt').innerHTML,/#73d8ba/)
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

test('All starter and legacy saves display distinct sprites with three layers, recoloring and all local items',()=>{
 const arts=BUDDIES.map(id=>portrait(id,{}))
 assert.equal(new Set(arts.map(svg=>svg.replace(/px-\w+ mood-/,'mood-'))).size,BUDDIES.length)
 for(const art of arts)assert.match(art,/px-sleep" display="none"/)
 const icons=[...ITEMS,...DECORS].map(item=>icon(item.id))
 assert.equal(new Set(icons).size,21)
 for(const art of icons){
  assert.match(art,/crispEdges/)
  assert.doesNotMatch(art,/undefined|NaN|<image|script/)
 }
 for(const id of BUDDIES)for(const {id:item,slot} of ITEMS){
  const items=[item,...ITEMS.filter(i=>['cap','bandana','round'].includes(i.id)&&i.slot!==slot).map(i=>i.id)]
  const art=portrait(id,{},items)
  for(const name of items)assert.ok(art.includes('wear-'+name))
  assert.doesNotMatch(art,/undefined|NaN/)
  assert.equal(new Set([0,1,2].map(variant=>portrait(id,{variant},items))).size,3)
 }
 assert.equal(new Set(THEMES.map(t=>sunset(t,1))).size,THEMES.length)
 assert.equal(new Set([1,2,3,4].map(level=>sunset(THEMES[0],level))).size,4)
})

test('Care and wardrobe refresh preserve keyboard focus by item, including a failed read',t=>{
 const previous=document.activeElement
 try{
  for(const [group,key,id] of [['careTracks','care','rest'],['wardrobe','item','bandana']]){
   const create=value=>({dataset:{[key]:value},focus(){document.activeElement=this},matches:()=>false})
   const replacement=create(id)
   const original=node(group).querySelectorAll
   t.mock.method(node(group),'querySelectorAll',q=>q==='button:not(:disabled)'?[create('other'),replacement]:original(q))
   document.activeElement=create(id)
   events.pageshow()
   assert.equal(document.activeElement,replacement)
   const read=t.mock.method(localStorage,'getItem',()=>{throw new Error('read blocked')})
   document.activeElement=create(id)
   events.pageshow()
   assert.equal(document.activeElement,replacement)
   read.mock.restore()
   const modal=element()
   document.activeElement=modal
   events.pageshow()
   assert.equal(document.activeElement,modal)
  }
 }finally{document.activeElement=previous}
})

test('Delayed close cannot cancel a newer purchase or charge it twice', t=>{
 const before=new Map(saved),dialog=node('confirm')
 try{
  saved.clear()
  t.mock.method(globalThis,'setTimeout',noop)
  dialog.showModal=()=>{dialog.open=true}
  dialog.close=()=>{dialog.open=false}
  const item={dataset:{item:'bandana'},matches:()=>false}
  t.mock.method(node('wardrobe'),'querySelectorAll',q=>q==='button'?[item]:[])
  events.pageshow()
  item.onclick()
  node('abort').onclick()
  item.onclick()
  assert.equal(dialog.open,true)
  dialog.onclose()
  node('confirmBtn').onclick()
  node('confirmBtn').onclick()
  assert.equal(JSON.parse(saved.get(KEY)).events.filter(e=>e.type==='buy'&&e.item==='bandana').length,1)
 }finally{
  saved.clear()
  for(const [k,v] of before)saved.set(k,v)
  delete dialog.showModal
  delete dialog.close
 }
})

test('Natural coats retain legacy numeric slots, alter markings and agree with eye swatches',()=>{
 const original=new Map(saved)
 try{
  for(const id of BUDDIES){
   const coats=coatsFor(id),eyes=eyesFor(id)
   assert.equal(coats.length,5)
   assert.equal(eyes.length,4)
   for(const entries of [coats,eyes])for(const lang of [0,1]){
    assert.equal(new Set(entries.map(entry=>entry.label[lang])).size,entries.length)
    for(const entry of entries)assert.doesNotMatch(entry.label[lang],/mint|lilac|peach|purple|ม่วง|พีช|มิ้นต์/i)
   }
   for(let coat=0;coat<5;coat++){
    const before=JSON.stringify({version:1,coat,iris:3,gaze:2,days:7,playDays:4,variant:1})
    saved.set(PREF,id)
    saved.set(STYLE+id,before)
    events.pageshow()
    assert.equal(saved.get(STYLE+id),before)
    const art=node('petArt').innerHTML
    assert.ok(art.includes(eyes[3].color))
    assert.doesNotMatch(art,/undefined|NaN|#ffae86|#73d8ba|#bca5fa|#7bc3f6/i)
   }
  }
  const paths=(id,coat)=>portrait(id,{coat}).replace(/#[a-f0-9]{6}/ig,'')
  assert.equal(new Set([0,2,3].map(i=>paths('british',i))).size,3)
  assert.notEqual(paths('cockatiel',0),paths('cockatiel',4))
  assert.notEqual(paths('hamster',0),paths('hamster',3))
  assert.notEqual(paths('turtle',0),paths('turtle',2))
 }finally{
  saved.clear()
  for(const [key,value] of original)saved.set(key,value)
  events.pageshow()
 }
})

test('Shop saves the debit, ownership and displayed item together, also on quota failure', t=>{
 const before=new Map(saved),dialog=node('confirm')
 try{
  t.mock.method(globalThis,'setTimeout',noop)
  dialog.showModal=()=>{dialog.open=true}
  dialog.close=()=>{dialog.open=false}
  const item={dataset:{},matches:()=>false}
  t.mock.method(node('wardrobe'),'querySelectorAll',q=>q==='button'?[item]:[])
  for(const id of ['bandana','lamp']){
   saved.clear()
   item.dataset.item=id
   events.pageshow()
   node(id==='lamp'?'decorTab':'outfitTab').onclick()
   const writes=[]
   let full=true
   const write=t.mock.method(localStorage,'setItem',(k,v)=>{
    if(k===KEY){
     const next=JSON.parse(v)
     writes.push(next)
     if(full&&(next.equipped===id||next.decor.includes(id)))throw new Error('storage full')
    }
    saved.set(k,v)
   })
   item.onclick()
   node('confirmBtn').onclick()
   assert.equal(saved.has(KEY),false,'no partial purchase on failed save')
   assert.equal(node('saveWarning').hidden,false)
   assert.equal(writes.length,1)
   full=false
   item.onclick()
   node('confirmBtn').onclick()
   assert.equal(writes.length,2)
   const wallet=JSON.parse(saved.get(KEY))
   assert.equal(wallet.events.length,1)
   assert.equal(wallet.events[0].item,id)
   assert.ok(id==='lamp'?wallet.decor.includes(id):wallet.equipped===id)
   events.pageshow()
   item.onclick()
   assert.equal(JSON.parse(saved.get(KEY)).events.length,1,'toggling an owned item is free')
   write.mock.restore()
  }
 }finally{
  saved.clear()
  for(const [k,v] of before)saved.set(k,v)
  node('outfitTab').onclick()
  events.pageshow()
 }
})
