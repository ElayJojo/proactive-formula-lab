import * as T from 'three';
// The cup and the large jar share the bulk solver. In the tall jar one can
// also resolve the grains as they sink, and small points of entrained air.
export function inclusions(uniforms,rand){
 const n=360;
 const points=new Float32Array(3*n);
 for(let i=0;i<points.length;i++)points[i]=rand();
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(points,3));
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:false,
 vertexShader:`
 uniform float fill,age,form,mixing,lens;
 uniform vec4 surface;
 uniform vec2 impact,pixels;
 varying float shade,alpha,solid;
 void main(){
  float i=position.x, s=position.y, j=position.z;
  solid=step(1.5,form);
  float thick=surface.x;
  float t=age-i*.76*solid;
  float ageScale=(1.16-.37*thick);
  float vel=ageScale*(.51+.32*s);
  float distance=max(0.,t*vel);
  float branch=mod(floor(14.*i),3.);
  float a=6.28318*j+ageScale*t*(2.5+1.6*i);
  float k=clamp(distance,.0,1.);
  float z=.89*k+.06*i;
  float returnFlow=smoothstep(.69,1.58,distance);
  float air=1.-solid;
  z-=returnFlow*(.35+.42*j);
  z=mix(z,i-ageScale*(.14+.31*s)*age,air);
  float radius=mix(.14+.072*s,.81+.32*s,smoothstep(.0,.86,k));
  radius=mix(radius*.7,1.29-.22*i,returnFlow);
  vec2 xz=impact*(1.-k)+radius*vec2(cos(a),sin(a));
  xz+=.185*k*vec2(cos(2.0944*branch+age),sin(2.0944*branch+age));
  xz=mix(xz,(.72+.57*j)*vec2(cos(a*.33),sin(a*.33)),air);
  xz/=max(1.,length(xz)/1.35);
  vec3 p=vec3(xz.x,mix(fill,-3.67,z),xz.y);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float extent=pixels.y*projectionMatrix[1][1]*.5/(-eye.z);
  shade=.51+.49*dot(normalize(cameraPosition.xz),normalize(xz));
  float life=smoothstep(.0,.078,t)*(1.-smoothstep(.93,1.68,distance));
  float visible=smoothstep(.014,.081,z)*(1.-smoothstep(.936,.992,z));
  float drawPoint=mix(step(i<.74?.91:.978,j),1.,solid);
  alpha=drawPoint*mixing*(1.-smoothstep(.35,.91,lens))*visible*(.22+.78*shade)*mix(.68,life,solid);
  float size=(.017+.043*s*s*s)*mix(1.36,.96,solid);
  gl_PointSize=clamp(extent*size,1.33,10.);
  gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`
 varying float shade,alpha,solid;
 void main(){
   vec2 q=gl_PointCoord*2.-1.;
   float d=length(q);
   if(d>1.||alpha<.004)discard;
   float light=exp(-dot(q+vec2(.285),q+vec2(.285))*8.);
   float rim=smoothstep(.48,.78,d);
   vec3 tint=mix(vec3(.54,.765,.96),vec3(1.,.959,.84),solid);
   vec3 col=tint*(.64+.43*shade)+light;
   col-=vec3(.39,.361,.351)*rim*(1.-.61*solid);
   gl_FragColor=vec4(col,alpha*(1.-smoothstep(.71,1.,d))*(.42+.56*max(light,max(rim,solid))));
 }`
 });
 const dots=new T.Points(geo,mat);
 dots.frustumCulled=false;dots.renderOrder=2;
 dots.name='Suspended grains and rising bubbles';
 return dots;
}
