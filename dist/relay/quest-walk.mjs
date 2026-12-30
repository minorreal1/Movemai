const rad=Math.PI/180
export function project(p,z){
 const n=2**z*256, lat=Math.max(-85.05112878,Math.min(85.05112878,p.lat))
 return [(p.lon+180)/360*n,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*n]
}
export function unproject(x,y,z){
 const n=2**z*256
 return {lat:Math.atan(Math.sinh(Math.PI*(1-2*Math.min(n,Math.max(0,y))/n)))/rad,lon:((x/n*360%360)+360)%360-180}
}
