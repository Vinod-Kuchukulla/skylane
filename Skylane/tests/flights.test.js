import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, flights, itinerary, validate } from '../public/js/flights.js';
import { loadTrips, saveTrips } from '../public/js/storage.js';

const q = {from:'DEL',to:'BOM',count:2,cabin:'Economy',date:'2030-04-12',back:''};
const check = patch => validate({...q,...patch},'2030-04-01');

test('valid one-way search and invalid inputs',()=>{
  assert.equal(check({}), '');
  for (const bad of [{to:'DEL'},{from:'XYZ'},{count:0},{count:7},{cabin:'other'},
    {date:'2030-02-30'},{date:'2029-05-01'},{back:q.date},{back:'2030-04-10'}]) {
    assert.ok(check(bad));
  }
});
test('date arithmetic crosses leap day and year boundary',()=>{
  assert.equal(addDays('2028-02-28',1),'2028-02-29');
  assert.equal(addDays('2030-12-31',1),'2031-01-01');
});
test('one way total scales by passenger count and cabin',()=>{
  const trip = itinerary(q,[2]);
  assert.equal(trip.total,2*flights(q)[2].fare);
  assert.equal(trip.legs.length,1);
  assert.ok(itinerary({...q,cabin:'Business'},[2]).total>trip.total);
});
test('return itinerary reverses route and adds both fares',()=>{
  const round={...q,back:'2030-04-20'};
  const {legs,total}=itinerary(round,[2,0]);
  assert.equal(legs[1].from,q.to);
  assert.equal(legs[1].to,q.from);
  assert.equal(legs[1].date,round.back);
  assert.equal(total,2*(flights(round)[2].fare+flights(round,true)[0].fare));
  assert.throws(()=>itinerary(round,[0]));
});
test('save, reload and remove trips, ignoring corrupt entries',()=>{
  let value;
  const mock={getItem:()=>value,setItem:(_,text)=>{value=text}};
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{value:mock,configurable:true});
  try {
    const record={id:'SK123ABC',q,picks:[0]};
    assert.ok(saveTrips([record,{}]));
    assert.deepEqual(loadTrips(),[record]);
    saveTrips([]);
    assert.deepEqual(loadTrips(),[]);
    value='bad json';
    assert.deepEqual(loadTrips(),[]);
  } finally {
    if (original) Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  }
});
