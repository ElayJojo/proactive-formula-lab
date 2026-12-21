// Optical section through the vessel. Every ray crosses the same volume,
// regardless of the current yaw or the width of the browser viewport.
export const volume = `
uniform highp sampler3D eddies;
uniform float rayCount;
uniform vec4 beforeDose;
uniform float signature;
vec3 microBubbles(vec2 p,float weight){
 vec2 cell=floor(p);
 float seed=hash(cell);
 float radius=.019+.098*pow(hash(cell+21.4),3.);
 vec2 centre=vec2(.26,.26)+.48*vec2(hash(cell-41.7),hash(cell+7.86));
 float pixel=max(.01,length(fwidth(p))*.55);
 vec2 q=(fract(p)-centre)/max(radius,pixel*.62);
 float d=length(q);
 float show=smoothstep(.86-.51*weight,.96-.5*weight,seed);
 float body=1.-smoothstep(.64,1.22,d);
 float light=g(length(q-vec2(-.37,.47))/.36)+.74*g(length(q-vec2(.28,-.43))/.23);
 return show*smoothstep(.04,1.08,radius/pixel)*vec3(body*(light*.89-.053)-.191*g((d-.77)/.216))*(.34+.72*weight);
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
 // Exposure follows the arrival of the front at this height. The untouched
 // part of the column retains its original opacity while the stream descends.
 float depth=1.-h;
 float arrival=depth*(1.22+.42*beforeDose.x+.21*step(1.5,form));
 float front=smoothstep(-.25,.67,age-arrival);
 float agitated=mixing*front;
 float progress=smoothstep(.05,1.57,age-arrival);
 vec3 state=mix(beforeDose.xyz,surface.xyz,progress);
 cream=state.y;clear=state.z;
 float body=state.x;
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
 ice-=vec3(.018,.014,.009)*path;
 float transmitted=dot(ice,vec3(.227,.702,.071));
 vec2 lensUV=screen()+vec2(-.106*side,.025*(.64-h));
 vec3 refractedLab=textureLod(lab,clamp(lensUV,.01,.99),2.34+.91*body).rgb;
 ice=mix(mix(ice,vec3(transmitted),.56)+vec3(.119,.112,.1),refractedLab*.81+.147,.34);
 ice+=.154*g((side+.373)/.085)*(.51+.49*h);
 ice+=.092*g((side-.65)/.19);
 ice+=.13*g((h-.023)/.022);
 // Cream scatters light broadly. A clear gel transmits the opposite wall
 // with greater absorption along the middle chord than at its edges.
 float transparency=smoothstep(.055,.972,clear)*(.965-.16*cream);
 float optical=mix(transparency,.501+.38*transparency,agitated);
 vec3 col=mix(milk,ice,optical);
 float rest=turn*.61-sin(h*3.25+turn)*.47;
 float banding=5.52*h+2.35*side+rest+.57*sin(5.3*side-7.12*h+.45*turn);
 float ribbons=sin(2.46*banding+.73*cos(banding*1.3));
 float fold=pow(.5+.5*sin(banding*2.46+.76),5.);
 float satin=body*cream*(1.-agitated*.75);
 col+=.014*g((h-.53)/.23)+satin*(.034*ribbons+.033*fold-.018);
 col+=vec3(.078,.082,.09)*g((side+.465)/(.037+.115*cream))*(.36+.44*clear);
 col-=vec3(.029,.021,.014)*satin*g((side-.5)/.29);
 if(!mirrorPass&&age>=0.&&age<4.74&&mixing>.001){
   float ds=path/rayCount;
   float scatter=0.;
   float transmission=1.;
   float jitter=.45+.10*hash(floor(gl_FragCoord.xy));
   float roll=signature*6.28;
   float wet=0.;
   float jet=step(.5,form)*(1.-step(1.5,form));
   float dust=step(1.5,form);
   float mass=0.;
   for(int i=0;i<36;i++){
      if(float(i)>=rayCount)break;
      float z=ds*(float(i)+jitter);
      vec3 q=p+refracted*z;
      float ext=kilogram?1.544:1.416;
      vec3 point=vec3(q.x/ext,(q.y-bottom)/H,q.z/ext);
      vec3 uvw=point*vec3(.092,.205,.092)+vec3(.052*time,.034*time,-.025*time);
      vec3 n=texture(eddies,uvw).xyz-.5;
      vec3 high=texture(eddies,uvw*2.68+.086*n+vec3(.09*signature)).rgb-.5;
      point+=(.113*n+.043*high)*vec3(1.,.51,1.);
      vec4 dye=readField(field,point);
      float conc=dye.a;
      // Resolve filaments and their self-shadow in the same pass.
      float fringe=g((conc-.117)*15.);
      float stripe=sin(17.*conc+5.1*n.x+2.7*high.z+roll);
      float optical=max(0.,conc-.003)*(.97+.52*high.z+.44*n.x)*(1.+.27*stripe)+fringe*.103;
      float alpha=1.-exp(-optical*ds*(4.82-.93*jet+.54*dust));
      float sheen=1.03-.435*dye.r+.46*(dye.g-.5)+.113*n.z+.09*high.y+.083*point.y+.1*fringe;
      scatter+=transmission*alpha*sheen;
      transmission*=1.-alpha;
      wet+=ds*dye.b;
      mass+=conc*ds;
   }
   vec3 tintCloud=mix(vec3(1.,.992,.98),tracer,.32);
   float dilution=clamp(.17+jet*.64+1.36*(surface.z-beforeDose.z),0.,1.);
   vec3 diluted=mix(milk,ice,.87);
   float occupancy=1.-transmission;
   vec3 pearly=tintCloud*(.972*scatter+.012*occupancy);
   vec3 fluid=diluted*occupancy+vec3(.93,.975,1.)*(.69*scatter-.491*occupancy);
   vec3 cloud=col*transmission+mix(pearly,fluid,dilution);
   float wake=1.-exp(-1.6*wet);
   cloud=mix(cloud,mix(milk,ice,transparency),.48*wake*(1.-occupancy));
   cloud+=vec3(.058,.067,.078)*g((mass-.11)*10.)*smoothstep(.0,.08,mass);
   cloud+=vec3(.038,.041,.046)*(1.-exp(-mass*3.4));
   col=mix(col,cloud,mixing);
 }
 float bubbles=.12+.59*clear+.39*agitated;
 vec2 bubbleUV=vec2(a*1.41,p.y);
 bubbleUV.y-=smoothstep(0.,4.7,age)*(.15+.19*clear);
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
