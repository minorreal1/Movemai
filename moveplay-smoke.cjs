// Use Playwright with public/ on an isolated loopback server. No real camera or profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url='http://127.0.0.1:'+Number(process.env.PORT),prefix=process.argv[2]
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']})
try{
for(const [width,height,lang] of [[320,568,'th'],[390,844,'th'],[667,320,'th'],[1280,800,'en'],[320,568,'en'],[667,320,'en']]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 ctx.setDefaultTimeout(6000)
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
 await p.addInitScript(()=>{
  localStorage.setItem('movemai-preview-save-choice-v42','practice')
  window.Worker=class {postMessage({type}){if(type==='init')queueMicrotask(()=>this.onmessage({data:{type:'ready'}}))} terminate(){}}
  window.OffscreenCanvas=class {getContext(){return {getExtension:()=>null}}}
  window.requests=0
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){window.requests++;return Promise.reject(new DOMException('denied','NotAllowedError'))}}})
 })
 const shot=async name=>{if(prefix)await p.screenshot({path:prefix+width+name+'.png'})}
 await p.goto(url+'/?lang='+lang)
 await p.waitForSelector('a.pickMode[href*="field-motion"]')
 await p.tap('a.pickMode[href*="field-motion"]')
 await p.waitForSelector('#games .tile')
 const tap=selector=>p.tap(selector)
 const next=()=>tap('#actions button.primary[data-lane]')
 const cue=()=>p.innerText('#status')

 const playing=state=>p.waitForSelector('html[data-playing="'+state+'"]')
 const hud=()=>p.evaluate(()=>['score','target','strip'].map(id=>document.getElementById(id).textContent))
 const credit=()=>p.evaluate(async()=>{
  const {wallet}=await import('/relay/practice.mjs')
  const w=wallet()
  return [w.count,Number(w.balance),new Set(w.state.events.map(e=>e.id)).size]
 })
 async function visible(selector) {
  const missed=await p.locator(selector).evaluateAll(list=>list.filter(el=>{
   const r=el.getBoundingClientRect()
   return r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
    (el.tagName==='BUTTON'&&(r.height<44||r.width<44))||el.scrollWidth>el.clientWidth+1
  }).map(el=>[el.textContent,el.getBoundingClientRect().toJSON()]))
  assert.deepEqual(missed,[],width+'px '+selector+' clipped '+JSON.stringify(missed))
 }
 let balance=100
 const enter=game=>tap('#games button:nth-child('+game+')')
 const pause='#actions button:nth-last-child(2)'
 const primary='#actions button.primary'
 const start='#actions button:nth-child(2)'
 const keys='#actions button'
 const view='.hud,#strip,#status,'+keys
 const rates=[[12,22],[10,18],[12,22],[8,16],[10,20],[10,20]]
 assert.equal(await p.locator('#games button').count(),6)
 if(lang==='en'&&width<800){
  // A blank, disposable canvas stream checks cleanup only. No actual device or detector.
  await tap('#games button:first-child')
  await tap('#actions button.primary')
  await p.waitForSelector('#panel[data-failure]')
  await visible('#status,'+keys)
  await p.evaluate(()=>{
   navigator.mediaDevices.getUserMedia=async ({audio})=>{
    if(audio) throw Error('audio must be off')
    const c=document.createElement('canvas')
    const g=c.getContext('2d')
    c.width=320;c.height=240
    window.synthetic=c.captureStream(15)
    setTimeout(()=>g.fillRect(0,0,320,240),50)
    return window.synthetic
   }
  })
  await tap('#actions button.primary')
  await p.waitForSelector('html[data-playing=camera] #actions button:nth-child(3)')
  await shot('cameraEN')
  await visible('#status,'+keys)
  await tap('#actions button:first-child')
  assert.equal(await p.evaluate(()=>window.synthetic.getVideoTracks()[0].readyState),'ended')
  await tap('#actions button.primary')
  await p.waitForSelector('html[data-playing=camera] #actions button:nth-child(3)')
  await tap('#back')
  assert.equal(await p.evaluate(()=>window.synthetic.getVideoTracks()[0].readyState),'ended')
  await tap('#playlist button:first-of-type')
  for(let k=1;k<=3;k++){
   await tap('#actions button:nth-child(2)')
   for(let i=0;i<8;i++)await next()
   await p.waitForSelector('html[data-playing=result] #setNote')
   await visible('#status,'+keys)
   if(k<3)await tap('#actions button.primary')
  }
  await shot('setEN')
  assert.deepEqual(await credit(),[3,128,3])
  assert.deepEqual(errors,[])
  console.log(width,lang,'camera retry, stop, 3-game set, last controls visible')
  await ctx.close()
  continue
 }
 for(let game=1;game<=6;game++){
  const [touch,camera]=rates[game-1]
  const paired=[1,3,5].includes(game)
  await enter(game)
  await p.waitForSelector('#difficulty')
  await p.evaluate(()=>document.fonts.ready)
  await visible('#difficulty button,#strip,'+keys)
  if(game===1)await shot('setup')
  for(const hard of [true,false]){
   await tap('#difficulty button:nth-child('+(hard?2:1)+')')
   const offers=await p.locator(keys).evaluateAll(list=>list.map(b=>b.dataset.rate))
   assert.deepEqual(offers,['+'+(camera+4*hard)+' M · +10 XP','+'+(touch+2*hard)+' M · +10 XP'])
  }
  assert.equal(await p.evaluate(()=>window.requests),game-1)
  await tap(primary)
  await p.waitForSelector('#panel[data-failure="camera"]')
  assert.equal(await p.evaluate(()=>window.requests),game)
  assert.match(await cue(),/denied|กล้องถูกบล็อก/)
  assert.ok(await p.locator(start).evaluate(el=>el===document.activeElement))
  await visible('#status,'+keys)
  if(game===1)await shot('denied')
  await tap(start)
  await playing('touch')
  await visible(view)
  if(game===1||game===2)await shot('touch'+game)
  if(paired)assert.match(await cue(),/1\/2/)
  await next()
  if(paired)assert.match(await cue(),/2\/2/)
  const paused=await hud()
  assert.equal(paused[0],paired?'00 / 08':'01 / 08')
  if(game===1){
   await p.focus(pause)
   await p.keyboard.press('Space')
  }else await tap(pause)
  await playing('paused')
  await visible('#status,'+keys)
  await p.keyboard.press('ArrowLeft')
  assert.deepEqual(await credit(),[game-1,balance,game-1])
  await tap(primary)
  await playing('touch')
  assert.deepEqual(await hud(),paused)
  // Hit the actual displayed targets. Stop after 8 singles or 8 two-step pairs.
  for(let i=1;i<(paired?16:8);i++)await next()
  await playing('result')
  await visible('#status,#actions button.primary')
  if(game===5)await shot('result')
  balance+=touch
  assert.deepEqual(await credit(),[game,balance,game])
  await tap(primary)
  await playing('touch')
  assert.equal((await hud())[0],'00 / 08')
  await next()
  await tap('#actions button:last-child')
  await p.waitForSelector('#difficulty')
  assert.deepEqual(await credit(),[game,balance,game])
  await tap('#back')
  await p.waitForSelector('#games .tile')
 }
 await p.reload()
 await p.waitForSelector('#games .tile')
 assert.deepEqual(await credit(),[6,162,6])
 await enter(1)
 assert.match(await p.getAttribute(primary,'data-rate'),/0 M/)
 console.log(width,height,lang,'6/6 rounds, denied camera, pause, replay, abort, 162 M after reload, daily limit')
 assert.deepEqual(errors,[])
 await ctx.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
