'use strict';
const $=id=>document.getElementById(id);
const fmt=(x,n=0)=>x.toLocaleString('ru-RU',{maximumFractionDigits:n});
function time(seconds,decimals=0) {
  const scale=10**decimals, ticks=Math.round(seconds*scale);
  const rest=ticks%(60*scale);
  const fraction=rest%scale ? ','+String(rest%scale).padStart(decimals,'0') : '';
  return Math.floor(ticks/scale/60)+':'+String(Math.floor(rest/scale)).padStart(2,'0')+fraction;
}
const titles=['Обзор','Инженерный центр','Эксперимент','Журнал'];
const line=(a,b)=>'<div class="row line"><span class="dim">'+a+'</span><span>'+b+'</span></div>';
const bar=(v,color='#66edc2')=>'<div class="bar"><i style="width:'+Math.min(100,v)+'%;background:'+color+'"></i></div>';
let {c,policy,blocked,s,round,log,manifests}=restore();
let tab=0,watch=true,elapsed=0,playing=false,done=false,rate=60,n=30;
let run=trip(c,s,policy,round,blocked);

$('mode').innerHTML=sessionOnly ?
  '<span>Контрольный показ · временный журнал, без сохранения</span><a href="./index.html">Вернуться к рабочему журналу</a>' :
  '<span>М-01 · автономная инспекция</span><a href="./index.html?demo=1" target="_blank" rel="noopener">Показ с начала в отдельной вкладке ↗</a>';
warnStorage();
function navigate(i) {
  if (i!==0) playing=false;
  tab=i;
  if (tab===3) { filterRound=0; filterDecision=-1; pageNumber=0; }
  render();
}
function openManifest() {
  navigate(3);
  filterRound=round;
  journal();
}
function stats(items) {
  $('stats').innerHTML=items.map(([a,b])=>'<div><small>'+a+'</small><strong>'+b+'</strong></div>').join('');
}
function options(arr,k) {
  return arr.map((v,i)=>'<option value="'+i+'" '+(i===k?'selected':'')+'>'+v+'</option>').join('');
}
function render() {
  $('nav').innerHTML=titles.map((v,i)=>'<button '+(tab===i?'aria-current="page" class="active"':'')+
    ' onclick="navigate('+i+')">'+v+(i===3?' · '+log.length:'')+'</button>').join('');
  $('head').innerHTML='<h1>'+['Патрулирование','Энергия и запас хода','Сравнение маршрутов','Журнал поста'][tab]+'</h1>'+
    (tab===0?'<div class="inline"><button aria-pressed="'+watch+'" class="'+(watch?'active':'')+'" onclick="watch=true;render()">Наблюдатель</button>'+
      '<button aria-pressed="'+(!watch)+'" class="'+(!watch?'active':'')+'" onclick="watch=false;render()">Оператор</button></div>':
    '<small>Учебная площадка　 /　 6 зон контроля</small>');
  if (tab===1) return engineering();
  if (tab===2) return comparison();
  if (tab===3) return journal();
  $('body').innerHTML=`<div class="layout"><section class="box">
    <div class="row maphead"><h2>Сеть 650 м · 4 стрелки</h2><small>План маршрута　 <b>●</b> док　 <span class="amber">●</span> событие</small></div>
    <svg class="map" viewBox="0 0 800 510" role="img" aria-label="Учебный план завода">${campus()}<g id="overlay"></g></svg>
    <div class="controls">
      <button id="go" class="primary" onclick="toggle()"></button>
      <button id="step" onclick="step()">Следующая точка</button>
      <select aria-label="Ускорение" onchange="rate=+this.value">${[10,30,60,120].map(v=>'<option '+(v===rate?'selected':'')+' value="'+v+'">× '+v+'</option>').join('')}</select>
      <button id="cancel" onclick="cancelTrip()">Сброс рейса</button>
    </div>
  </section>
  <section class="box pad">
    <div class="row"><span class="caption">МОНОРЕЛЬС　 М-01</span><small id="status"></small></div>
    <select style="width:100%;margin-top:10px" id="switchLock" aria-label="Доступность ветвей" onchange="changeLock(+this.value)">
      <option value="0">Все ветви доступны</option>
      ${branches.map((k,i)=>'<option value="'+k+'" '+(blocked===k?'selected':'')+'>С'+(i+1)+' прямо • без зоны «'+zones[k]+'»</option>').join('')}
    </select>
    <div id="panel">
      <h2 id="flight" style="margin:10px 0"></h2>
      <div class="row"><small id="levelLabel"></small><b id="level"></b></div>
      <div class="bar"><i id="battery"></i></div>
      <select id="policy" style="width:100%" aria-label="Алгоритм" onchange="choosePolicy(+this.value)">${options(policies,policy)}</select>
      <div class="notice" id="message"></div>
      <div class="row"><h2>Осмотры · ${run.turns} переводов</h2><small>мин:с</small></div>
      <div id="itinerary"></div>
      <p id="returnInfo"></p>
    </div>
  </section></div>`;
  paint();
}

function reset() {
  playing=false;
  elapsed=0;
  done=false;
  run=trip(c,s,policy,round,blocked);
  render();
}
function canReplace() {
  return done || !elapsed || confirm('Сбросить незавершённый рейс? Записи на борту не попадут в журнал.');
}
function cancelTrip() {
  playing=false;
  if (canReplace()) reset();
  else paint();
}
function choosePolicy(i) {
  if (!validPolicy(i) || !canReplace()) return;
  policy=i; tab=0; save(); reset();
}
function changeLock(i) {
  if (!validLock(i) || elapsed && !done) return;
  blocked=i; save(); reset();
}
function toggle() {
  if (done) reset();
  playing=!!run.t && !playing;
  if (!sceneOpen) paint();
}
function step() {
  if (done) reset();
  playing=false;
  advance(run.stops.find(z=>z.t>elapsed)?.t??run.t);
}
function advance(t) {
  if (!run.t || done) { playing=false; return; }
  const prev=elapsed;
  elapsed=Math.min(t,run.t);
  for (const z of run.stops) {
    if (z.hit && z.t>prev && z.t<=elapsed) captureEvidence(z);
  }
  if (elapsed>=run.t) {
    playing=false; done=true; round++;
    learn(s,run);
    receive(run,round);
    save(); render();
  } else if (tab===0 && !sceneOpen) paint();
}
setInterval(()=>{if (playing && !sceneOpen) advance(elapsed+rate/10);},100);
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && playing) {
    playing=false;
    if (sceneOpen) window.refreshScene?.();
    else if (!tab) paint();
  }
});

function paint() {
  const {stops,t,line:L,m,wh}=run,away=(playing || elapsed>0) && !done;
  const visible=watch || !away,checked=stops.filter(z=>z.t<=elapsed),hits=checked.filter(z=>z.hit);
  const pct=100-power(c)*elapsed/36/available(c);
  const {p,sw,inspect}=position(run,elapsed);
  stats([['Длина маршрута',fmt(m,1)+' м'],['План осмотра',stops.length+' из 6 зон'],
    ['Время рейса · мин:с',time(t)],['Расход за рейс',fmt(wh,2)+' Вт·ч']]);
 let labels=points.map(([x,y],i)=>{
 let missed=i && !run.route.includes(i),hit=visible&&hits.some(z=>z.i===i),color=missed?'#ff9797':hit?'#ffb664':!i||visible&&checked.some(z=>z.i===i)?'#66edc2':'#c3d6e0',u=i===0?88:i===3?703:x,v=y===90?55:y===420?452:y-37;
 return `<circle cx="${x}" cy="${y}" r="8" fill="#0c1922" stroke="${color}" stroke-width="3"/><g transform="translate(${u} ${v})"><rect x="-72" y="-16" width="144" height="31" rx="6" fill="#101d27" stroke="#44606d"/><text font-size="16" text-anchor="middle" y="5" fill="${color}">${i?i+' · ':''}${zones[i]}</text></g>`}).join('');
 $('overlay').innerHTML='<path d="M80 255H720 M232 255V90 M248 255V420 M552 255V420 M568 255V90" fill="none" stroke="#718a9c" stroke-width="9"/>'+branches.map((k,i)=>'<circle cx="'+points[k][0]+'" cy="255" r="7" fill="'+(blocked===k?'#fe605a':visible&&sw===i+1?'#66edc2':'#ffb560')+'"/><text x="'+points[k][0]+'" text-anchor="middle" y="'+(points[k][1]<255?234:284)+'" fill="white" font-size="15">С'+(i+1)+'</text>').join('')+`<polyline points="${L.map(q=>q.p).join(' ')}" fill="none" stroke="#84ace4" stroke-width="4" stroke-dasharray="8 7"/>`+(visible?`<polyline points="${L.filter(q=>q.t<=elapsed).map(q=>q.p).concat([p]).join(' ')}" fill="none" stroke="#66edc2" stroke-width="4"/>`:'')+labels+(visible?`<g transform="translate(${p.join(' ')})"><circle r="26" fill="#66edc233" stroke="#66edc2"/><rect x="-16" y="-12" width="32" height="24" rx="6" fill="white"/><circle r="9" fill="#10232c"/><circle r="5" fill="#44eebe"/></g>`:'');

  $('go').textContent=!t?'Старт недоступен':done?'Новый рейс':playing?'Ⅱ Пауза':elapsed?'▶ Продолжить':'▶ Начать обход';
  $('go').disabled=$('step').disabled=!t;
  $('step').textContent=done?'К плану':checked.length===stops.length?'На док':'Следующая точка';
  $('step').onclick=done?reset:step;
  $('switchLock').disabled=$('policy').disabled=away;
  $('status').textContent=away?'Вне связи':'Док D-01';
  $('flight').textContent='Рейс № '+(done?round:round+1)+' · '+time(elapsed)+' / '+time(t);
  $('levelLabel').textContent=visible?'Заряд по модели':'Прогноз заряда';
  $('level').textContent=fmt(pct,1)+' %';
  $('battery').style.width=pct+'%';
  $('message').innerHTML=!t?'Энергии не хватает на осмотр и возврат с резервом 20 %. <button onclick="navigate(1)">Изменить параметры</button>':
    done?'<div class="outcome">Док · событий '+hits.length+'<button onclick="openManifest()">Отчёт за рейс →</button></div>':
    !away?'План готов. Каретка осматривает зоны сверху.':
    !watch?'Виден только план. Записи поступят после стыковки.':
    (sw?'Перевод С'+sw:inspect?'Осмотр · '+zones[inspect]:checked.length===stops.length?'Возврат к доку':'В пути')+
      ' · на борту событий '+hits.length;
  const next=stops[checked.length];
  $('itinerary').innerHTML=stops.map(z=>{
    const seen=visible && checked.includes(z);
    const current=visible && away && next===z;
    return `<div class="stop ${seen?'checked':current?'current':''}">
      <span class="number">${z.i}</span>${zones[z.i]}
      <small class="${seen&&z.hit?'amber':''}">${seen?z.hit?'Событие':'✓':''}　${time(z.t,1)}</small></div>`;
  }).join('')+nodes.filter(i=>!run.route.includes(i)).map(i=>
    '<div class="stop miss"><span class="number">'+i+'</span>'+zones[i]+'<small>'+omission(i,blocked)+'</small></div>').join('');
  $('returnInfo').textContent=t?'На доке останется '+fmt(100-100*wh/available(c),1)+' %'+
    (done?'. Перед новым рейсом — полная зарядка.':' · резерв 20 %'):'Выезд отменён';
}

const presets=[
  ['Контрольный',defaults],
  ['Холод · 2 А·ч',{...defaults,ah:2,temp:-15}],
  ['Малая батарея',{...defaults,ah:1,w:75,speed:.8}],
  ['Без выезда',{...defaults,ah:1,temp:-35,w:250,speed:.3}]
];
function preset(i) {
  for (const [k,v] of Object.entries(presets[i][1])) $('input-'+k).value=v;
  recalc();
}
function engineering() {
  const labels={ah:'Ёмкость АКБ, А·ч',speed:'Скорость, м/с',temp:'Температура, °C',w:'Мощность без обогрева, Вт'};
  $('body').innerHTML=`<div class="twocol"><section class="box pad">
    <h2>Параметры каретки</h2>
    <div id="presets">${presets.map(([name],i)=>'<button onclick="preset('+i+')">'+name+'</button>').join('')}</div>
    ${Object.entries(limits).map(([k,[min,max,step]])=>`
      <label class="row">${labels[k]}<b id="${k}"></b>
      <input id="input-${k}" aria-label="${labels[k]}" type="range" min="${min}" max="${max}" step="${step}" value="${c[k]}" oninput="recalc()"></label>`).join('')}
    <button class="primary" onclick="apply()">Применить к плану</button>
    <p>Применение настроек создаёт план от дока. Журнал и положение стрелок сохраняются.</p>
    </section><section id="calc" class="box pad"></section></div>`;
  recalc();
  appendCarriageView();
}
function draft() {
  return Object.fromEntries(Object.keys(limits).map(k=>[k,+$('input-'+k).value]));
}
function apply() {
  const v=draft();
  if (!validConfig(v) || !canReplace()) return;
  c=v; tab=0; save(); reset();
}
function recalc() {
  const v=draft();
  Object.keys(v).forEach(k=>$(k).textContent=fmt(v[k],1));
  const e=available(v), w=power(v), r=trip(v,s,policy,round,blocked);
  const limit=budget(v)/w*3600, target=trip(v,s,3,round,blocked);
  const extra=r.stops.length===target.stops.length ? r.wh-target.wh : 0;
  const missed=nodes.filter(i=>!r.route.includes(i)).map(i=>zones[i]+' ('+omission(i,blocked)+')');
  stats([['Энергия АКБ',fmt(e,1)+' Вт·ч'],['Потребление',fmt(w,1)+' Вт'],['До резерва',fmt(limit/60,1)+' мин'],['Без остановок',fmt(limit*v.speed)+' м']]);
  $('calc').innerHTML='<h2>Расчёт рейса · '+policies[policy]+'</h2>'+
    line('Зоны по плану',r.stops.length+' / 6')+line('Путь с возвратом',fmt(r.m,1)+' м')+
    line('Движение / осмотры / стрелки',fmt(r.m/v.speed,1)+' / '+20*r.stops.length+' / '+5*r.turns+' с')+
    line('Расход / бюджет',fmt(r.wh,2)+' / '+fmt(budget(v),2)+' Вт·ч')+bar(r.wh/budget(v)*100)+
    '<div class="notice">'+(!r.t?'Выезд невозможен с резервом 20%.':!missed.length?'Все точки доступны с резервом 20%.':
      'Пропуски · '+missed.join(', '))+
    (target.stops.length>r.stops.length?'<p>«По охвату» даёт охват '+target.stops.length+' из 6 зон при тех же настройках.</p>':
      extra>.001?'<p>«По охвату» при том же числе точек сэкономит '+fmt(extra,2)+' Вт·ч.</p>':'')+'</div>'+
    '<h2>Математическая модель</h2><p>E = 24 · Q · (1 − 0,005 · max(0, 10 − T))<br>P = P₀ + 1,2 · max(0, 5 − T)</p>'+
    '<p>t = L / v + 20 · N + 5 · S = '+fmt(r.t,1)+' с<br>Расход = P · t / 3600 = '+fmt(r.wh,2)+' Вт·ч</p>'+
    '<small>Q — ёмкость, T — температура, L — путь в метрах, N — число осмотров, S — число переводов. Напряжение 24 В. Коэффициенты холода условные. Мощность постоянна, влияние скорости на тягу отдельно не моделируется.</small>';
}

function overlapTable(a,b) {
  const {rows,totals}=overlap(a,b);
  const t=totals;
  const row=({i,windows,common,left,right,missed})=>
    '<tr><th scope="row">'+(i?zones[i]:'Всего')+'</th>'+
    [windows,common,left,right,missed].map(x=>'<td>'+x+'</td>').join('')+'</tr>';
  return `<section class="box pad match">
    <h2>Какие события заметили обе стратегии</h2>
    <p>Из ${t.windows} событий обе стратегии заметили ${t.common}. Только «По риску» — ${t.left}, только «По охвату» — ${t.right}. Обе пропустили ${t.missed}. Совпадение проверяется по номеру рейса и зоне.</p>
    <div role="region" aria-label="События по зонам" tabindex="0">
      <table><thead><tr><th>Зона</th><th>События</th><th>Обе</th><th>Только по риску</th><th>Только по охвату</th><th>Обе пропустили</th></tr></thead>
      <tbody>${rows.map(row).join('')}</tbody><tfoot>${row(totals)}</tfoot></table>
    </div>
    <small>График осмотров определяет, в какие временные окна попадает каретка. У двух маршрутов может совпасть число срабатываний при разном составе событий.</small>
    </section>`;
}
function comparison() {
  const results=policies.map((_,i)=>experiment(c,i,n,blocked));
  const first=results[0];
  stats([['Рейсы на стратегию',first.departures],['Событий в сценарии',first.total],['Резерв батареи','20 %'],['Время на точку','20 с']]);
  if (!first.departures) {
    $('body').innerHTML='<section class="box pad"><h2>Ни один рейс не может начаться</h2><p>Энергии не хватает на осмотр и возврат. Нулевые рейсы не учитываются в статистике.</p><button onclick="navigate(1)">Изменить параметры</button></section>';
    return;
  }
  $('body').innerHTML=`<div class="row">
    <span>${fmt(c.ah,1)} А·ч · ${c.temp} °C · ${fmt(c.speed,1)} м/с · ${fmt(power(c),1)} Вт · ${blocked?omission(blocked,blocked)+' · без зоны «'+zones[blocked]+'»':'все ветви открыты'}</span>
    <select aria-label="Число рейсов" onchange="n=+this.value;comparison()">
      ${[10,30,100].map(v=>'<option '+(n===v?'selected':'')+' value="'+v+'">'+v+' рейсов</option>').join('')}
    </select></div>
    <p class="explain">Стратегии проверяются на одних и тех же временных окнах. Пропуски разделены на события вне маршрута и события, не совпавшие со временем осмотра.</p>
    <div class="missions">${results.map((r,i)=>`<section class="box pad ${policy===i?'highlight':''}">
      <h2>${policies[i]}</h2><p>Замечено событий</p>
      <strong>${r.hits} / ${r.total}</strong>
      ${bar(r.hits/r.total*100,['#8ca6c8','#f4bd78','#66edc2','#b9acff'][i])}
      ${line('Вне маршрута',r.excluded)+line('В другое время',r.total-r.hits-r.excluded)+
      line('Осмотры',r.visits+' / '+n*nodes.length)+line('Путь',fmt(r.m/1000,2)+' км')+
      line('Энергия',fmt(r.wh,1)+' Вт·ч')+line('До дока · среднее',r.delay===null?'—':time(r.delay))+
      line('На событие',r.hits?fmt(r.wh/r.hits,2)+' Вт·ч':'—')}
      <button onclick="choosePolicy(${i})">Запланировать рейс</button></section>`).join('')}</div>
    ${overlapTable(results[2],results[3])}
    <div class="comparison-foot"><section class="box pad">
      <h2>Как читать результат</h2>
      <p>Приоритет по риску учитывает историю и расстояние. Режим «По охвату» перебирает допустимые пути, выбирает максимум осмотров, затем наименьший расход. При равенстве выше ценится ранний осмотр приоритетных зон.</p>
      <p>Каждый опыт начинается с чистой истории и полной батареи. Время подзарядки не учитывается. Задержка считается от фиксации до возврата на док, в минутах и секундах.</p>
      <small>Число событий зависит от сценария. Модель не оценивает точность распознавания. Выбор стратегии на стенде сохранит историю действий оператора в журнале.</small>
    </section><section class="box pad"><h2>Приоритеты следующего рейса на стенде</h2>
    ${nodes.map(i=>'<div class="row">'+zones[i]+'<b>'+risk(i,s)+' / 100</b></div>'+bar(risk(i,s))).join('')}
    <small>45% — заданная опасность, 30% — сглаженная доля срабатываний, 25% — давность до трёх рейсов. Каждые три пропущенных рейса дают 40 дополнительных баллов. В режиме «По риску» каждый метр до цели стоит 0,065 балла.</small></section></div>`;
}
render();
