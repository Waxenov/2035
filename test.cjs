'use strict';
const assert = require('node:assert/strict');
const {nodes,branches,points,defaults,policies,empty,trip,position,experiment,overlap,learn,available} = require('./patrol.js');
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-7, x+' ≠ '+y);
const baseline = trip(defaults,empty(),2,0);
assert.deepEqual(baseline.route,[0,5,2,3,4,6,1,0]);
assert.deepEqual(baseline.stops.map(z=>z.t),[191.5,546.5,730,921.5,1105,1296.5]);
assert.deepEqual(baseline.stops.filter(z=>z.hit).map(z=>z.i),[5,4,1]);
assert.deepEqual([baseline.m,baseline.turns,baseline.t,baseline.wh],[1300,8,1460,36.5]);
const locked = trip(defaults,empty(),2,0,5);
assert.deepEqual([locked.m,locked.turns,locked.t,locked.wh],[1135,6,1265,31.625]);
for (const [temp,ah,m,t,visits] of [
  [5,6,1300,1460,6],[5,2,1300,1460,6],[5,1.5,970,1070,4],[5,1,666,746,3],
  [-15,6,1300,1460,6],[-15,2,970,1050,3],[-15,1.5,666,746,3],[-15,1,333,363,1]
]) {
  const z = trip({...defaults,temp,ah},empty(),2,0);
  assert.deepEqual([z.m,z.t,z.stops.length],[m,t,visits]);
}
for (const c of [{speed:0},{ah:NaN},{temp:-36},{w:Infinity},{speed:.35}]) {
  assert.throws(()=>trip({...defaults,...c},empty(),2,0),RangeError);
}
assert.throws(()=>trip(defaults,empty(),4,0),RangeError);
assert.throws(()=>trip(defaults,empty(),2,0,3),RangeError);
const stranded={ah:1,temp:-35,w:250,speed:.3};
assert.equal(experiment(stranded,2,30).departures,0);
assert.equal(experiment(stranded,2,30).total,0);
const before=empty();
learn(before,trip(stranded,before,2,0));
assert.deepEqual(before,empty());

// Независимый эталон. На дереве минимум равен двойной длине
// поддерева, соединяющего выбранные точки с доком. Всего 64 набора.
function reference(c,blocked) {
  let count=0,minTime=0;
  for(let mask=1;mask<64;mask++) {
    const subset=nodes.filter(i=>mask & (1<<(i-1)));
    if (subset.includes(blocked)) continue;
    const spurs=subset.filter(i=>branches.includes(i)).length;
    const main=Math.max(...subset.map(i=>points[i][0]))-80;
    const t=(main+165*spurs)/c.speed+20*subset.length+10*spurs;
    const wh=t*(c.w+1.2*Math.max(0,5-c.temp))/3600;
    if(wh>available(c)*.8+1e-9) continue;
    if(subset.length>count || (subset.length===count && t<minTime)) {
      count=subset.length;
      minTime=t;
    }
  }
  return [count,minTime];
}

let tests=0;
for(const ah of [1,6,30]) for(const temp of [-35,5,30]) for(const speed of [.3,1,2])
for(const w of [40,90,250]) for(const blocked of [0,...branches]) {
  const c={ah,temp,speed,w};
  const [count,minTime]=reference(c,blocked);
  for(const policy of policies.keys()) {
    const s=empty();
    for(let r=0;r<30;r++) {
      const z=trip(c,s,policy,r,blocked);
      assert.equal(z.route.at(-1),0);
      assert.equal(z.route[0],0);
      if(blocked) assert.ok(!z.route.includes(blocked));
      assert.ok(z.wh<=.8*available(c)+1e-8);
      assert.equal(new Set(z.stops.map(x=>x.i)).size,z.stops.length);
      near(z.t,z.m/speed+20*z.stops.length+5*z.turns);
      near(z.wh,z.t*(w+Math.max(0,5-temp)*1.2)/3600);
      assert.equal(z.turns,2*z.stops.filter(a=>branches.includes(a.i)).length);
      assert.ok(z.stops.length<=count);
      if(policy===3) {
        assert.equal(z.stops.length,count);
        near(z.t,minTime);
      }
      let m=0;
      for(let j=1;j<z.line.length;j++) {
        const {p:[x,y],t}=z.line[j-1], {p:[u,v],sw,inspect,t:end}=z.line[j];
        const d=Math.hypot(u-x,v-y)/2;
        assert.ok(y===255&&v===255 || x===u&&branches.some(i=>points[i][0]===x) || !d);
        assert.ok(end>t);
        near(end-t,d ? d/speed : sw ? 5 : 20);
        if(sw) {
          assert.equal(y,255);
          assert.equal(x,points[branches[sw-1]][0]);
          assert.notEqual(branches[sw-1],blocked);
        }
        if(inspect) assert.deepEqual([x,y],points[inspect]);
        m+=d;
      }
      near(m,z.m);
      assert.deepEqual(position(z,z.t).p,points[0]);
      learn(s,z);
      tests++;
    }
  }
}
const expected=[[65,43560,1209,871],[59,43560,1209,868],[68,47352,1303.8,998],[68,39000,1095,787]];
for(const [i,name] of policies.entries()) {
  const a=experiment(defaults,i,30);
  assert.deepEqual([a.total,a.visits,a.departures,a.excluded],[100,180,30,0]);
  assert.deepEqual([a.hits,a.m,+a.wh.toFixed(2),Math.round(a.delay)],expected[i]);
  console.log(name, a.hits+'/'+a.total, a.m+' м', +a.wh.toFixed(2)+' Вт·ч', Math.round(a.delay)+' с');
  for(const id of branches) {
    const closed=experiment(defaults,i,30,id);
    assert.equal(closed.visits,150);
    assert.ok(closed.excluded>0 && closed.hits<=closed.total-closed.excluded);
  }
}
const both=overlap(experiment(defaults,2,30),experiment(defaults,3,30));
assert.deepEqual(both.totals,{windows:100,common:53,left:15,right:15,missed:17});
for (const lock of [0,...branches]) for (const n of [10,30,100]) {
  const left=experiment(defaults,2,n,lock), right=experiment(defaults,3,n,lock);
  const {rows,totals:t}=overlap(left,right);
  assert.equal(t.common+t.left,left.hits);
  assert.equal(t.common+t.right,right.hits);
  assert.equal(t.common+t.left+t.right+t.missed,left.total);
  if(lock)assert.equal(rows[lock-1].windows,rows[lock-1].missed);
}
console.log('Совпадение по рейсу и зоне:',both.totals);
console.log('Проверено сценариев:',tests);
