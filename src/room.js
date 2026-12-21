import * as T from 'three';
import {linen} from './linen.js';
import {furnishings} from './fixtures.js';
import {Batch,steel,gunmetal,lamp,enamel,wall,cobalt,timber,face,gasket,windowPane} from './factory.js';
export const floorY=-23.6;
// Room coordinates are relative to the upper face of the steel worktop.
// The vessel can be changed without moving the furniture in the hall.
export function makeHall(mats){
 const hall=new T.Scene();
 hall.name='ProActive · чистая зона';
 const frames=new Batch(),glass=new Batch();
 const pi=Math.PI;
 function station(x,z,rot,span,count){
   frames.group(x,0,z,rot,()=>{
     const w=span/count;
     for(let i=0;i<count;i++){
       const mid=-span/2+w*(i+.5);
       frames.box(wall,mid,4,0,w-.10,56,.48,0,.92+.09*Math.sin(i*37));
       frames.box(gunmetal,mid-w*.5,4,.28,.13,56,.23);
       frames.box(enamel,mid,6.6,.24,w-.04,.32,.31);
       frames.box(steel,mid,-22.3,.28,w,.86,.54);
       if(i%2===1){
         frames.box(gunmetal,mid,12,.44,w*.67,1.52,.47);
         frames.box(lamp,mid,12,.69,w*.58,.56,.03);
       }
     }
   })
 }
 for(const s of [-1,1]){
    station(0,193*s,s>0?pi:0,218,14);
    station(109*s,0,-s*pi/2,386,24);
 }
 // Ceiling coffers, transverse support spans and reels of utility piping.
 frames.box(gunmetal,0,33,0,218,1,388);
 for(let i=-6;i<=6;i++){
   const z=i*29;
   frames.box(steel,0,30.2,z,216,1.23,.86);
   for(const x of [-82,-41,0,41,82]){
     frames.box(enamel,x,32,z,40.5,1.55,28.6);
     frames.box(steel,x-20,31,z,.62,1.17,29);
     frames.box(gasket,x+12,30.78,z+7,17.1,.93,6.12);
     frames.box(lamp,x+12,30.29,z+7,16.3,.33,5.46,0,.97);
   }
 }
 for(const x of [-67,-63,-59,-31,31,58,65]){
    frames.rod(steel,[x,22,-191],[x,22,191],.63,10);
    for(let i=-5;i<=5;i++)frames.disc(gunmetal,x,24.56,i*34,.25,5.25)
 }
 // Protective glazing has thickness and its own reflected strip lights.
 function bay(x,z,yaw,w,count){
   const parts=b=>{
     b.group(x,0,z,yaw,()=>{
       const h=46;
       const d=w/count;
       if(b===frames){
         for(let j=0;j<=count;j++) {
            const X=j*d-w*.5;
            b.box(gunmetal,X,-.6,0,.51,h,1.02);
            b.box(steel,X-.138,-.6,.524,.194,h,.11);
            b.box(steel,X+.18,-.6,-.54,.12,h,.087);
         }
         for(let y of [-22.9,-17.9,6.8,20.9]){
           b.box(gunmetal,0,y,0,w,.45,.84);
           b.box(steel,0,y+.18,.45,w,.139,.11);
         }
         b.box(lamp,0,6.5,.04,w,.23,.965,0,1.07)
       }else{
         for(let j=0;j<count;j++) {
            const X=(j+.5)*d-w*.5;
            b.box(windowPane,X,-.6,0,d-.47,h,.09,0,j%3===0?1.32:.93)
         }
       }
     })
   };
   parts(frames);parts(glass)
 }
 bay(0,-158,0,216,13);
 bay(-40,-113,pi*.5,87,6);
 bay(27,-113,pi*.5,87,6);
 bay(-69,-41,.13,73,4);
 bay(66,-37,-.05,77,5);
 bay(2,81,.0,193,10);
 bay(-65,8,pi*.5,84,5);
 bay(65,13,-pi*.5,91,5);
 bay(0,141,0,216,12);
 // Pressure dials, valve wheels and clamps on each stainless vessel.
 function meter(b,x,y,z,s){
    b.rod(gunmetal,[x,y,z],[x,y,z+.59*s],s,16);
    b.rod(face,[x,y,z+.59*s],[x,y,z+.64*s],s*.895,24);
    b.ring(steel,x,y,z+.65*s,s*.921,s*.083,'z',1,21);
    b.rod(gunmetal,[x,y,z+.697*s],[x-.4*s,y+.49*s,z+.697*s],s*.045,6);
 }
 function valve(b,x,y,z,s){
    b.rod(steel,[x,y,z-.94*s],[x,y,z],s*.19,8);
    b.ring(cobalt,x,y,z,s,.136*s,'z',1,14);
    for(let i=0;i<3;i++){
      const a=i*2*pi/3;
      b.rod(cobalt,[x,y,z],[x+Math.cos(a)*s,y+Math.sin(a)*s,z],s*.074,5)
    }
 }
 function reactor(x,z,r,rotation,detail=true){
   const b=new Batch();
   b.group(x,floorY,z,rotation,()=>{
    b.matrix.scale(new T.Vector3(1,.96+.147*Math.sin(x*11.4)+.083*Math.cos(z*6.3),1));
    b.lathe((Math.abs(x)%5===2)?enamel:steel,0,0,0,[[.15,5.93],[r*.37,6.07],[r*.76,6.96],[r*.96,8.35],[r,9.33],[r,16.2],[r,24.6],[r*.96,25.86],[r*.75,26.88],[r*.39,27.7],[.25,28.1]],detail?44:22,.98);
    for(const h of [9.56,23.58,24.72])b.ring(steel,0,h,0,r,.182,'y',1,detail?42:25);
    b.ring(gunmetal,0,23.98,0,r+.01,.112);
    for(let j=0;j<4;j++){
      const a=pi*.25+j*pi*.5;
      const X=Math.cos(a)*r*.77,Z=Math.sin(a)*r*.77;
      b.disc(steel,X,4.32,Z,.32,8.5,1,9);
      b.disc(gunmetal,X,.18,Z,.74,.36,.95,10)
    }
    b.disc(gunmetal,0,28.4,0,1.46,1.12);
    b.disc(cobalt,0,30.3,0,1.18,3.43);
    b.disc(steel,0,32.14,0,1.2,.46);
    b.box(gunmetal,-r-.87,10,0,.84,20.5,1.37);
    b.tube(steel,[[r*.43,27,0],[r*.43,29,0],[r*.55,30,0],[r*1.25,30,0],[r+2.6,29.3,0],[r+2.95,27,0],[r+2.95,19,0],[r+2.95,11,0],[r+2.95,3,0]],.315,1,9);
    b.rod(steel,[0,3,-r],[0,3,r+1.3],.382,10);
    b.rod(steel,[0,3,0],[0,6.27,0],.47,10);
    if(detail){
       for(let j=0;j<16;j++){
         const a=j*pi/8;
         b.box(steel,(r+.12)*Math.sin(a),24.27,(r+.12)*Math.cos(a),.38,.98,.46)
       }
       b.box(steel,-.91,16.2,r+.24,3.85,1.98,.43);
       b.box(gunmetal,-.91,16.2,r+.49,3.6,1.78,.11);
       b.box(cobalt,-1.62,16.35,r+.567,1.43,.93,.12);
       b.box(lamp,-1.63,16.47,r+.651,1.19,.12,.02,0,.69);
       for(let i=0;i<3;i++)b.box(lamp,-.011+i*.32,15.87,r+.56,.147,.147,.081,0,.87);
       for(const dx of [-.78,.72]){
         const X=dx*r;
         const z=r*.813;
         b.rod(steel,[X,7,z],[X,23.92,z],.218,9);
         for(let h of [7.6,10.8,19.5,22.72])b.disc(steel,X,h,z,.372,.38,1,10);
         b.rod(steel,[X,7,z],[X,7,z-2.2],.247,8);
       }
       meter(b,-r*.71,20.1,r*.84,1.024);
       valve(b,.73*r,12.4,r*.96,.892);
       b.tube(steel,[[-r*.49,26.3,.45],[-r*.49,28.9,.45],[-r*.63,30,.45],[-r-1.6,30,.45],[-r-2,28.93,.45],[-r-2,24,.45],[-r-2,18,.45],[-r-2,12,.45],[-r-2,1.61,.45]],.24);
       for(const s of [-1,1]){
          b.box(steel,s*r*1.35,.965,r+1.8,.58,1.93,.58);
          b.box(steel,s*r*1.35,.37,0,.58,.54,2.*r+3.6)
       }
       b.box(steel,0,1.68,r+1.8,r*2.83,.56,.58);
       b.box(steel,0,.37,r+1.8,r*2.83,.51,.51)
    }
   });
   hall.add(b.build(mats.room,'Реактор'))
 }
 // Leave a clear central aisle, with instruments on all four sides.
 for(const [x,z,r,a] of [[15,-61,5.97,-.24],[-36,-83,6.48,.33],[14,-103,6.97,.2],[-53,-136,7.54,.59],[46,-94,8,-.4],[-55,-43,7.6,.68],[66,-10,8,-1.17],[-73,7,5.6,1.41],[49,45,7.05,-2.14],[-27,53,6.1,2.77],[-7,106,7.13,3.35],[25,121,7.2,3.67]]){
   reactor(x,z,r,a)
 }
 for(let i=0;i<9;i++){
   reactor(-84+i*20,-175,5.15+i%3,.22,false);
   if(i%2===0)reactor(-79+i*20,169,6.23,pi,false)
 }
 // Overhead feed manifolds and light rails.
 for(const [side,z] of [[-1,-144],[1,-141],[1,109],[-1,116]]){
   const x=side*45;
   for(let j=0;j<4;j++){
      const y=5.1+j*1.24;
      frames.rod(steel,[x-27,y,z],[x+27,y,z],.264,8);
      frames.rod(steel,[x-26+j*1.13,y,z],[x-26+j*1.13,floorY,z],.262,8)
   }
   frames.box(gunmetal,x,10,z,51,1.14,2);
   frames.box(lamp,x,9.42,z+1,48,.26,.45)
 }
 // Low pools of light, slatted oak chaise with reclined back on a hinge.
 const chair=new Batch();
 chair.group(-24.6,floorY,-138.7,-.412,()=>{
    chair.matrix.scale(new T.Vector3(.754,.745,.754));
    hall.add(linen(chair.matrix,mats.waterline));
    for(const s of [-1,1]){
       chair.box(timber,s*5.36,4.78,1.02,.92,1.36,33.8,.118,.8);
       for(let z of [14.9,-11.8]){
         chair.box(timber,s*5.27,2.17,z,.85,4.29,1.028,.105,.76);
         chair.box(gunmetal,s*5.27,.138,z,.855,.264,1.052);
       }
       chair.rod(steel,[s*4.68,4.87,-14.5],[s*4.68,13.42,-14.53],.235,9);
    }
    for(let j=0;j<17;j++)chair.box(timber,0,5.72,17.4-j*1.428,12.78,.584,1.281,.104,1+.067*Math.sin(j*2.81));
    chair.group(0,5.56,-6.76,0,()=>{
       for(let j=0;j<11;j++)chair.box(timber,0,.045,-.684-j*1.376,12.78,.647,1.24,.099,1.08+.05*Math.sin(2.1*j));
       for(let s of [-1,1])chair.box(timber,s*5.2,-.68,-7.42,.817,.91,15.1,.085,.863)
    },.897);
    chair.box(timber,0,4.69,17.53,12.08,1.36,.98,.072,.894);
 });
 hall.add(chair.build(mats.room,'Деревянный шезлонг'));
 // Perspective accents on the service walkways.
 for(const x of [-36,2,34,81,-85]){
   frames.box(gunmetal,x,floorY+.026,-116,.22,.032,137)
 }
 furnishings(frames,glass);
 hall.add(frames.build(mats.room,'Стены и коммуникации'));
 const panes=glass.build(mats.glass,'Стеклянные перегородки');panes.renderOrder=5;hall.add(panes);
 const floor=new T.Mesh(new T.PlaneGeometry(219,386),mats.floor);
 floor.rotation.x=-pi*.5;floor.position.y=floorY;floor.name='Пол';hall.add(floor);
 return {hall,floor}
}
