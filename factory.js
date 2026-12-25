function factory({mesh}){
 const steel=0x9eafb7,white=0xe7ede9,navy=0x334a60,blue=0x397599,orange=0xff8438,teal=0x32ffcb;
 const base=mesh((B,C)=>{
 B(0,-1.2,0,500,.9,500,0x829e92);B(0,-.45,0,158,.43,94,0x95a6ac);
 for(let x of [-64,-32,0,32,64]){
 B(x,-.1,0,8,.1,74,0x415564);
 for(let z=-30;z<=30;z+=4)B(x,.004,z,.11,.01,1.8,white)
 }
 for(let z of [-33,0,33]){
 B(0,-.08,z,136,.082,8,0x415564);
 for(let x=-62;x<64;x+=4)B(x,.004,z,1.8,.01,.11,white)
 }
 for(let x of [-48,-16,16,48])for(let z of [-16.5,16.5]){
 B(x,-.09,z,23.5,.12,24.5,0xb6c1c0);
 for(let j=0;j<7;j++)B(x-10.5,.031,z-10+j*3,1,.01,1.55,j%2?navy:orange)
 }
 });
 const plant=mesh((B,C)=>{
 function hall(x,z,h,col){
 B(x,0,z,18,h,19,white);B(x,.1,z,18.1,1.2,19.1,navy);
 B(x,h-1,z,18.2,.9,19.2,col);B(x,h,z,18.5,.32,19.5,steel);
 for(let j=-8;j<=8;j+=2){
 B(x+j,h+.32,z,.11,.09,19.4,white);
 for(let sign of [-1,1]){
 B(x+j,3.8,z+sign*9.54,1.7,1.1,.12,0x356079);
 B(x+sign*9.03,3.8,z+j,.12,1.1,1.7,0x356079)
 }}
 for(let k of [-1,1]){
 B(x+k*3.6,.1,z+9.62,5.2,3.4,.15,navy);B(x+k*3.6,3.55,z+10,5.5,.2,1.2,col);
 for(let i=0;i<6;i++)B(x+k*3.6,.4+i*.5,z+9.73,5,.06,.05,steel);
 B(x+k*3.6,h+.35,z,3,.4,14,navy);
 for(let i=-6;i<=6;i+=2)B(x+k*3.6,h+.76,z+i,2.7,.06,1.83,0x6593a8)
 }}
 hall(-48,-16.5,8,blue);hall(-16,-16.5,6,orange);hall(16,16.5,6,blue);hall(48,16.5,8,orange);
 for(let x of [11,21,43,53])for(let z of [-22,-11]){
 C(x,0,z,4.4,7,white);C(x,7,z,4.52,.23,steel);C(x,7.23,z,3.85,.16,0xc0ced2);C(x,7.4,z,.8,.25,navy);
 for(let y of [1,5.5])C(x,y,z,4.44,.34,orange);
 for(let i=-1;i<=1;i+=2)B(x+i*.39,.3,z+4.44,.08,7.5,.08,navy);
 for(let i=0;i<16;i++)B(x,.4+i*.45,z+4.49,.78,.06,.08,navy)
 }
 for(let x of [-56,-50,-44]){C(x,0,-25,1.25,18,steel);for(let y of [12,15,18])C(x,y,-25,1.27,1.4,0xe15d39);C(x,19.41,-25,1,.04,navy)}
 for(let x of [16,48]){
 for(let j=0;j<3;j++)C(x-10,3+j*.6,-5.7,.23,20,j===1?orange:steel,12,1);
 for(let i of [-9,0,9])B(x+i,0,-5.7,.4,4.4,.45,navy)
 }
 for(let j=0;j<5;j++)for(let i=0;i<2;i++){
 let x=-54+i*10,z=8+j*4.2,h=j%2?2.8:5.6,col=[blue,0xc65631,0x42928d,orange][(i+j)%4];
 B(x,0,z,9.4,h,3.6,col);for(let k=-4;k<=4;k++)B(x+k,0,z+1.81,.12,h,.1,col);
 B(x,h/2,z,9.48,.1,3.68,navy)
 }
 for(let x of [-23,-18,-13,-8]){
 B(x,.7,14,3,3,12,white);B(x,.5,22,3,2.9,3,blue);B(x,2,23.52,2.8,1,.08,navy);
 for(let z of [10,18,22])C(x-1.6,.64,z,.64,3.2,navy,12,1)
 }
 for(let x of [-58,-26,6,38,70])for(let z of [-38,38]){
 C(x,0,z,.11,7,steel,8);B(x,6.9,z-Math.sign(z),.18,.16,2,navy);B(x,6.8,z-2*Math.sign(z),.7,.22,1.4,teal)
 }
 for(let z of [-43,43]){B(0,0,z,154,1,.28,navy);for(let x=-76;x<=76;x+=4)B(x,0,z,.27,2,.27,steel)}
 for(let i=0;i<90;i++){
 let x=Math.sin(i*37)*112,z=(i%2?1:-1)*(48+i%17);
 C(x,0,z,.33,2,navy,6);C(x,1.5,z,1.4,3+i%4,0x3d786b,7);
 }
 // Подвесной путь и консольные опоры. Размеры для визуализации.
 B(0,8,0,130,.65,.56,navy);B(0,8.61,0,130,.1,.76,steel);
 for(let x=-64;x<=64;x+=8){B(x,0,-3.65,.32,9.3,.32,steel);B(x,9,-1.82,.38,.35,4.1,steel);B(x,8.7,0,.26,.4,.26,navy)}
 for(let i of branches){
 let x=(points[i][0]-400)/5,d=Math.sign(points[i][1]-255);
 B(x,8,16.5*d,.58,.65,33,navy);B(x,8.61,16.5*d,.76,.1,33,steel);
 C(x,7.97,0,1.3,.78,orange);
 for(let k=6;k<=33;k+=9){let side=Math.sign(x)*1.25;B(x+side,0,k*d,.22,9.22,.28,steel);B(x+side/2,9,k*d,1.65,.3,.28,steel);B(x,8.6,k*d,.26,.5,.26,navy)}
 }
 B(-66,0,-2,.6,10,.6,navy);B(-66,6,0,1,3.8,4,white);B(-65.45,6.1,0,.16,2,2.1,teal);B(-64,9.6,0,6,.45,5,blue);
 });
 const carriage=mesh((B,C)=>{
 B(0,7.67,0,2.4,.28,.96,navy);
 for(let side of [-1,1]){
 B(0,7.62,side*.5,2.32,.93,.14,orange);
 for(let x of [-.78,.78])C(x,8.29,side*.58-.06,.24,.12,navy,14,2)
 }
 B(0,6.67,0,2.95,.94,1.65,white);B(0,6.48,0,2.82,.21,1.56,navy);
 B(0,7.32,0,2.99,.18,1.69,orange);
 for(let side of [-1,1]){B(-.5,6.9,side*.84,1.3,.18,.06,teal);for(let i=0;i<5;i++)B(.42+i*.18,6.85,side*.84,.09,.32,.06,navy)}
 C(0,6.16,0,.62,.34,steel);C(0,5.84,0,.54,.34,navy);C(0,5.76,0,.34,.1,teal);C(0,5.7,0,.25,.07,0x112738)
 });
 const worker=(vest,helmet)=>mesh((B,C)=>{
 for(let k of [-1,1]){B(k*.17,0,0,.24,.92,.3,navy);B(k*.39,1,0,.17,.56,.24,blue)}
 B(0,.85,0,.65,.82,.39,vest?orange:blue);if(vest)B(0,1.12,0,.68,.12,.43,white);C(0,1.65,0,.23,.36,0xd59b73,10);if(helmet)C(0,2,0,.3,.16,0xffbb29,12)
 });
 return {base,plant,carriage,person:worker(true,true),bare:worker(true,false),noVest:worker(false,true)}
}
