// Free-surface displacement in model units. Both views use this same surface.
// The C++ damped wave solver adds the high-frequency contact ripple.
const sat=x=>Math.min(1,Math.max(0,x));
const smooth=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)};
const bell=x=>Math.exp(-x*x);
export const settling=4.68;

export function makeCurrent(n=112){
 const grid=new Float32Array(n*n),remaining=new Float32Array(n*n);
 const bytes=new Uint8Array(n*n*2);
 const radial=new Float32Array(n*n),angle=new Float32Array(n*n),dist=new Float32Array(n*n);
 const core=new Float32Array(n*n),rim=new Float32Array(n*n);
 const coords=[];
 // The outermost samples lie on the contact line. Clamp the narrow
 // strip outside the circular cup so interpolation never samples air.
 const edge=(n-1)/2;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const k=i+n*j,x=i/edge-1,z=j/edge-1,r=Math.hypot(x,z);
   if(r>1.04)continue;
   coords.push(k);
   radial[k]=Math.min(1,r);
   angle[k]=Math.atan2(z,x);
   dist[k]=Math.hypot(x+.134,z-.074);
   core[k]=smooth(.017,.33,r)*(1-.89*smooth(.67,1,r));
   rim[k]=smooth(.27,.98,r);
 }
 const points=new Uint16Array(coords);
 let spin=0,phase=0,previous=-1,active=false,carried=false;
 const state={spin:0,lift:0,fold:0,energy:0};
 function clear(){
   spin=phase=0;previous=-1;active=false;carried=false;
   state.spin=state.lift=state.fold=state.energy=0;
   grid.fill(0);bytes.fill(0);
   for(let i=0;i<bytes.length;i+=2)bytes[i]=128;
 }
 clear();
 function advance(age,body,cream,kind,seed){
   if(age<0||age>=settling){
     if(!active)return false;
     clear();return true
   }
   if(previous>age){
     remaining.set(grid);
     clear();carried=true;
   }
   if(age>.51)carried=false;
   const carry=carried?1-smooth(0,.51,age):0;
   const dt=previous<0?age:age-previous;
   active=true;previous=age;
   const visc=sat(body*.81+cream*.19);
   const stream=kind===1,powder=kind===2;
   const dir=seed<.5?-1:1;
   const force=stream?1.08:powder?.86:1;
   const start=smooth(0,stream?.43:powder?.54:.28,age);
   const coast=1-smooth(1.02+visc*.45,3.54+.71*visc,age);
   const rest=1-smooth(3.55,settling,age);
   // Angular velocity falls as a thickener hydrates. The ripples damp
   // quickly in a cream, while the displaced folds relax much later.
   spin+=dt*dir*(5.84-3.77*visc)*coast*(.45+.55*start);
   phase+=dt*(8.47-4.07*visc);
   const heading=seed*6.283185+spin;
   const lift=force*start*(.183-.097*visc)*Math.exp(-age*(.49+.43*visc))*rest;
   const roll=force*start*(.098+.232*visc)*(1-smooth(.97+visc,2.77+1.89*visc,age));
   const energy=force*start*rest*(1-.59*smooth(1.47,3.84,age));
   state.spin=spin;state.lift=lift;state.fold=roll;state.energy=energy;
   const peak=force*(.156-.063*visc)*Math.exp(-age*(.89+1.65*visc))*smooth(0,.105,age)*rest;
   const radius=phase*.275;
   const pit=force*.172*bell((age-.121)/.116)*smooth(0,.05,age);
   const turn=heading+dir*.18*Math.sin(phase*.56);
   const side=seed*6.283185+dir*phase*.85;
   let total=0,count=0;
   for(let i=0;i<points.length;i++){
     const k=points[i],r=radial[k],a=angle[k],d=dist[k];
     const slosh=lift*r*(.88*Math.cos(a-side)+.25*r*Math.cos(2*a-side*.73));
     const phi=a-turn+dir*(r-.48)*(3.66+1.04*coast)+.23*Math.sin(a+2*r);
     const ridge=.5+.5*Math.cos(phi);
     const crest=(ridge*ridge*ridge-.3125)*1.47+.27*Math.sin(2*phi+.63);
     const trough=.49*r*r-.232;
     const sweep=roll*(core[k]*crest+trough+.127*rim[k]*Math.sin(2*(a-turn)+.8));
     const first=d-radius,echo=2-d-radius;
     const wave=peak*((Math.abs(first)<1.17?Math.cos(14*first)*bell(first/.38):0)+(Math.abs(echo)<1.36?.58*Math.cos(14*echo)*bell(echo/.435):0));
     const value=slosh+sweep+wave-(pit>.00001?pit*bell(d/.161):0)+carry*remaining[k];
     grid[k]=value;
     if(r<1){total+=value;count++}
   }
   // Displacing a ridge must displace an equal trough, even during impact.
   const mean=total/count;
   for(let i=0;i<points.length;i++){
     const k=points[i],height=grid[k]-mean;
     grid[k]=height;
     const sample=Math.min(65535,Math.max(0,Math.round(height*49152)+32768));
     bytes[2*k]=sample>>8;bytes[2*k+1]=sample&255;
   }
   return true
 }
 function sample(x,z){
   const u=sat(.5+x*.5)*(n-1),v=sat(.5+z*.5)*(n-1);
   const i=Math.min(n-2,u|0),j=Math.min(n-2,v|0),k=i+j*n;
   const dx=u-i,dz=v-j;
   return (grid[k]+(grid[k+1]-grid[k])*dx)*(1-dz)+(grid[k+n]+(grid[k+n+1]-grid[k+n])*dx)*dz;
 }
 return {advance,clear,sample,state,bytes,n}
}
