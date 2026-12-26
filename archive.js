'use strict';
// Подтверждённые записи отделены от текущего задания. Старый журнал v3
// читается без восстановления неизвестных тогда пропусков или параметров.
const decisions = ['На проверке','Подтверждено','Отклонено'];
const archiveKey = 'konturRail3';
const frameLimit = 36;
const sessionOnly = new URLSearchParams(location.search).get('demo')==='1';
let storageWarning='', revision='', readOnly=false;
const validPolicy = value => Number.isInteger(value) && !!policies[value];
const validLock = value => value===0 || branches.includes(value);
const seconds = value => Number.isFinite(value) && value>=0 && value<1e6;
const natural = value => Number.isSafeInteger(value) && value>=0;
const validPhoto = value => typeof value==='string' && value.length<500000 &&
  /^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(value);

function decode(raw) {
  const d=JSON.parse(raw);
  if (!validConfig(d.c) || !natural(d.round) || !validPolicy(d.policy) ||
      !validLock(d.blocked ?? 0) || !Array.isArray(d.log) ||
      !['age','hits','visits'].every(k=>Array.isArray(d.s?.[k]) && d.s[k].length===7 &&
        d.s[k].every(v=>natural(v) && v<=d.round)) ||
      nodes.some(i=>d.s.hits[i]>d.s.visits[i])) throw Error('Параметры');
  const ids=new Set();
  const validRound=r=>natural(r) && r>0 && r<=d.round;
  const log=d.log.map((e,j)=>{
    const {r,i,t,delay,status}=e;
    const id=r+'-'+i;
    if (!validRound(r) || !nodes.includes(i) || ids.has(id) || !seconds(t) ||
        !seconds(delay) || !decisions.includes(status)) throw Error('Событие');
    ids.add(id);
    return {r,i,t,delay,status,id,photo:j<frameLimit && validPhoto(e.photo) ? e.photo : undefined};
  });
  const rounds=new Set();
  const manifests=(d.manifests??[]).map(item=>{
    const {r,t,m,wh,policy,blocked,visits}=item;
    if (!validRound(r) || rounds.has(r) || !seconds(t) || !seconds(m) || !seconds(wh) || !validPolicy(policy) ||
        !validLock(blocked) || !Array.isArray(visits) || !visits.length || visits.length>6 ||
        new Set(visits.map(v=>v.i)).size!==visits.length ||
        !visits.every(v=>nodes.includes(v.i) && v.i!==blocked && seconds(v.t) && v.t>0 && v.t<=t)) throw Error('Маршрут');
    rounds.add(r);
    return {r,t,m,wh,policy,blocked,visits:visits.map(({i,t})=>({i,t}))};
  });
  const stopsById=new Map(manifests.flatMap(m=>m.visits.map(v=>[m.r+'-'+v.i,v.t])));
  if (log.some(e=>rounds.has(e.r) && stopsById.get(e.id)!==e.t)) throw Error('Связь с рейсом');
  return {c:d.c,policy:d.policy,s:d.s,round:d.round,blocked:d.blocked??0,log,manifests};
}

function restore() {
  const fresh={c:{...defaults},policy:2,blocked:0,s:empty(),round:0,log:[],manifests:[]};
  if (sessionOnly) return fresh;
  try {
    const raw=localStorage.getItem(archiveKey);
    if (!raw) return fresh;
    const data=decode(raw);
    revision=JSON.parse(raw).revision??'';
    return data;
  } catch {
    readOnly=true;
    storageWarning='Не удалось прочитать журнал. Работа продолжается в памяти без перезаписи данных браузера. Выгрузите новые записи перед закрытием.';
    return fresh;
  }
}
function warnStorage() {
  const el=document.getElementById('storage');
  el.hidden=!storageWarning;
  el.textContent=storageWarning;
}
function save() {
  for (let j=frameLimit;j<log.length;j++) delete log[j].photo;
  if (sessionOnly || readOnly) return;
  try {
    const prev=localStorage.getItem(archiveKey);
    if ((prev ? JSON.parse(prev).revision??'' : '')!==revision) {
      readOnly=true;
      storageWarning='Журнал изменён в другой вкладке. Здесь сохранение остановлено. Скачайте CSV и обновите страницу.';
    } else {
      const next=Date.now()+'-'+Math.random();
      const data={revision:next,c,policy,blocked,s,round,log,manifests};
      try {
        localStorage.setItem(archiveKey,JSON.stringify(data));
        storageWarning='';
      } catch {
        // При нехватке места оставляем весь журнал и решения, без снимков.
        localStorage.setItem(archiveKey,JSON.stringify(data,(k,v)=>k==='photo'?undefined:v));
        storageWarning='Мало места. Журнал и решения сохранены без изображений.';
      }
      revision=next;
    }
  } catch {
    storageWarning='Браузер не сохранил изменения. Выгрузите CSV до закрытия страницы.';
  }
  warnStorage();
}

function receive(run,r) {
  manifests.unshift({r,t:run.t,m:run.m,wh:run.wh,policy:run.policy,blocked:run.blocked,
    visits:run.stops.map(({i,t})=>({i,t}))});
  log.unshift(...run.stops.filter(z=>z.hit).map(z=>({
    id:r+'-'+z.i,r,photo:z.photo,i:z.i,t:z.t,delay:run.t-z.t,status:decisions[0]
  })));
}
function omission(i,lock) {
  return i===lock ? 'С'+(branches.indexOf(i)+1)+' прямо' : 'Лимит энергии';
}
function checksOf(m,byId=new Map(log.map(e=>[e.id,e]))) {
  return nodes.map(i=>{
    const visit=m.visits.find(v=>v.i===i);
    const event=byId.get(m.r+'-'+i);
    const result=!visit ? 'Пропуск · '+omission(i,m.blocked) : event ? issues[i] : 'Осмотрено без событий';
    return {i,t:visit?.t,event,result};
  });
}

let filterRound=0,filterDecision=-1,pageNumber=0;
const pageSize=9;
function journal() {
  const selected=manifests.find(m=>m.r===filterRound);
  const items=filterRound ? log.filter(z=>z.r===filterRound) : log;
  const visible=items.filter(z=>filterDecision===-1 || z.status===decisions[filterDecision]);
  const pages=Math.max(1,Math.ceil(visible.length/pageSize));
  pageNumber=Math.min(pageNumber,pages-1);
  stats([['Завершено рейсов',round],['События · выборка',items.length],
    ['На проверке',items.filter(z=>z.status===decisions[0]).length],
    ['Подтверждено',items.filter(z=>z.status===decisions[1]).length]]);
  const rounds=Array.from(new Set([...manifests,...log].map(z=>z.r))).sort((a,b)=>b-a);
  const card=z=>`<article class="event">
    ${z.photo?'<img alt="Кадр учебной сцены" src="'+z.photo+'">':'<div class="no-photo">Кадр недоступен</div>'}
    <div><small>М-01 · Рейс ${z.r} · ${time(z.t,1)} от старта</small>
    <h2>${issues[z.i]}</h2><p>${zones[z.i]} · до дока ${time(z.delay,1)}</p></div>
    <label>Решение <select aria-label="Решение ${z.id}" onchange="decide('${z.id}',this.value)">
    ${decisions.map(v=>'<option '+(z.status===v?'selected':'')+'>'+v+'</option>').join('')}</select>
    <b class="print-only">${z.status}</b></label></article>`;
  $('body').innerHTML=`<section class="box pad">
    <div class="row"><h2>Пост D-01 · ${filterRound?'рейс № '+filterRound:'все рейсы'}</h2>
    <div class="row filters"><select aria-label="Рейс" onchange="filterRound=+this.value;pageNumber=0;journal()">
    <option value="0">Все рейсы</option>${rounds.map(i=>'<option value="'+i+'" '+(i===filterRound?'selected':'')+'>№ '+i+'</option>').join('')}</select>
    <select aria-label="Статус" onchange="filterDecision=+this.value;pageNumber=0;journal()">
    <option value="-1">Все решения</option>${options(decisions,filterDecision)}</select>
    <button onclick="exportJournal()" ${round?'':'disabled'}>Скачать CSV</button>
    <button onclick="window.print()">Печать / PDF</button></div></div>
    ${selected?summaryOf(selected):filterRound?'<p>Старый рейс. Известны только зарегистрированные события.</p>':''}
    <p>Показано событий · ${visible.length} из ${items.length}. ${filterDecision>=0?'Решение · '+decisions[filterDecision]+'. ':''}
    <span class="journal-help">Снимки хранятся для последних ${frameLimit} карточек при наличии 3D. Решения не меняют учебный сценарий.</span></p>
    ${visible.length?visible.map((z,j)=>'<div class="'+(Math.floor(j/pageSize)===pageNumber?'':'print-only')+'">'+card(z)+'</div>').join(''):
      '<div class="notice">'+(!round?'После возврата на док здесь появятся результаты.':!items.length?'Событий не зарегистрировано.':'Подходящих карточек нет.')+'</div>'}
    ${pages>1?'<div class="controls"><button onclick="journalPage(-1)" '+(!pageNumber?'disabled':'')+'>← Назад</button> '+(pageNumber+1)+' / '+pages+' <button onclick="journalPage(1)" '+(pageNumber+1===pages?'disabled':'')+'>Далее →</button></div>':''}
    <small class="journal-help">CSV содержит все шесть зон каждого выбранного рейса независимо от фильтра решений. Длина и расход относятся ко всему рейсу. В старых рейсах доступны только события.</small>
    </section>`;
}
function journalPage(delta) {
  pageNumber+=delta;
  journal();
  $('head').scrollIntoView();
}
function decide(id,value) {
  const z=log.find(e=>e.id===id);
  if (z && decisions.includes(value)) { z.status=value; save(); journal(); }
}
function summaryOf(m) {
  return `<div class="notice">${policies[m.policy]} · ${m.visits.length} из 6 зон · ${fmt(m.m,1)} м · ${time(m.t)} · ${fmt(m.wh,2)} Вт·ч</div>
    <div class="zones">${checksOf(m).map(({i,t,event,result})=>`
      <div><strong>${zones[i]} ${t?time(t,1):''}</strong>
      <span class="${!t?'miss':event?'amber':'dim'}">${result}</span></div>`).join('')}</div>`;
}
function exportJournal() {
  const byId=new Map(log.map(e=>[e.id,e]));
  const known=new Set(manifests.map(m=>m.r));
  const rows=[['Симуляция М-01 · рейс','Стратегия','Зона','Осмотр, с','Результат','Решение','До дока, с','Весь рейс, м','Весь рейс, Вт·ч']];
  for (const m of manifests) {
    if (filterRound && m.r!==filterRound) continue;
    for (const {i,t,event,result} of checksOf(m,byId)) {
      rows.push([m.r,policies[m.policy],zones[i],t,result,event?.status,event?.delay,m.m,m.wh]);
    }
  }
  for (const z of log) if (!known.has(z.r) && (!filterRound || z.r===filterRound)) {
    rows.push([z.r,'',zones[z.i],z.t,issues[z.i],z.status,z.delay,'','']);
  }
  const csv=rows.map(row=>row.map(v=>'"'+(typeof v==='number'?fmt(v,3).replace(/\s/g,''):(v??'')).replaceAll('"','""')+'"').join(';')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  a.download='Kontur-'+(filterRound||'all')+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
