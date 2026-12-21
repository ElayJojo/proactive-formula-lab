// Software view. Integrate small kernels in camera space, then shade the
// density gradient once per pixel. No pixel readback from the visible canvas.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const bell=x=>Math.exp(-x*x);
const tile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export function softwareLiquid(){
 const w=112,h=180,cloud=tile(w,h),ink=cloud.getContext('2d');
 const density=new Float32Array(w*h),image=ink.createImageData(w,h);
 const n=144,cap=tile(n,n),paint=cap.getContext('2d'),albedo=paint.createImageData(n,n);
 const heights=new Float32Array(n*n);
 function blob(x,y,r,amount) {
   const l=Math.max(1,Math.floor(x-r)),t=Math.max(1,Math.floor(y-r));
   const b=Math.min(h-2,Math.ceil(y+r)),end=Math.min(w-2,Math.ceil(x+r));
   const q=1/(r*r);
   for(let j=t;j<=b;j++){
     let dy=1-(j-y)*(j-y)*q;
     for(let i=l;i<=end;i++){
       let fall=dy-(i-x)*(i-x)*q;
       if(fall>0)density[j*w+i]+=amount*fall*fall*fall;
     }
   }
 }
 function bulk(c,top,bottom,r,theta,angle,u){
   let age=u.age.value,k=u.mixing.value;
   if(k<.005||age>4.7||bottom-top<4)return;
   density.fill(0);
   const v=u.surface.value,form=u.form.value,seed=u.signature.value*6.283;
   const powder=form===2,jet=form===1,dir=seed>3.14?1:-1;
   const clock=age*(1.17-.34*v.x),rise=clamp((clock-1.26)/1.52);
   const lean=Math.min(.32,Math.sin(angle)*r/(bottom-top));
   // Advect the plume down the rotating core, then outwards along the
   // rounded base and back up the jacket in several helical filaments.
   for(let j=0;j<52;j++){
     const fraction=j/51,delay=fraction*(jet?1.52:powder?1.07:.86);
     const t=clock-delay;
     if(t<=0)continue;
     const depth=Math.min(.935,t*(powder?.596:.715));
     const lift=smooth(1.06,1.91,t);
     let fall=depth-.81*smooth(1.34,3.16,t);
     const radius=(.034+.294*depth+.484*lift+.103*powder)*(.83+.17*Math.cos(fraction*8-t));
     const turn=dir*(t*2.35+depth*2.92)+seed-theta;
     const coreX=-.119*(1-depth)+.133*Math.cos(turn+3.16*depth)*depth;
     const coreZ=.066+.137*Math.sin(turn*.93+2.7*depth)*depth;
     for(let i=0;i<6;i++) {
       const a=turn+i*1.047+.28*Math.sin(7*depth+i*3+seed);
       const eddy=Math.sin(a*3+6*depth-2*t);
       const bend=radius+.055*eddy;
       const x=coreX+bend*Math.cos(a),z=coreZ+bend*Math.sin(a);
       const y=fall+.046*Math.sin(a*4+10*t)*depth+.113*eddy*lift+z*lean;
       const loss=1-smooth(2.64,4.52,t);
       const size=powder?5+9*depth+10*rise:7+12*depth+10*rise;
       blob(w*(.5+.464*x),h*y,size*(1+.18*eddy),(.123+.045*z)*loss);
       if(powder&&t<1.53)blob(w*(.5+.465*x+.063*eddy),h*(y-.039),1.2,.9);
     }
   }
   const clear=clamp(.17+.57*jet+1.24*(v.z-u.beforeDose.value.z));
   const tint=u.tracer.value;
   for(let j=1;j<h-1;j++){
     const falloff=smooth(0,5,j)*(1-smooth(h-20,h-1,j));
     for(let i=1;i<w-1;i++){
       let o=j*w+i,d=density[o],z=o*4;
       if(d<.003){image.data[z+3]=0;continue}
       let slope=density[o-1]+density[o-w]-density[o+1]-density[o+w];
       let light=clamp(slope*53,-44,32)+7*Math.sin(4.21*d)-27*clamp(d);
       let lum=251+light-157*clear;
       image.data[z]=lum-19*(1-tint.x);
       image.data[z+1]=lum+29*clear;
       image.data[z+2]=lum+55*clear-13*(1-tint.z);
       image.data[z+3]=252*k*falloff*(1-Math.exp(-1.8*d));
     }
   }
   ink.putImageData(image,0,0);
   c.drawImage(cloud,-r,top,2*r,bottom-top);
 }
 // Displaced surface with a cream peak, ripple and a viscous spatula trail.
 function top(u,yaw) {
   const v=u.surface.value,body=v.x,cream=v.y,clear=v.z;
   const t=u.age.value,stroke=u.stroke.value,turn=.43*u.turn.value-yaw;
   const stamp=[body,cream,clear,turn,t,stroke].map(x=>x.toFixed(3)).join('/');
   if(cap.stamp===stamp)return cap;
   cap.stamp=stamp;
   for(let j=0;j<n;j++){
     const z=2*j/n-1;
     for(let i=0;i<n;i++){
       const x=2*i/n-1,d=Math.sqrt(x*x+z*z);
       if(d>1.04)continue;
       const a=Math.atan2(z,x)+turn+5.23*d;
       const swirl=.076*Math.sin(2*a+.63*Math.sin(a))+.133*bell((Math.cos(a)-.61)*3);
       const peak=.33*bell(d/.255)+swirl*smooth(.06,.3,d);
       let height=peak*body*(.39+cream)*(1-smooth(.53,1,d))+.066*bell((d-1)*21);
       if(t>=0&&t<4.2){
         const q=Math.hypot(x+.127,z-.077);
         height+=.063*Math.sin(q*24-t*(17-7*body))*bell((q-.64*t)/.48)*Math.exp(-1.8*t);
         height+=.086*body*Math.sin(2*a-t*3.1)*(1-d)*smooth(0,.27,t)*(1-smooth(.3,1.8+body*2,t))
       }
       if(stroke>=0&&stroke<5.74){
         const tx=clamp(x,-.61,.58),tz=.092+.171*Math.sin(tx*4.2);
         const dist=Math.hypot(x-tx,z-tz),elapsed=stroke-.36-(tx+.61)/.91;
         height+=(.14*bell((dist-.16)/.081)-.211*bell(dist/.11))*smooth(-.09,.08,elapsed)
          *Math.exp(-Math.max(0,elapsed)*(8.4-8*body))*(1-smooth(3.1,5.72,stroke));
       }
       heights[j*n+i]=height
     }
   }
   for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){
     let k=j*n+i,p=4*k;
     const x=(heights[k-1]-heights[k+1])*n*.135,z=(heights[k-n]-heights[k+n])*n*.135;
     const r=1/Math.sqrt(1+x*x+z*z);
     const light=(.79-.49*x-.4*z)*r;
     const spec=Math.pow(Math.max(0,r*(.945-.263*x-.195*z)),54);
     const shade=clamp(147+89*light+75*spec+32*heights[k]-38*clear,80,254);
     albedo.data[p]=shade-32*clear;
     albedo.data[p+1]=shade+2;
     albedo.data[p+2]=shade+13*clear-5*cream+3;
     albedo.data[p+3]=255;
   }
   paint.putImageData(albedo,0,0);return cap
 }
 return {bulk,top}
}
