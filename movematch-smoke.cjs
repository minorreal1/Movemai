// Use Playwright with public/ on an isolated loopback server. Ephemeral local plans only.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url='http://127.0.0.1:'+Number(process.env.PORT),prefix=process.argv[2]
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']})
try{
for(const [width,height,lang] of [[320,568,'th'],[390,844,'th'],[667,320,'th'],[1280,800,'en']]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const p=await ctx.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 ctx.setDefaultTimeout(6000)
 await ctx.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())

 await p.addInitScript(()=>localStorage.setItem('movemai-preview-save-choice-v42','practice'))
 const shot=async name=>{if(prefix)await p.screenshot({path:prefix+width+name+'.png'})}
 await p.goto(url+'/?lang='+lang)
 const tap=s=>p.tap(s)
 await tap('a.pickMode[href*="match.html"]')
 await p.waitForSelector('#pins .pin')
 await p.evaluate(()=>document.fonts.ready)
 await shot('map')
 const dock='#party-dock button',close=async()=>{await p.keyboard.press('Escape');await p.waitForSelector('#dlg',{state:'hidden'})}
 assert.equal(await p.locator(dock).count(),3)
 const blocked=await p.locator(dock).evaluateAll(bs=>bs.filter(b=>{
  const r=b.getBoundingClientRect()
  return r.width<44||r.height<44||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
 }).map(b=>b.textContent))
 assert.deepEqual(blocked,[])
 for(const key of ['enter-code','new-party','mine']){
  await tap(dock+'[data-session="'+key+'"]')
  await p.waitForSelector('#dlg[open] #dialog-title')
  if(key==='enter-code')await p.waitForSelector('#inv')
  await close()
 }
 await tap('#sheet-toggle')
 assert.equal(await p.locator('#list .entry').count(),39)
 await tap('#sheet-toggle')
 const chip=k=>tap('#chips [data-sport="'+k+'"]')
 for(const [term,id,sport] of [['สวนเกษตร','kku-agri-loop','cycling'],['มอดินแดง','kku-sithan-football','football'],['สนาม2','kku-football-2','football'],['หญ้าเทียม','kku-artificial-football','football'],['เปตอง บึงแก่นนคร','kaennakhon-petanque','petanque'],['ชนเห็นชอบ','kku-pool','swimming']]){
  await p.fill('#search','')
  await chip(sport)
  await p.fill('#search',term)
  await p.waitForSelector('#list [data-id="'+id+'"]')
  assert.equal(await p.locator('#list .entry').count(),1)
  await p.waitForSelector('#pins button[data-sport="'+sport+'"] svg')
  assert.equal(await p.locator('#pins .pin b').count(),0)
  await p.press('#search','Enter')
  await p.waitForSelector('#view-venue')
  if(id==='kku-agri-loop')await shot('track')
  await tap('#view-venue')
  await tap('#more')
  const sources=await p.innerText('.sources')
  assert.match(sources,/2026-12-30/)
  assert.ok(await p.locator('.sources a').evaluateAll(list=>list.length>0&&list.every(el=>el.getBoundingClientRect().height>=44&&el.protocol==='https:')))
  if(id==='kku-pool'){
   assert.match(sources,/#12225/);assert.match(sources,/#22778/)
   await p.locator('.sources').scrollIntoViewIfNeeded()
   await shot('sources')
   await tap('#party')
   assert.match(await p.innerText('#draft-form,#dlg-content'),/22778/)
   await close()
  }
  await tap('#close-sheet')
  await tap('#sheet-toggle')
 }
 await p.fill('#search','')
 await chip('football')
 await p.fill('#search','สนาม2')
 await p.press('#search','Enter')
 await tap('#visit')
 await p.waitForSelector('#draft-form')
 assert.equal(await p.inputValue('#draftSport'),'football')
 await tap('#draft-form [value="create-party"]')
 await p.waitForFunction(()=>localStorage.getItem('mm-match-schedule-v3')?.includes('kku-football-2'))
 await p.reload()
 await p.waitForSelector('#pins .pin')
 await tap(dock+'[data-session="mine"]')
 assert.match(await p.innerText('#dlg-content'),/สนามฟุตบอล 2|Football Field 2/)
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 console.log(width,'6 searches + pins, sources, pool warning, 3 party actions, persisted plan')

 assert.deepEqual(errors,[])
 await ctx.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
