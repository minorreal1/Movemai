// V1 rates are immutable. Existing pre-table practice events retain 20 M.
// [touch, camera]; points, heart rate, repetitions beyond eight and speed have no multiplier.
export const games={
 runner:['Skyline Run',12,22],orbit:['Orbit Strike',10,18],court:['Court Rush',12,22],
 bloom:['Bloom Reach',8,16],lift:['Lift Garden',10,20],relay:['Pose Relay',10,20]
}
export const timerRates={240:32,465:48,600:56}
export function gameRate(id,camera,hard){
 if(!Object.hasOwn(games,id))return null
 return games[id][camera?2:1]+(hard?(camera?4:2):0)
}
// Replay the ledger from facts only. No saved amount is trusted.
export function earned(ev){
 const r=ev.round
 if(!r||r.v!==1||!Number.isInteger(r.seconds)||r.seconds<0||r.seconds>86400)return null
 const mode=ev.id.split('-')[0]
 if(mode==='warmup')return Object.keys(r).length===2&&Object.hasOwn(timerRates,r.seconds)?timerRates[r.seconds]:null
 if(!['camera','touch'].includes(mode)||Object.keys(r).length!==5||typeof r.hard!=='boolean'||
    !Number.isInteger(r.score)||r.score<800||r.score>1200||r.score%50!==0)return null
 return gameRate(r.game,mode==='camera',r.hard)
}
