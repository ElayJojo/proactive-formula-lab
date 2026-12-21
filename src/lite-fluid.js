// The software view reuses the 3D free surface. A projected height field
// lets the far face of a fold be hidden by the near one, even without GL.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const bell=x=>Math.exp(-x*x);
const tile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export function softwareLiquid(current){
 const w=104,h=148,ribbons=tile(w,h),ink=ribbons.getContext('2d');
 const film=ink.createImageData(w,h);
 const n=144,m=192,cap=tile(n,m),paint=cap.getContext('2d'),albedo=paint.createImageData(n,m);
 const heights=new Float32Array(n*n),radial=new Float32Array(n*n),azimuth=new Float32Array(n*n);
 const zMax=new Int32Array(n);
 const half=(n-1)*.5;
 for(let i=0;i<n;i++){
   const x=i/half-1;
   zMax[i]=Math.min(n-2,Math.floor(half*(1+Math.sqrt(1-x*x))));
   for(let j=0;j<n;j++){
     const k=j*n+i,z=j/half-1;
     radial[k]=Math.hypot(x,z);azimuth[k]=Math.atan2(z,x);
   }
 }
 function bulk(c,top,bottom,r,theta,angle,u){
   const t=u.age.value,k=u.mixing.value;
   if(k<.005||bottom-top<4)return;
   const body=u.surface.value.x,clear=u.surface.value.z;
   const {spin,energy}=current.state;
   for(let i=0;i<w;i++){
     const side=2*(i+.5)/w-1,az=Math.asin(side)+theta;
     const slope=Math.sqrt(1-side*side)*Math.sin(angle)*r/(bottom-top);
     for(let j=0;j<h;j++){
       const depth=clamp(j/(h-1)-slope*.45);
       const arrival=depth*(.88+.67*body);
       const velocity=energy*smooth(-.23,.64,t-arrival);
       const phi=az+spin*(1-(.83+.24*body)*depth*.67);
       const wrap=phi+4.3*depth+1.3*Math.sin(3.43*depth-spin*.44);
       const bend=Math.sin(wrap)+.29*Math.sin(2*wrap+.82);
       const path=7.21*(1-depth)+.93*Math.sin(wrap+.72)+.53*Math.cos(phi-3.32*(1-depth))-spin*.43;
       const ridge=Math.cos(path),lip=bell((ridge-.53)/.36)-.75*bell((ridge+.11)/.34);
       const sheen=.63*bend+.58*lip+.28*Math.sin(2.16*path+.18);
       const amount=(1-smooth(.83,1,j/(h-1)))*velocity*sheen;
       const b=(j*w+i)*4;
       film.data[b]=amount>0?255:64;film.data[b+1]=amount>0?252:78;film.data[b+2]=amount>0?244:102;
       film.data[b+3]=Math.min(126,Math.abs(amount)*(amount>0?101-20*clear:65));
     }
   }
   ink.putImageData(film,0,0);
   c.drawImage(ribbons,-r,top,2*r,bottom-top);
 }
 function rim(c,Y,R,ry,scale,roll,back){
   const cs=Math.cos(roll),sn=Math.sin(roll);
   for(let i=0;i<=100;i++){
     const a=i*Math.PI*.01,x=-Math.cos(a),z=Math.sin(a)*(back?-1:1);
     const dy=current.sample(cs*x+sn*z,cs*z-sn*x);
     const py=Y+ry*z-dy*scale;
     if(!i)c.moveTo(-R,py);else c.lineTo(x*R,py);
   }
 }
 function top(c,Y,R,ry,scale,yaw,u){
   const v=u.surface.value,body=v.x,cream=v.y,clear=v.z;
   const t=u.age.value,stroke=u.stroke.value,turn=.43*u.turn.value-yaw;
   const stamp=[body,cream,clear,turn,t,stroke,ry/R,scale/R].map(x=>x.toFixed(3)).join('/');
   if(cap.stamp!==stamp){
     cap.stamp=stamp;
     const cs=Math.cos(yaw),sn=Math.sin(yaw);
     const stirring=smooth(.01,.47,t)*(1-smooth(2.3,4.62,t));
     const data=u.displacement.value.image;
     const simulated=u.simulated.value&&t<4.2;
     for(let j=0;j<n;j++){
       const z=j/half-1;
       for(let i=0;i<n;i++){
         const k=j*n+i,x=i/half-1,d=radial[k];
         if(d>1.04)continue;
         const wx=cs*x+sn*z,wz=cs*z-sn*x;
         const a=azimuth[k]+turn+5.23*d;
         const swirl=.076*Math.sin(2*a+.63*Math.sin(a))+.133*bell((Math.cos(a)-.61)*3);
         const peak=.33*bell(d/.255)+swirl*smooth(.06,.3,d);
         let height=peak*body*(.39+cream)*(1-smooth(.53,1,d))*(1-.82*stirring)+.022*bell((d-1)*16);
         height+=current.sample(wx,wz);
         if(simulated&&d<.93){
           const u0=Math.floor((wx*.5+.5)*data.width),v0=Math.floor((wz*.5+.5)*data.height);
           height+=(data.data[u0+v0*data.width]-128)/1024
         }
         if(stroke>=0&&stroke<5.74){
           const tx=clamp(wx,-.61,.58),tz=.092+.171*Math.sin(tx*4.2);
           const dist=Math.hypot(wx-tx,wz-tz),elapsed=stroke-.36-(tx+.61)/.91;
           height+=(.14*bell((dist-.16)/.081)-.211*bell(dist/.11))*smooth(-.09,.08,elapsed)
             *Math.exp(-Math.max(0,elapsed)*(8.4-8*body))*(1-smooth(3.1,5.72,stroke));
         }
         heights[k]=height
       }
     }
     albedo.data.fill(0);
     const pixels=albedo.data,dy=ry/R,up=scale/R;
     for(let i=1;i<n-1;i++){
       let last=-1,previous=0;
       for(let j=n-1-zMax[i];j<=zMax[i];j++){
         const k=j*n+i;
         const nx=(heights[k-1]-heights[k+1])*n*.169,nz=(heights[k-n]-heights[k+n])*n*.169;
         const r=1/Math.sqrt(1+nx*nx+nz*nz);
         const diffuse=(.78-.57*nx-.36*nz)*r;
         const spec=Math.pow(clamp(r*(.944-.252*nx-.201*nz)),46);
         const shade=clamp(151+88*diffuse+58*spec+44*heights[k]-37*clear-14*nz*r,87,254);
         const pos=Math.round(m*.5+(j-half)*dy-heights[k]*up*half);
         // Scan from back to front and let the next fold cover the previous one.
         if(last<0)last=pos-1;
         for(let l=Math.max(0,last+1);l<=Math.min(m-1,pos);l++){
           const p=(l*n+i)*4,v=shade+(previous-shade)*(pos-l)/(pos-last);
           pixels[p]=v-32*clear;
           pixels[p+1]=v+2;
           pixels[p+2]=v+13*clear-6*cream+3;
           pixels[p+3]=255;
         }
         last=pos;previous=shade
       }
     }
     paint.putImageData(albedo,0,0)
   }
   c.drawImage(cap,-R,Y-R*m/n,2*R,2*R*m/n);
   c.beginPath();rim(c,Y,R,ry,scale,yaw,true);
   c.strokeStyle='#e3eef6bf';c.lineWidth=Math.max(.68,R*.019);c.stroke();
   c.beginPath();rim(c,Y,R,ry,scale,yaw,false);
   c.strokeStyle='#ffffffb0';c.lineWidth=Math.max(.56,R*.008);c.stroke()
 }
 return {bulk,top,rim}
}
