import * as T from "three";
import {inclusions} from './inclusions.js';
import {buildMaterials} from './materials.js';
const two=Math.PI*2;
function lathe(points,slices=144){
 const profile=new T.CatmullRomCurve3(points.map(([r,y])=>new T.Vector3(r,y,0)),false,"centripetal").getPoints(4*(points.length-1)).map(p=>new T.Vector2(p.x,p.y));
 return new T.LatheGeometry(profile,slices)
}
function creamGrid(){
 const geo=new T.RingGeometry(.0001,1.421,184,82);
 geo.rotateX(-Math.PI/2);
 return geo
}
function cylinderLabel(){
 const cv=document.createElement('canvas');cv.width=1536;cv.height=432;
 const tex=new T.CanvasTexture(cv);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;
 function draw(){
  const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.textAlign='center';
  c.fillStyle='#192947';c.font='700 136px Noah,Arial';c.fillText('ProActive',769,226);
  c.fillStyle='#304060';c.font='700 31px Noah,Arial';c.letterSpacing='10px';c.fillText('PEPTIDE LAB',775,313);
  c.lineWidth=5;c.strokeStyle='#ffffffed';
  for(let i=0;i<10;i++){
    const y=380-33*i;c.beginPath();c.moveTo(1430,y);c.lineTo(1430+(i%3===0?78:39),y);c.stroke()
  }
  tex.needsUpdate=true
 }
 draw();
 const label=new T.Mesh(new T.CylinderGeometry(1.678,1.678,1.083,160,1,true,-1.145,2.29),
  new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.02}));
 label.position.y=.811;label.renderOrder=7;return {label,draw}
}
function noiseGenerator(){
 let k=77;
 return ()=>((k=1664525*k+1013904223>>>0)/4294967296)
}
export function makeModel(uniforms){
 const scene=new T.Scene(),mat=buildMaterials(uniforms), rand=noiseGenerator();
 const draw=(geo,material,parent=scene,order=0)=>{
   const m=new T.Mesh(geo,material);m.renderOrder=order;parent.add(m);return m
 };
 const plane=draw(new T.PlaneGeometry(2,2),mat.ground,scene,100);plane.frustumCulled=false;
 const instrument=new T.Group();scene.add(instrument);instrument.visible=false;
 const blade=draw(new T.SphereGeometry(1,56,28),mat.tool,instrument,3);
 blade.scale.set(.118,.409,.211);blade.position.y=.295;
 const shaft=draw(lathe([[.035,.535],[.08,.64],[.071,.81],[.062,1.27],[.084,1.54],[.088,1.65],[.088,6.45]],56),mat.tool,instrument,3);
 instrument.rotation.x=-.19;instrument.rotation.z=-.49;
 // 1 kg packaging variant. Scale is relative to the visualised mouth, not a CAD dimension.
 const pack=new T.Group();scene.add(pack);pack.add(inclusions(uniforms,noiseGenerator()));
 // One continuous thin PET wall. The meniscus meets it just under the shoulder.
 const jar=draw(lathe([[.005,-3.853],[1.21,-3.853],[1.406,-3.876],[1.477,-3.886],
   [1.525,-3.86],[1.555,-3.815],[1.56,-3.75],[1.56,-3.08],[1.56,.74],[1.56,1.055],
   [1.553,1.124],[1.528,1.168],[1.48,1.2],[1.465,1.24],[1.465,1.40],[1.466,1.605],
   [1.47,1.644],[1.462,1.657],[1.449,1.659],[1.44,1.646],[1.44,1.596],
   [1.44,1.278],[1.442,1.231],[1.448,1.205],[1.481,1.176],[1.52,1.146],[1.535,1.091],[1.536,1.015]],192),mat.polymer,pack,4);
 jar.name='Цитомед · 1 кг';
 class Helix extends T.Curve {
   getPoint(t,out=new T.Vector3()){
     const a=two*2.15*t-.82;
     return out.set(1.469*Math.sin(a),1.268+.324*t,1.469*Math.cos(a));
   }
 }
 const screw=draw(new T.TubeGeometry(new Helix(),320,.0145,9,false),mat.polymer,pack,5);
 screw.name='Резьба';
 const clearVessel=new T.Group();scene.add(clearVessel);
 const glass=draw(lathe([[.005,.046],[1.215,.046],[1.45,.027],[1.52,.012],[1.58,.013],[1.625,.038],[1.658,.096],[1.67,.164],[1.67,.255],[1.67,.52],[1.67,1.03],[1.67,1.213],[1.663,1.261],[1.64,1.301],[1.611,1.32],[1.555,1.335],[1.536,1.357],[1.533,1.406],[1.533,1.516],[1.54,1.594],[1.546,1.622],[1.542,1.644],[1.519,1.658],[1.457,1.659],[1.432,1.653],[1.42,1.636],[1.418,1.579],[1.418,1.369],[1.418,.64],[1.418,.471],[1.402,.373],[1.353,.304],[1.283,.266],[1.189,.251],[.01,.248]],184),mat.glass,clearVessel,4);
 glass.name='Vessel · heavy optical glass';
 for(const [height,r,R]of [[1.418,.021,1.542],[1.532,.019,1.542],[.135,.013,1.666]]){
  const ring=draw(new T.TorusGeometry(R,r,28,192),mat.glass,clearVessel,5);
  ring.rotation.x=Math.PI*.5;ring.position.y=height
 }
 const body=draw(new T.CylinderGeometry(1.421,1.421,1,184,1,true).translate(0,.5,0),mat.body);
 body.frustumCulled=false;body.name='Base · volume';
 const cap=draw(creamGrid(),mat.top);
 cap.frustumCulled=false;cap.name='Free surface';
 const {label,draw:print}=cylinderLabel();clearVessel.add(label);
 function setJar(kg){
  pack.visible=kg;
  uniforms.kilogram.value=kg;
  clearVessel.visible=!kg;
  body.visible=true;
 }
 setJar(true);
 // Distinct glassware for liquid and solid components.
 const dispenser=new T.Group();scene.add(dispenser);
 const barrel=new T.Group();dispenser.add(barrel);barrel.rotation.z=-.49;barrel.rotation.x=-.11;
 const pip=draw(lathe([[.066,.001],[.08,.002],[.091,.011],[.094,.04],[.099,.14],[.119,.22],[.168,.308],[.205,.395],[.214,.534],[.214,.75],[.215,3.8],[.215,4.7],[.19,4.71],[.19,3.8],[.19,.76],[.19,.537],[.183,.415],[.142,.322],[.096,.222],[.075,.144],[.068,.036],[.068,.001]],84),mat.pipette,barrel,10);
 pip.name='Dispenser';
 draw(lathe([[.001,-.017],[.038,-.015],[.064,.004],[.065,.07],[.074,.146],[.094,.222],[.141,.323],[.181,.415],[.188,.538],[.188,.74],[.188,2.19],[.188,2.52],[.183,2.567],[.132,2.543],[.002,2.51]],80),mat.inside,barrel,8);
 const sphere=new T.SphereGeometry(1,42,26);
 const micro=new T.SphereGeometry(1,14,10);
 const air=new T.MeshPhysicalMaterial({color:0xc2dcff,metalness:.1,roughness:.19,transparent:true,opacity:.46,depthWrite:false,emissive:0x607a99});
 const highlights=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,opacity:.84});
 const bubbleMat=mat.pipette;
 for(let i=0;i<23;i++){
    const r=.009+rand()**3*.035;
    const pos=new T.Vector3((rand()-.5)*.216,.45+rand()*2.42,(rand()-.5)*.18);
    const airb=draw(micro,bubbleMat,barrel,9);airb.position.copy(pos);airb.scale.setScalar(r);
    const spark=draw(micro,highlights,barrel,9);spark.position.copy(pos).add(new T.Vector3(-.2,.54,.73).multiplyScalar(r));spark.scale.setScalar(r*.31)
 }
 const powderTube=new T.Group();dispenser.add(powderTube);
 powderTube.rotation.x=-.08;powderTube.rotation.z=-.74;
 draw(lathe([[.167,0],[.198,-.009],[.219,.003],[.222,.031],[.21,.06],[.203,.082],[.202,1.52],[.196,1.68],[.155,1.777],[.01,1.83],[.01,1.798],[.13,1.755],[.166,1.665],[.174,1.52],[.174,.08],[.167,0]],96),mat.pipette,powderTube,10);
 const charge=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.58}),245);
 const grainSeed=noiseGenerator(),grain=new T.Object3D();
 for(let i=0;i<charge.count;i++){
   const az=grainSeed()*two,r=.13*Math.sqrt(grainSeed());
   grain.position.set(r*Math.cos(az),grainSeed()*.82+.017,r*Math.sin(az));grain.rotation.set(az,r,i);grain.scale.setScalar(.021+grainSeed()*.03);
   grain.updateMatrix();charge.setMatrixAt(i,grain.matrix)
 }
 charge.frustumCulled=false;powderTube.add(charge);
 const drop=draw(sphere,mat.drop,scene,9);
 const thread=draw(new T.CylinderGeometry(.87,1.,1,30),mat.drop,scene,9);
 const dust=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.38,metalness:.14}),86);
 dust.frustumCulled=false;dust.renderOrder=10;scene.add(dust);
 scene.add(new T.HemisphereLight(0xfffcf4,0xc0d9fc,2.1));
 const sun=new T.DirectionalLight(0xffffff,2.3);sun.position.set(-4,8,2);scene.add(sun);
 const seeds=Array.from({length:dust.count},(_,i)=>({lag:i/dust.count*.49,x:(rand()-.5)*.35,z:(rand()-.5)*.35,size:.014+rand()**2*.028}));
 const temp=new T.Object3D();
 const freckles=new T.InstancedMesh(micro,air,74);
 const sparkles=new T.InstancedMesh(micro,highlights,74);
 freckles.frustumCulled=sparkles.frustumCulled=false;scene.add(freckles,sparkles);
 let bubbles=Array.from({length:74},()=>({r:Math.sqrt(rand())*1.325,a:two*rand(),s:.004+rand()**4*.016}));
 function sprinkle(phase,at,top,level,color,t){
   if(!dust.visible)return;
   dust.material.color.setRGB(.66,.64,.59);
   seeds.forEach(({lag,x,z,size},i)=>{
     const k=(phase-lag)/.59;
     const s=k<0||k>1?0:size*Math.min(1,(1-k)*16);
     temp.scale.setScalar(s);
     temp.rotation.set(i+.57*t,i-.98*t,k*3.1);temp.position.set(at.x+x*k,top-(top-level)*k*k,at.y+z*k);temp.updateMatrix();
     dust.setMatrixAt(i,temp.matrix)
   });dust.instanceMatrix.needsUpdate=true
 }
 function texture(turn,fill,amt,relief){
   freckles.count=sparkles.count=Math.min(74,Math.floor(Math.max(0,amt)*68));
   for(let i=0;i<freckles.count;i++){
    const {a,r,s}=bubbles[i],angle=a-turn*.29, x=r*Math.cos(angle),z=r*Math.sin(angle);
    const h=fill+.004+relief*(.037*(1-r/1.43)+.062*Math.max(0,1-r*.67)**4);
    temp.scale.setScalar(s);temp.rotation.set(0,0,0);temp.position.set(x,h,z);temp.updateMatrix();freckles.setMatrixAt(i,temp.matrix);
    temp.position.set(x-.26*s,h+.82*s,z+.31*s);temp.scale.setScalar(s*.38);temp.updateMatrix();sparkles.setMatrixAt(i,temp.matrix)
   }
   freckles.instanceMatrix.needsUpdate=sparkles.instanceMatrix.needsUpdate=true
 }
 return {scene,plane,instrument,dispenser,barrel,charge,powderTube,drop,thread,dust,sprinkle,texture,print,setJar}
}
