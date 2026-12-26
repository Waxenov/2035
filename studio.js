// Камера и сетки учебного макета. Ось Y направлена вверх.
function studio(canvas){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false});
 if(!gl)throw Error('WebGL недоступен. Включите аппаратное ускорение браузера или откройте план 2D.');
 const program=gl.createProgram();
 function shader(type,source){
  let h=gl.createShader(type);gl.shaderSource(h,source);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));
  gl.attachShader(program,h)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,col;
 uniform vec3 eye,right,up,front,offset;
 uniform vec2 lens,rot;
 uniform float shade;
 varying vec3 color;
 varying float depth;
 void main(){
 vec3 w=vec3(pos.x*rot.x-pos.z*rot.y,pos.y,pos.x*rot.y+pos.z*rot.x)+offset;
 if(shade>.5)w=vec3(w.x+.48*w.y,.044,w.z+.32*w.y);
 vec3 d=w-eye;
 float z=dot(d,front);
 gl_Position=vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,z*1.0003-.2,z);
 color=shade>.5?vec3(.135,.19,.23):col;
 depth=z;
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 color;
 varying float depth;
 uniform vec3 sky;
 uniform float night;
 void main(){
 vec3 c=mix(color,color*vec3(.36,.52,.71),night);
 if(color.g>.86&&color.r<.5||color.r>.96&&color.b<.45)c=color;
 gl_FragColor=vec4(mix(c,sky,smoothstep(30.,360.,depth)*.33),1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Ошибка графического модуля');
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const u={},v=(k,...args)=>gl['uniform'+args.length+'f'](u[k]??=gl.getUniformLocation(program,k),...args);
 let vertices=[],cache={};
 function tri(a,b,c,h,f=1){
 let rgb=cache[h]??=[h>>16,(h>>8)&255,h&255].map(i=>i/255);
 for(let p of [a,b,c])vertices.push(...p,rgb[0]*f,rgb[1]*f,rgb[2]*f)
 }
 function quad(a,b,c,d,h,f){tri(a,b,c,h,f);tri(a,c,d,h,f)}
 function box(x,y,z,w,h,d,c){
 let p=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:0),z+(i&4?d:-d)/2]);
 for(let [a,b,e,f,l] of [[2,3,7,6,1],[0,1,5,4,.48],[4,5,7,6,.74],[0,1,3,2,.92],[0,4,6,2,.85],[1,5,7,3,.62]])quad(p[a],p[b],p[e],p[f],c,l)
 }
 function drum(x,y,z,r,h,c,n=24,axis=0){
 let pt=(i,t)=>{let a=i*2*Math.PI/n,l=r*Math.cos(a),q=r*Math.sin(a);return axis===1?[x+t,y+l,z+q]:axis===2?[x+l,y+q,z+t]:[x+l,y+t,z+q]};
 for(let i=0;i<n;i++){
 let a=pt(i,0),b=pt(i+1,0),d=pt(i,h),e=pt(i+1,h);
 quad(a,b,e,d,c,.75-.21*Math.cos((i+.5)*2*Math.PI/n+.55));tri(d,e,axis===1?[x+h,y,z]:axis===2?[x,y,z+h]:[x,y+h,z],c);tri(a,b,[x,y,z],c,.7)
 }}
 function mesh(fn){
 vertices=[];fn(box,drum);let buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);return {buf,n:vertices.length/6}
 }
 function draw(m,x=0,y=0,z=0,a=0,shadow=0){
 gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
 for(let [key,i] of [['pos',0],['col',12]]){let k=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,24,i)}
 v('offset',x,y,z);v('rot',Math.cos(a),Math.sin(a));v('shade',shadow);gl.drawArrays(gl.TRIANGLES,0,m.n)
 }
 function frame(eye,aim,dark,offscreen=false,background=null){
 if(gl.isContextLost())return;
 const scale=offscreen?1:Math.min(1.6,devicePixelRatio);
 const w=offscreen?canvas.width:Math.round(canvas.clientWidth*scale),h=offscreen?canvas.height:Math.round(canvas.clientHeight*scale);
 if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 gl.viewport(0,0,w,h);
 let sky=background || (dark?[.035,.075,.14]:[.67,.81,.87]);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 let norm=p=>p.map(i=>i/Math.hypot(...p)),f=norm(aim.map((x,i)=>x-eye[i])),r=norm([-f[2],0,f[0]]),b=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
 v('sky',...sky);v('night',+dark);v('eye',...eye);v('right',...r);v('up',...b);v('front',...f);v('lens',1.72*h/w,1.72);
 return p=>{let dot=a=>a.reduce((s,x,i)=>s+x*(p[i]-eye[i]),0),z=dot(f);return [w/scale/2+h/scale*.86*dot(r)/z,h/scale*(.5-.86*dot(b)/z),z]}
 }
 return {mesh,draw,frame,free:m=>gl.deleteBuffer(m.buf)}
}
