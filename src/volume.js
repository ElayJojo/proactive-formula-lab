// Optical section through the vessel. Every ray crosses the same volume,
// regardless of the current yaw or the width of the browser viewport.
export const volume = `
uniform highp sampler3D eddies;
uniform float rayCount;
vec3 microBubbles(vec2 p,float weight){
 vec2 cell=floor(p);
 float seed=hash(cell);
 float radius=.019+.098*pow(hash(cell+21.4),3.);
 vec2 centre=vec2(.26,.26)+.48*vec2(hash(cell-41.7),hash(cell+7.86));
 vec2 q=(fract(p)-centre)/radius;
 float d=length(q);
 float show=smoothstep(.86-.51*weight,.96-.5*weight,seed);
 float body=1.-smoothstep(.64,1.22,d);
 float light=g(length(q-vec2(-.37,.47))/.36)+.74*g(length(q-vec2(.28,-.43))/.23);
 return show*vec3(body*(light*.89-.053)-.191*g((d-.77)/.216))*(.34+.72*weight);
}
vec3 solution(vec3 p,vec3 N,vec3 V,float cream,float clear){
 float bottom=kilogram?-3.793:.245;
 float H=fill-bottom;
 float h=sat((p.y-bottom)/H);
 float facing=sat(dot(V,N));
 vec3 refracted=refract(-V,N,.904);
 float path=max(.01,-2.*dot(p.xz,refracted.xz)/max(.001,dot(refracted.xz,refracted.xz)));
 path=min(path,max(.0,p.y-bottom)/max(.001,-refracted.y));
 float a=atan(p.x,p.z);
 float view=atan(cameraPosition.x,cameraPosition.z+.00001);
 float side=sin(a-view);
 float agitated=min(mixing,smoothstep(-.116,.61,age-.57*(1.-h)));
 agitated*=1.-smoothstep(3.28,4.45,age+.33*(1.-h));
 vec2 uv=screen();
 // Opposite wall and the dim transmission band across the centre.
 vec2 through=vec2(.5-side*.226,.238+.569*h+.029*cos(6.*side+.63));
 vec3 room=environment(through,4.35);
 float gain=.686+.228*facing+.058*h+.045*cos(4.28*side+.89*h);
 gain+=.063*g((side+.53)/.41)-.055*side;
 vec3 tint=mix(vec3(.929,.963,.999),vec3(1.,.992,.964),cream);
 vec3 milk=tint*gain;
 milk+=.026*g((side+.3)/.19)-.079*g((h-.98)/.047);
 milk+=vec3(.064,.037,.003)*g((side+.79)/.195)*g((h-.32)/.43);
 vec3 ice=mix(room*.518+vec3(.033,.077,.124),vec3(.28,.501,.639),.123);
 ice+=vec3(.071,.088,.106)*g((side+.28)/.54)+vec3(.035,.044,.069)*h;
 ice-=vec3(.125,.127,.144)*g((abs(side)-.89)/.083);
 ice+=vec3(.13,.163,.208)*g((abs(side)-.956)/.052);
 ice-=vec3(.032,.014,.006)*path;
 float transparency=smoothstep(.085,.975,clear)*.943+.009;
 float seeThrough=mix(transparency,.977-.078*cream,agitated);
 vec3 col=mix(milk,ice,seeThrough);
 col+=.014*g((h-.53)/.23);
 if(!mirrorPass&&age>=0.&&age<4.74&&mixing>.001){
   float ds=path/rayCount;
   float scatter=0.;
   float transmission=1.;
   float jitter=.32+.36*hash(gl_FragCoord.xy);
   float mass=0.;
   for(int i=0;i<36;i++){
      if(float(i)>=rayCount)break;
      float z=ds*(float(i)+jitter);
      vec3 q=p+refracted*z;
      float ext=kilogram?1.544:1.416;
      vec3 point=vec3(q.x/ext,(q.y-bottom)/H,q.z/ext);
      vec3 uvw=point*vec3(.092,.205,.092)+vec3(.052*time,.034*time,-.025*time);
      vec3 n=texture(eddies,uvw).xyz-.5;
      vec3 high=texture(eddies,uvw*2.88+.113*n).rgb-.5;
      point+=(.149*n+.071*high)*vec3(1.,.51,1.);
      vec4 dye=readField(field,point);
      float conc=dye.a;
      float fringe=exp(-pow(abs(conc-.146)*30.,2.));
      float tendril=1.04+.37*sin(33.*conc+5.1*n.x+3.1*high.z);
      float optical=max(0.,conc-.0055)*(.846+1.01*high.z+.64*n.x)*tendril+fringe*.127;
      float alpha=1.-exp(-optical*ds*(5.07+form*.49));
      float sheen=1.01-.563*dye.r+.609*(dye.g-.5)+.158*n.z+.21*high.y+.105*point.y+.105*fringe;
      scatter+=transmission*alpha*sheen;
      transmission*=1.-alpha;
      mass+=conc*ds;
   }
   vec3 tintCloud=mix(vec3(1.,.999,.985),tracer,.32);
   tintCloud*=mix(vec3(1.),vec3(.875,.939,.978),step(.5,form)*(1.-step(1.5,form)));
   float show=mixing*(1.-smoothstep(3.,4.69,age));
   vec3 cloud=col*transmission+tintCloud*(scatter+.029*(1.-transmission));
   cloud+=vec3(.025,.04,.063)*(1.-exp(-mass*3.4));
   col=mix(col,cloud,show);
 }
 float bubbles=.12+.59*clear+.39*agitated;
 vec2 bubbleUV=vec2(a*1.41,p.y);
 col+=microBubbles(bubbleUV*4.68,bubbles);
 col+=microBubbles(bubbleUV*8.15+vec2(.41,-.27),bubbles)*.52;
 float edge=smoothstep(.72,.99,abs(side));
 col*=1.-edge*.088;
 col+=vec3(.043,.061,.084)*g((abs(side)-.987)/.021);
 float top=fill-p.y;
 col-=vec3(.102,.115,.124)*g((top-.009)/.031);
 col+=vec3(.058,.079,.084)*g((top-.04)/.015);
 col-=vec3(.052,.073,.072)*g((top-.133)/.075);
 float base=p.y-bottom;
 col+=.048*g((base-.212)/.124);
 col+=vec3(.048,.061,.078)*g((base-.023)/.039);
 col-=.129*g(base/.068);
 return col;
}
`;
