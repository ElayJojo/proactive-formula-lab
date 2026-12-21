import * as T from 'three';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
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
 // Some drivers accept the MSAA request but allocate a single-sample
 // framebuffer. Apply edge filtering in that case, never both passes.
 const gl=renderer.getContext();
 const hardwareAA=gl.getContextAttributes()?.antialias&&gl.getParameter(gl.SAMPLES)>1;
 const screen=hardwareAA?null:new T.WebGLRenderTarget(1,1);
 let post,ortho,fx;
 if(screen){
    post=new T.Scene();ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
    fx=new T.ShaderMaterial({...FXAAShader,uniforms:T.UniformsUtils.clone(FXAAShader.uniforms),depthTest:false,depthWrite:false});
    fx.uniforms.tDiffuse.value=screen.texture;
    post.add(new T.Mesh(new T.PlaneGeometry(2,2),fx));
 }
 renderer.domElement.dataset.smoothing=hardwareAA?'msaa':'fxaa';
 let dirty=true,prevBase=-1,previousReflection=-1,qualityTier=0;
 function resize(tier=0){
    qualityTier=tier;
    const {x:w,y:h}=uniforms.pixels.value;
    if(screen){screen.setSize(w,h);fx.uniforms.resolution.value.set(1/w,1/h)}
    const budget=tier===2?282000:compact?410000:810000;
    const k=Math.min(1,Math.sqrt(budget/(w*h)));
    const W=Math.max(2,Math.round(w*k)),H=Math.max(2,Math.round(h*k));
    if(W===roomImage.width&&H===roomImage.height)return;
    roomImage.setSize(W,H);floorImage.setSize(Math.ceil(.47*W),Math.ceil(.47*H));
    reflection.setSize(Math.ceil(.72*W),Math.ceil(.72*H));
    mats.size.value.set(W,H);
    dirty=true
 }
 function render(cam){
   const base=uniforms.kilogram.value?-3.892:-.008;
   bench.position.y=detail.position.y=base;
   // The distant hall and its floor reflection are static in world space.
   // Reuse both targets when only the product or its liquid has changed.
   const moved=dirty||base!==prevBase||!lastView.equals(cam.matrixWorld)||!lastProjection.equals(cam.projectionMatrix);
   if(moved){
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
   // A satin reflection has little high frequency content. During a
   // stationary mix, refresh it at a lower rate than the fluid itself.
   if(moved||uniforms.time.value-previousReflection>=(qualityTier===2?.18:.094)||uniforms.mixing.value===0){
     previousReflection=uniforms.time.value;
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
   }
   renderer.setRenderTarget(screen);
   renderer.render(scene,cam);
   if(screen){
     renderer.setRenderTarget(null);
     renderer.render(post,ortho)
   }
 }
 return {resize,render}
}
