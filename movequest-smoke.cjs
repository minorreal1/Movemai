// Ephemeral browser test. Only synthetic samples at public survey nodes, no device or location log.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url='http://127.0.0.1:'+Number(process.env.PORT),prefix=process.argv[2]
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']})
try{
for(const [width,height,lang] of [[320,568,'th'],[390,844,'th'],[667,320,'th'],[1280,800,'en']]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 ctx.setDefaultTimeout(5000)
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
 await p.addInitScript(()=>{
  localStorage.setItem('movemai-preview-save-choice-v42','practice')
  let time=Date.now();Date.now=()=>time
  window.tick=ms=>time+=ms
  Object.defineProperty(navigator,'geolocation',{value:{
   watchPosition(ok,err){window.receive=ok;window.rejectGPS=err;return 1},
   clearWatch(){window.receive=null}
  }})
 })
 const shot=async name=>{if(prefix)await p.screenshot({path:prefix+width+name+'.png'})}
 const tap=s=>p.tap('#'+s)
 const emit=(node,ms=3000,a=3)=>p.evaluate(async({node,ms,a})=>{
  const {sections}=await import('/relay/pilot.mjs')
  const [start,second]=sections[0].points
  const pt=node==='mid'?{lat:.4*start.lat+.6*second.lat,lon:.4*start.lon+.6*second.lon}:node==='end'?sections[0].stop:node==='outside'?{lon:1,lat:1}:start
  window.receive({timestamp:window.tick(ms),coords:{latitude:pt.lat,longitude:pt.lon,accuracy:a,speed:0}})
 },{node,ms,a})
 const dwell=async n=>{await emit(n,90000);await emit(n);await emit(n)}
 const open=async()=>{await tap('gpsStart');await tap('agree')}
 await p.goto(url+'/?lang='+lang)
 await p.tap('a.pickMode[href*="field.html"]')
 await p.waitForSelector('#gpsStart')
 await p.evaluate(()=>document.fonts.ready)
 const ledger=()=>p.evaluate(async()=>{const {wallet}=await import('/relay/practice.mjs');const w=wallet();return w&&[w.raw,w.balance,w.state.buddy]})
 const before=await ledger()
 assert.ok(before)
 const hint=()=>p.textContent('#stepHint')
 const action=async (id,enabled=true)=>{
  const rect=await p.locator('#'+id).evaluate(e=>{
   const r=e.getBoundingClientRect()
   return [r.top,r.bottom,r.height,e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),!e.disabled]
  })
  assert.ok(rect[0]>=0&&rect[1]<=height+.5&&rect[2]>=44&&rect[3]&&rect[4]===enabled, [width,id,rect,await hint()].join(' '))
 }
 await open()
 await emit('outside')
 assert.match(await hint(),/นอกเขต|Outside/)
 await emit('first',3000,32)
 assert.match(await hint(),/±32/)
 await dwell('first')
 assert.match(await hint(),/อ้างอิง|Reference/)
 await action('checkPath')
 assert.ok(await p.isHidden('#another'))
 await shot('reference')
 await tap('checkPath')
 for(const n of ['first','end']){
  await dwell(n);await tap('mark');await tap('agree')
 }
 await tap('paths button:nth-child(2)');await tap('agree')
 await emit('end',90000);await emit('end')
 assert.match(await hint(),/2\/3/)
 await action('arrive',false)
 await emit('end')
 await action('arrive')
 await shot('ready')
 await tap('arrive')
 await action('another')
 await shot('arrived')
 await emit('first',90000)
 await action('another',false)
 assert.match(await hint(),/ยังไม่มี|No other/)
 await emit('end',90000)
 await p.evaluate(()=>window.rejectGPS({code:3}))
 assert.match(await hint(),/ยืนยันแล้ว|Confirmed/)
 await action('gpsStart')
 await open();await emit('end')
 await action('another')
 await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
 assert.ok(await p.evaluate(()=>!window.receive))
 await action('gpsStart')
 await open();await emit('end')
 await action('another')
 await tap('another')
 await p.evaluate(()=>document.getElementById('another').click())
 assert.ok(await p.isHidden('#another'))
 assert.match(await p.textContent('#place'),/3 ·/)
 await emit('mid',90000);await dwell('first')
 await action('arrive')
 await tap('arrive')
 assert.match(await p.textContent('#count'),/2$/)
 assert.deepEqual(await ledger(),before)
 console.log(width,'reference, dwell, confirmation, no eligible draw, GPS timeout, resume, second stop, wallet OK')
 assert.deepEqual(errors,[])
 await ctx.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
