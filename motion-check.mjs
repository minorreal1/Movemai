import test from 'node:test';import assert from 'node:assert/strict';import {MotionRound} from './public/island/field-motion/engine.mjs';
function frame({shift=0,drop=0,hands='low',conf=1,squat=false,deep=false,mirrored=false}={}){
 const p=Array.from({length:33},()=>({x:.5,y:.5,visibility:1,presence:1}));const pos=(i,x,y)=>{p[i]={x:mirrored?1-x:x,y,visibility:conf,presence:1}};
 pos(11,.41+shift,.30+drop);pos(12,.59+shift,.30+drop);pos(23,.43+shift,.55+drop);pos(24,.57+shift,.55+drop);
 pos(25,.43+shift+(deep?.12:squat?.05:0),.73+drop*.4);pos(26,.57+shift-(deep?.12:squat?.05:0),.73+drop*.4);
 pos(27,.43+shift,.92);pos(28,.57+shift,.92);
 let a=[.42,.45+drop],b=[.58,.45+drop];if(hands==='bloom'){a=[.26,.31];b=[.74,.31]}if(hands==='left'||hands==='both')a=[.28,.22];if(hands==='right'||hands==='both')b=[.72,.22];if(hands==='orbit')a=[.29,.30];pos(15,...a);pos(16,...b);return p;
}
function run(id,mirror=false){const r=new MotionRound(id,{mirror});let t=0;return {r,feed:(opts={},n=1)=>{for(let i=0;i<n;i++)r.input(frame({...opts,mirrored:mirror}),t+=50);return r.view()},time:()=>t};}
function calibrate(x){x.feed({},12);assert.equal(x.r.view().status,'neutral');x.feed({},6);assert.equal(x.r.view().armed,true);}
test('Skyline calibrates, hysteresis and shifted neutral',()=>{const x=run('skyline');calibrate(x);x.feed({shift:-.065},10);assert.equal(x.r.score,0);x.feed({shift:-.09},7);assert.equal(x.r.score,1);x.feed({shift:-.09},20);assert.equal(x.r.score,1);x.feed({},10);x.feed({shift:.09},7);assert.equal(x.r.score,2);});
test('mirrored screen lane orientation',()=>{const x=run('skyline',true);calibrate(x);x.feed({shift:-.09},8);assert.equal(x.r.score,1);});
test('occlusion cannot continue a partial hold',()=>{const x=run('bloom');calibrate(x);x.feed({hands:'bloom'},3);x.feed({conf:.2},1);x.feed({hands:'bloom'},15);assert.equal(x.r.score,0);x.feed({},6);x.feed({hands:'bloom'},10);assert.equal(x.r.score,1);});
test('stale frames disarm and require neutral',()=>{const x=run('relay');calibrate(x);x.feed({hands:'left'},3);x.r.stale(x.time()+300);assert.equal(x.r.view().armed,false);x.feed({hands:'left'},12);assert.equal(x.r.score,0);x.feed({},8);x.feed({hands:'left'},10);assert.equal(x.r.score,1);});
test('Orbit requires moving wrist and neutral reset',()=>{const x=run('orbit');calibrate(x);x.feed({hands:'orbit'},1);assert.equal(x.r.score,1);x.feed({hands:'orbit'},20);assert.equal(x.r.score,1);});
test('unsafe deep or asymmetric squat is not credited',()=>{const x=run('lift');calibrate(x);x.feed({drop:.10,deep:true},10);assert.equal(x.r.score,0);});
test('lift shallow coordinated movement can score',()=>{const x=run('lift');calibrate(x);x.feed({drop:.045,squat:true},12);assert.equal(x.r.score,1);});
test('malformed, out-of-order and low confidence cannot score',()=>{const x=run('relay');calibrate(x);x.r.input(null,x.time()+50);x.r.input(frame({hands:'left'}),x.time());assert.equal(x.r.score,0);assert.equal(x.r.view().armed,false);});
import {FrameGate,TouchRound,games} from './public/island/field-motion/engine.mjs'
for(const g of games)test(g.id+' touch sequence rejects incorrect directions and stops at 8',()=>{
 const r=new TouchRound(g.id)
 for(let i=0;i<8;i++){
  assert.equal(r.hit(r.target===1?-1:1),false)
  assert.equal(r.score,i)
  assert.ok(r.hit(r.target))
  if(['lift','skyline','bloom'].includes(g.id)){
   assert.equal(r.score,i)
   assert.ok(r.hit(r.target))
  }
  assert.equal(r.score,i+1)
 }
 assert.ok(r.finished)
 assert.equal(r.hit(r.target),false)
 assert.equal(r.score,8)
})
for(const fps of [24,30,60])test(fps+' fps synthetic video frame callbacks',()=>{
 const gate=new FrameGate()
 for(let i=0;i<fps*4;i++){
  const t=i*1000/fps
  assert.ok(gate.offer(i/fps,t))
  assert.ok(gate.release(t))
  assert.equal(gate.offer(i/fps,t+1),false)
 }
})
test('skip while pending and discard late release',()=>{
 const gate=new FrameGate()
 assert.ok(gate.offer(0,10))
 assert.equal(gate.offer(.03,40),false)
 assert.equal(gate.release(7),false)
 assert.ok(gate.release(10))
 assert.equal(gate.offer(.03,60),false)
 assert.ok(gate.offer(.06,70))
})
