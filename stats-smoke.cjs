// Local Chromium smoke test from the lobby. Only disposable practice saves.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url='http://127.0.0.1:'+Number(process.env.PORT),prefix=process.argv[2]
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']})
try{
for(const [width,height] of [[320,568],[390,844],[768,1024]]){
 const ctx=await browser.newContext({timezoneId:'America/New_York',viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 ctx.setDefaultTimeout(6000)
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
 await p.clock.setFixedTime(new Date('2026-12-31T17:01:00Z'))
 await p.addInitScript(()=>{
  localStorage.setItem('movemai-preview-save-choice-v42','practice')
  const events=['2026-12-02','2026-12-03','2026-12-25','2026-12-26','2026-12-31','2027-01-01','2027-01-01','2027-01-01'].map((day,i)=>({id:(i===7?'camera':'touch')+'-fixture-'+i,type:'practice',day,buddy:'milo',round:{v:1,game:'orbit',score:800+50*i,seconds:30,hard:false}}))
  localStorage.setItem('movemai-buddy-room-v1',JSON.stringify({version:1,buddy:'milo',events}))
 })
 await p.goto(url+'/?lang='+(width===390?'th':'en'))
 await p.waitForSelector('#daily-count:not(:empty)',{state:'attached'})
 await p.waitForFunction(()=>document.querySelector('#daily-count').textContent!=='…')
 const badge=await p.innerText('#daily-count')
 const isDaily=await p.isVisible('#daily')
 console.log(width,isDaily,badge,await p.locator('#daily-count').boundingBox())
 const raw=()=>p.evaluate(()=>localStorage.getItem('movemai-buddy-room-v1'))
 const before=await raw()
 await p.tap(isDaily?'#daily':'#wallet')
 await p.waitForSelector('#statsSummary')
 const summary=await p.innerText('#statsSummary')
 console.log(summary)
 assert.ok(isDaily)
 assert.equal(badge,width===390?'วันนี้ 3':'Today 3')
 assert.match(summary,/3 \/ 6/)
 assert.match(await p.getAttribute('#daily','aria-label'),/3 (รอบ|rounds)/)
 assert.ok(await p.locator('#daily').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1))
 for(const [days,count,previous] of [[1,3,1],[7,5,1],[30,7,1]]){
  await p.tap('#activityStats button[value="'+days+'"]')
  const values=await p.locator('#activityStats [role=region] b').allTextContents()
  assert.deepEqual(values.slice(0,2),[String(count),String(previous)])
  assert.ok(values.includes('1150'))
  assert.ok(values.some(v=>v.startsWith('1100 / ')))
 }
 assert.equal(await raw(),before)
 await p.reload()
 await p.waitForFunction(()=>/3$/.test(document.querySelector('#daily-count').textContent))
 const key='movemai-buddy-room-v1'
 for(const [n,expected] of [[0,'0'],[1,'1'],[6,'6']]){
  await p.evaluate(({key,n})=>{
   const save=JSON.parse(localStorage.getItem(key))
   save.events=Array.from({length:n},(_,i)=>({id:'touch-round-'+i,type:'practice',day:'2027-01-01',buddy:'milo'}))
   localStorage.setItem(key,JSON.stringify(save))
   dispatchEvent(new StorageEvent('storage',{key}))
  },{key,n})
  assert.equal((await p.innerText('#daily-count')).split(' ').pop(),expected)
 }
 console.log(width,'counts 0,1,3,6, Thailand midnight, 7/30 days, best by input, reload OK')
 assert.deepEqual(errors,[])
 await ctx.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
