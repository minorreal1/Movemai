// Run with Playwright while serving public/ at http://127.0.0.1:18770.
// CHROMIUM_PATH may specify an installed browser. Uses disposable contexts.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-gpu']})
try{
for(const [width,height,practice] of [[320,568,false],[390,844,true],[667,320,false]]){
const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
const p=await ctx.newPage(),url='http://127.0.0.1:18770/?lang=th'
ctx.setDefaultTimeout(6000)
const failures=[]
p.on('pageerror',e=>failures.push(e.message))
await p.addInitScript(()=>{
 window.sensorRequests=0
 const reject=()=>{window.sensorRequests++;throw new Error('Unexpected sensor request')}
 if(navigator.mediaDevices) navigator.mediaDevices.getUserMedia=reject
 if(navigator.geolocation)navigator.geolocation.getCurrentPosition=navigator.geolocation.watchPosition=reject
})
await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:18770/')?r.continue():r.abort())
if(practice)await p.addInitScript(()=>localStorage.setItem('movemai-preview-save-choice-v42','practice'))
const snap=async id=>{if(!process.argv[2])return;await p.waitForTimeout(240);await p.screenshot({path:'../'+process.argv[2]+width+id+'.png'})}
await p.goto(url)
await p.waitForFunction(()=>document.getElementById('wallet')?.onclick)
await snap('home')
await p.tap('#launchNow')
await snap('intro')
assert.equal(await p.evaluate(()=>panel.scrollWidth<=panel.clientWidth),true)
const expected=practice?/\+8 M · \+10 XP/:/∞ · \+10 XP/
for(const label of ['#nowNote','#quickPay'])assert.match(await p.innerText(label),expected)
assert.equal(await p.evaluate(()=>window.sensorRequests),0)
assert.equal(await p.locator('.quickPals button').count(),8)
assert.ok(await p.evaluate(()=>document.querySelector('#skip').getBoundingClientRect().bottom<innerHeight))
if(width===320){
 await p.tap('#quickSave')
 await p.waitForSelector('#activityStats')
 assert.equal(await p.evaluate(()=>document.activeElement.id),'close')
 await p.keyboard.press('Escape');await p.waitForSelector('#panel:not([open])',{state:'attached'})
 await p.tap('#launchNow')
}
await p.tap(width===390?'[data-id="turtle"]':'#skip')
await p.waitForSelector('#room:not([hidden])')
await snap('game')
assert.match(await p.textContent('#hint'),expected)
assert.equal(await p.evaluate(()=>window.sensorRequests),0)
for(let i=0;i<8;i++)await p.tap('#actions button.primary[data-lane]')
await p.waitForSelector('#summary:not([hidden])')
assert.match(await p.innerText('#status'),expected)
assert.equal(await p.evaluate(()=>window.sensorRequests),0)
assert.deepEqual(failures,[])
await snap('end')
await p.goto(url)
await p.waitForFunction(()=>document.querySelector('#wallet')?.onclick)
assert.equal(await p.innerText('#coins'),practice?'108':'∞')
if(practice)assert.equal(await p.evaluate(()=>localStorage.getItem('mm-club-buddy')),'turtle')
console.log(width,'OK: quick start, no camera or GPS, 8 hits, correct credit after return')
await ctx.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
