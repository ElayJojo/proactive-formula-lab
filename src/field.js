import * as T from "three";
// Dye density in alpha, directional occlusion and light in RG. All views share this stack of XZ slices.
// Eight by eight in a WebGL target avoids transferring the volume to the CPU.
export const sampleField = `
vec2 atlasUV(vec2 coord,float layer){
  vec2 tile=vec2(mod(layer,8.),floor(layer*.125));
  return .125*(tile+clamp(.5+.5*coord,vec2(.008),vec2(.992)));
}
vec4 readField(sampler2D tex,vec3 p){
 float h=clamp(p.y*63.,0.,62.999);
 float lo=floor(h);
 return mix(texture2D(tex,atlasUV(p.xz,lo)),texture2D(tex,atlasUV(p.xz,lo+1.)),fract(h));
}
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`;
// Periodic 3-D displacement for the curls at the mixing front.
export function makeEddies(){
 let seed=67154;
 const n=48;
 const data=new Uint8Array(n*n*n*4);
 for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed>>>24}
 const t=new T.Data3DTexture(data,n,n,n);
 t.format=T.RGBAFormat;
 t.minFilter=t.magFilter=T.LinearFilter;
 t.wrapR=t.wrapS=t.wrapT=T.RepeatWrapping;
 t.needsUpdate=true;
 return t;
}
const solve=`
uniform sampler2D field;
uniform highp sampler3D eddies;
uniform vec3 ink;
uniform float time,dt,age,mode,thickness;
uniform vec2 source;
varying vec2 vUV;
`+sampleField+`
float gauss(float x){return exp(-x*x);}
void main(){
 vec2 block=floor(vUV*8.);
 vec3 p=vec3(fract(vUV.x*8.)*2.-1.,(block.y*8.+block.x)/63.,fract(vUV.y*8.)*2.-1.);
 float r=length(p.xz);
 if(r>1.014){gl_FragColor=vec4(0.);return;}
 float z=1.-p.y;
 float thick=clamp(thickness,0.,1.);
 float rate=1.19-.39*thick;
 float clock=age*rate;
 float powder=step(1.5,mode);
 float jet=step(.5,mode)*(1.-powder);
 float theta=atan(p.z,p.x+.00001);
 // Curl a narrow downward stream into a torus at the base, then advect
 // the outer strands upwards instead of pinning the ink at the first contact.
 vec2 core=spin(z*3.1+age*1.12*z)*source+vec2(.118*sin(8.7*z-age*1.62),.135*cos(6.7*z+age*1.59))*smoothstep(.0,.42,z);
 vec3 stir=texture(eddies,p*vec3(.07,.139,.07)+vec3(.03*time,.011*time,-.032*time)).rgb-.5;
 vec3 curl=texture(eddies,p*.19+stir*.055+vec3(-.015*time,.049*time,0.)).rgb-.5;
 vec2 radial=p.xz-core;
 float d=length(radial);
 float outer=smoothstep(.35,.82,r);
 float wall=1.-smoothstep(.77,1.02,r);
 float circulation=1.-smoothstep(2.16,4.14,age);
 vec2 velocity=spin(1.5708)*p.xz*(1.71+1.48*z+.58*stir.g);
 velocity+=spin(-1.5708)*radial*5.1*gauss(d/.44);
 velocity+=wall*(.28+1.5*smoothstep(.54,1.,z)-.37*p.y)*p.xz;
 velocity+=wall*(stir.xz*1.06+curl.xz*.78);
 float down=(.27+.54*gauss(d/.41))*(1.-outer)*smoothstep(0.,.162,p.y);
 float up=outer*(.31+.128*cos(3.*theta+age))*smoothstep(.0,.19,z);
 float vertical=up-down+(.38*stir.y+.17*curl.y)*min(1.,z*8.);
 vec3 prev=p-dt*rate*circulation*vec3(velocity.x,vertical,velocity.y);
 prev.y=clamp(prev.y,0.,1.);
 prev.xz/=max(1.,length(prev.xz)*1.003);
 vec4 adv=readField(field,prev);
 adv*=exp(-dt*(.24+.15*powder+1.32*smoothstep(2.01,4.19,age)));
 if(clock<=2.88){
   vec3 drift=stir*.155+curl*.076;
   vec2 folded=radial+drift.xz*(.32+z*.84)+.05*vec2(sin(theta*3.+9.*z),cos(3.*theta+z*7.))*smoothstep(.04,.31,z);
   float fd=length(folded);
   float front=min(.91,.028+(.705-.069*powder)*clock);
   float spread=smoothstep(1.04,2.38,clock);
   float a=atan(folded.y,folded.x+.0001);
   float radialWave=.064*sin(4.*a+front*6.)+.051*sin(7.*a-z*17.+age*2.);
   float headRadius=(.033+front*(.253+.087*powder)+.402*spread)*(1.+radialWave);
   float bend=z-front+.11*drift.y+.032*sin(3.*a+age)*smoothstep(.0,.29,z)+.259*spread*outer;
   float ring=gauss((fd-headRadius)/(.049+.03*front+.028*jet))*gauss(bend/(.034+.038*front));
   float mushroom=gauss((bend+.027)/.052)*gauss(fd/(.113+front*.226));
   float axisWidth=.054+.047*jet+.071*powder+z*.073;
   float strand=gauss(fd/axisWidth)*smoothstep(-.046,.028,front-z)*(1.-smoothstep(.13+.45*jet,.87+.47*jet,clock-z*.77));
   float grain=mix(1.,smoothstep(.26,.78,texture(eddies,p*.72+time*.023).a),powder);
   float inject=(ring*.75+mushroom*.38)*(1.-smoothstep(1.42,2.77,clock))+strand;
   float branches=.5+.5*cos(4.*a+7.*z+2.6*stir.y);
   inject*=mix(.9,1.48,stir.z+.5)*grain*mix(1.,.16+1.25*branches*branches,powder);
   float amt=clamp(inject*dt*14.,0.,1.);
   adv.a=mix(adv.a,1.,amt);
 }
 // The light enters the volume from above and left. Store the shadowing
 // once per voxel rather than tracing additional rays per pixel.
 vec3 towards=vec3(-.094,.045,.086);
 vec4 nearLight=readField(field,prev+towards);
 vec4 farLight=readField(field,prev+towards*2.7);
 adv.r=clamp(nearLight.a*.83+farLight.a*.47+nearLight.r*.57,0.,1.);
 adv.g=clamp(.5+(adv.a-nearLight.a)*1.75,0.,1.);
 adv.b=0.;
 gl_FragColor=adv;
}`;
export function makeField(renderer,eddies,compact){
 const half=!!renderer.extensions.has('EXT_color_buffer_float');
 const size=compact?512:704;
 const targets=[0,1].map(()=>new T.WebGLRenderTarget(size,size,{type:half?T.HalfFloatType:T.UnsignedByteType,depthBuffer:false,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter}));
 let side=0;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const uniforms={field:{value:null},eddies:{value:eddies},ink:{value:new T.Vector3()},source:{value:new T.Vector2()},time:{value:0},dt:{value:0},age:{value:0},mode:{value:0},thickness:{value:.4}};
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:solve
 }));
 mesh.frustumCulled=false;scene.add(mesh);
 function clear(){
   const col=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
   renderer.setClearColor(0,0);
   for(const a of targets){renderer.setRenderTarget(a);renderer.clear()}
   renderer.setRenderTarget(null);renderer.setClearColor(col,alpha);
 }
 function tick(dt,time,age,src,color,type,thickness){
   uniforms.thickness.value=thickness;
   uniforms.field.value=targets[side].texture;uniforms.age.value=age;
   uniforms.dt.value=dt;uniforms.time.value=time;uniforms.ink.value.copy(color);
   uniforms.source.value.copy(src).multiplyScalar(1/1.416);uniforms.mode.value=type;
   side=1-side;renderer.setRenderTarget(targets[side]);renderer.render(scene,camera);renderer.setRenderTarget(null)
 }
 clear();return {tick,clear,get value(){return targets[side].texture}};
}
