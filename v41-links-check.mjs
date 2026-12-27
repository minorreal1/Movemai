import {test} from 'node:test'
import assert from 'node:assert/strict'
import {googlePlace} from './public/relay/map-links.mjs'
import {readFileSync} from 'node:fs'
test('Google handoff uses public destinations only, no private route or key',()=>{
 const venues=JSON.parse(readFileSync('public/relay/venues.json'))
 for(const venue of venues){
  const url=new URL(googlePlace({...venue,origin:'sensitive',code:'invite'},'walk'))
  assert.equal(url.origin,'https://www.google.com')
  assert.equal(url.pathname,'/maps/dir/')
  assert.deepEqual(Object.fromEntries(url.searchParams),{api:'1',destination:venue.lat.toFixed(6)+','+venue.lon.toFixed(6),travelmode:'walking'})
 }
 const map=new URL(googlePlace(venues[0],'map'))
 assert.equal(map.searchParams.get('map_action'),'map')
 assert.equal(map.searchParams.has('destination'),false)
 assert.throws(()=>googlePlace({lat:null,lon:102}))
})
