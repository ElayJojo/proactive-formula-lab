import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Batch,steel,gunmetal,lamp,enamel,cobalt,gasket,windowPane,fluid,opal} from './factory.js';
import {utilities} from './lighting.js';

const vertex=`
varying vec3 P,N;
void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const fragment=utilities+`
varying vec3 P,N;
uniform sampler2D planar;
uniform vec2 pixels;
uniform vec3 props[8];
uniform bool kilogram;
float stroke(vec2 p,float width){
 vec2 u=vec2(p.x*width,p.y);
 return noise(u)*.7+.3*noise(u+111.);
}
void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 vec3 R=reflect(-v,n);
 float front=sat(dot(n,v));
 vec2 p=P.xz;
 float dist=length(p);
 vec2 uv=gl_FragCoord.xy/pixels;
 uv.y=1.-uv.y;
 // Linear grain runs along the long axis of the worktop. The short
 // dimension is band limited using the world-space pixel footprint.
 float pixel=max(.00001,fwidth(p.y));
 float scratch=stroke(vec2(p.x,p.y*33.),.28)-.5;
 float grain=(stroke(vec2(p.x,p.y*97.),.946)-.5)*(.61+.39*(1.-smoothstep(.007,.1,pixel)));
 float polish=stroke(vec2(p.x,p.y*13.4),.183)-.5;
 float fine=hash(gl_FragCoord.xy)-.5;
 float marks=(.112*scratch+.113*grain+.064*polish+.038*fine);
 float fresnel=pow(1.-front,3.8);
 float contact=g((dist-1.42)/.156);
 float fade=smoothstep(.035,4.52,dist-1.55);
 // Real mirrored scene, sampled with a wider lobe across the brush marks.
 vec2 blur=vec2(.0021,.00083)*(1.+2.53*fade);
 float lod=.71+fade*1.38+.395*polish;
 vec2 coord=uv+vec2(.00062*fine,.0034*scratch+.0022*grain)*(1.+1.8*fade);
 vec3 refl=textureLod(planar,coord,lod).rgb*2.;
 for(int i=1;i<=3;i++){
   vec2 stepUV=blur*vec2(float(i),sin(float(i)*3.76));
   refl+=textureLod(planar,coord+stepUV,lod).rgb;
   refl+=textureLod(planar,coord-stepUV,lod).rgb;
 }
 refl*=.125;
 // Long softboxes reflected by the steel.
 float a=atan(R.x,-R.z+.00001);
 float line=pow(max(0.,cos(a*13.1+.36)),7.);
 float bands=.197+.276*cos(a*8.46+1.79)+.48*line+.111*cos(24.61*a+2.86);
 float bar=g((p.y+6.6)/1.07)*.27+g((p.y+4.747)/.16)*.155;
 bar+=.65*g((p.y+9.174)/.075)+.119*g((p.y+8.47)/.316);
 vec3 steel=vec3(.436,.491,.532)+vec3(.655,.701,.736)*(bands+bar);
 steel+=.067*cos(.667*p.y-.112*p.x);
 steel+=.094*g((p.x+.85)/1.16);
 float spec=.394+.163*fresnel+.26*(1.-fade);
 vec3 c=mix(steel,refl,spec);
 c+=.191*pow(max(0.,cos(a*8.46+1.79)),4.);
 c+=vec3(.113,.087,.031)*g((a+.15)/.084);
 c=mix(c,vec3(dot(c,vec3(.299,.587,.114))),.186);
 c+=marks*(.91+.49*line);
 c+=vec3(.241,.239,.242)*g((P.z+9.033)/.059);
 c+=.079*g((P.z+.14*P.x+3.46)/.125);
 // Dark pressure mark at the base, broad occlusion, a warm reflected strip
 // from the chaise and a broken light caustic at the transparent wall.
 float phi=atan(p.x,p.y+.00001);
 float caustic=g((dist-1.79-.09*sin(3.*phi+.78))/.149);
 float arc=.24+.76*pow(.5+.5*cos(phi*7.4+.73),3.);
 c*=1.-.34*g(length((p-vec2(.35,-.163))*vec2(.843,1.))/1.884);
 c*=1.-.654*contact;
 c+=vec3(.258,.301,.348)*caustic*arc;
 c+=vec3(.24,.275,.311)*g((dist-1.624)/.052)*(.66+.26*cos(13.*phi));
 c*=1.-.157*g(length((p-vec2(.61,-1.13))*vec2(.69,1.08))/1.51);
 c*=1.-.53*g(length((p-vec2(5.15,-3.18))*vec2(.40,1.16)));
 c*=1.-.25*g(length((p-vec2(-4.68,.17))*vec2(.84,1.04)));
 c*=1.-.38*g((p.y-1.618-.167*(p.x+4.78))/.079)*band(p.x,-4.7,1.62,.16);
 for(int i=0;i<8;i++){
   vec3 tool=props[i];
   float r=length(p-tool.xy);
   c*=1.-.557*g(r/tool.z);
   c+=.124*g((r-tool.z)/.078);
 }
 // Rolled edges and the satin vertical fascia.
 float lip=smoothstep(.019,.921,1.-n.y);
 vec3 bevel=steelLight(R,P,.38)*.87+vec3(.082,.103,.119);
 bevel+=.096*scratch+.065*grain+.34*g((n.y-.61)/.137);
 c=mix(c,bevel,lip);
 c*=1.-.28*smoothstep(.1,.59,-P.y);
 gl_FragColor=vec4(clamp(c,.018,.997),1.);
}
`;
export function makeBench(mats,uniforms){
 const bench=new T.Group();
 bench.name='Стол из шлифованной стали';
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
   uniforms:{pixels:uniforms.pixels,planar:{value:null},kilogram:uniforms.kilogram,props:{value:[
    [3.51,-3.18,.38],[4.51,-3.18,.381],[5.51,-3.18,.38],[6.51,-3.18,.38],
    [-4.73,.17,1.29],[-8.37,-2.61,.91],[-10.46,-3.63,1.25],[9.93,-4.41,1.01]
   ].map(a=>new T.Vector3(...a))}}
 });
 const slab=new T.Mesh(new RoundedBoxGeometry(27.5,.596,14.61,4,.132),material);
 slab.position.set(0,-.298,-1.89);bench.add(slab);
 const legs=new Batch();
 legs.box(gasket,0,-.661,-1.9,27.19,.157,14.19,.072);
 legs.box(steel,0,-1.26,-1.9,27.12,1.07,14.07,.086,.81);
 for(let i=0;i<3;i++){
   const x=(i-1)*8.67;
   legs.box(gunmetal,x,-1.33,5.166,8.52,.851,.076,.031);
   legs.box(steel,x,-1.34,5.23,8.37,.759,.104,.033);
   legs.box(gunmetal,x,-1.32,5.31,2.77,.172,.177,.058)
 }
 for(const x of [-12.7,12.7]){
   for(const z of [-8.13,4.27]){
     legs.box(steel,x,-12.1,z,.743,22.72,.743,.069);
     legs.disc(gasket,x,-23.32,z,.55,.49,1,16)
   }
   legs.box(steel,x,-19.11,-1.93,.74,.7,12.6,.062)
 }
 legs.box(steel,0,-19.11,-8.13,25.39,.71,.72);
 bench.add(legs.build(mats.accessories,'Рама и выдвижные секции'));
 const b=new Batch(),glass=new Batch();
 // Small glass tubes in a brushed steel rack, seen in parallax beside the jar.
 b.group(5.01,0,-3.18,.058,()=>{
   b.box(gunmetal,0,.057,0,4.25,.115,1.58,.041);
   b.box(steel,0,.148,0,4.32,.174,1.64,.06);
   for(const side of [-1,1]){
     for(const z of [-.711,.711])b.rod(steel,[side*2.03,.22,z],[side*2.03,1.71,z],.05,9);
     b.box(steel,0,1.74,side*.576,4.32,.154,.437,.037);
     b.box(steel,0,.72,side*.62,4.29,.125,.32,.034)
   }
   for(let j=0;j<=4;j++)b.box(steel,j-2,1.74,0,.236,.153,1.08,.036);
 });
 for(let i=0;i<4;i++){
    const dx=i-1.5,x=5.01+dx,z=-3.18-.058*dx;
    const h=[3.56,3.47,3.61,3.52][i];
    glass.lathe(windowPane,x,0,z,[[.001,.237],[.13,.263],[.236,.368],[.26,.545],[.26,h-.16],[.27,h-.054],[.296,h-.012],[.295,h+.023],[.263,h+.032],[.248,h-.034],[.24,h-.146],[.24,.75]],32,.96);
    glass.ring(windowPane,x,h,z,.282,.024);
    b.ring(steel,x,1.824,z,.33,.041);
    const y=[1.149,1.67,.884,1.347][i];
    b.lathe(fluid,x,0,z,[[.001,.272],[.135,.31],[.218,.411],[.231,.55],[.231,y-.129],[.231,y],[.19,y-.023],[.001,y-.037]],22,.97+.07*Math.sin(i));
    for(let j=0;j<7;j++){
      const len=(j%3===0)?.174:.09;
      b.box(opal,x-.075,1.973+j*.162,z+.254,len,.012,.014)
    }
    b.box(opal,x+.096,h-.301,z+.248,.088,.169,.015)
 }
 // Optical glass and a fine pipette on the left; taller glassware further away.
 for(let [r,y] of [[1.207,.052],[1.274,.35]]){
    glass.disc(windowPane,-4.73,y,.17,r,.069,.874,60);
    glass.lathe(windowPane,-4.73,y,.17,[[r-.06,0],[r-.01,.048],[r,.17],[r,.22],[r-.03,.23],[r-.05,.209],[r-.05,.08]],48);
    glass.ring(windowPane,-4.73,y+.22,.17,r-.016,.028);
 }
 b.disc(fluid,-4.73,.124,.17,1.153,.063,.87,56);
 b.rod(steel,[-6.3,.091,1.375],[-3.04,.086,1.92],.061,16,.91,.024);
 b.rod(steel,[-6.28,.093,1.375],[-5.34,.091,1.536],.08,14);
 for(const [x,z,r,h] of [[-8.37,-2.61,.91,4.65],[-10.46,-3.63,1.25,5.42],[9.93,-4.41,1.01,4.56]]){
   const f=h*.81;
   glass.lathe(windowPane,x,0,z,[[.01,.021],[r*.89,.021],[r,.112],[r,.242],[r*.74,h*.25],[.372,h*.53],[.348,f],[.394,f+.091],[.424,f+.12],[.384,f+.176],[.317,f+.146],[.315,f-.138]],48,.93);
   b.lathe(fluid,x,0,z,[[.01,.061],[r*.91,.06],[r*.935,.183],[r*.75,.946],[.02,.92]],32,.832);
   glass.ring(windowPane,x,f+.117,z,.386,.048);
   b.disc(opal,x,f+.182,z,.308,.134,.881);
   b.disc(gunmetal,x,f+.336,z,.373,.24);
   for(let j=0;j<6;j++)b.box(opal,x-.069,1.15+j*.213,z+r*.723-.076*j,.182,.021,.022)
 }
 const detail=new T.Group();
 detail.name='Штатив, колбы и чашки';
 detail.add(b.build(mats.accessories,'Штатив и образцы'));
 const jars=glass.build(mats.crystal,'Лабораторное стекло');jars.renderOrder=6;detail.add(jars);
 return {bench,detail,material}
}
