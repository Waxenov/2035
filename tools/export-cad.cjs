'use strict';
// Запуск из корня проекта. Node.js, без сторонних пакетов.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const parts=require('../carriage.js')();
const colors=[...new Set(parts.map(p=>p.color))];
const nameOf=c=>'M_'+c.toString(16).padStart(6,'0');
const mtl=colors.map(c=>{
  const rgb=[16,8,0].map(bits=>(((c>>bits)&255)/255).toFixed(6));
  return 'newmtl '+nameOf(c)+'\nKd '+rgb.join(' ')+'\nKs 0.12 0.12 0.12\nNs 32\nillum 2\n';
}).join('\n');
function vertices(part){
  const [x,y,z]=part.center;
  if(part.size){
    const [l,w,h]=part.size;
    return [-1,1].flatMap(k=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*l/2,y+j*w/2,z+k*h/2]));
  }
  const {length,radius,axis}=part;
  return [-1,1].flatMap(j=>Array.from({length:40},(_,i)=>{
    const u=radius*Math.cos(i*Math.PI/20),v=radius*Math.sin(i*Math.PI/20);
    return axis==='y'?[x+u,y+j*length/2,z-v]:[x+u,y+v,z+j*length/2];
  }));
}
const obj=['# M-01 | mm | Z up','mtllib M01.mtl'];
const all=[];
for(const [n,p] of parts.entries()){
  const vs=vertices(p),index=1+all.length,k=vs.length/2;
  const ring=Array.from({length:k},(_,i)=>i);
  const faces=[ring.slice().reverse(),ring.map(i=>i+k),...ring.map(i=>[i,(i+1)%k,(i+1)%k+k,i+k])];
  const edges=new Set();
  for(const face of faces)for(const [j,i] of face.entries()){
    const step=i+' '+face[(j+1)%face.length];
    assert.ok(!edges.has(step));edges.add(step);
  }
  for(const e of edges)assert.ok(edges.has(e.split(' ').reverse().join(' ')));
  assert.equal(vs.length-edges.size/2+faces.length,2);
  obj.push('o '+p.name+n,'usemtl '+nameOf(p.color),'s off',
    ...vs.map(v=>'v '+v.map(x=>x.toFixed(4)).join(' ')),
    ...faces.map(face=>'f '+face.map(i=>i+index).join(' ')));
  all.push(...vs);
}
const dims=[0,1,2].map(i=>Math.max(...all.map(p=>p[i]))-Math.min(...all.map(p=>p[i])));
assert.deepEqual(dims,[420,240,320]);
const rollers=parts.filter(p=>p.name==='roller');
assert.equal(rollers.length,4);
assert.ok(rollers.every(p=>p.radius===40 && Math.abs(p.center[0])===140));
for(const [file,data] of [['M01.obj',obj.join('\n')+'\n'],['M01.mtl',mtl]]){
  const f=path.join(__dirname,'..','Submission',file);
  if(process.argv.includes('--check'))assert.equal(fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),data);
  else fs.writeFileSync(f,data);
}
console.log('М-01:',parts.length,'деталей,',dims.join(' × '),'мм,',colors.length,'материалов');
