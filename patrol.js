'use strict';
// Геометрия плана. Одна единица равна 0,5 м. Номер узла одинаков во всех представлениях.
const zones = ['Док D-01','Цех сборки','Резервуары','Насосная','Склад','Погрузка','Мастерская'];
const points = [[80,255],[232,90],[568,90],[720,255],[552,420],[248,420],[400,255]];
const hazard = [0,55,90,82,42,74,35];
const policies = ['По порядку','Ближайшая точка','По риску','По охвату'];
const issues = ['','Сотрудник без каски','Следы разлива','Закрыт доступ к щиту','Перекрыт проход','Сотрудник без жилета','Загромождён выход'];
const nodes = [1,2,3,4,5,6];
const branches = [1,5,4,2], switches = branches.map(i => points[i][0]);
const defaults = Object.freeze({ah:6, speed:1, temp:5, w:90});
const limits = {ah:[1,30,.5],speed:[.3,2,.1],temp:[-35,30,1],w:[40,250,5]};
const RESERVE = .2, INSPECT = 20, SWITCH = 5;

function validConfig(c) {
  return !!c && Object.entries(limits).every(([key,[lo,hi,step]]) => {
    const v = c[key];
    return Number.isFinite(v) && v >= lo && v <= hi &&
      Math.abs(v/step - Math.round(v/step)) < 1e-8;
  });
}
function legs(a,b) {
  const [x,y] = points[a], [u,v] = points[b];
  const xs = switches.filter(k => k>Math.min(x,u) && k<Math.max(x,u))
    .sort((i,j) => Math.sign(u-x)*(i-j));
  return [[x,y],[x,255],...xs.map(k => [k,255]),[u,255],[u,v]]
    .filter((p,i,A) => !i || p.join()!==A[i-1].join());
}
function dist(a,b) {
  return a===b ? 0 : (Math.abs(points[a][0]-points[b][0])+
    Math.abs(points[a][1]-255)+Math.abs(points[b][1]-255))/2;
}
function power(c) { return c.w+Math.max(0,5-c.temp)*1.2; }
function available(c) { return 24*c.ah*(1-Math.max(0,10-c.temp)*.005); }
function budget(c) { return available(c)*(1-RESERVE); }
function duration(c,m,n,turns) { return m/c.speed+INSPECT*n+SWITCH*turns; }
function energy(c,m,n,turns) { return power(c)*duration(c,m,n,turns)/3600; }
function risk(i,state) {
  return Math.round(.45*hazard[i]+30*(state.hits[i]+1)/(state.visits[i]+2)+
    25*Math.min(1,state.age[i]/3));
}
function empty() { return {visits:Array(7).fill(0), hits:Array(7).fill(0), age:Array(7).fill(0)}; }

// Для шести точек всего 1956 непустых упорядоченных подмножеств.
// Ищем наибольшее число осмотров, затем минимальный расход, при равенстве
// отдаем более ранние слоты зонам с высоким приоритетом. Окна событий неизвестны.
function coverage(c,state,allowed) {
  const priority = zones.map((_,i) => risk(i,state)+40*Math.floor(state.age[i]/3));
  const maxWh = budget(c);
  let best = [], minWh = Infinity, penalty = Infinity;
  const path = [];
  function visit(from,meters,turns,delay) {
    for (const i of allowed) {
      if (path.includes(i)) continue;
      const m = meters+dist(from,i);
      const n = path.length+1;
      const sw = turns+(branches.includes(i) ? 2 : 0);
      const wh = energy(c,m+dist(i,0),n,sw);
      // Продление префикса не может сократить его путь с возвратом.
      if (wh>maxWh+1e-9) continue;
      const score = delay+priority[i]*duration(c,m,n,sw-Number(branches.includes(i)));
      path.push(i);
      if (n>best.length || (n===best.length && (wh<minWh-1e-9 ||
          (Math.abs(wh-minWh)<1e-9 && score<penalty)))) {
        best = path.slice();
        minWh = wh;
        penalty = score;
      }
      visit(i,m,sw,score);
      path.pop();
    }
  }
  visit(0,0,0,0);
  return best.length ? [0,...best,0] : [0];
}

function plan(c,state,policy,blocked=0) {
  if (!validConfig(c) || !Number.isInteger(policy) || !policies[policy] ||
      !(blocked===0 || branches.includes(blocked))) throw new RangeError('Неверные параметры рейса');
  const route = [0], left = nodes.filter(i => i!==blocked);
  if (policy===3) return coverage(c,state,left);
  let m = 0, turns = 0;
  while (left.length) {
    const a = route.at(-1), d = i => dist(a,i);
    const score = i => policy===0 ? -i : policy===1 ? -d(i) :
      risk(i,state)+40*Math.floor(state.age[i]/3)-.065*d(i);
    left.sort((i,j) => score(j)-score(i));
    const next = left.find(i => energy(c,m+d(i)+dist(i,0),route.length,
      turns+(branches.includes(i)?2:0))<=budget(c)+1e-9);
    if (!next) break;
    m+=d(next);
    if (branches.includes(next)) turns+=2;
    route.push(next);
    left.splice(left.indexOf(next),1);
  }
  return route.length>1 ? [...route,0] : [0];
}

function trip(c,state,policy,round,blocked=0) {
  const route = plan(c,state,policy,blocked), stops = [], line = [{p:points[0],t:0}];
  let t = 0, m = 0, turns = 0;
  route.slice(1).forEach((b,k) => {
    const a = route[k];
    for (const p of legs(a,b).slice(1)) {
      const q = line.at(-1).p;
      const l = Math.hypot(p[0]-q[0],p[1]-q[1])/2;
      m+=l; t+=l/c.speed;
      line.push({p,t});
      if (p[1]===255 && switches.includes(p[0]) &&
          (p[0]===points[a][0] || p[0]===points[b][0])) {
        turns++; t+=SWITCH;
        line.push({p,t,sw:switches.indexOf(p[0])+1});
      }
    }
    if (b) {
      t+=INSPECT;
      line.push({p:points[b],t,inspect:b});
      stops.push({i:b,t,hit:eventAt(round,b,t)});
    }
  });
  return {route,line,stops,m,t,turns,wh:energy(c,m,stops.length,turns),blocked,policy};
}

function position(run,elapsed) {
  const L=run.line, j=L.findIndex(q=>q.t>elapsed);
  const a=L[j-1] || L.at(-1), b=L[j] || a;
  const f=(elapsed-a.t)/(b.t-a.t || 1);
  const p=a.p.map((x,k)=>x+f*(b.p[k]-x));
  let k=j<0 ? L.length-1 : j;
  while (k>0 && L[k].p.join()===L[k-1].p.join()) k--;
  const dir=k ? Math.atan2(L[k].p[1]-L[k-1].p[1],L[k].p[0]-L[k-1].p[0]) : 0;
  return {p,dir,sw:b.sw,inspect:b.inspect};
}

// Одинаковые для всех стратегий временные окна в начале каждого рейса.
function incident(r,i){
 if(!r)return [1,4,5].includes(i)?[0,2400]:null;
 let seed=(r*719+i*4177)>>>0;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 return rand()<hazard[i]/115?[Math.floor(rand()*600),420+Math.floor(rand()*900)]:null
}
function eventAt(r,i,t){let w=incident(r,i);return !!w&&t>=w[0]&&t<=w[0]+w[1]}
function learn(s,run) {
  if (!run.stops.length) return;
  for (const i of nodes) s.age[i]++;
  for (const z of run.stops) {
    s.age[z.i]=0;
    s.visits[z.i]++;
    s.hits[z.i]+=Number(z.hit);
  }
}
function experiment(c,policy,n,blocked=0) {
  const s=empty();
  const observations=zones.map(()=>({windows:0,rounds:[]}));
  let total=0,hits=0,m=0,wh=0,delay=0,visits=0,departures=0,excluded=0;
  for (let r=0;r<n;r++) {
    const run=trip(c,s,policy,r,blocked);
    if (!run.t) break;
    departures++;
    learn(s,run);
    m+=run.m; wh+=run.wh; visits+=run.stops.length;
    for (const i of nodes) {
      if (incident(r,i)) {
        total++;
        observations[i].windows++;
        if (!run.route.includes(i)) excluded++;
      }
    }
    for (const z of run.stops) if (z.hit) { hits++; delay+=run.t-z.t; observations[z.i].rounds.push(r); }
  }
  return {total,hits,m,wh,visits,delay:hits ? delay/hits : null,departures,excluded,observations};
}

// Один инцидент задаётся номером рейса и зоной. Одинаковое количество
// срабатываний у двух стратегий не гарантирует совпадения самих инцидентов.
function overlap(a,b) {
  const rows=nodes.map(i=>{
    const x=a.observations[i], y=b.observations[i];
    if (x.windows!==y.windows) throw Error('Разные сценарии');
    const seen=new Set(y.rounds);
    const common=x.rounds.filter(r=>seen.has(r)).length;
    const left=x.rounds.length-common, right=y.rounds.length-common;
    return {i,windows:x.windows,common,left,right,missed:x.windows-common-left-right};
  });
  const totals={};
  for (const k of ['windows','common','left','right','missed']) {
    totals[k]=rows.reduce((sum,z)=>sum+z[k],0);
  }
  return {rows,totals};
}

if (typeof module!=='undefined' && module.exports) {
  module.exports={zones,points,policies,nodes,branches,defaults,limits,validConfig,
    legs,dist,power,available,budget,duration,energy,risk,empty,plan,trip,position,
    incident,eventAt,learn,experiment,overlap};
}
