// Все координаты учебного плана в условных единицах, 1 ед. = 0,5 м.
const zones=['Док D-01','Цех сборки','Резервуары','Насосная','Склад','Погрузка','Мастерская'];
const points=[[80,255],[232,90],[568,90],[720,255],[552,420],[248,420],[400,255]];
const hazard=[0,55,90,82,42,74,35],policies=['По порядку','Ближайшая точка','По риску'];
const issues=['','Сотрудник без каски','Следы разлива','Закрыт доступ к щиту','Перекрыт проход','Сотрудник без жилета','Загромождён выход'];
// На каждом ответвлении один обратимый стрелочный узел.
const branches=[1,5,4,2],switches=branches.map(i=>points[i][0]);
let blocked=0;
function legs(a,b){
 const [x,y]=points[a],[u,v]=points[b];
 let xs=switches.filter(k=>k>Math.min(x,u)&&k<Math.max(x,u)).sort((i,j)=>Math.sign(u-x)*(i-j));
 return [[x,y],[x,255],...xs.map(k=>[k,255]),[u,255],[u,v]].filter((p,i,A)=>!i||p.join()!=A[i-1].join())
}
function dist(a,b){return a===b?0:(Math.abs(points[a][0]-points[b][0])+Math.abs(points[a][1]-255)+Math.abs(points[b][1]-255))/2}
function power(c){return c.w+Math.max(0,5-c.temp)*1.2}
function available(c){return 24*c.ah*(1-Math.max(0,10-c.temp)*.005)}
function energy(c,m,n,turns=0){return power(c)*(m/c.speed+20*n+5*turns)/3600}
function risk(i,state){return Math.round(.45*hazard[i]+30*(state.hits[i]+1)/(state.visits[i]+2)+25*Math.min(1,state.age[i]/3))}
function empty(){return {visits:Array(7).fill(0),hits:Array(7).fill(0),age:Array(7).fill(0)}}
function plan(c,state,policy){
 let route=[0],left=[1,2,3,4,5,6].filter(i=>i!==blocked),m=0;
 while(left.length){
  let a=route.at(-1),d=i=>dist(a,i),score=i=>policy===0?-i:policy===1?-d(i):risk(i,state)+40*Math.floor(state.age[i]/3)-.065*d(i);
  left.sort((i,j)=>score(j)-score(i));
  let next=left.find(i=>energy(c,m+d(i)+dist(i,0),route.length,2*[...route,i].filter(k=>branches.includes(k)).length)<=available(c)*.8);
  if(!next)break;
  m+=d(next);route.push(next);left.splice(left.indexOf(next),1)
 }
 return route.length>1?[...route,0]:[0]
}
function trip(c,state,policy,round){
 let route=plan(c,state,policy),t=0,m=0,turns=0,stops=[],line=[{p:points[0],t}];
 route.slice(1).forEach((b,k)=>{
  let a=route[k];for(let p of legs(a,b).slice(1)){
   let q=line.at(-1).p,l=Math.hypot(p[0]-q[0],p[1]-q[1])/2;
   m+=l;t+=l/c.speed;line.push({p,t});
   if(p[1]===255&&switches.includes(p[0])&&(p[0]===points[a][0]||p[0]===points[b][0])){
    turns++;t+=5;line.push({p,t,sw:switches.indexOf(p[0])+1})
   }
  }
  if(b){t+=20;line.push({p:points[b],t});stops.push({i:b,t,hit:eventAt(round,b,t)})}
 });
 return {route,line,stops,m,t,turns,wh:energy(c,m,stops.length,turns)}
}
// Одинаковые для всех стратегий временные окна в начале каждого рейса.
function incident(r,i){
 if(!r)return [1,4,5].includes(i)?[0,2400]:null;
 let seed=(r*719+i*4177)>>>0;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 return rand()<hazard[i]/115?[Math.floor(rand()*600),420+Math.floor(rand()*900)]:null
}
function eventAt(r,i,t){let w=incident(r,i);return !!w&&t>=w[0]&&t<=w[0]+w[1]}
function learn(s,run){s.age=s.age.map(x=>x+1);for(let z of run.stops){s.age[z.i]=0;s.visits[z.i]++;s.hits[z.i]+=Number(z.hit)}}
function experiment(c,policy,n){
 let s=empty(),total=0,hits=0,m=0,wh=0,delay=0,visits=0;
 for(let r=0;r<n;r++){
 let run=trip(c,s,policy,r);learn(s,run);m+=run.m;wh+=run.wh;visits+=run.stops.length;
 for(let i=1;i<=6;i++)total+=Number(!!incident(r,i));
 for(let z of run.stops)if(z.hit){hits++;delay+=run.t-z.t}
 }
 return {total,hits,m,wh,visits,delay:hits?delay/hits:null}
}
