const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({Intl,Date,console});vm.runInContext(fs.readFileSync('public/assets/details.js','utf8'),ctx);
const result=vm.runInContext(`(()=>{const e=(id,a,b,al,bl)=>({id,kind:'transport',metadata:{from_name:a,to_name:b,from_lat:al,from_lng:1,to_lat:bl,to_lng:1}});const grouped=groupMapPoints([e(1,'A','B',1,2),e(2,'B','C',2,3),e(3,'C','B',3,2),e(4,'B','A',2,1)]);return {count:grouped.groups.length,labels:grouped.groups[1].visits.map(v=>v.label),legs:grouped.legs.length,zero:validPoint(0,0),bad:validPoint('',5)}})()`,ctx);
assert.equal(result.count,3);assert.equal(result.legs,4);assert.deepEqual([...result.labels],['ANDATA','ANDATA','RITORNO','RITORNO']);assert.equal(result.zero[0],0);assert.equal(result.bad,null);console.log('PASS: shared airport grouping, round-trip labels, connections, zero and missing coordinates.');

assert.equal(vm.runInContext("serviceName({carrier:'Trenitalia',service_id:'FR 8303'})",ctx),'Trenitalia · FR 8303');
assert.equal(vm.runInContext("serviceParts({service:'ITA · AZ123'}).id",ctx),'AZ123');
assert.equal(vm.runInContext("effectiveTime({departure:'2026-12-01T09:00',actual_departure:'2026-12-01T09:00'},'departure')",ctx),'');
assert.equal(vm.runInContext("effectiveTime({departure:'2026-12-01T09:00',actual_departure:'2026-12-01T09:00',delay_minutes:0},'departure')",ctx),'2026-12-01T09:00');
console.log('PASS: company/identifier compatibility and unknown versus punctual actual times.');
