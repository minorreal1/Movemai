export const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
export class Round{
 constructor(fast=false,random=Math.random){
  this.fast=fast;this.random=random;this.x=this.aim=160;this.count=this.score=this.best=this.streak=0
  this.width=fast?48:63;this.time=0;this.spawn()
 }
 spawn(){
  const next=35+this.random()*250
  const x=this.gift?.x??160
  this.gift={x:clamp(next,x-155,x+155),y:39,age:0,index:this.count}
 }
 get done(){return this.count===12}
 tick(delta,active=true){
  if(!active||this.done||!Number.isFinite(delta)||delta<=0||delta>250)return
  const dt=delta/1000,g=this.gift
  this.time+=dt
  this.x+=clamp(this.aim-this.x,-370*dt,370*dt)
  g.age+=dt
  const u=Math.max(0,g.age-.42)/(this.fast?1.47:2.15)*(1+.012*this.count)
  g.y=39+154*(.36*u+.64*u*u)
  if(u<1)return
  const caught=Math.abs(g.x-this.x)<=this.width/2+6
  this.count++
  this.streak=caught?this.streak+1:0
  this.best=Math.max(this.best,this.streak)
  if(caught)this.score++
  const hit={x:g.x,y:191,caught}
  if(!this.done)this.spawn()
  return hit
 }
}
