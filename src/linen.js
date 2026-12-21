import * as T from 'three';

// Chair-local coordinates. Wrap a continuous knit over the long side of the
// seat, then let its pleats hang vertically. Bake the geometry only once.
export function linen(transform,waterline){
  const pos=[],attr=[],faces=[];
  const vec=new T.Vector3();
  function grid(n,m,point){
    const first=pos.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [x,y,z,shade]=point(i/n,j/m);
      vec.set(x,y,z).applyMatrix4(transform);
      pos.push(vec.x,vec.y,vec.z);attr.push(shade);
      if(i&&j){
        const q=first+i*(m+1)+j;
        faces.push(q-m-2,q-m-1,q,q-m-2,q,q-1);
      }
    }
  }
  const sin=Math.sin,cos=Math.cos,pi=Math.PI;
  function drape(u,v){
    const d=u*14.64;
    const t=Math.min(1,Math.max(0,(d-9.16)/.684));
    const a=pi*.5*t;
    const pleat=sin(26*v+.27*sin(u*8)+.4)+.32*sin(58*v+1.6*u)+.2*cos(16*v-1.6*u);
    const pile=.09+(.096+.112*t)*pleat+.038*sin(4*d+17*v);
    let x=-3.13+Math.min(d,9.16)+(.55+pile)*sin(a);
    let y=5.71+(.55+pile)*cos(a);
    const drop=Math.max(0,d-9.844);
    y-=drop*(.87+.081*sin(v*9)+.052*pleat);
    x+=.023*drop*drop+.057*sin(v*11+2*u);
    const z=4.2+v*9.15+.202*d+.36*sin(u*6+v);
    const trim=(v<.05||v>.95||Math.abs(u-.954)<.009);
    return [x,y,z,(trim?.81:1)*(.922+pleat*.093-.046*t+.02*cos(16*u))];
  }
  grid(48,58,drape);
  for(let i=0;i<36;i++){
    const [x,y,z,l]=drape(1,(i+.5)/36);
    grid(1,3,(u,v)=>[x+.136*v,y-v*(.28+.32*(.5+.5*sin(i*2.7))),z+(u-.5)*.11+.073*sin(i+v*2),.84*l]);
  }
  // An ivory cushion leaning against the slats. A pinched seam follows its edge.
  grid(52,24,(u,v)=>{
    const a=u*pi*2,b=(v-.5)*pi;
    const rounded=t=>Math.sign(t)*Math.pow(Math.abs(t),.51);
    const x=rounded(cos(b)*cos(a))*4.79;
    const z=rounded(cos(b)*sin(a))*2.37;
    const seam=Math.exp(-b*b*124.);
    const depth=rounded(sin(b))*(1.096+.045*sin(x*3.1))+.07*seam;
    const angle=.897;
    return [x+.33,5.56+cos(angle)*(depth+1.56)-sin(angle)*(z-9.17),
      -6.76+sin(angle)*(depth+1.56)+cos(angle)*(z-9.17),1.-.26*seam+.055*cos(x*2.5)];
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('pile',new T.Float32BufferAttribute(attr,1));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{waterline},
    vertexShader:`
      attribute float pile;
      varying vec3 n,p; varying float value;
      void main(){
        p=position; n=normal; value=pile;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 n,p; varying float value;uniform float waterline;
      void main(){
        if(p.y<waterline)discard;
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        float top=max(0.,dot(N,normalize(vec3(-.12,.93,.35))));
        vec3 c=mix(vec3(.57,.52,.463),vec3(1.,.959,.86),.27+.73*top);
        float fuzz=pow(1.-abs(dot(N,normalize(cameraPosition-p))),3.);
        gl_FragColor=vec4(c*value+.081*fuzz,1.);
      }`
  });
  const throwAndPillow=new T.Mesh(geometry,material);
  throwAndPillow.name='Льняной плед и подушка';
  return throwAndPillow;
}
