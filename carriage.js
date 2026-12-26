'use strict';
// Эскизная геометрия в мм. Ось Z направлена вверх. Эти же детали экспортируются в OBJ.
function carriageParts() {
  const parts=[];
  const box=(name,color,center,size,lift=0,side=0)=>
    parts.push({name,color,center,size,lift,side});
  const cylinder=(name,color,center,radius,length,axis,lift,side=0)=>
    parts.push({name,color,center,radius,length,axis,lift,side});
  const shell=0xbacbd3;
  // Передняя стенка занимает слой в 1 мм. Полоса и вставки делят границы
  // с панелями корпуса, ни одна наружная грань не нарисована дважды.
  box('case',shell,[0,.5,126],[420,239,92]);
  const face=(name,color,x1,x2,z1,z2)=>box(name,color,[(x1+x2)/2,-119.5,(z1+z2)/2],[x2-x1,1,z2-z1]);
  face('panel',shell,-210,210,80,108);
  face('panel',shell,-210,210,152,172);
  let edge=-210;
  for(let i=0;i<7;i++){
    const x=-155+13*i;
    face('panel',shell,edge,x-3,108,152);
    face('vent',0x273845,x-3,x+3,108,152);
    edge=x+3;
  }
  face('panel',shell,edge,210,108,152);
  box('band',0x16847f,[0,0,180],[420,240,16]);
  box('case',shell,[0,0,200],[420,240,24]);
  box('lid',0x455969,[0,0,220],[404,226,16],44);
  for(const sign of [-1,1]){
    box('fork',0x647988,[0,sign*94,258],[358,16,60],104,sign*52);
    for(const x of [-140,140]){
      cylinder('roller',0x314556,[x,sign*63,280],40,44,'y',104,sign*10);
      cylinder('axle',0x9babb0,[x,sign*93,280],14,30,'y',104,sign*95);
    }
  }
  cylinder('mount',0x455969,[0,0,63],70,34,'z',-38);
  cylinder('camera',0x718692,[0,0,32],49,28,'z',-84);
  cylinder('lens',0x143246,[0,0,9],32,18,'z',-126);
  return parts;
}
if(typeof module!=='undefined' && module.exports) module.exports=carriageParts;

let modelPanel;
function appendCarriageView() {
  if(modelPanel){ $('body').append(modelPanel); return; }
  const panel=document.createElement('section');
  panel.className='box pad assembly';
  panel.innerHTML=`
    <div class="row"><h2>Каретка М-01 · сборка в 3D</h2><small>420 × 240 × 320 мм</small></div>
    <div class="assembly-grid">
      <canvas tabindex="0" aria-label="Объёмная модель М-01. Вращение мышью или стрелками клавиатуры"></canvas>
      <div>
        <div class="views"><button>Общий вид</button><button>Снизу</button><button>Сверху</button><button>Сбоку</button></div>
        <label>Разнести узлы <input type="range" min="0" max="100" step="1" value="0" aria-label="Разнести узлы"></label>
        <p>Четыре ролика диаметром 80 мм установлены на двух боковых опорах. Расстояние между осями вдоль пути составляет 280 мм.</p>
        <p>Под корпусом находятся крепление, камера и объектив. Перетащите модель, чтобы осмотреть посадку узлов, или выберите вид кнопками.</p>
        <small>Эскиз компоновки без привода, внутренней разводки и крепежа. Размеры указаны для собранной каретки.</small>
      </div>
    </div>`;
  $('body').append(panel);
  const canvas=panel.querySelector('canvas'),range=panel.querySelector('input');
  let api;
  try {api=studio(canvas);}
  catch {canvas.replaceWith(Object.assign(document.createElement('p'),{textContent:'Для вращения модели нужен WebGL. Габариты и описание доступны справа или ниже.'}));panel.querySelectorAll('button,input').forEach(el=>el.disabled=true);modelPanel=panel;return;}
  canvas.addEventListener('webglcontextlost',()=>{
    canvas.replaceWith(Object.assign(document.createElement('p'),{textContent:'Модель приостановлена. Откройте инженерный центр повторно.'}));
    modelPanel=null;
  },{once:true});
  // Координаты студии — 1 единица на 100 мм, вертикаль Y.
  const meshes=carriageParts().map(part=>({
    ...part,
    mesh:api.mesh((B,C)=>{
      if(part.size){
        const [l,w,h]=part.size.map(v=>v/100);
        B(0,-h/2,0,l,h,w,part.color);
      }else{
        const r=part.radius/100,h=part.length/100;
        if(part.axis==='z')C(0,-h/2,0,r,h,part.color,40);
        else C(0,0,-h/2,r,h,part.color,40,2);
      }
    })
  }));
  const views=[[-.62,-.43],[0,-1.569],[0,1.569],[0,0]];
  let [yaw,pitch]=views[0],drag;
  function paintModel(){
    if(!canvas.isConnected)return;
    const spread=+range.value/100;
    const d=(5.65+spread*1.3)*Math.max(1,canvas.clientHeight/Math.max(1,canvas.clientWidth));
    const cp=Math.cos(pitch);
    if(!api.frame([d*cp*Math.sin(yaw),d*Math.sin(pitch),d*cp*Math.cos(yaw)],[0,0,0],false,false,[.045,.085,.116]))return;
    for(const m of meshes){
      const [x,y,z]=m.center;
      api.draw(m.mesh,x/100,(z-160+spread*m.lift)/100,-(y+spread*m.side)/100);
    }
  }
  function rotate(x,y){ yaw=x; pitch=Math.max(-1.569,Math.min(1.569,y)); paintModel(); }
  panel.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>rotate(...views[i]));
  canvas.onpointerdown=e=>{
    drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{if(drag)rotate(drag[2]-(e.clientX-drag[0])*.009,drag[3]+(e.clientY-drag[1])*.009)};
  canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
  canvas.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    rotate(yaw+(e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0),
      pitch+(e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0));
  };
  range.oninput=paintModel;
  const observer=new ResizeObserver(paintModel);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost',()=>observer.disconnect(),{once:true});
  modelPanel=panel;paintModel();
}
