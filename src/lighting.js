import * as T from 'three';
export const utilities=`
float g(float x){return exp(-x*x);}
float sat(float x){return clamp(x,0.,1.);}
float band(float x,float at,float w,float e){return 1.-smoothstep(w,w+e,abs(x-at));}
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 b=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(b),hash(b+vec2(1,0)),u.x),mix(hash(b+vec2(0,1)),hash(b+vec2(1)),u.x),u.y);}
vec2 rot(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
// Light reflected by polished tanks and pipework. The strips come from
// directions fixed in hall coordinates, not in camera space.
vec3 steelLight(vec3 ray,vec3 p,float rough){
 float az=atan(ray.x,ray.z+.00001)+.021*p.x+.007*p.z;
 float y=ray.y+.075*sin(.14*p.y);
 float strip=pow(max(0.,cos(az*5.+y*.57)),12.)+.48*pow(max(0.,sin(az*8.+1.2)),28.);
 float fill=.27+.21*cos(az*4.-.3)+.118*sin(az*8.+.49)+.084*cos(az*2.);
 float glass=band(abs(y),.59,.094,.1)*(.69+.3*sin(6.*az));
 float ceiling=band(y,.89,.053,.032)*(.79+.21*sin(9.*az));
 float lip=band(y,.06,.021,.081)*max(0.,cos(az*2.7));
 vec3 base=vec3(.059,.127,.201)+vec3(.49,.607,.708)*fill;
 base+=vec3(.62,.752,.886)*(strip*(1.-rough*.62)+.48*glass+.88*ceiling+.24*lip);
 return base;
}
`;
const hallVertex=`
attribute vec2 finish;
varying vec3 P,N;
varying vec2 id,tc;
void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;
 N=mat3(modelMatrix)*normal;
 id=finish;tc=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const optical=utilities+`
varying vec3 P,N;
varying vec2 id,tc;
uniform float waterline;
uniform bool interior;
uniform vec3 eye;
vec3 haze(vec3 c){
 float dis=length(eye-P);
 float f=smoothstep(29.,240.,dis)*.37;
 vec3 air=vec3(.21,.368,.533)+.068*smoothstep(-18.,13.,P.y);
 return mix(c,air,interior?f:0.);
}
vec3 glassLight(vec3 v,vec3 n,vec3 R){
 float f=pow(1.-sat(dot(v,n)),3.);
 vec3 ref=steelLight(R,P,.17);
 float strip=band(abs(R.x),.65,.066,.029)+.78*band(abs(R.x),.84,.01,.018);
 return mix(vec3(.33,.63,.843),ref,.69)+strip*vec3(.61,.74,.865)+f*vec3(.43,.58,.67);
}
`;
const opaque=optical+`
void main(){
 if(P.y<waterline)discard;
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 if(!gl_FrontFacing)n=-n;
 vec3 R=reflect(-v,n);
 float edge=pow(1.-sat(dot(v,n)),2.96);
 float key=dot(n,normalize(vec3(-.72,.92,.44)));
 float sky=.45+.55*max(.0,n.y);
 vec3 light=steelLight(R,P,.138);
 vec3 c=vec3(0.);
 float kind=floor(id.x+.5);
 float attenuation=1.;
 if(kind<.5){
   float fres=.56+.34*edge;
   c=(.92+.19*key)*mix(vec3(.24,.325,.45),light,fres);
   c+=.071*key+.082*edge+.092*pow(max(0.,dot(R,normalize(vec3(-.82,.38,.34)))),22.);
   c*=vec3(1.,.992,.98);
   if(!interior)c=.042+1.12*c;
 }else if(kind<1.5){
   c=light*.316+vec3(.032,.077,.126)*sky+.037*key+.081*edge;
 }else if(kind<2.5){
   c=vec3(.827,.952,1.12)*1.12;
 }else if(kind<3.5){
   c=vec3(.389,.511,.645)*(.68+.33*key)+.136*light;
 }else if(kind<4.5){
   float coord=(P.x+P.z)*.22;
   float strip=g((P.y-9.)/9.);
   float wash=.16+.72*pow(.5+.5*cos(coord+.22),3.);
   c=vec3(.061,.144,.239)+vec3(.199,.31,.432)*(.62+.37*key);
   c+=vec3(.179,.235,.29)*wash*strip;
   c*=.81+.12*sky+.07*cos(.36*P.x+.29*P.z);
   c+=.008*hash(floor(tc*400.));
 }else if(kind<5.5){
   c=vec3(.04,.165,.31)*(.793+.73*key)+.216*light+.071*edge;
 }else if(kind<6.5){
   float grain=.69*noise(P.xz*vec2(.33,3.98)+P.y*vec2(.26,3.6))+.31*noise(P.xy*vec2(.138,7.2));
   float direct=sat(dot(n,normalize(vec3(-.285,.93,.29))));
   float bounce=.095+.18*max(.0,n.z);
   c=mix(vec3(.437,.237,.104),vec3(.879,.565,.291),grain)*(.465+bounce+direct*.669);
   c+=vec3(.17,.142,.094)*pow(direct,3.)+vec3(.063,.036,.012)*edge;
   c*=.8+.2*smoothstep(-21.,-15.,P.y);
 }else if(kind<7.5){
   float d=distance(tc,vec2(.5));
   c=vec3(.86,.91,.94)*(.83+.16*key)-.15*smoothstep(.35,.47,d);
 }else if(kind<8.5){
   c=vec3(.036,.054,.072)+.064*light+.05*edge;
 }else if(kind>9.5&&kind<10.5){
   c=vec3(.201,.321,.419)+light*.34;
   c+=vec3(.248,.319,.337)*g((n.x+.49)/.19);
   c+=vec3(.06,.069,.061)*sin(P.y*7.6+P.x);
   c+=.155*smoothstep(.93,.99,tc.y);
 }else{
   c=vec3(.794,.837,.913)*(.84+.156*key)+.188*light;
 }
 if(interior&&abs(kind-2.)>.1&&abs(kind-6.)>.1){
   float roomLight=.55+.47*smoothstep(-24.,14.,P.y)+.11*sin(P.x*.162+.22*P.z);
   c*=roomLight+.074;
   c+=vec3(.038,.066,.11)*g((P.y-6.6)/1.21);
   c*=.73+.27*smoothstep(-23.6,-21.7,P.y);
 }
 c*=id.y;
 if(kind!=6.&&kind!=2.)c=haze(c);
 if(kind==2.)c=vec3(.864,.966,1.1)*max(.8,id.y);
 gl_FragColor=vec4(clamp(c,.005,1.),1.);
}
`;
const glass=optical+`
void main(){
 if(P.y<waterline)discard;
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 if(!gl_FrontFacing)n=-n;
 vec3 R=reflect(-v,n);
 float nv=sat(dot(n,v)),f=pow(1.-nv,3.);
 vec3 c=glassLight(v,n,R);
 float alpha=.026+.184*f+.05*sat(c.b-.415);
 if(!interior){
   float spec=.78*g((R.x+.7)/.136)+g((R.x-.847)/.075);
   c+=.23*spec;
   alpha=.13+.63*f+.283*spec+.19*g((nv-.5)/.041);
   if(!gl_FrontFacing)alpha*=.57;
   float horizontal=step(.73,abs(n.y));
   alpha+=.089*horizontal;
   c+=.065*horizontal;
 }
 gl_FragColor=vec4(haze(c),clamp(alpha*id.y,.0,1.));
}
`;
const floorFragment=utilities+`
varying vec3 P;
uniform sampler2D floorMirror;
uniform vec2 size;
void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec2 p=P.xz;
 vec3 c=vec3(.091,.165,.248)+vec3(.052,.09,.124)*smoothstep(20.,147.,length(p));
 float grain=noise(p*.68)+.44*noise(p*6.);
 vec2 dl=abs(fract(p/16.)-.5)*16.;
 float seam=min(dl.x,dl.y);
 float bounce=.117*pow(.5+.5*sin(p.x*.219+.4),6.);
 c+=vec3(.56,.723,.963)*bounce+.027*(grain-.78);
 vec3 silhouette=textureLod(floorMirror,vec2(uv.x,1.-uv.y)+.0023*(grain-.62),2.52).rgb;
 c=mix(c,silhouette,.38);
 c-=vec3(.037,.048,.052)*(1.-smoothstep(.0,.154,seam));
 // The flood light and contact shadows stay aligned with the three-dimensional chaise.
 vec2 q=rot(p-vec2(-24.6,-138.7),-.412);
 q/=.754;
 float spot=(1.-smoothstep(.76,1.09,length((p+vec2(24.6,138.7))*vec2(.068,.035))));
 float rug=(1.-smoothstep(.82,1.,abs(q.x+.52)/10.36))*(1.-smoothstep(.82,1.,abs(q.y-.69)/23.85));
 float occlusion=(1.-smoothstep(4.75,9.5,abs(q.x-1.42)))*(1.-smoothstep(12.,20.,abs(q.y+1.39)));
 float contact=0.;
 for(int i=0;i<4;i++){
    vec2 foot=vec2(i<2?-5.27:5.27,i%2==0?14.9:-11.8);
    contact+=g(length(q-foot)/1.42);
 }
 float slats=.08*pow(.5+.5*cos(4.4*(q.y-.53)),4.)*step(-6.,q.y);
 float shade=1.-occlusion*.758-contact*.39;
 c+=vec3(.215,.118,.049)*spot;
 c+=vec3(.783,.542,.332)*rug*(1.+slats*occlusion);
 c*=max(.15,shade);
 c*=1.-.515*g(length(p*vec2(.055,.107)));
 c*=1.-.315*g(length(vec2(abs(p.x)-12.7,abs(p.y+1.93)-6.2))/2.72);
 c+=vec3(.11,.145,.202)*g((abs(p.x)-33.)/8.11)*(.55+.42*cos(p.y*.138));
 c+=vec3(.09,.138,.197)*g(length(p)/82.);
 gl_FragColor=vec4(c,1.);
}
`;
export function makeMats(){
 const waterline={value:-1e4},eye={value:new T.Vector3()};
 const floorMirror={value:null},size={value:new T.Vector2()};
 function mat(fragmentShader,inside=true,transparent=false){
   return new T.ShaderMaterial({vertexShader:hallVertex,fragmentShader,uniforms:{waterline,eye,interior:{value:inside}},
    transparent,side:T.DoubleSide,depthWrite:!transparent,forceSinglePass:true})
 }
 const floor=new T.ShaderMaterial({
  uniforms:{floorMirror,size},
  vertexShader:'varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}',
  fragmentShader:floorFragment
 });
 return {room:mat(opaque),glass:mat(glass,true,true),accessories:mat(opaque,false),crystal:mat(glass,false,true),floor,waterline,floorMirror,size,eye}
}
