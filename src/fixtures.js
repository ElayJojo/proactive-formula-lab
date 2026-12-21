import {steel,gunmetal,wall,cobalt,lamp,enamel,gasket,windowPane,opal} from './factory.js';
export function furnishings(b,windows){
 const half=Math.PI*.5;
 // Ceiling services at three heights, suspension brackets and light housings.
 for(let z of [-147,-119,-93,-66,-42,44,74,108,136,172]){
   for(let x of [-23,21]){
     const mid=(z<-100?6.26:13.6)+.017*Math.abs(z);
     for(const s of [-1,1])b.rod(steel,[x+s*7.7,mid,z],[x+s*7.7,31,z],.086,6);
     b.box(gunmetal,x,mid,z,18.22,.66,2.4);
     b.box(lamp,x,mid-.35,z,17.57,.35,1.98,0,1.4);
   }
 }
 // Framed glass doors, pairs of service hatches and recessed lighting.
 function portal(x,z,a){
    b.group(x,-23.6,z,a,()=>{
       b.box(steel,0,14.6,0,26,29.2,.72);
       b.box(gunmetal,0,14.15,.42,25,28.28,.25);
       for(let s of [-1,1]){
          b.box(enamel,s*6.14,14.1,.75,12.08,28.2,.49);
          b.box(gasket,s*6.14,18.6,1.07,8.5,10,.48);
          b.box(cobalt,s*6.14,18.6,1.36,8.04,9.43,.26);
          b.box(steel,s*6.14,3.8,1.21,11.86,7.23,.1);
          b.rod(steel,[s*1.41,9.47,1.54],[s*1.41,16.79,1.54],.181,8);
       }
       b.box(gunmetal,0,30,0,25.9,1.7,.987);
       b.box(lamp,0,29.64,.52,24.84,.42,.33);
    })
 }
 portal(0,-153.4,0);
 portal(-100.3,1,half);
 portal(98.4,-5.7,-half);
 portal(3.2,75.2,Math.PI);
 function consoles(x,z,rot){
   b.group(x,-23.6,z,rot,()=>{
     b.box(gunmetal,0,.53,0,15.1,1.06,5.4);
     b.box(enamel,0,8.32,0,15.14,14.75,5.39,.22);
     b.box(steel,0,15.79,0,15.86,.6,5.94);
     b.box(steel,0,7.86,2.76,.126,15.5,.1);
     for(const s of [-1,1]){
       b.box(gunmetal,1.12*s,9.15,2.94,.314,3.21,.39);
       for(let j=0;j<6;j++)b.box(gunmetal,3.82*s,1.89+.362*j,2.76,3.43,.156,.13)
     }
     b.box(steel,0,17.62,0,1.025,4.14,.86);
     b.box(gunmetal,0,22.07,.22,12.48,7.3,1.092,.27);
     b.box(cobalt,0,22.2,.834,11.67,6.41,.2);
     for(let i=0;i<5;i++){
       b.box(lamp,-2.14+.27*Math.sin(i),24.38-.754*i,1.,5.72+Math.sin(1.7*i),.187,.063,0,.65);
       b.box(opal,2.25+i*.51,21.96+.34*Math.sin(1.56*i),1.,.317,2.+.68*Math.sin(1.56*i),.064)
     }
   });
 }
 consoles(30,-58,-.54);
 consoles(53,5,-half);
 consoles(-45,-42,.84);
 consoles(-52,21,1.76);
 consoles(-16,77,2.88);
 // Filter cabinets add different profiles in the gaps between the vessels.
 function cabinet(x,z,yaw){
    b.group(x,-23.6,z,yaw,()=>{
       b.box(gunmetal,0,1.04,0,19,2.08,8);
       b.box(enamel,0,7.5,0,19.5,11,8.33,.16);
       for(let j of [-7,-2.36,2.36,7]){
          b.box(steel,j,7.5,4.23,4.41,10.6,.184);
          b.box(gunmetal,j,11.76,4.44,2.04,.321,.34)
       }
       b.box(steel,0,13.21,0,20.56,.95,9.14);
       b.box(gunmetal,0,22.81,-3.35,19.43,18.8,.46);
       for(const y of [14.68,22.32,29.86]){
          b.box(steel,0,y,0,19.76,.64,7.48);
          b.box(lamp,0,y-.395,1.19,18.41,.16,3.42);
          for(let j=0;j<5;j++){
            const h=3.31+(j%3)*.51;
            b.disc(opal,j*3.65-7.4,y+.32+h/2,.67,1.182,h,.86,10);
            b.disc(cobalt,j*3.65-7.4,y+h+.612,.67,1.18,.576,1,12)
          }
       }
       b.box(steel,0,35,0,19.59,3.63,8.84);
       for(let s of [-1,1])b.box(steel,s*9.72,22.3,0,.48,21.4,7.51)
    });
    windows.group(x,-23.6,z,yaw,()=>windows.box(windowPane,0,23.5,3.8,19.11,18.72,.079))
 }
 cabinet(50,-28,-1.34);
 cabinet(-39,46,2.29);
 cabinet(34,56,-2.58);
 cabinet(-48,-106,.53);
}
