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
 for(let x of [-68,-61])for(let z of [-3,3])B(x,0,z,.35,4,.35,navy);
 B(-64.5,4,0,8,.45,7,navy);B(-64.5,4.46,0,7.4,.08,6.4,blue);B(-60.46,4,0,.1,.3,7,teal);
 B(-68,0,0,1.1,2.5,4,navy);B(-67.4,1,0,.2,1,2,teal)
 });
 const rover=mesh((B,C)=>{
 B(0,.35,0,2.65,.65,1.56,navy);B(0,.92,0,2.44,.56,1.64,white);B(0,1.49,0,2.13,.08,1.39,orange);
 for(let k of [-1,1]){
 B(.12,1.04,k*.83,1.8,.17,.04,orange);
 for(let x of [-.88,.88]){
 C(x,.48,k*.88-.21,.48,.42,0x152333,20,2);C(x,.48,k*1.1-.04,.27,.08,steel,16,2);C(x,.48,k*1.15-.04,.14,.08,orange,12,2)
 }
 B(1.34,.76,k*.51,.06,.15,.45,teal);
 }
 C(0,1.55,0,.14,.65,navy);B(0,2.11,0,.78,.52,1,white);B(.4,2.15,0,.08,.41,.88,navy);
 for(let z of [-.23,.23])C(.43,2.36,z,.13,.07,teal,14,1);
 C(0,2.64,0,.3,.2,navy);C(0,2.85,0,.28,.09,teal)
 });
 const worker=(vest,helmet)=>mesh((B,C)=>{
 for(let k of [-1,1]){B(k*.17,0,0,.24,.92,.3,navy);B(k*.39,1,0,.17,.56,.24,blue)}
 B(0,.85,0,.65,.82,.39,vest?orange:blue);if(vest)B(0,1.12,0,.68,.12,.43,white);C(0,1.65,0,.23,.36,0xd59b73,10);if(helmet)C(0,2,0,.3,.16,0xffbb29,12)
 });
 return {base,plant,rover,person:worker(true,true),bare:worker(true,false),noVest:worker(false,true)}
}
