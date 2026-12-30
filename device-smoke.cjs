// Local preview smoke test. Requires Playwright and public/ served on 127.0.0.1:18770.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']})
try{
for(const [width,height,lang] of [[320,568,'th'],[390,844,'en'],[667,320,'th']]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const p=await ctx.newPage(),url='http://127.0.0.1:18770'
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 ctx.setDefaultTimeout(6000)
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
 await p.addInitScript(()=>{
  const fake=window.fake={calls:[],watches:0,released:0}
  Object.defineProperty(navigator,'geolocation',{configurable:true,value:{
   watchPosition(ok,bad){fake.calls.push('gps');fake.watches++;fake.ok=ok;fake.bad=bad;return 0},
   clearWatch(id){if(id===0)fake.watches--}
  }})
  Object.defineProperty(window,'DeviceOrientationEvent',{configurable:true,value:{requestPermission(){fake.calls.push('heading');return Promise.resolve(fake.deny?'denied':'granted')}}})
  // Local synthetic pixels exercise Chromium's real video element and MediaStream track.
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia(opts){
   fake.calls.push('camera')
   if(opts.audio!==false)throw Error('unexpected audio')
   if(fake.deny)return Promise.reject(new DOMException('blocked','NotAllowedError'))
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   const stream=canvas.captureStream(10)
   fake.track=stream.getVideoTracks()[0]
   setTimeout(()=>ctx.fillRect(2,2,12,12),80)
   if(fake.delay)return new Promise(resolve=>{fake.allow=()=>resolve(stream)})
   return Promise.resolve(stream)
  }}})
 })
 const shot=async name=>{if(process.argv[2])await p.screenshot({path:process.argv[2]+width+name+'.png',fullPage:true})}
 await p.goto(url+'/?lang='+lang)
 await p.waitForFunction(()=>document.getElementById('settings')?.onclick)
 await p.tap('#settings');await shot('settings');await p.tap('#deviceCheck')
 await p.waitForSelector('#gps[data-state=idle]')
 await p.evaluate(()=>document.fonts.ready)
 await shot('idle')
 assert.deepEqual(await p.evaluate(()=>window.fake.calls),[])
 assert.equal(await p.evaluate(()=>document.documentElement.lang),lang)
 assert.equal(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&[...document.querySelectorAll('button')].every(b=>b.offsetHeight>=44)),true)
 const baseline=await p.evaluate(()=>JSON.stringify(localStorage))
 const tap=k=>p.tap('#'+k+' button')
 const state=(k,s)=>p.waitForSelector('#'+k+'[data-state='+s+']')
 await tap('gps');await p.evaluate(()=>fake.bad({code:1}));await state('gps','denied')
 await p.evaluate(()=>fake.deny=true)
 await tap('heading');await state('heading','denied');await tap('camera');await state('camera','denied')
 await shot('denied')
 await tap('gps');await p.evaluate(()=>fake.ok({timestamp:Date.now()-9000,coords:{accuracy:2}}));await state('gps','oldFix')
 await tap('gps');await p.evaluate(()=>fake.ok({timestamp:Date.now(),coords:{accuracy:50}}));await state('gps','weak')
 await tap('gps');await p.evaluate(()=>fake.bad({code:3}));await state('gps','timeout')
 await tap('gps');await tap('heading');await state('heading','denied')
 assert.equal(await p.evaluate(()=>fake.watches),0)
 await p.evaluate(()=>fake.deny=false)
 await tap('gps');await p.evaluate(()=>fake.ok({timestamp:Date.now(),coords:{accuracy:6.5}}));await state('gps','fix')
 await tap('heading')
 await p.evaluate(()=>window.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'),{alpha:0,absolute:true,beta:0,gamma:0})))
 await state('heading','north')
 await tap('camera');await state('camera','frame')
 assert.equal(await p.evaluate(()=>fake.track.readyState),'ended')
 await shot('ok')
 await p.evaluate(()=>fake.delay=true)
 await tap('camera');await tap('camera');await p.evaluate(()=>fake.allow())
 await state('camera','stopped')
 assert.equal(await p.evaluate(()=>fake.track.readyState),'ended')
 await tap('gps')
 await p.evaluate(()=>dispatchEvent(new Event('pagehide')))
 assert.equal(await p.evaluate(()=>fake.watches),0)
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),baseline)
 assert.deepEqual(errors,[])
 if(width===320){
  await p.addInitScript(()=>{
   Object.defineProperty(navigator,'geolocation',{value:null})
   Object.defineProperty(window,'DeviceOrientationEvent',{value:null})
   Object.defineProperty(navigator,'mediaDevices',{value:null})
  })
  await p.reload()
  await state('gps','missing')
  assert.equal(await p.locator('button:disabled').count(),3)
  await shot('missing')
 }
 await p.tap('#home');await p.waitForSelector('#settings')
 console.log(width,lang,'passed')
 await ctx.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

