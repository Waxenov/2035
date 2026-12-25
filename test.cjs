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
 assert.ok(Math.abs(z.t-z.m/speed-20*z.stops.length-5*z.turns)<1e-6);
 assert.equal(z.turns,2*z.stops.filter(a=>branches.includes(a.i)).length);
 for(let j=1;j<z.line.length;j++){let [x,y]=z.line[j-1].p,[u,v]=z.line[j].p;assert.ok((y===255&&v===255)||(x===u&&switches.includes(x))||x===u&&y===v)}
 learn(s,z);tests++;
 }
}
let c={ah:6,speed:1,temp:5,w:90};
let initial=trip(c,empty(),2,0);console.log(JSON.stringify(initial));for(let i of branches){blocked=i;assert.ok(!trip(c,empty(),2,0).route.includes(i))}blocked=0;
 console.log(tests,policies.map((_,i)=>experiment(c,i,30)));
`,{assert,console});
