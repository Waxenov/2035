let sceneOpen=false;
function launch3D(){
 if(!window.tour){
 const panel=document.createElement('div');panel.id='theater';
 panel.innerHTML=`<canvas id="world"></canvas><div id="pins"></div>
 <div class="top3 row"><div class="logo"><i></i>КОНТУР <small>3.0</small></div><div class="cams">${['Облёт','Каретка','С борта'].map((t,i)=>'<button data-cam="'+i+'">'+t+'</button>').join('')}</div>
 <div><button id="light">Ночь</button> <button id="back">Карта 2D ×</button></div></div>
 <div id="hud"></div><div id="sight">＋</div>
 <div class="bottom3"><div class="row"><b id="leg"></b><span id="meter"></span></div><div class="bar"><i id="travel"></i></div>
 <div class="row"><div><button class="primary" id="start3">Начать рейс</button> <button id="next3">К точке →</button></div>
 <select aria-label="Скорость показа" id="speed3"><option value="10">×10</option><option value="30">×30</option><option value="60">×60</option><option value="120">×120</option></select>
 <button id="show3">▶ Автопоказ</button></div><small id="hint3"></small></div>`;
 document.body.append(panel);
 let api;try{api=studio($('world'))}catch(e){panel.remove();alert(e.message);return}
 const {mesh,draw,frame,free}=api,{plant,base,person,carriage,bare,noVest}=factory(api),canvas=$('world');
 let cam=0,night=false,yaw=-.48,pitch=.72,zoom=1,drag,auto=false,anchor=0,last=0,routeMesh,which,dirty=true;
 const xy=p=>[(p[0]-400)/5,(p[1]-255)/5],pins=points.map((p,i)=>{
 let el=document.createElement('div');el.className='pin';el.textContent=(i?i+'  ':'')+zones[i];$('pins').append(el);return el
 });
 function setCam(i){cam=i;dirty=true;panel.querySelectorAll('[data-cam]').forEach((el,k)=>el.classList.toggle('active',i===k));$('sight').hidden=i!==2}
 function manual(){auto=false;dirty=true}
 panel.querySelectorAll('[data-cam]').forEach((el,i)=>el.onclick=()=>{manual();setCam(i)});
 $('light').onclick=()=>{night=!night;dirty=true;$('light').textContent=night?'День':'Ночь'};
 $('back').onclick=()=>{sceneOpen=false;playing=false;panel.hidden=true;document.body.style.overflow='';render()};
 $('speed3').onchange=e=>{rate=+e.target.value;manual()};
 $('start3').onclick=()=>{if(done)reset();playing=!playing;dirty=true};
 $('next3').onclick=()=>{manual();step();dirty=true};
 $('show3').onclick=()=>{
 if(auto){manual();return}
 if(done)reset();auto=true;anchor=elapsed;playing=true;rate=30;$('speed3').value=rate;dirty=true
 };
 window.addEventListener('keydown',e=>{if(sceneOpen&&e.key==='Escape')$('back').click()});
 canvas.onpointerdown=e=>{manual();setCam(0);drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag){yaw=drag[2]-(e.clientX-drag[0])*.008;pitch=Math.max(.16,Math.min(1.48,drag[3]+(e.clientY-drag[1])*.007));dirty=true}};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.onwheel=e=>{e.preventDefault();manual();setCam(0);zoom=Math.max(.32,Math.min(2,zoom*Math.exp(e.deltaY*.001)));dirty=true};
 window.addEventListener('resize',()=>dirty=true);
 const obstacle=mesh((B,C)=>{B(0,0,0,1.9,1.6,1.4,0xc1894e);for(let x of [-.65,.65])B(x,0,0,.1,1.62,1.44,0x523c2f)});
 const spill=mesh((B,C)=>{C(0,.04,0,1.25,.04,0x171f25);C(.7,.04,.65,.76,.045,0x222033)});
 const shield=mesh((B,C)=>{B(0,0,0,1.6,2.4,.45,0xb7c9d4);B(0,1.8,.24,.45,.4,.06,0xff9832)});
 function subjects(i,u,v){
 let w=u+2.55,r=v+(v>0?-2.5:2.5),hit=run.stops.some(h=>h.i===i&&h.hit);
 let model=hit?[null,bare,spill,obstacle,obstacle,noVest,obstacle][i]:person;
 if(hit&&i===3)draw(shield,w,0,r-1);
 draw(model,w,0,r,0,1);draw(model,w,0,r);
 return [w,i===2?.2:1.04,r]
 }
 function capture(z){
 let [u,v]=xy(points[z.i]),target=[u+2.55,z.i===2?.2:1.04,v+(v>0?-2.5:2.5)];
 frame([u,5.68,v],target,night);draw(base);draw(plant,0,0,0,0,1);draw(plant);subjects(z.i,u,v);
 let photo=document.createElement('canvas'),g=photo.getContext('2d');
 photo.width=480;photo.height=270;
 let w=Math.min(canvas.width,canvas.height*16/9),h=Math.min(canvas.height,canvas.width*9/16);
 g.drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,0,0,480,270);
 g.fillStyle='#061921db';g.fillRect(0,238,480,32);g.fillStyle='#fff';g.font='14px monospace';g.fillText('М-01  /  '+time(z.t)+'  /  '+zones[z.i]+'  •  СИМУЛЯЦИЯ',12,259);
 z.photo=photo.toDataURL('image/jpeg',.8)
 }
 function tick(now){
 if(!sceneOpen)return;
 requestAnimationFrame(tick);
 let dt=Math.min(.09,(now-last)/1000);last=now;
 if(!dirty&&!playing)return;
 if(playing)advance(elapsed+dt*rate);
 if(done)auto=false;
 if(auto){let q=(elapsed-anchor)/rate%24;setCam(q<8?0:q<16?1:2);if(cam===0)yaw+=dt*.15}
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
 let j=L.findIndex(q=>q.t>elapsed),a=L[j-1]||L.at(-1),b=L[j]||a,f=(elapsed-a.t)/(b.t-a.t||1);
 let [x,z]=xy(a.p.map((v,k)=>v+f*(b.p[k]-v)));
 let k=j<0?L.length-1:j;while(k>0&&L[k].p.join()==L[k-1].p.join())k--;
 let dir=k?Math.atan2(L[k].p[1]-L[k-1].p[1],L[k].p[0]-L[k-1].p[0]):0;
 let dx=Math.cos(dir),dz=Math.sin(dir),d=zoom*Math.max(151,173*canvas.clientHeight/canvas.clientWidth);
 let eye=cam===0?[d*Math.cos(pitch)*Math.sin(yaw),d*Math.sin(pitch),d*Math.cos(pitch)*Math.cos(yaw)]:cam===1?[x-5*dx-4*dz,5.1,z-5*dz+4*dx]:[x,5.68,z];
 for(let z of run.stops)if(z.hit&&z.t<=elapsed&&!z.photo&&!done)capture(z);
 let at=run.stops.find(q=>q.t>=elapsed&&q.t-elapsed<=20);
 let project=frame(eye,cam===2&&at?[x+2.55,1,z+(z>0?-2.5:2.5)]:cam===0?[0,0,0]:[x+dx*(cam===1?1:.45),cam===1?6.95:0,z+dz*(cam===1?1:.45)],night);
 if(!project)return;
 draw(base);draw(plant,0,0,0,0,1);draw(plant);draw(routeMesh);
 if(cam!==2){draw(carriage,x,0,z,dir,1);draw(carriage,x,0,z,dir)}
 let checked=run.stops.filter(q=>q.t<=elapsed),current=checked.at(-1),next=run.stops[checked.length],hits=checked.filter(q=>q.hit);
 points.forEach((p,i)=>{
 let [u,v]=xy(p),el=pins[i];
 if(i)subjects(i,u,v);
 let [px,py,depth]=project([u,i?9:10,v]);el.hidden=depth<1||cam!==0&&i!==next?.i||py<72||py>innerHeight-115;
 el.style.left=px+'px';el.style.top=py+'px';el.className='pin '+(hits.some(h=>h.i===i)?'alert':next?.i===i?'focus':'')
 });
 let msg=b.sw&&elapsed<b.t?'Перевод стрелки С'+b.sw:done?'Стыковка · передано событий '+hits.length:current?.hit&&elapsed-current.t<110?'⚠ '+issues[current.i]:!run.t?'Недостаточно энергии':next?'Цель · '+zones[next.i]:'Возврат · док D-01';
 $('hud').innerHTML='<div class="caption">НАБЛЮДАТЕЛЬ　/　М-01</div><h2>'+msg+'</h2><small>Симуляция　 ·　 '+(done?'Синхронизация завершена':'Событий на борту · '+hits.length)+'</small>';
 $('leg').textContent='Рейс '+(done?round:round+1)+'　 /　 '+checked.length+' из '+run.stops.length+' зон';
 $('meter').textContent=time(elapsed)+' / '+time(run.t)+'　 •　 АКБ '+fmt(100-power(c)*elapsed/36/available(c),1)+'%';
 $('travel').style.width=(run.t?elapsed/run.t*100:0)+'%';
 $('start3').textContent=done?'Новый рейс':playing?'Ⅱ Пауза':elapsed?'▶ Продолжить':'▶ Начать рейс';
 $('show3').textContent=auto?'Отключить режиссуру':'▶ Автопоказ';
 for(let id of ['show3','start3','next3'])$(id).disabled=!run.t;
 $('hint3').textContent=done?'Отчёты доступны в журнале АРМ.':auto?'Камера меняется каждые 8 секунд.':'Вращение — перетащить сцену • Масштаб — колесо • Выход — Esc'
 }
 window.tour=()=>{watch=true;tab=0;render();sceneOpen=true;panel.hidden=false;document.body.style.overflow='hidden';auto=false;setCam(0);$('speed3').value=rate;requestAnimationFrame(tick)}
 }
 window.tour()
}
