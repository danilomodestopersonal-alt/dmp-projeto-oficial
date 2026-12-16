'use strict';
const A=require('node:assert/strict'),{loader}=require('./p15-harness.cjs');
const {monthlyCards,summarySport,uniqueSessions}=loader()('components/desktop/modalities.ts');
const base={id:"s1",externalId:"strava1",date:"2026-12-31",source:"STRAVA",type:"CYCLING",cyclingKind:"SPEED",cyclingKindSource:"GEAR",title:"Velocity",durationMinutes:53,distanceKm:0};
const all=[base,{...base,id:"s2",externalId:"strava2",title:"Ride",distanceKm:0},
 {...base,id:"s3",externalId:"strava3",date:"2027-01-01",stravaSportType:"VirtualRide",durationMinutes:36},
 {...base,id:"edited",cyclingKindSource:"MANUAL",cyclingKind:"MTB",distanceKm:28.5},
 {...base,id:"s5",externalId:"strava5",type:"PILATES"},
 {...base,id:"s6",externalId:"strava6",title:"Indoor bike",durationMinutes:50},
 {...base,id:"s7",externalId:"strava7",title:"Spinning",durationMinutes:41}];
const json=JSON.stringify(all);
const calc=(rows,start)=>monthlyCards(uniqueSessions(rows).filter(s=>s.date.startsWith(start)));
for(const rows of [all,[...all].reverse(),all.concat(all)]){
 const dec=calc(rows,"2026-12"),jan=calc(rows,"2027-01"),empty=calc(rows,"2026-11");
 A.deepEqual(dec.cards.map(c=>c.count),[2,0,2,0]); A.equal(dec.count,5);
 A.match(dec.cards[0].detail,/28,5 km/);A.match(dec.cards[2].detail,/1h 31min/);
 A.deepEqual(jan.cards.map(c=>c.count),[0,0,1,0]); A.match(jan.cards[2].detail,/0h 36min/);
 A.equal(empty.count,0);A.equal(summarySport(all[1]),"CYCLING");A.equal(summarySport(all[4]),"PILATES");
}
A.equal(JSON.stringify(all),json);
console.log('PASS P57 monthly totals. Manual override, duplicate Strava IDs, zero distance, indoor, Pilates, year boundary, empty month and replay.');
