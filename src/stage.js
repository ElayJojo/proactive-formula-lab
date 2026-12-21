import * as T from 'three';
import {makeHall,floorY} from './room.js';
import {makeBench} from './bench.js';
import {makeMats} from './lighting.js';

const target=()=>new T.WebGLRenderTarget(1,1,{
 type:T.UnsignedByteType,depthBuffer:true,stencilBuffer:false,
 minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true
});

// Reflect the view about a horizontal plane while keeping a right-handed camera.
// The corresponding image is sampled with the y coordinate reversed.
function setCamera(out,cam,shift,mirrorY=null){
 out.matrixAutoUpdate=false;
 out.matrix.copy(cam.matrixWorld);
 const e=out.matrix.elements;
 e[13]+=shift;
 out.projectionMatrix.copy(cam.projectionMatrix);
 if(mirrorY!==null){
   e[13]=2*mirrorY-e[13];
   e[1]*=-1;e[9]*=-1;e[4]*=-1;e[6]*=-1;
   out.projectionMatrix.elements[9]*=-1
 }
 out.matrix.decompose(out.position,out.quaternion,out.scale);
 out.matrixWorldNeedsUpdate=true;
 out.projectionMatrixInverse.copy(out.projectionMatrix).invert();
 out.updateMatrixWorld(true);
 return out
}
export function makeStage(renderer,model,uniforms,compact){
 const mats=makeMats();
 const {hall,floor}=makeHall(mats);
 const {bench,detail,material}=makeBench(mats,uniforms);
 const {scene,plane}=model;
 scene.add(bench,detail);
 const roomImage=target(),floorImage=target(),reflection=target();
 const camera=new T.PerspectiveCamera(),mirrored=new T.PerspectiveCamera(),reflectionCam=new T.PerspectiveCamera();
 uniforms.lab.value=roomImage.texture;
 material.uniforms.planar.value=reflection.texture;
 mats.floorMirror.value=floorImage.texture;
 const lastView=new T.Matrix4(),lastProjection=new T.Matrix4();
 let dirty=true,prevBase=-1;
 function resize(){
    const {x:w,y:h}=uniforms.pixels.value;
    const k=Math.min(1,Math.sqrt((compact?410000:810000)/(w*h)));
    const W=Math.max(2,Math.round(w*k)),H=Math.max(2,Math.round(h*k));
    roomImage.setSize(W,H);floorImage.setSize(Math.ceil(.47*W),Math.ceil(.47*H));
    reflection.setSize(Math.ceil(.595*W),Math.ceil(.595*H));
    mats.size.value.set(W,H);
    dirty=true
 }
 function render(cam){
   const base=uniforms.kilogram.value?-3.892:-.008;
   bench.position.y=detail.position.y=base;
   // The distant hall and its floor reflection are static in world space.
   // Reuse both targets when only the product or its liquid has changed.
   if(dirty||base!==prevBase||!lastView.equals(cam.matrixWorld)||!lastProjection.equals(cam.projectionMatrix)){
     setCamera(camera,cam,-base);
     mats.eye.value.copy(camera.position);
     floor.visible=false;
     mats.waterline.value=-1000;
     renderer.setRenderTarget(floorImage);
     renderer.render(hall,setCamera(mirrored,cam,-base,floorY));
     floor.visible=true;
     renderer.setRenderTarget(roomImage);
     renderer.render(hall,camera);
     dirty=false;prevBase=base;
     lastView.copy(cam.matrixWorld);lastProjection.copy(cam.projectionMatrix)
   }
   floor.visible=false;
   mats.waterline.value=0.;
   renderer.setRenderTarget(reflection);
   renderer.render(hall,setCamera(mirrored,cam,-base,0));
   // Clip the room at the bench before drawing the near-field reflection.
   // The mirror does not sample its own output.
   mats.waterline.value=-1000;
   plane.visible=bench.visible=false;
   uniforms.mirrorPass.value=true;
   renderer.autoClear=false;
   renderer.clearDepth();
   renderer.render(scene,setCamera(reflectionCam,cam,0,base));
   renderer.autoClear=true;
   uniforms.mirrorPass.value=false;
   floor.visible=plane.visible=bench.visible=true;
   renderer.setRenderTarget(null);
   renderer.render(scene,cam)
 }
 return {resize,render}
}
