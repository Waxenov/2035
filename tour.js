'use strict';
let sceneOpen=false, night=false;
const xy=p=>[(p[0]-400)/5,(p[1]-255)/5];
const subjectOffset=i=>[1.45,points[i][1]>255 ? -1.35 : 1.35];

// Общая геометрия событий у бортового вида и у регистратора в 2D.
function createScene(api) {
  const {mesh,draw}=api;
  const site=factory(api);
  const {person,bare,noVest}=site;
  const obstacle=mesh((B,C)=>{
    B(0,.14,0,1.9,1.45,1.4,0xc1894e);
    for(const x of [-.65,.65]) B(x,.14,0,.1,1.47,1.44,0x523c2f);
    for(let i=-1;i<=1;i++) B(.68*i,.03,0,.42,.12,1.6,0xc9a376);
  });
  const spill=mesh((B,C)=>{
    C(0,.06,0,1.16,.025,0x171f25);
    C(.62,.06,.65,.76,.045,0x222033);
    C(-.32,.09,.16,.43,.01,0x425968);
  });
  const passage=mesh((B,C)=>{
    for (const x of [-1.12,1.12]) B(x,.06,0,.10,.01,7,0xf7cb49);
    for (const z of [-2,2]) {
      B(0,.065,z,.14,.012,.82,0xecefe6);
      for(let j=0;j<4;j++) B(0,.065,z-.5+j*.10,.12+.14*j,.012,.11,0xecefe6);
    }
  });
  const shield=mesh((B,C)=>{
    B(0,0,0,1.6,2.4,.45,0xb7c9d4);
    B(0,1.8,.24,.45,.4,.06,0xff9832);
  });
  function subjects(i,u,v,hit) {
    const [ox,oz]=subjectOffset(i), x=u+ox, z=v+oz;
    if ([3,4,6].includes(i)) draw(passage,x,0,z);
    if (i===3) draw(shield,x,0,z-1.08);
    if (!hit && ![1,5].includes(i)) return;
    const model=hit ? [null,bare,spill,obstacle,obstacle,noVest,obstacle][i] : person;
    draw(model,x,0,z,0,1);
    draw(model,x,0,z);
  }
  return {...site,subjects};
}

// Отдельный буфер с постоянным соотношением сторон. Снимок формируется
// именно при завершении осмотра, независимо от открытого вида и размера экрана.
let recorder=null;
function captureEvidence(stop) {
  if (recorder===false) return;
  try {
    if (!recorder) {
      const canvas=document.createElement('canvas');
      canvas.width=640; canvas.height=360;
      const api=studio(canvas);
      recorder={canvas,api,scene:createScene(api)};
      canvas.addEventListener('webglcontextlost',()=>{recorder=null;});
    }
    const {canvas,api:{frame,draw},scene:{plant,base,subjects}}=recorder;
    const [x,z]=xy(points[stop.i]), [ox,oz]=subjectOffset(stop.i);
    if (!frame([x,5.68,z],[x+ox,1,z+oz],night,true)) return;
    draw(base);draw(plant,0,0,0,0,1);draw(plant);
    subjects(stop.i,x,z,true);
    const photo=document.createElement('canvas');
    photo.width=640;photo.height=360;
    const g=photo.getContext('2d');
    g.drawImage(canvas,0,0);
    g.fillStyle='#061921ed';g.fillRect(0,322,640,38);
    g.fillStyle='#fff';g.font='16px monospace';
    g.fillText('М-01  /  '+time(stop.t,1)+'  /  '+zones[stop.i]+'  •  СИМУЛЯЦИЯ',14,347);
    stop.photo=photo.toDataURL('image/jpeg',.84);
  } catch {
    // Без WebGL доставляем данные осмотра, не заменяя их чужой фотографией.
    recorder=false;
  }
}

function launch3D(){
 if (sceneOpen) return;
 if(!window.tour){
 const panel=document.createElement('div');panel.id='theater';
 panel.setAttribute('role','dialog');
 panel.setAttribute('aria-label','Наблюдатель • 3D');
 panel.setAttribute('aria-modal','true');
 panel.innerHTML=`<canvas id="world"></canvas><div id="pins"></div>
 <div class="top3 row"><div class="logo"><i></i>КОНТУР <small>3.1</small></div><div class="cams">${['Облёт','Каретка','С борта'].map((t,i)=>'<button data-cam="'+i+'">'+t+'</button>').join('')}</div>
 <div><button id="light">Ночь</button> <button id="back">Карта 2D ×</button></div></div>
 <div id="hud"></div><div id="sight">＋</div>
 <div class="bottom3"><div class="row"><b id="leg"></b><span id="meter"></span></div><div class="bar"><i id="travel"></i></div>
 <div class="row"><div><button class="primary" id="start3">Начать рейс</button> <button id="next3">К точке →</button></div>
 <select aria-label="Скорость показа" id="speed3"><option value="10">×10</option><option value="30">×30</option><option value="60">×60</option><option value="120">×120</option></select>
 <button id="show3">▶ Автопоказ</button></div><small id="hint3"></small></div>`;
 document.body.append(panel);
 let api;try{api=studio($('world'))}catch(e){panel.remove();playing=false;render();alert(e.message);return}
 const {mesh,draw,frame,free}=api,{plant,base,carriage,subjects}=createScene(api),canvas=$('world');
 let cam=0,raf=0,yaw=-.48,pitch=.72,zoom=1,drag,auto=false,anchor=0,last=0,routeMesh,which,dirty=true;
 const closedMarker=mesh((B,C)=>{
   B(0,0,0,3.8,.55,.44,0xef554f);
   for(let j=-1;j<=1;j++)B(j,0,0,.33,.57,.46,0xffeee0);
 });
 const pins=points.map((p,i)=>{
 let el=document.createElement('div');el.className='pin';el.textContent=(i?i+'  ':'')+zones[i];$('pins').append(el);return el
 });
 function setCam(i){cam=i;dirty=true;panel.querySelectorAll('[data-cam]').forEach((el,k)=>el.classList.toggle('active',i===k));$('sight').hidden=i!==2}
 function manual(){auto=false;dirty=true}
 panel.querySelectorAll('[data-cam]').forEach((el,i)=>el.onclick=()=>{manual();setCam(i)});
 $('light').onclick=()=>{night=!night;dirty=true;$('light').textContent=night?'День':'Ночь'};
 $('back').onclick=()=>{
   sceneOpen=false;playing=false;
   cancelAnimationFrame(raf);
   panel.hidden=true;
   document.querySelector('main').inert=false;
   document.body.style.overflow='';
   render(); $('open3').focus();
 };
 canvas.addEventListener('webglcontextlost',()=>{
   if(sceneOpen) $('back').click();
   panel.remove(); window.tour=null;
   alert('Графический контекст потерян. Рейс на паузе, его можно продолжить на карте.');
 },{once:true});
 window.refreshScene=()=>{dirty=true;};
 $('speed3').onchange=e=>{rate=+e.target.value;manual()};
 $('start3').onclick=()=>{toggle();dirty=true};
 $('next3').onclick=()=>{manual();if(done)reset();else step();dirty=true};
 $('show3').onclick=()=>{
 if(auto){manual();return}
 if(done)reset();if(!run.t)return;auto=true;anchor=elapsed;playing=true;rate=30;$('speed3').value=rate;dirty=true
 };
 panel.addEventListener('keydown',e=>{if(e.key==='Escape')$('back').click()});
 canvas.onpointerdown=e=>{manual();setCam(0);drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag){yaw=drag[2]-(e.clientX-drag[0])*.008;pitch=Math.max(.16,Math.min(1.48,drag[3]+(e.clientY-drag[1])*.007));dirty=true}};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.onwheel=e=>{e.preventDefault();manual();setCam(0);zoom=Math.max(.32,Math.min(2,zoom*Math.exp(e.deltaY*.001)));dirty=true};
 window.addEventListener('resize',()=>dirty=true);
 function tick(now){
   if(!sceneOpen)return;
   raf=requestAnimationFrame(tick);
   const dt=Math.max(0,Math.min(.12,(now-last)/1000));
   last=now;
   if(!dirty&&!playing)return;
   if(playing)advance(elapsed+dt*rate);
   if(done)auto=false;
   if(auto){
     const q=(elapsed-anchor)/rate%24;
     const observing=run.stops.some(z=>z.t-elapsed<=20 && z.t-elapsed>=-32);
     setCam(observing?2:q<8?0:q<16?1:2);
     if(cam===0)yaw+=dt*.15;
   }
   dirty=false;
 let L=run.line;
 if(which!==run){
 if(routeMesh)free(routeMesh);which=run;
 routeMesh=mesh((B,C)=>{L.slice(1).forEach(({p},k)=>{
 let [x,z]=xy(p),[a,b]=xy(L[k].p);
 B((x+a)/2,8.79,(z+b)/2,Math.abs(a-x)+.32,.035,Math.abs(b-z)+.32,0x33ffca);
 C(x,8.82,z,.83,.08,0x30efbf,16)
 })})
 }
 const {p,dir,sw}=position(run,elapsed);
 const [x,z]=xy(p);
 const dx=Math.cos(dir),dz=Math.sin(dir);
 const ratio=canvas.clientHeight/Math.max(1,canvas.clientWidth);
 const d=zoom*Math.max(151,173*ratio);
 const at=run.stops.find(q=>q.t>=elapsed && q.t-elapsed<=INSPECT);
 const [ox,oz]=at?subjectOffset(at.i):[dx*.45,dz*.45];
 const eye=cam===0?[d*Math.cos(pitch)*Math.sin(yaw),d*Math.sin(pitch),d*Math.cos(pitch)*Math.cos(yaw)]:
   cam===1?[x-5*dx-4*dz,5.1,z-5*dz+4*dx]:[x,5.68,z];
 const aim=cam===0?[0,0,0]:cam===1?[x+dx,6.95,z+dz]:[x+ox,at?1:0,z+oz];
 const project=frame(eye,aim,night);
 if(!project)return;
 draw(base);draw(plant,0,0,0,0,1);draw(plant);draw(routeMesh);
 if(cam!==2){draw(carriage,x,0,z,dir,1);draw(carriage,x,0,z,dir)}
 if (run.blocked) {
   const [u,v]=xy(points[run.blocked]);
   draw(closedMarker,u,8.85,Math.sign(v)*2.5);
 }
 let checked=run.stops.filter(q=>q.t<=elapsed),current=checked.at(-1),next=run.stops[checked.length],hits=checked.filter(q=>q.hit);
 points.forEach((p,i)=>{
 let [u,v]=xy(p),el=pins[i];
 if(i)subjects(i,u,v,eventAt(round-Number(done),i,elapsed));
 let [px,py,depth]=project([u,i?9:10,v]);el.hidden=depth<1||cam===2||cam===1&&i!==next?.i||px<35||px>innerWidth-35||py<68||py>innerHeight-105;
 el.style.left=px+'px';el.style.top=py+'px';el.textContent=(i?i+'  ':'')+zones[i]+(i && i===run.blocked?' · закрыто':'');
 el.className='pin '+(i && i===run.blocked?'blocked':hits.some(h=>h.i===i)?'alert':next?.i===i?'focus':'')
 });
 let msg=sw?'Перевод стрелки С'+sw:done?'Стыковка · передано событий '+hits.length:current?.hit&&elapsed-current.t<110?'⚠ '+issues[current.i]:!run.t?'Резерв 20% недостижим':at?'Осмотр · '+zones[at.i]:next?'Цель · '+zones[next.i]:'Возврат · док D-01';
 $('hud').innerHTML='<div class="caption">НАБЛЮДАТЕЛЬ　/　М-01</div><h2>'+msg+'</h2><small>Симуляция　 ·　 '+(done?'Синхронизация завершена':'Событий на борту · '+hits.length)+'</small>';
 $('leg').textContent='Рейс '+(done?round:round+1)+'　 /　 '+checked.length+' из '+run.stops.length+' зон';
 $('meter').textContent=time(elapsed)+' / '+time(run.t)+'　 •　 АКБ '+fmt(100-power(c)*elapsed/36/available(c),1)+'%';
 $('travel').style.width=(run.t?elapsed/run.t*100:0)+'%';
 $('start3').textContent=done?'Новый рейс':playing?'Ⅱ Пауза':elapsed?'▶ Продолжить':'▶ Начать рейс';
 $('next3').textContent=done?'К плану':next?'К точке →':'На док →';
 $('show3').textContent=auto?'Отключить режиссуру':'▶ Автопоказ';
 for(let id of ['show3','start3','next3'])$(id).disabled=!run.t;
 $('hint3').textContent=done?'Отчёты доступны в журнале АРМ.':auto?'Вид меняется при осмотре и каждые 8 секунд в пути.':'Вращение — перетащить сцену • Масштаб — колесо • Выход — Esc'
 }
 window.tour=()=>{
   watch=true;tab=0;render();sceneOpen=true;
   panel.hidden=false;document.body.style.overflow='hidden';
   document.querySelector('main').inert=true;
   auto=false;setCam(0);$('speed3').value=rate;
   $('back').focus();last=performance.now();
   raf=requestAnimationFrame(tick);
 }
 }
 window.tour()
}
