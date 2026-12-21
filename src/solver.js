import bytes from './cream.wasm';
import * as T from 'three';

export function makeSurface() {
 let engine, size=1, map=new Uint8Array([128]);
 if (new URLSearchParams(location.search).get('solver')!=='shader') {
  try {
   const wasm=new WebAssembly.Instance(new WebAssembly.Module(bytes),{}).exports;
   wasm.reset();
   const n=wasm.resolution();
   map=new Uint8Array(wasm.memory.buffer,wasm.surface_map(),n*n);
   engine=wasm;size=n;
  } catch { /* Retain the analytic ripple when Wasm is disabled by the embedding site. */ }
 }
 const tex=new T.DataTexture(map,size,size,T.RedFormat,T.UnsignedByteType);
 tex.minFilter=tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;
 return {
   tex, active:!!engine,
   clear(){engine?.reset();tex.needsUpdate=true},
   hit(pt,kind,body) {
      // Liquid, viscous stream or dispersed grains.
      if(kind===2) {
         for (let i=0;i<6;i++) engine?.disturb(pt.x+.145*Math.sin(5*i),pt.y+.14*Math.cos(5*i),.205,.83,body);
      } else engine?.disturb(pt.x,pt.y,kind===1?.46:.39,kind===1?2.45:3.85,body);
   },
   sweep(x,z,dt,body){engine?.disturb(x,z,.305,dt*11.4,body)},
   step(dt,body){
     if(!engine)return;
     engine.advance(dt,body);
     tex.needsUpdate=true;
   }
 }
}
