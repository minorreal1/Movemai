// Pixel cutaway of an after-school studio. The light changes with the saved theme.
import {box as r,group} from './pixels.mjs'
const row=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const edge='#602c38',cedar='#963e33',wood='#df6839',beam='#ffa943',cream='#ffe9a4'
const timber=(x,y,w,h)=>r(x,y,w,h,edge)+r(x+1,y+1,w-2,h-2,cedar)+r(x+1,y+1,w-2,1,wood)
const sparkle=(x,y)=>group(x,y,r(0,2,5,1,'w')+r(2,0,1,5,'w'),'px-glint')
// A pair of swifts crossing the sunset behind the window mullions.
function swifts(x,y){
 const tips=r(0,0,2,1,edge)+r(5,0,2,1,edge)
 return group(x,y,r(2,1,3,1,edge)+group(0,0,tips,'px-wing'),'px-swift')
}
function windowArt(){
 return timber(38,7,84,47)+r(41,10,78,41,'#f56945')+
 r(41,15,78,36,'#ff9040')+r(41,23,78,28,'#ffc253')+
 r(41,31,78,20,cream)+r(90,18,16,20,'w')+r(87,21,22,14,'w')+
 r(44,23,21,2,'w')+r(49,21,13,2,'w')+r(53,19,6,2,'w')+r(99,27,20,2,'w')+
 row(13,i=>{
  const h=8+(i*13)%12,x=41+6*i
  return r(x,51-h,6,h,'#dd6654')+r(x+1,49-h,3,2,'#dd6654')+r(x,55-h,5,h-4,'#ae464f')+r(x+2,56-h,1,1,cream)
 })+
 swifts(65,18)+swifts(76,22)+
 [59,79,99].map(x=>r(x,9,2,44,cedar)+r(x,9,1,44,wood)).join('')+
 r(40,28,80,2,cedar)+timber(34,52,92,5)+r(35,53,90,1,beam)+sparkle(67,15)
}
function curtain(x,flip){
 const art=row(7,i=>r(i*2,6,2,50-i*3,i%2?'r':'d')+r(i*2,8,1,44-i*3,i%2?'p':'o'))
 return group(x,0,'<g transform="scale('+flip+' 1)">'+art+r(-1,34,16,3,'y')+r(1,37,2,5,beam)+'</g>')
}
function shelf(x,y){
 return group(x,y,row(6,i=>{
  const h=6+(i*7)%5
  return r(2+i*4,11-h,4,h,edge)+r(2+i*4,11-h,3,h-1,['r','y','u','w'][i%4])+r(2+i*4,13-h,3,1,cream)
 })+timber(0,11,28,4)+r(3,15,3,3,edge)+r(22,15,3,3,edge))
}
export function sunset(theme,level){
 const [light,dark,plank,shade]=theme.colors
 const floor=r(0,62,160,34,shade)+row(5,i=>row(5,j=>group(j*40-(i%2?19:3),62+i*7,
 r(0,0,39,6,plank)+r(0,0,39,1,light)+r(7+((j*3+i*7)%17),4,9,1,shade))))
 const mat=(x,y,w,h,c)=>r(x+7,y,w-14,h,c)+r(x,y+3,w,h-6,c)
 const rug=mat(40,70,80,23,edge)+mat(41,70,78,21,'r')+mat(43,71,74,18,cream)+mat(45,72,70,16,'o')+row(9,i=>r(53+i*6,86,2,2,'y'))+mat(56,79,48,7,cedar)
 const string=row(15,i=>{
  const x=5+i*10,y=5+Math.round(Math.sin(i*Math.PI/14)*7)
  return r(x,y,10,1,edge)+r(x+4,y+1,2,2,edge)+r(x+3,y+3,4,3,i%2?'y':'p')+r(x+4,y+3,2,2,'a')
 })
 return r(0,0,160,62,dark)+row(20,i=>r(i*8,0,7,62,light))+floor+timber(-1,56,162,6)+windowArt()+
 curtain(33,1)+curtain(127,-1)+timber(-1,-1,162,8)+timber(-1,4,6,58)+timber(155,4,6,58)+
 shelf(126,32)+rug+string+sparkle(35,68)+sparkle(121,74)+
 (level>=2?shelf(6,15):'')+(level>=3?sparkle(28,42):'')+(level>=4?sparkle(131,25):'')
}
