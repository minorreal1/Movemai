// Optional practice presets. Keep approved motion objects and their cues immutable.
const areas={
 march:['แขนและขา','Arms and legs'], 'heel-dig':['ขาและข้อเท้า','Legs and ankles'],
 knee:['สะโพกและขา','Hips and legs'], 'shoulder-roll':['ไหล่','Shoulders'],
 squat:['สะโพกและขา','Hips and legs'], 'side-step':['สะโพกและขา','Hips and legs'],
 'heel-raise':['น่องและข้อเท้า','Calves and ankles'], 'arm-circle':['แขนและไหล่','Arms and shoulders'],
 'torso-turn':['ลำตัว','Torso'], 'heel-flick':['ขา','Legs'],
 'weight-shift':['สะโพกและขา','Hips and legs'], 'forward-step':['ขาและข้อเท้า','Legs and ankles'],
 'shoulder-rotate':['แขนและไหล่','Arms and shoulders']
}
export const region=id=>areas[id]
export const durations=[465,240,600],breaks=[0,15,30]
// Edition 1 stays available for interrupted sessions. Edition 2 uses existing
// demonstrations and cues. The sequences are prototypes for PE staff review.
const sequences={
 basketball:'march knee heel-dig shoulder-roll squat heel-raise weight-shift side-step',
 football:'march heel-dig knee squat heel-raise heel-flick forward-step side-step',
 volleyball:'march knee shoulder-roll torso-turn squat heel-raise side-step arm-circle shoulder-rotate',
 badminton:'march heel-dig knee shoulder-roll shoulder-rotate torso-turn weight-shift side-step forward-step',
 running:'march heel-dig knee heel-raise heel-flick forward-step',
 golf:'march shoulder-roll arm-circle shoulder-rotate weight-shift torso-turn',
 swimming:'march heel-raise shoulder-roll torso-turn shoulder-rotate arm-circle weight-shift',
 tennis:'march knee shoulder-roll shoulder-rotate arm-circle torso-turn weight-shift side-step',
 'table-tennis':'march shoulder-roll squat torso-turn weight-shift side-step',
 futsal:'march knee heel-flick heel-raise weight-shift side-step forward-step',
 walking:'march heel-dig knee heel-raise forward-step',
 cycling:'march heel-dig heel-flick heel-raise knee squat',
 dance:'march heel-dig shoulder-roll torso-turn heel-raise arm-circle weight-shift side-step',
 boxing:'march shoulder-roll shoulder-rotate torso-turn weight-shift forward-step side-step',
 baseball:'march knee shoulder-roll torso-turn weight-shift arm-circle shoulder-rotate',
 pickleball:'march knee shoulder-rotate torso-turn weight-shift side-step forward-step'
}
export function plan(data,sport,total=465,edition=1){
 if(edition===2){
  const ids=sequences[sport.id].split(' ')
  const steps=ids.map(id=>data.motions.find(m=>m.id===id))
  const base=steps.reduce((s,m)=>s+m.seconds,0)
  const active=durations.includes(total)?total:465
  let sum=0,elapsed=0
  return steps.map(m=>{
   sum+=m.seconds
   const end=5*Math.round(active*sum/(5*base))
   const seconds=end-elapsed
   elapsed=end
   return {...m,seconds}
  })
 }
 const steps=[...data.common,...sport.extra].map(id=>data.motions.find(m=>m.id===id))
 if(!durations.includes(total)||total===465)return steps
 // Round cumulative times to 5-second marks, keeping the exact total.
 let t=0,previous=0
 return steps.map(m=>{
  t+=m.seconds
  const next=Math.round(t*total/(465*5))*5
  const seconds=next-previous
  previous=next
  return {...m,seconds}
 })
}
export const estimate=(duration,rest,count=8)=>duration+(count-1)*rest
export const restLeft=(end,now)=>Math.max(0,Math.ceil((end-now)/1000))
