// Optional browser acceptance: local-only camera denial fixture; OSM tile success/failure fixtures.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),fs=require('node:fs');
const port=String(Number(process.env.MOVEMAI_QA_PORT)||43829),base='http://127.0.0.1:'+port,dest=process.env.MOVEMAI_QA_OUTPUT||'../move-integrated-proof',p=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',port],{stdio:['ignore','pipe','pipe'],env:{...process.env,NEXT_PUBLIC_ENABLE_SAFE_PILOT:'false',ENABLE_SAFE_PILOT:'false',MATCH_SUPERVISED_PILOT:'false'}});
fs.mkdirSync(dest,{recursive:true});const delay=n=>new Promise(r=>setTimeout(r,n));let br;let proof=[];
const ok=(label,data)=>{proof.push({label,data});console.log(label,JSON.stringify(data))};
const img=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/w8AAgMBAQABJzQAAAAASUVORK5CYII=','base64');
(async()=>{
 for(let i=0;i<200;i++){try{if((await fetch(base)).ok)break;}catch{}await delay(50)}
 br=await chromium.launch({headless:true,executablePath:process.env.MOVEMAI_CHROMIUM||undefined,args:['--no-sandbox']});
 const paths=['/','/move-quest','/prompt-move','/move-play','/move-match','/buddy-room'];
 const assertScreen=async(page,width,label)=>{let v=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,body:document.body.scrollWidth,title:document.title}));assert(v.scroll<=v.client+1,label+width+' '+JSON.stringify(v));assert(v.body<=v.client+1,label+width+' '+JSON.stringify(v));assert(/MoveMAI/.test(v.title)||label==='/buddy-room',label+v.title);return v;};
 for(const [width,height] of [[320,690],[390,844],[768,1024],[1280,800]]){
  const ctx=await br.newContext({viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[],requests=[],tileRequests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  // Tile fixture checks real request URLs and rendering, not external tile-provider availability.
  await page.route('https://tile.openstreetmap.org/**',async r=>{tileRequests.push(r.request().url());await r.fulfill({status:200,contentType:'image/png',body:img})});
  await page.addInitScript(()=>{window._gpsCalls=0;window._camCalls=[];Object.defineProperty(navigator.geolocation,'watchPosition',{value:()=>{window._gpsCalls++;return 7}});Object.defineProperty(navigator.geolocation,'clearWatch',{value:()=>{}});Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async c=>{window._camCalls.push(c);throw new DOMException('fixture denies camera','NotAllowedError')}})});
  for(let route of paths){
    const response=await page.goto(base+route+'?lang=en',{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);await page.evaluate(()=>document.fonts.ready);
    const h=response.headers()['permissions-policy'];assert.equal(h,route==='/move-quest'?'camera=(), microphone=(), geolocation=(self)':route==='/move-play'?'camera=(self), microphone=(), geolocation=()':'camera=(), microphone=(), geolocation=()',route+' header '+h);
    switch(route){
    case '/':
      await page.locator('.mm-mode-keys button').last().click();assert.equal(await page.locator('.mm-go').getAttribute('href'),'/move-match?lang=en');assert.equal(await page.locator('.mm-room').getAttribute('href'),'/buddy-room?lang=en');break;
    case '/move-quest':
      await page.waitForFunction(()=>document.querySelector('#tiles img')&&document.documentElement.lang==='en');assert.equal(await page.evaluate(()=>window._gpsCalls),0);assert(await page.locator('#credit').isVisible());break;
    case '/prompt-move':
      await page.locator('#sports button').last().waitFor();assert.equal(await page.locator('#sports button').count(),10);await page.locator('#sports button').first().click(); await page.locator('#arena').waitFor();assert.equal(await page.locator('#steps button').count(),8);await page.locator('#start').click();await delay(1200);await page.locator('#start').click();const clock=await page.locator('#time').innerText();await delay(350);assert.equal(await page.locator('#time').innerText(),clock);await page.locator('#restart').click();assert.equal(await page.locator('#time').innerText(),'03:00');break;
    case '/move-play':
      await page.locator('#games button').last().waitFor();assert(await page.evaluate(()=>document.querySelector('#tag').getBoundingClientRect().bottom+2<=document.querySelector('.hero').getBoundingClientRect().bottom),'Move Play hero tagline clipped');assert.equal(await page.locator('#games button').count(),2);assert.equal(await page.locator('html').getAttribute('lang'),'en');assert(await page.locator('#start').isDisabled());await page.locator('#consent').check();assert(await page.locator('#start').isEnabled());await page.locator('[data-id=courier]').click();assert(await page.locator('#start').isDisabled());assert(await page.locator('#blinkLabel').isVisible());assert.equal(await page.evaluate(()=>window._camCalls.length),0);break;
    case '/move-match':
      await page.locator('#list .entry').first().waitFor();assert.equal(await page.evaluate(()=>window._gpsCalls),0);await page.locator('[data-id="kk-paostadium"]').click();await page.locator('#venue-photo img').waitFor();await page.waitForFunction(()=>document.querySelector('#venue-photo img').naturalWidth>0);assert.match(await page.locator('#venue-photo-credit').innerText(),/Pudt/);break;
    case '/buddy-room':
      await page.waitForFunction(()=>document.getElementById('balance').textContent==='100');await page.locator('#buddyBtn').click();assert.equal(await page.locator('#roster button').count(),10);await page.locator('[data-buddy=british]').click();await page.locator('#upgrade').click();await page.locator('#confirmBtn').click();assert.equal(await page.locator('#balance').innerText(),'40');await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.getElementById('balance').textContent==='40');assert.match(await page.locator('#roomLvl').innerText(),/02/);break;
    }
    await page.waitForTimeout(120);
    await page.screenshot({path:dest+'/'+(route==='/'?'home':route.slice(1))+'-'+width+'.png',fullPage:true});
    assert.equal(await page.evaluate(()=>window._camCalls.length),0);assert.equal(await page.evaluate(()=>window._gpsCalls),0);
    ok('screen '+route+' '+width,await assertScreen(page,width,route));
  }
  assert(!errors.length,JSON.stringify(errors));assert(tileRequests.every(url=>/^https:\/\/tile.openstreetmap.org\/16\/\d+\/\d+\.png$/.test(url)));
  const match=await page.request.get(base+'/api/match/parties');assert.equal(match.status(),403);assert.match(await match.text(),/pilot_closed/);
  await ctx.close();
 }
 // Actual pinned hand and face initialize before a simulated denied browser camera request. No webcam is accessed.
 const ctx=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await ctx.newPage(),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.addInitScript(()=>{window._camCalls=[];Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async c=>{window._camCalls.push(c);throw new DOMException('fixture denies camera','NotAllowedError')}})});
 await page.goto(base+'/move-play?lang=en');for(const id of ['orchard','courier']){await page.locator('[data-id='+id+']').click(); if(id==='courier')await page.locator('#blink').check();await page.locator('#consent').check();await page.locator('#start').click();
 await page.waitForFunction(()=>/permission was denied/.test(document.getElementById('status').textContent),{},{timeout:45000});
 assert.equal(await page.locator('#sensor').innerText(),'CAMERA OFF');assert.equal(await page.locator('#score').innerText(),'—');assert(await page.locator('#start').isDisabled());assert(await page.evaluate(()=>document.querySelector('#video').srcObject===null));await page.screenshot({path:dest+'/denied-'+id+'.png',fullPage:true});ok('actual model initialized then denied',id);}
 const camera=await page.evaluate(()=>window._camCalls);assert.equal(camera.length,2);assert(camera.every(c=>c.audio===false && c.video));
 assert(requests.every(s=>s.startsWith(base)));assert(requests.some(s=>s.includes('hand_landmarker.task'))&&requests.some(s=>s.includes('face_landmarker.task')));
 assert(!errors.length,JSON.stringify(errors));await page.locator('#practice').click();await page.waitForLoadState('domcontentloaded');assert.match(page.url(),/practice\.html/);
 // Confirm all route aliases return correct permission scopes, not just rewrites.
 for(const [url,ge,ca] of [['/relay/quest.html',true,false],['/play',true,false],['/relay/arcade/index.html',false,true],['/relay/arcade/practice.html',false,false],['/relay/buddy-room/index.html',false,false],['/privacy',false,false]]){
 let r=await page.request.get(base+url);assert.equal(r.status(),200);let policy=r.headers()['permissions-policy'];assert.equal(policy, 'camera='+ (ca?'(self)':'()')+', microphone=(), geolocation='+ (ge?'(self)':'()'));ok('header '+url,policy);}
 await ctx.close();
 // Real navigation and shared buddy preference after room ledger exists, even under a dark OS preference.
 const cross=await br.newContext({viewport:{width:390,height:844},colorScheme:'dark',reducedMotion:'reduce',serviceWorkers:'block'}),cp=await cross.newPage();
 await cp.goto(base+'/?lang=en');await cp.locator('.mm-room').click();await cp.locator('#upgrade').click();await cp.locator('#confirmBtn').click();assert.equal(await cp.locator('#balance').innerText(),'40');await cp.locator('.back').click();
 await cp.locator('.mm-buddy-button').click();await cp.locator('.mm-roster button').nth(1).click();await cp.locator('.mm-room').click();await cp.waitForFunction(()=>document.getElementById('petArt').querySelector('img')?.src.endsWith('british.webp'));assert.equal(await cp.locator('#balance').innerText(),'40');
 await cp.locator('#practiceBtn').click();await cp.waitForTimeout(1200);await cp.locator('#practiceBtn').click();const tm=await cp.locator('#practiceTimer').innerText();await cp.waitForTimeout(450);assert.equal(await cp.locator('#practiceTimer').innerText(),tm);await cp.locator('#practiceBtn').click();await cp.waitForTimeout(13000);await cp.locator('#practiceBtn').click();assert.equal(await cp.locator('#balance').innerText(),'60');await cp.reload();await cp.waitForFunction(()=>document.getElementById('balance').textContent==='60');assert.equal(await cp.locator('#history .ledgerRow').count(),2);
 await cp.locator('.back').click();await cp.locator('.mm-mode-keys button').nth(2).click();await cp.locator('.mm-go').click();assert.match(cp.url(),/move-play/);await cp.locator('#lang').click();await cp.locator('.brand').click();assert.equal(await cp.locator('html').getAttribute('lang'),'th');
 ok('cross-route saved buddy/ledger, demo timer and language dark-system',true);await cross.close();
 // Deliberately fail OSM requests. The error panel must be visible and practice still works.
 const fallback=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),fp=await fallback.newPage();await fp.route('https://tile.openstreetmap.org/**',r=>r.abort());await fp.goto(base+'/move-quest?lang=en');await fp.locator('#camp-cover').waitFor();assert(await fp.locator('#practice-link').isVisible());await fp.locator('#practice-link').click();await fp.waitForFunction(()=>!document.querySelector('#diagram').hidden);await fp.screenshot({path:dest+'/quest-provider-offline-390.png'});ok('quest OSM failure leaves practice',true);await fallback.close();
 fs.writeFileSync(dest+'/integrated-results.json' ,JSON.stringify(proof,null,2));console.log('PASS '+proof.length);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(br)await br.close();p.kill()});
