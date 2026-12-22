const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
vm.runInNewContext(fs.readFileSync(__dirname+'/patrol.js','utf8')+`
let tests=0;
for(let ah of [1,6,30])for(let temp of [-35,5,30])for(let speed of [.3,1,2])for(let w of [40,90,250])for(let policy=0;policy<3;policy++){
 const c={ah,temp,speed,w},s=empty();
 for(let r=0;r<30;r++){
 const z=trip(c,s,policy,r);
 assert.equal(z.route.at(-1),0);
 assert.equal(z.route[0],0);
 assert.ok(z.wh<=.8*available(c)+1e-8);
 assert.equal(new Set(z.stops.map(x=>x.i)).size,z.stops.length);
 assert.ok(Math.abs(z.t-z.m/speed-20*z.stops.length)<1e-6);
 learn(s,z);tests++;
 }
}
let c={ah:6,speed:1,temp:5,w:90};
console.log(tests,policies.map((_,i)=>experiment(c,i,30)));
`,{assert,console});
