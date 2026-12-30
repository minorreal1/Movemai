// A read-only counter, never a second balance or a way to earn a reward.
import {wallet} from './practice.mjs'
import {trial,KEY} from './buddy-room/save-slot.mjs'
const root=document.documentElement,chip=document.createElement('output')
chip.className='mm-balance'
chip.setAttribute('aria-live','polite')
const host=document.querySelector('header')||document.querySelector('nav')||document.querySelector('main')
function paint(){
 const w=wallet(),en=root.lang==='en'
 const label=w?(trial?(en?'Test save':'เซฟทดสอบ'):(en?'Practice coins':'เหรียญฝึกซ้อม'))+' · '+w.balance:(en?'Storage unavailable':'บันทึกไม่ได้')
 chip.title=label
 chip.setAttribute('aria-label',label)
 chip.textContent='M '+(w?.balance??(en?'N/A':'ดูไม่ได้'))
}
if(host){
 if(host.matches('.searchbar'))host.querySelector('#lang').before(chip)
 else if(host.querySelector('.wordmark'))host.querySelector('.wordmark').replaceWith(chip)
 else if(host.matches('.nav'))host.querySelector('#lang').before(chip)
 else if(host.matches('header')&&host.querySelector('h1'))host.querySelector('h1').after(chip)
 else if(host.querySelector('#home'))host.querySelector('#home').after(chip)
 else host.append(chip)
 paint()
 new MutationObserver(paint).observe(root,{attributes:true,attributeFilter:['lang']})
 addEventListener('storage',e=>{if(!e.key||e.key===KEY)paint()})
 addEventListener('pageshow',paint)
 addEventListener('mm-balance',paint)
}
