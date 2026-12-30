// Universal Maps URLs. Send only a fixed public place on explicit navigation.
// No API key, participant location, simulated route, invite or referrer.
export function googlePlace({lat,lon},mode='search'){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw new RangeError('Invalid place')
 const point=lat.toFixed(6)+','+lon.toFixed(6)
 const u=new URL('https://www.google.com/maps/'+(mode==='walk'?'dir/':mode==='map'?'':'search/'))
 u.searchParams.set('api','1')
 if(mode==='walk'){
  u.searchParams.set('destination',point)
  u.searchParams.set('travelmode','walking')
 }else if(mode==='map'){
  u.searchParams.set('map_action','map')
  u.searchParams.set('center',point)
  u.searchParams.set('zoom','17')
 }else u.searchParams.set('query',point)
 return u.href
}
