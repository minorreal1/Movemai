import { describe,it,expect } from "vitest";
import { readSlots,readAction,transition,listed } from "../match-parties";
const noon=Date.UTC(2030,4,5,5),raw={venueId:"kku-tennis",sport:"tennis",startMs:noon,endMs:noon+3600000,capacity:2};
const slot=readSlots(JSON.stringify([raw]))[0],hour=3600000,active={slotId:slot.id,endsAt:slot.endMs};
describe("private staffed school games",()=>{
 it("accepts only catalog venues, venue-specific sports and supervised daylight slots",()=>{
  expect(slot.venueId).toBe("kku-tennis");
  for(const x of [{venueId:"anywhere"},{sport:"basketball"},{capacity:1},{capacity:9},{endMs:noon-1},{startMs:noon+8*hour,endMs:noon+9*hour},{startMs:noon,endMs:noon+3*hour}])expect(readSlots(JSON.stringify([{...raw,...x}]))).toEqual([]);
  expect(readSlots(JSON.stringify([raw,raw]))).toEqual([]);
  expect(readSlots("bad")).toEqual([]);
 });
 it("refuses identity, coordinates, user-chosen times and social metadata",()=>{
  const a={op:"join",slotId:slot.id};
  expect(readAction(a,[slot])).toEqual(a);
  for(const x of [{uid:"x"},{lat:0},{text:"x"},{capacity:4},{startMs:noon},{op:["join"]},{slotId:"absent"},{op:"delete"}])expect(readAction({...a,...x},[slot])).toBeNull();
 });
 it("enforces one active session and a hard cap, creation, join, idempotence and leave",()=>{
  const now=noon-60_000;
  expect(transition("create",slot,0,null,now)).toMatchObject({ok:true,count:1,joined:true,write:true});
  expect(transition("join",slot,0,null,now)).toMatchObject({reason:"not_open"});
  expect(transition("join",slot,1,null,now)).toMatchObject({ok:true,count:2,joined:true});
  expect(transition("join",slot,2,null,now)).toMatchObject({reason:"full"});
  expect(transition("join",slot,2,active,now)).toMatchObject({ok:true,write:false,count:2});
  expect(transition("create",slot,1,null,now)).toMatchObject({reason:"already_open"});
  expect(transition("join",slot,1,{...active,slotId:"other"},now)).toMatchObject({reason:"busy"});
  expect(transition("leave",slot,1,{...active,slotId:"other"},now)).toMatchObject({ok:true,write:false,count:1});
  expect(transition("leave",slot,1,active,now)).toMatchObject({ok:true,count:0,joined:false,write:true});
  expect(transition("join",slot,2.5,null,now)).toMatchObject({reason:"invalid_state"});
 });
 it("hides distant/ended slots and prevents joining after start while still permitting leaving",()=>{
  expect(listed(slot,noon-8*86400000)).toBe(false);expect(listed(slot,slot.endMs)).toBe(false);
  expect(transition("join",slot,1,null,noon)).toMatchObject({reason:"closed"});
  expect(transition("leave",slot,1,active,noon+60000)).toMatchObject({ok:true,count:0});
  expect(transition("join",slot,1,{slotId:"expired",endsAt:noon-hour},noon-60000)).toMatchObject({ok:true});
 });
});