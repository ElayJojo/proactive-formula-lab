import * as T from 'three';
import {makeLite} from './lite.js';
import {graphicsOptions,frameBudget,renderLimits,qualities} from './quality.mjs';
import {makeModel} from './model.js';
import {texture} from './profile.js';
import labelArtwork from './label.webp';
import {makeSurface} from './solver.js';
import {makeCurrent} from './current.mjs';
import {makeStage} from './stage.js';
import {makeField,makeEddies} from './field.js';

const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const el=id=>document.getElementById(id);
const rgb=h=>new T.Vector3(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255));
const mode=x=>x.kind==='flow'?1:x.kind==='dust'?2:0;
function composition(format,items){
 const t=texture(format,items);
 return {target:new T.Vector4(t.body,t.cream,t.clarity,t.air),turn:t.turn,
   level:1.291+Math.min(items.length,10)*.008,bubbles:t.air*.63}
}
export function attachLab(onSurface,initialFormat=0){
 const viewport=el('viewport'),canvas=el('world'),pointer=el('pointer'),cue=el('cue');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const options=graphicsOptions(location.search,reduced.matches);
 let quiet=options.quiet;
 canvas.dataset.phase='idle';
 const camera=new T.PerspectiveCamera(27,1,.1,350);
 const compact=matchMedia('(pointer:coarse)').matches;
 const eddies=makeEddies();
 let budget=frameBudget(compact);
 let renderer,room,software,usingLite=false,liteReason='',failed=false;
 const blank={value:null,clear(){}};
 let field=blank,gpuField;
 let sizing='',activeTier=0;

 const at=new T.Vector2(-.2,.109);
 const ripple=makeSurface(),current=makeCurrent(compact?88:112);
 const waveMap=new T.DataTexture(current.bytes,current.n,current.n,T.RGFormat,T.UnsignedByteType);
 waveMap.minFilter=waveMap.magFilter=T.LinearFilter;
 waveMap.needsUpdate=true;
 canvas.dataset.solver=ripple.active?'wasm':'shader';
 const artwork=new T.TextureLoader().load(labelArtwork,()=>request(.1));
 artwork.anisotropy=4;
 const uniforms={waveMap:{value:waveMap},flow:{value:new T.Vector4()},lab:{value:null},wide:{value:0},mirrorPass:{value:false},pixels:{value:new T.Vector2(1,1)},lens:{value:0},orbit:{value:0},closeView:{value:0},mixing:{value:0},form:{value:0},
  beforeDose:{value:composition(initialFormat,[]).target},signature:{value:0},rayCount:{value:compact?20:28},eddies:{value:eddies},printStrength:{value:1},artwork:{value:artwork},kilogram:{value:true},displacement:{value:ripple.tex},simulated:{value:ripple.active},field:{value:field.value},surface:{value:composition(initialFormat,[]).target},pigment:{value:rgb('#dae3ef')},
  tracer:{value:rgb('#dae3ef')},time:{value:0},age:{value:10},stroke:{value:-1},fill:{value:.821},impact:{value:at},turn:{value:0}};
 const model=makeModel(uniforms);

 const {scene,dispenser,drop,thread,dust}=model;
 let kg=true,initialPitch=.241,inspect=0,lastReading=-1;
 canvas.dataset.jar='1kg';
 let studioLayout=false,usableRatio=1,offsetX=0,offsetY=0,hasSheet=false,freeHeight=1;
 let cameraX=0,reframeUntil=0;
 let width=1,height=1,now=0,last=null,raf=0,sceneVisible=true;
 let format=initialFormat,items=[],pending=[],shot=null,preview=null,deadline=0,view=0;
 let manual=false,zoom=0,zoomGoal=0,drag=null,angle=0,pitch=initialPitch,pitchGoal=initialPitch,angleGoal=0;
 let recipe=composition(initialFormat,[]),bubbles=recipe.bubbles,target=recipe;
 let comparing=false,sampling=-1,mixKind=0,simTime=0,mixAge=12,phase='idle';
 let showPrint=true;
 let surveying=false,wide=0,pan=0,tilt=0,panTo=0,tiltTo=0;
 function setSurvey(next){
   surveying=next;
   viewport.dataset.view=next?'room':'product';
   el('roomHint').hidden=!next;
   const btn=el('survey');
   btn.setAttribute('aria-pressed',String(next));
   btn.querySelector('span').textContent=next?'К банке':'Обзор';
   btn.title=next?'Вернуться к банке':'Оглядеться в лаборатории';
   btn.setAttribute('aria-label',next?'К банке':'Обзор лаборатории');
   if(next){
     if(sampling>=0){sampling=-1;setPhase('idle')}
     if(shot)shot.holdView=true;
   }
   view=zoomGoal=0;
   manual=false;
   angle-=Math.round(angle/(Math.PI*2))*Math.PI*2;
   angleGoal=next?-.126:0;
   pitchGoal=initialPitch;
   panTo=tiltTo=0;
   setViewButtons();request(1.7)
 }
 const temp=new T.Vector3(),focus=new T.Vector3(),pigment=uniforms.pigment.value;
 function notify(text){
   if(cue.textContent!==text)cue.textContent=text;
   cue.hidden=!text;
 }
 function caption(x){
   if(!x)return;
   el('pointTitle').textContent=x.title;
   el('pointSub').textContent=x.inci;
 }
 function setPhase(key,text=''){
   if(key===phase&&cue.textContent===text)return;
   phase=key;canvas.dataset.phase=key;notify(text)
 }
 function request(seconds=0){
  deadline=Math.max(deadline,now+seconds);
  if(!raf&&sceneVisible&&!document.hidden)raf=requestAnimationFrame(frame)
 }
 function initGraphics(){
   if(room)return !failed&&!renderer.getContext().isContextLost();
   const attrs={alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false};
   const gl=canvas.getContext('webgl2',attrs)||canvas.getContext('webgl2',{alpha:false,antialias:false});
   if(!gl)return false;
   renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false});
   renderer.setClearColor(0xa6b8dc);renderer.outputColorSpace=T.SRGBColorSpace;
   renderer.debug.onShaderError=()=>{failed=true};
   artwork.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
   gpuField=makeField(renderer,eddies,compact);
   room=makeStage(renderer,model,uniforms,compact);
   return true
 }
 function graphics(mode=options.mode,reason=''){
   options.mode=qualities.includes(mode)?mode:'auto';
   if(mode!=='lite'&&!reason) {
     try{if(!initGraphics())reason='WebGL 2 недоступен'}
     catch{failed=true;reason='Не удалось запустить 3D'}
   }
   liteReason=reason;
   usingLite=!!reason||mode==='lite';
   if(usingLite&&!software)software=makeLite(viewport,uniforms,model,request,current);
   field=usingLite?blank:gpuField;
   if(!usingLite){field.clear();viewport.classList.remove('fallback')}
   viewport.classList.toggle('lite',usingLite);
   canvas.dataset.quality=options.mode;
   last=null;sizing='';budget=frameBudget(compact);resize();
 }
 function configureResolution(still){
   if(usingLite){software.resize(width,height);return}
   const limits=renderLimits(options.mode,Math.min(2,budget.level),compact,still);
   activeTier=limits.tier;
   const scale=still&&activeTier<2?1.66:activeTier===0?1.31:activeTier===1?1.22:1.04;
   const dpr=Math.min(Math.max(scale,devicePixelRatio),2,Math.sqrt(limits.pixels/(width*height)));
   const key=width+'x'+height+'@'+dpr.toFixed(3)+'-'+activeTier;
   if(key===sizing)return;
   sizing=key;
   uniforms.rayCount.value=limits.rays;
   renderer.setDrawingBufferSize(width,height,dpr);
   renderer.getDrawingBufferSize(uniforms.pixels.value);room.resize(activeTier);
   canvas.dataset.tier=String(activeTier)
 }
 function resize(animate=false){
  width=viewport.clientWidth;height=viewport.clientHeight;
  if(width<2||height<2)return;
  // Keep the vessel inside the open area between the floating controls.
  studioLayout=matchMedia('(min-width:961px)').matches&&!viewport.closest('.expanded');
  const gap=clamp(width*.026,21,52);
  hasSheet=!studioLayout&&!viewport.closest('.expanded');
  const reserve=hasSheet&&height<600?(el('metrics').offsetHeight&&el('selection').hidden===false?98:62):0;
  freeHeight=Math.max(.56,1.-(reserve+(reserve?50:0))/height);
  offsetY=reserve?(reserve-50)*.5:0;
  let left=0,right=0;
  if(studioLayout){
    left=el('metrics').offsetWidth+gap*1.6;
    right=document.querySelector('main').offsetWidth+gap*1.6;
  }
  offsetX=(right-left)*.5;
  usableRatio=Math.max(.31,(width-left-right)/height);
  // Only pan across the bench on an explicit view change. Browser resizes
  // still snap to their new geometry so adjacent panels cannot cover the jar.
  if(animate===true&&!quiet&&Math.abs(cameraX-offsetX)>1)reframeUntil=now+.34;
  else if(now>=reframeUntil)cameraX=offsetX;
  sizing='';camera.aspect=width/height;request(Math.max(.04,reframeUntil-now))
 }
 function begin(x){
   sampling=-1;shot={x,start:now,struck:false,kind:mode(x),holdView:false,fromPose:inspect};
   setPhase('adding','Добавляем · '+x.title);
   caption(x);pigment.copy(rgb(x.tint));request(5.2)
 }
 function change(fmt,chosen,addition=null){
   if(surveying)setSurvey(false);
   comparing=false;
   sampling=-1;
   if(phase==='testing')setPhase('idle');
   const changed=format!==fmt;
   format=fmt;items=[...chosen];recipe=composition(fmt,items);
   if(changed||!addition||quiet){
      pending=changed||quiet?[]:pending.filter(x=>items.includes(x));
      if(changed||quiet||!shot||!items.includes(shot.x)){
         shot=null;mixAge=10;field.clear();ripple.clear();setPhase('idle');
         if(preview)hover(preview);
         if(pending.length)begin(pending.shift());
      }
      target=composition(fmt,items.filter(x=>!pending.includes(x)&&(shot?.struck||x!==shot?.x)));
      if(!items.length){manual=false;angleGoal=0;pitchGoal=initialPitch;zoomGoal=view=0;setViewButtons()}
   }else{
      manual=false;setViewButtons();
      if(shot&&(now-shot.start<3.12||pending.length))pending.push(addition);
      else begin(addition);
   }
   request(quiet?0:1.9)
 }
 function replay(){
   if(!items.length||quiet)return;
   if(surveying)setSurvey(false);
   pending=[];target=composition(format,items.slice(0,-1));manual=false;
   field.clear();ripple.clear();mixAge=10;
   uniforms.surface.value.copy(target.target);uniforms.turn.value=target.turn;
   setViewButtons();begin(items.at(-1))
 }
 function hover(x){
  if(!x)return;
  preview=x;
  if(!shot){caption(x);pigment.copy(rgb(x.tint));request()}
 }
 function showBase(flag){
   comparing=flag;shot=null;pending=[];mixAge=10;sampling=-1;field.clear();ripple.clear();setPhase('idle');
   target=flag?composition(format,[]):recipe;request(1.65)
 }
 function testTexture(){
   if(quiet)return;
   if(surveying)setSurvey(false);
   shot=null;pending=[];target=comparing?composition(format,[]):recipe;mixAge=10;field.clear();ripple.clear();manual=false;angleGoal=0;
   sampling=now;setPhase('testing','Проба текстуры');setViewButtons();request(6.6);
 }
 function probe(stepDuration){
   const t=sampling<0?-1:now-sampling;
   uniforms.stroke.value=t;
   const obj=model.instrument;
   obj.visible=t>=0&&t<2.61;
   if(obj.visible){
     const x=-.91+1.77*clamp((t-.36)/1.31);
     const z=.14+.26*Math.sin(x*2.8);
     const up=1.-smooth(.01,.42,t)+smooth(1.67,2.52,t);
     obj.position.set(x+up*.62,uniforms.fill.value+.006+up*2.8,z-up*.4);
     if(t>.36&&t<1.67)ripple.sweep(x,z,stepDuration,uniforms.surface.value.x);
     obj.rotation.z=-.54+.35*smooth(.25,1.72,t);
     obj.rotation.x=-.34+.17*Math.sin(3*t);
   }
   if(t>2.42)setPhase('testing',uniforms.surface.value.x>.55?'Рельеф держится дольше':'Поверхность выравнивается');
   if(t>=5.74){sampling=-1;setPhase('idle');request(1)}
 }
 function cameraFrame(dt){
   const t=shot?now-shot.start:20;
   const age=now-sampling;
   inspect=shot&&!surveying&&kg&&!manual&&!shot.holdView&&view===0
     ?(shot.fromPose+(1.-shot.fromPose)*smooth(.08,1.05,t))*(1-smooth(4.12,5.42,t)):0;
   const dive=manual?0:sampling>=0?smooth(0,.71,age)*(1.-smooth(3.84,5.55,age)):kg||!shot||shot.holdView?0:smooth(.43,1.75,t)*(1-smooth(3.42,5.02,t));
   const u=quiet?1:1-Math.exp(-dt*15.1);
   wide+=((surveying?1:0)-wide)*(quiet?1:1-Math.exp(-dt*5.36));
   if(Math.abs(wide-(surveying?1:0))<.0005)wide=surveying?1:0;
   uniforms.wide.value=wide;
   const parallax=!quiet&&!manual&&!shot&&sampling<0&&view===0;
   const dragEase=quiet?1:1-Math.exp(-dt*5.45);
   pan+=((parallax?panTo:0)-pan)*dragEase;tilt+=((parallax?tiltTo:0)-tilt)*dragEase;
   zoom+=((manual?zoomGoal:Math.max(view*.98,dive*.95))-zoom)*u;
   pitch+=((manual?pitchGoal:surveying?.247:initialPitch+zoom*(kg?1.153:.749)+inspect*.482)-pitch)*u;
   angle+=(angleGoal-angle)*u;
   // Snap sub-pixel tails to their resting values so static room passes can be reused.
   if(Math.abs(angle-angleGoal)<.000045)angle=angleGoal;
   if(Math.abs(pitch-pitchGoal)<.000046&&manual)pitch=pitchGoal;
   const restingPitch=surveying?.247:initialPitch+zoom*(kg?1.153:.749)+inspect*.482;
   if(!manual&&Math.abs(pitch-restingPitch)<.000045)pitch=restingPitch;
   if(Math.abs(zoom)<.00004&&!dive&&zoomGoal===0)zoom=0;
   if(Math.abs(pan-(parallax?panTo:0))<.00006)pan=parallax?panTo:0;
   if(Math.abs(tilt-(parallax?tiltTo:0))<.00006)tilt=parallax?tiltTo:0;
   const lift=pitch+tilt;
   uniforms.lens.value=lift;
   uniforms.orbit.value=angle;
   uniforms.closeView.value=zoom;
   uniforms.printStrength.value+=((showPrint?1:0)-uniforms.printStrength.value)*u;
   const ratio=width/height;
   const phone=hasSheet;
   const small=phone&&height<600;
   const tall=1-smooth(.33,.698,ratio);
   const macroSpan=Math.max(small?4.16/freeHeight:5.09,(3.66-.18*tall)/usableRatio);
   const fullSpan=kg?Math.max((small?Math.max(8.28,6.12/freeHeight):8.52)-inspect*(small?.52:.79),3.95/usableRatio):Math.max(small?4.65/freeHeight:5.49,4.27/usableRatio);
   const frame=fullSpan+(macroSpan-fullSpan)*zoom;
   const span=frame+(Math.max(small?21.44:24.83,31.76/Math.max(.653,ratio))-frame)*wide;
   const near=(kg?19.96-4.26*zoom:14.75+zoom)+3*tall;
   const dist=near+(29.2+3.3*tall-near)*wide;
   const a=angle+.112*zoom+.046*inspect+pan*(1.+wide);
   const base=kg?(small?-1.31+.087*inspect:-1.26+.087*inspect):(small?1.434:1.084);
   const targetY=base+((small?1.26:.91)-base)*(1.-(1.-zoom)**(kg?1.54:1))-(kg?.42:0)*zoom;
   focus.set(0,targetY+wide*((kg?-2.8:1.04)-targetY),0);
   camera.position.set(Math.sin(a)*Math.cos(lift)*dist,Math.sin(lift)*dist,Math.cos(a)*Math.cos(lift)*dist).add(focus);
   camera.fov=Math.atan(span/(2*dist))*360/Math.PI;
   if(now>=reframeUntil||quiet)cameraX=offsetX;
   else cameraX+=(offsetX-cameraX)*(1-Math.exp(-dt*17));
   camera.setViewOffset(width,height,cameraX,offsetY,width,height);
   camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 function moveDrop(dt){
   const S=shot,t=S?now-S.start:10,age=S?t-.76:10;
   const x=S?S.x:preview;
   const type=x?mode(x):0;
   const level=uniforms.fill.value+.026+.104*uniforms.surface.value.x;
   const top=kg?2.225:2.948;
   const pull=type===1?.815:.66;
   const exit=sampling>=0?1.-smooth(4.6,5.53,now-sampling):S?smooth(pull,pull+.65,t)*(1-smooth(kg?4.37:3.47,kg?5.51:4.88,t)):0;
   const retreat=Math.max(smooth(.0,.6,wide),exit,smooth(kg?.71:.46,.94,zoom),smooth(kg?1.12:.8,kg?1.28:1.17,pitch));
   dispenser.position.set(at.x+retreat*1.52,top+retreat*2.15,at.y-.2*retreat);
   dispenser.visible=retreat<.999&&!comparing;
   const f=smooth(0,.222,t);
   const fall=clamp((t-.203)/.557);
   const hit=smooth(.724,.85,t);
   const displaying=S&&t<1.5;
   const radius=type===1?.09:.098;
   const dropMode=type!==2;
   model.barrel.visible=dropMode;model.powderTube.visible=!dropMode;
   if(!dropMode){
     const pouring=S?smooth(0,.27,t)*(1-smooth(.62,1.3,t)):0;
     model.powderTube.rotation.z=-.87+pouring*.39;
     model.charge.material.color.setRGB(.66,.64,.59);
     model.charge.scale.y=1.-pouring*.72;
   }
   let y=top-.169;
   if(displaying)y=top-.177-(top-.177-level)*fall*fall;
   const reach=1+f*.08+.19*Math.sin(Math.PI*fall);
   let size=displaying?1-hit:1;
   let neck=displaying?1-smooth(type===1?.545:.201,type===1?.80:.328,t):1;
   if(!displaying){y=dispenser.position.y-.15;size*=1.-retreat}
   const nozzle=dispenser.position;
   drop.visible=!comparing&&dropMode&&size>.004;
   drop.position.set(displaying?at.x:nozzle.x,y,displaying?at.y:nozzle.z);
   drop.scale.set(radius*size*(1+.38*hit),radius*size*(displaying?reach:1.14),radius*size*(1+.38*hit));
   const length=Math.max(.008,dispenser.position.y-y-.045);
   thread.visible=!comparing&&dropMode&&neck>.003&&size>.003&&(!displaying||retreat<.012);
   thread.position.set((dispenser.position.x+drop.position.x)/2,dispenser.position.y-length*.5,dispenser.position.z);
   thread.scale.set(.058*neck*size,length+.039,.058*neck*size);
   thread.rotation.z=Math.atan2(drop.position.x-dispenser.position.x,length);
   dust.visible=type===2&&displaying;
   if(dust.visible)model.sprinkle(t-.14,at,top,level,pigment,t);
   const point=temp.set(nozzle.x,nozzle.y-(dropMode?.148:0),nozzle.z).project(camera);
   const labelX=(point.x*.5+.5)*width+Math.min(41,width*.067);
   const labelY=(.5-point.y*.5)*height;
   pointer.style.maxWidth=Math.max(0,width-labelX-15-(studioLayout?(width-usableRatio*height)*.5+offsetX:0))+'px';
   pointer.style.transform='translate3d('+labelX.toFixed(1)+'px,'+labelY.toFixed(1)+'px,0) translateY(-50%)';
   pointer.style.opacity=(parseFloat(pointer.style.maxWidth)<143||comparing||wide>.01||labelY<(width<761?34:56)||labelY>height*.55||zoom>.085||S&&t>.24&&t<(kg?5.4:4.7)||Math.abs(angle)>.52||manual&&pitch>.68)?0:1;
   if(S&&!S.struck&&age>=0){
      ripple.hit(at,type,uniforms.surface.value.x);
      S.struck=true;mixAge=0;mixKind=S.kind;uniforms.tracer.value.copy(pigment);
      uniforms.beforeDose.value.copy(uniforms.surface.value);
      uniforms.signature.value=(x.h*.618033989)%1;
      field.clear();
      target=composition(format,items.filter(i=>!pending.includes(i)));
   }
   if(S){
     const key=t<.76?'adding':t<(kg?4.47:3.86)?'mixing':'settling';
     setPhase(key,key==='adding'?'Добавляем · '+x.title:key==='mixing'?x.title+' · смешивание':'В составе · '+x.title);
   }
   if(S&&(t>=(kg?5.59:5.14)||(pending.length&&t>3.12))){
     shot=null;
     if(pending.length)begin(pending.shift());
     else{
       target=recipe;caption(preview||x);pigment.copy(rgb((preview||x).tint));setPhase('idle');request(.65)
     }
   }
 }
 function frame(stamp){
   raf=0;if(!sceneVisible||document.hidden)return;
   const ms=last===null?0:stamp-last;
   if(!usingLite&&options.mode==='auto'&&ms>0&&budget.observe(ms)&&budget.level===3){
     graphics('auto','Низкая частота кадров');
   }
   const dt=last===null?1/60:clamp(ms*.001,.001,.112);last=stamp;now+=dt;
   const u=quiet?1:1-Math.exp(-dt*(shot?1.09:5.6));
   cameraFrame(dt);
   moveDrop(dt);probe(dt);
   const skip=el('finishMix');
   if(skip.hidden===Boolean(pending.length))skip.hidden=!pending.length;
   if(shot||sampling>=0){
     const progress=shot?(now-shot.start)/(pending.length?3.12:kg?5.59:5.14):(now-sampling)/5.74;
     cue.style.setProperty('--progress',clamp(progress).toFixed(3));
   }
   uniforms.surface.value.lerp(target.target,u);
   uniforms.fill.value+=(target.level-(kg?.47:0)-uniforms.fill.value)*u;
   uniforms.turn.value+=(target.turn-uniforms.turn.value)*u;
   bubbles+=(target.bubbles-bubbles)*u;
   if(mixAge<4.77||sampling>=0)ripple.step(dt,uniforms.surface.value.x);
   if(mixAge<4.77&&!usingLite){
     let steps=Math.min(2,Math.max(1,Math.ceil(dt*24)));
     for(let i=0;i<steps;i++){
       try{
         field.tick(dt/steps,simTime,mixAge,at,uniforms.signature.value,mixKind,uniforms.surface.value.x);
       }catch{
         failed=true;graphics(options.mode,'Ошибка расчёта 3D');break
       }
       simTime+=dt/steps;mixAge+=dt/steps;
     }
   }
   if(usingLite&&mixAge<4.77)mixAge+=dt;
   const shape=uniforms.surface.value;
   if(current.advance(mixAge,shape.x,shape.y,mixKind,uniforms.signature.value)){
     waveMap.needsUpdate=true;
     const {spin,lift,fold,energy}=current.state;
     uniforms.flow.value.set(spin,lift,fold,energy)
   }
   uniforms.form.value=mixKind;
   uniforms.mixing.value=smooth(.0,.544,mixAge)*(1.-smooth(3.08,4.68,mixAge));
   uniforms.field.value=field.value;uniforms.age.value=mixAge;uniforms.time.value=now;
   const playing=(shot||sampling>=0||now<deadline||drag||Math.abs(angle-angleGoal)>.002||Math.abs(zoom-(manual?zoomGoal:view*.98))>.001)&&!quiet;
   if(onSurface&&(now-lastReading>.075||!playing)){
     lastReading=now;
     onSurface(reading(playing?shape:target.target));
   }
   if(!usingLite){
     try {
       configureResolution(!playing);
       model.texture(uniforms.turn.value,uniforms.fill.value,bubbles,uniforms.surface.value.x);
       room.render(camera);
       if(failed)graphics(options.mode,'3D недоступно на этом устройстве');
     } catch {
       failed=true;graphics(options.mode,'Сбой графического ускорения');
     }
   }
   if(usingLite){
     software.resize(width,height);
     software.render(camera,pan,tilt)
   }
   canvas.dataset.render=usingLite?'canvas2d':'webgl2';
   if(playing)request();
   else last=null;
 }
 function setViewButtons(){
   el('ink').hidden=!kg;
   el('overview').setAttribute('aria-pressed',String(!manual&&!surveying&&kg&&view===0));
   el('glassView').setAttribute('aria-pressed',String(!manual&&!surveying&&!kg&&view===0));
   el('macro').setAttribute('aria-pressed',String(!manual&&!surveying&&view===1))
 }
 function viewTo(v,pack=kg){
   if(surveying)setSurvey(false);
   if(kg!==pack)uniforms.fill.value+=pack?-.47:.47;
   kg=pack;initialPitch=kg?.241:.384;model.setJar(kg);
   canvas.dataset.jar=kg?'1kg':'glass';
   angle-=Math.round(angle/(Math.PI*2))*Math.PI*2;
   manual=false;view=v;if(shot)shot.holdView=true;if(sampling>=0){sampling=-1;setPhase('idle')}angleGoal=0;pitchGoal=initialPitch;setViewButtons();request(1.3)
 }
 function startManual(){
   el('roomHint').hidden=true;
   if(!manual){zoomGoal=zoom;pitchGoal=pitch;manual=true;angleGoal=angle;setViewButtons()}
 }
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag||!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,a:angle,b:pitch,id:e.pointerId};
   canvas.classList.add('dragging')
 });
 canvas.addEventListener('pointermove',e=>{
   if(!drag){
     if(e.pointerType==='mouse'&&!manual&&!quiet&&!shot&&view===0){
        panTo=(e.offsetX/width-.5)*.046;
        tiltTo=(.5-e.offsetY/height)*.026;
        request(1.08)
     }
     return
   }
   if(drag.id!==e.pointerId)return;startManual();
   angleGoal=drag.a-(e.clientX-drag.x)*5/Math.min(width,height*1.08);
   pitchGoal=clamp(drag.b+(e.clientY-drag.y)*1.98/height,surveying?-.012:.1,1.43);request(.55)
 });
 canvas.addEventListener('pointerleave',()=>{panTo=tiltTo=0;if(!drag&&!quiet)request(.96)});
 function endDrag(){drag=null;canvas.classList.remove('dragging');request(.6)}
 canvas.addEventListener('lostpointercapture',endDrag);
 viewport.addEventListener('keydown',e=>{
   if(e.key==='Home'){e.preventDefault();viewTo(0)}
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();startManual();angleGoal+=e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0;
   pitchGoal=clamp(pitchGoal+(e.key==='ArrowUp'?.15:e.key==='ArrowDown'?-.15:0),surveying?-.012:.1,1.43);request(.58)
 });
 canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault();
   if(!usingLite)graphics(options.mode,'Браузер остановил 3D');
 });
 canvas.addEventListener('webglcontextrestored',()=>{
   // Keep the software view and all its interactions until the user chooses
   // 3D again. Context restoration can otherwise start a restart loop.
   failed=false;
 });
 new ResizeObserver(resize).observe(viewport);
 new IntersectionObserver(([e])=>{sceneVisible=e.isIntersecting;if(sceneVisible){last=null;request()}}).observe(viewport);
 document.addEventListener('visibilitychange',()=>{last=null;if(!document.hidden)request()});
 function motion(event){
   quiet=event?.matches??options.quiet;
   viewport.classList.toggle('quiet',quiet);
   el('resume').hidden=!quiet;
   el('probe').disabled=el('replay').disabled=quiet;
   if(quiet){
     sampling=-1;shot=null;pending=[];mixAge=10;field.clear();ripple.clear();
     target=comparing?composition(format,[]):recipe;setPhase('idle');notify('')
   }
   request()
 }
 reduced.addEventListener('change',e=>{if(options.followSystem)motion(e)});
 function setMotion(on){
   options.followSystem=false;options.quiet=!on;motion();
   if(on&&items.length&&!comparing)replay()
 }
 el('resume').onclick=()=>setMotion(true);
 el('finishMix').onclick=()=>{
   if(!shot)return;
   showBase(false);
   el('finishMix').hidden=true;
   if(document.documentElement.classList.contains('keys'))el('replay').focus({preventScroll:true});
 };
 function settings(){
   const status=usingLite?(liteReason?liteReason+' · ':'')+'Лёгкий режим, Canvas 2D':
      '3D · WebGL 2 · '+(canvas.dataset.smoothing==='fxaa'?'FXAA':'MSAA');
   return {quality:options.mode,motion:!quiet,status}
 }
 el('survey').onclick=()=>setSurvey(!surveying);
 viewport.dataset.view='product';
 el('ink').onclick=()=>{
   showPrint=!showPrint;
   el('ink').setAttribute('aria-pressed',String(showPrint));
   el('ink').title=showPrint?'Скрыть печать':'Показать печать';
   request(.74)
 };
 el('probe').onclick=testTexture;el('macro').onclick=()=>viewTo(1);el('overview').onclick=()=>viewTo(0,true);el('glassView').onclick=()=>viewTo(0,false);el('replay').onclick=replay;
 document.fonts.ready.then(()=>{model.print();request(.1)});
 function reading(v=uniforms.surface.value){
   return {body:v.x,cream:v.y,clarity:v.z,levels:[v.x,v.z,v.y]}
 }
 graphics();motion();setViewButtons();
 return {change,hover,replay,viewTo,resize,reading,showBase,graphics,settings,setMotion}
}
