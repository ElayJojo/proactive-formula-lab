import * as T from 'three';
import {backdrop,benchVertex,benchFragment,clearPack} from './optics.js';
import {volume} from './volume.js';
import {sampleField} from './field.js';

const common=`
varying vec3 wp;
varying vec3 wn;
varying vec2 tex;
uniform vec3 pigment,tracer;
uniform vec3 base;
uniform vec4 surface;
uniform vec2 impact;
uniform float time,age,fill,turn,stroke;
uniform sampler2D field;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float g(float x){return exp(-x*x);}
float band(float x,float at,float w,float e){return 1.-smoothstep(w,w+e,abs(x-at));}
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 b=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(b),hash(b+vec2(1,0)),u.x),mix(hash(b+vec2(0,1)),hash(b+vec2(1)),u.x),u.y);}
// A procedural softbox studio. Values stay in display space for all custom shaders.
vec3 studio(vec3 r,float blur){
 float az=atan(r.x,r.z+.00001),v=r.y;
 vec3 c=mix(vec3(.33,.395,.57),vec3(.83,.88,1.),smoothstep(-.44,.55,v));
 c=mix(c,vec3(.955,.93,.91),smoothstep(.76,1.,v));
 float front=az+.24*v;
 c=mix(c,vec3(.047,.079,.18),.76*band(front,.17,.48,.42+blur));
 c=mix(c,vec3(.095,.12,.19),.87*band(front,1.56,.14,.12+blur));
 c=mix(c,vec3(.085,.12,.24),.83*band(front,-1.81,.18,.22+blur));
 c+=vec3(.84,.9,1.)*band(front,-1.03,.185,.05+blur)*band(v,.04,.62,.06+blur);
 c+=vec3(.9,.91,1.)*band(front,-.73,.024,.016+blur)*band(v,0.,.77,.03+blur);
 c+=vec3(.88,.9,1.)*band(front,1.06,.08,.037+blur)*band(v,.12,.64,.04+blur);
 c+=vec3(.44,.53,.74)*band(front,.85,.132,.11+blur)*band(v,.06,.47,.12+blur);
 c+=vec3(.77,.57,.45)*band(front,2.13,.205,.17+blur);
 c+=vec3(.61,.75,1.)*band(abs(az),2.61,.29,.12+blur);
 c+=vec3(1.35)*band(v,.74,.035,.068+blur);
 c+=vec3(.6,.65,.76)*band(v,-.91,.039,.1+blur);
 return mix(c,vec3(dot(c,vec3(.292,.595,.113))),.57);
}
`;
const vtx=common+`
void main(){
 tex=uv;
 wp=(modelMatrix*vec4(position,1.)).xyz;
 wn=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const atlas=common+sampleField;
const movement=`
uniform sampler2D waveMap;
uniform vec4 flow;
varying float contactY;
// Decode the signed free surface. The two bytes interpolate linearly.
float elevation(vec2 p){
 if(age>=4.68)return 0.;
 vec2 size=vec2(textureSize(waveMap,0));
 vec2 tap=texture2D(waveMap,.5+(.5*p/1.42)*(1.-1./size)).rg;
 return (dot(tap,vec2(65280.,255.))-32768.)/49152.;
}
float meniscus(float r){
 return (.014+.035*surface.z)*exp(-max(0.,1.421-r)*28.);
}
`;
const height=movement+`
uniform sampler2D displacement;
uniform bool simulated;
uniform float mixing,closeView;
uniform bool kilogram;
float shape(vec2 p){
 float r=length(p),u=surface.x,m=surface.y,clear=surface.z;
 float edge=1.-smoothstep(1.13,1.42,r);
 float fade=1.-smoothstep(.73,1.47,r);
 float twist=clamp(flow.x,-1.7,1.7)*(.68-.33*smoothstep(.22,1.41,r));
 float drive=smoothstep(.01,.47,age)*(1.-smoothstep(2.3,4.62,age));
 vec2 q=spin(.4*turn-.58-twist*drive)*p;
 q+=vec2(.13,-.08);
 float t=length(q);
 float a=atan(q.y,q.x+.0001);
 // A broad fold of cream. A relaxed liquid approaches a plane.
 float drift=turn*.35;
 float roll=a+4.16*t+.34*sin(4.*t+drift)+.1*sin(3.*a+5.25*t);
 float tail=pow(.5+.5*cos(roll),2.)*smoothstep(.04,.44,t);
 float arc=sin(roll*2.+.72*sin(roll)+.45);
 float sculpt=.045*arc+.056*tail+.092*pow(.5+.5*sin(roll+.64),5.);
 // Asymmetric swept peak with a neighbouring trough, like the end of a spatula stroke.
 float folded=g((cos(roll+1.12)-.78)/.19);
 float ridge=smoothstep(.03,.44,t)*g((t-.58)/.71)*(sculpt*1.15+.036*folded);
 float curl=.286*g(length(q*vec2(1.02,.86))/.339)+.068*g(t/.74)-.117*g(length(q-vec2(.38,.08))/.23);
 float drape=(ridge+curl)*fade+.035*(1.-r*.69);
 float stiffness=pow(u,1.21)*(.72+.92*m);
 stiffness*=1.-.81*drive;
 float h=fill+meniscus(r)+drape*stiffness+elevation(p);
 h+=.0045*u*fade*(sin(7.*p.x+sin(7.*p.y))+sin(5.*p.y+cos(6.*p.x)));
 if(age>=0.&&age<4.2){
    float d=distance(impact,p);
    float v=mix(1.85,.56,u);
    float wave=.088*(1.-u*.79)*sin((d-age*v)*18.5)*exp(-age*(1.15+u*.36))*g((d-age*v*.78)/.54);
    float crater=-.188*g(d/.188)*g((age-.11)/.122)+.102*g((d-.18)/.11)*g((age-.143)/.166);
    float lift=(.083+.093*u)*g(d/.156)*g((age-.364)/(.13+.22*u));
    if(simulated){
      wave=(texture2D(displacement,.5+p/2.84).r*255.-128.)/768.;
      crater*=.19;lift*=.49;
    }
    h+=(wave*.76+crater+lift)*edge*smoothstep(0.,.04,age);
 }
 if(stroke>=0.&&stroke<6.){
   float qx=clamp(p.x,-.91,.86);
   float path=.14+.26*sin(qx*2.8);
   float progress=clamp((stroke-.36)/1.31,0.,1.);
   float tip=-.91+1.77*progress;
   float passed=(tip-qx)/1.35;
   float z=length(vec2(p.x-qx,p.y-path));
   float tailAge=max(0.,stroke-.36-(qx+.91)/1.35);
   float decay=exp(-tailAge*mix(9.8,.29,smoothstep(.14,.66,u)))*(1.-smoothstep(3.35,5.8,stroke));
   float cut=-(.083+.142*u)*g(z/.149)+(.032+.111*u)*g((z-.235)/.128);
   float trace=cut*decay*smoothstep(-.075,.07,passed);
   vec2 point=vec2(tip,.14+.26*sin(tip*2.8));
   float front=(.057+.142*u)*g(distance(p,point+vec2(.136,0))/.22)*(1.-smoothstep(1.5,1.94,stroke));
   float pointDistance=distance(p,point);
   float peak=(.06+.29*u)*g(pointDistance/.126)*g((stroke-1.94)/(.18+.45*u));
   float wash=.035*(1.-u)*sin(23.*z-14.*tailAge)*g((z-tailAge*1.35)/.32)*smoothstep(.0,.08,passed)*exp(-3.*tailAge);
   if(simulated) wash=(texture2D(displacement,.5+p/2.84).r*255.-128.)/768.;
   h+=(trace+front+peak+wash)*edge*smoothstep(.2,.48,stroke);
 }
 return h;
}`;
const topVertex=atlas+height+`
void main(){
 tex=uv;
 vec2 p=position.xz;float eps=.009;
 wp=vec3(p.x,shape(p),p.y);contactY=wp.y;
 if(kilogram) wp.xz*=1.087;
 wn=normalize(vec3(shape(p-vec2(eps,0))-shape(p+vec2(eps,0)),2.*eps,shape(p-vec2(0,eps))-shape(p+vec2(0,eps))));
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const sideVertex=common+movement+`
uniform bool kilogram;
void main(){
 float floorY=kilogram?-3.793:.245;
 contactY=fill+meniscus(1.421)+elevation(position.xz);
 wp=vec3(position.x,mix(floorY,contactY,position.y),position.z);
 if(kilogram) wp.xz*=1.087;
 wn=normal;tex=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`;
const liquid=atlas+backdrop+movement+volume+`
uniform float crown;
float waterMark(vec3 p){
 float bottom=kilogram?-3.793:.245;
 float h=clamp((p.y-bottom)/(fill-bottom),0.,1.);
 float R=kilogram?1.544:1.416;
 return readField(field,vec3(p.x/R,h,p.z/R)).a;
}
// Refract a view ray into the vessel, then intersect the inner wall or the floor.
vec3 throughGel(vec3 p,vec3 v,vec3 n,float clear){
 vec3 ray=refract(-v,n,.738);
 float A=max(.0001,dot(ray.xz,ray.xz));
 float B=dot(ray.xz,p.xz);
 float C=dot(p.xz,p.xz)-(kilogram?2.387:2.019);
 float wall=(-B+sqrt(max(.0,B*B-A*C)))/A;
 float floorHit=(p.y-(kilogram?-3.79:.265))/max(.001,-ray.y);
 float len=max(.01,min(wall,floorHit));
 vec3 hit=p+len*ray;
 float r=length(hit.xz);
 float a=atan(hit.z,hit.x);
 float edge=smoothstep(1.09,1.42,r);
 float baseLight=.81-.132*smoothstep(-1.,1.,hit.z)+.058*sin(hit.x*2.7+hit.z)-.23*g((r-1.29)/.092);
 baseLight+=.21*g((r-1.38)/.035)+.18*g((r-1.14)/.06);
 vec3 floorCol=vec3(.939,.978,1.)*baseLight;
 float floorY=kilogram?-3.79:.26;
 float y=clamp((hit.y-floorY)/(fill-floorY),0.,1.);
 vec3 exitLight=studio(vec3(sin(2.*a),-.53+.39*y,cos(2.*a)),.11);
 vec3 side=vec3(.60,.66,.733)+.18*exitLight+.19*g((y-.06)/.061)-.128*g((y-.16)/.079);
 side+=.05*cos(a*3.+1.2)+.04*sin(8.*y+3.*a);
 vec3 c=mix(floorCol,side,smoothstep(-.032,.032,floorHit-wall));
 c=mix(c,vec3(.87,.902,.937),.27*len*(1.-clear*.63));
 return c*exp(-vec3(.089,.043,.018)*len)+.032*edge;
}
vec3 microAir(vec3 p,vec3 V,float density){
 vec2 uv=p.xz*6.6-V.xz*.78+p.y*.27;
 vec2 id=floor(uv);
 float key=hash(id);
 vec2 center=vec2(.24+.5*hash(id+4.4),.25+.49*hash(id+8.8));
 float radius=.035+.155*pow(hash(id+1.4),3.);
 vec2 q=(fract(uv)-center)/radius;
 float d=length(q);
 float show=(1.-smoothstep(.22,1.,length(fwidth(uv))))*smoothstep(1.12-.69*density,1.25-.69*density,key);
 float outline=g((d-.81)/.216);
 float bright=g(length(q-vec2(-.33,.39))/.27);
 float sparkle=g(length(q-vec2(.41,-.39))/.23);
 return show*density*(vec3(-.14)*outline+vec3(.43)*bright+vec3(.29)*sparkle);
}
void main(){
 vec3 N=normalize(wn),V=normalize(cameraPosition-wp);
 float r=length(wp.xz)/(kilogram?1.087:1.);
 float strength=surface.x,milk=surface.y,clear=surface.z;
 float tracer=0.;
 if(crown>.5&&age<4.2){
   float signal=waterMark(wp)*1.95;
   for(int i=1;i<=5;i++){
     vec3 next=wp-V*(.068+clear*.099)*float(i);
     signal+=waterMark(next)*(.91-float(i)*.127)*step(0.,next.y)*step(length(next.xz),kilogram?1.544:1.42);
   }
   tracer=(1.-exp(-signal*1.35))*(1.-smoothstep(1.15+strength,3.54+.53*strength,age));
 }
 vec3 color;
 if(crown>.5){
   float detail=1.-smoothstep(.004,.016,length(fwidth(wp.xz)));
   float speck=mix(.5,noise(wp.xz*113.),detail);
   float satin=mix(.5,noise(wp.xz*53.56+sin(wp.z*17.)),.21+.79*detail);
   vec2 fleck=vec2(speck-.5,satin-.5);
   N=normalize(N+vec3(fleck.x,.0,fleck.y)*(.003+milk*.018));
   vec3 L=normalize(vec3(-.65,.83,-.25));
   vec3 R=reflect(-V,N);
   float nv=sat(dot(N,V));
   float fres=.025+.975*pow(1.-nv,4.7);
   float light=sat(dot(N,L));
   float contact=g((r-1.413)/.108);
   float ambient=.555+.321*light-.134*contact;
   ambient+=.053*dot(N,normalize(vec3(.74,.52,.62)));
   ambient+=.018*milk*g((r-.61)/.41);
   ambient+=.042*sin(1.58*wp.x+.83)-.036*wp.z;
   ambient-=.08*sat(1.-N.y);
   vec3 warm=mix(vec3(.947,.98,1.),vec3(1.,.992,.972),milk);
   color=warm*ambient;
   color+=vec3(.045,.043,.039)*smoothstep(.0,.11,wp.y-fill);
   float transparency=smoothstep(.08,.98,clear)*(.95-.3*milk);
   float swirl=tracer*(.33-.13*strength);
   vec3 revealed=throughGel(wp,V,N,clear);
   revealed+=microAir(wp,V,surface.w);
   float optical=clamp(transparency+swirl*(.41-transparency),0.,1.);
   color=mix(color,revealed,optical);
   color+=swirl*mix(vec3(-.145,-.113,-.086),vec3(.28,.225,.16),smoothstep(.24,.62,clear));
   color+=vec3(.023,.018,.02)*(satin-.47)*milk;
   vec3 reflection=studio(R,.011+.11*milk);
   float sheen=.043+clear*.063;
   float belt=g((R.y-.645)/(.043+.071*milk));
   color+=max(vec3(0.),reflection-.67)*(.034+fres*.21+sheen*.36);
   color+=belt*(.03+.032*strength);
   float strip=g((R.x+.46)/(.047+.096*milk))*g((R.z+.45)/.65);
   color+=vec3(.116,.127,.148)*strip*(.37+.63*strength);
   color+=vec3(.022,.016,.009)*milk*g((N.y-.816)/.167);
   vec3 halfVector=normalize(V+vec3(-.54,.48,-.77));
   color+=vec3(.184,.186,.19)*pow(sat(dot(N,halfVector)),mix(320.,88.,milk));
   color+=vec3(.094,.096,.105)*pow(sat(dot(N,normalize(V+vec3(.65,.47,-.65)))),mix(265.,108.,milk));
   color+=pow(1.-nv,3.)*vec3(.083,.112,.14);
   color+=.13*g((r-1.407)/.01);
   if(stroke>=0.&&stroke<2.64){
    float toolX=-.91+1.77*clamp((stroke-.36)/1.31,0.,1.);
    vec2 shift=wp.xz-vec2(toolX,.14+.26*sin(toolX*2.8));
    float touching=smoothstep(.04,.31,stroke)*(1.-smoothstep(1.73,2.38,stroke));
    color-=(.15*g(length(shift-vec2(.064,.062))/.197)+.062*g(length((shift-vec2(.168,.105))*vec2(.62,1.))/.296))*touching;
   }
   color=mix(color,reflection*.68+.27,fres*(.22+.55*clear));
   color+=vec3(.95,.969,1.)*.08*g((r-1.277)/.078)*clear;
   // Grazing light over the folds makes the yield of the emulsion visible.
   float slope=1.-sat(N.y);
   float valley=(1.-smoothstep(-.13,.14,wp.y-fill))*(.36+.64*milk);
   color-=mixing*valley*vec3(.118,.107,.086);
   color+=mixing*(.048*pow(sat(dot(N,normalize(vec3(-.34,.83,.47)))),21.)-.062*slope);
   color+=.09*mixing*g((R.z+.62)/.13)*g((R.x-.19)/.46);
   color-=.115*g(length(wp.xz-vec2(-.18,.08))/.092)*g((age-.05)/.145);
 }else{
   color=solution(wp,N,V,milk,clear);
 }
 color-=max(color-vec3(.907),vec3(0.))*.61;
 gl_FragColor=vec4(clamp(color,vec3(.13),vec3(.999)),1.);
}`;
const glass=common+`
uniform float role;
void main(){
 vec3 N=normalize(wn),V=normalize(cameraPosition-wp);
 if(!gl_FrontFacing)N=-N;
 float f=clamp(dot(N,V),0.,1.);
 vec3 r=reflect(-V,N);
 vec3 light=studio(r,.026);
 float fire=smoothstep(.88,1.52,light.b);
 float F=.038+.962*pow(1.-f,4.5);
 float vertical=abs(N.y);
 vec3 color=mix(vec3(.39,.47,.64),light,.84);
 float alpha=.068+.845*F+fire*.178;
 float h=wp.y;
 if(role<.5){
   float wall=1.-smoothstep(.13,.5,vertical);
   float curve=1.-wall;
   float outer=step(1.505,length(wp.xz));
   float lateral=sat(1.-f);
   float foot=1.-smoothstep(.23,.36,h);
   float lip=smoothstep(1.24,1.354,h);
   vec3 absorption=vec3(.125,.153,.211);
   float dark=smoothstep(.68,.77,lateral)*(1.-smoothstep(.82,.895,lateral));
   color=mix(color,absorption,dark*.73);
   alpha+=.48*dark;
   if(foot>.01||lip>.01){
      float a=atan(wp.x,wp.z);
      float banding=sin(h*55.+2.8*cos(2.*a)+1.12*vertical);
      vec3 rimLight=mix(vec3(.115,.145,.2),vec3(.851,.895,.927),.58+.33*banding+.12*sin(a*14.));
      color=mix(color,rimLight,(1.-fire)*.53*max(foot,lip));
      alpha+=.158*max(foot,lip);
      alpha+=.27*curve;
      color+=.021*curve;
   }
   if(!gl_FrontFacing){alpha*=.52;}
   float bead=band(h,.163,.018,.012)+band(h,.27,.005,.009);
   color+=vec3(.65,.72,.83)*bead*.59;
   alpha+=bead*.25;
   float contour=band(h,.111,.011,.036)+band(h,1.309,.008,.023);
   color=mix(color,absorption,contour*.73);
   alpha+=contour*.35;
   float secondary=g((f-.93)/.018)*smoothstep(.01,.7,N.x);
   color+=secondary*.42;
   color+=pow(1.-f,1.5)*vec3(.065,.092,.146);
 }else if(role<1.5){
   float angle=atan(wp.x,wp.z);
   vec3 glint=vec3(.86,.928,1.);
   color=mix(color,glint,.18);
   alpha=.1+.74*F+.33*fire;
   color+=.062*g((f-.55)/.065);
   if(!gl_FrontFacing)alpha*=.62;
 }else{
   color=mix(vec3(.4,.51,.71),vec3(.85,.94,1.),.6)+.26*light;
   alpha=.23+.37*F;
   color=mix(color,pigment,.14+.14*f);
 }
 color=mix(color,vec3(dot(color,vec3(.299,.587,.114))),.54);
 if(role<.5){
   float baseShadow=band(h,.07,.009,.023);
   color=mix(color,vec3(.12,.135,.167),.71*baseShadow);
   alpha+=.33*baseShadow;
   float strip=band(r.x,.01,.032,.016)*smoothstep(.2,.8,r.z);
   color+=.26*strip;alpha+=.16*strip;
 }
 color=min(color,vec3(1.));gl_FragColor=vec4(color,min(1.,alpha));
}`;
const pearl=common+`
uniform float strength;
void main(){
 vec3 V=normalize(cameraPosition-wp),N=normalize(wn);
 float d=sat(dot(V,N));float fres=pow(1.-d,2.8);
 vec3 ambient=studio(reflect(-V,N),.017);
 float bright=pow(sat(dot(N,normalize(V+vec3(-.56,.83,.44)))),63.);
 vec3 c=mix(pigment*.46,mix(pigment,vec3(1.),.25),.57+.39*N.y);
 c*=.81+.22*d+.12*abs(N.y);
 c+=vec3(.75,.89,1.)*g((d-.57)/.105)*.22;
 c+=min(ambient,vec3(1.26))*(.164+fres*.58)+vec3(.99)*bright;
 c=mix(c,vec3(.98,.993,1.),.52*g((d-.71)/.09)*smoothstep(.04,.75,-N.y));
 c=mix(c,vec3(.15,.22,.33),.7*g((d-.27)/.16));
 c+=.22*fres;
 c-=.22*g((d-.4)/.085);
 gl_FragColor=vec4(c,strength);
}`;
const polymer=common+backdrop+clearPack;
const stage=common+backdrop+benchFragment;
const tool=common+`
void main(){
 vec3 N=normalize(wn),V=normalize(cameraPosition-wp);
 vec3 R=reflect(-V,N);
 vec3 c=.19*vec3(.86,.95,1.)+.57*min(vec3(1.32),studio(R,.16));
 float glint=g((dot(N,V)-.41)/.064);
 c+=.106*glint+.043*g((dot(N,V)-.61)/.12);
 gl_FragColor=vec4(c,1.);
}`;
export function buildMaterials(uniforms){
 function mat(vs,fs,params={},options={}){
   return new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{...uniforms,...Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}]))},...options});
 }
 const clear={transparent:true,side:T.DoubleSide,depthWrite:false};
 return {
   tool:mat(vtx,tool),
   polymer:mat(vtx,polymer,{},clear),
   top:mat(topVertex,liquid,{crown:1},{side:T.DoubleSide}),
   body:mat(sideVertex,liquid,{crown:0},{side:T.FrontSide}),
   glass:mat(vtx,glass,{role:0},clear),
   pipette:mat(vtx,glass,{role:1},clear),
   inside:mat(vtx,glass,{role:2},clear),
   ground:mat(benchVertex,stage,{},{depthTest:true,depthWrite:false}),
   drop:mat(vtx,pearl,{strength:1},{transparent:true,depthWrite:true})
 };
}
