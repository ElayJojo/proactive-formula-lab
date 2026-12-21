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
 float H=contactY-bottom;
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
 float arrival=depth*(.88+.67*beforeDose.x+.15*step(1.5,form));
 float front=smoothstep(-.25,.67,age-arrival);
 float agitated=mixing*front;
 float progress=smoothstep(.05,1.57,age-arrival);
 vec3 state=mix(beforeDose.xyz,surface.xyz,progress);
 cream=state.y;clear=state.z;
 float body=state.x;
 // The upper layer is entrained first. The core travels farther than the
 // material at the wall; its phase lag bends the folds down into the jar.
 float lag=.83+.24*body;
 float entrained=flow.w*front;
 float theta=a+flow.x*(1.-lag*depth*.67);
 float shear=theta+4.3*depth+1.3*sin(3.43*depth-flow.x*.44);
 float wrap=sin(shear)+.29*sin(2.*shear+.82);
 float vort=entrained*wrap;
 float displacement=entrained*(.084*sin(theta-3.1*depth)+.035*sin(2.*shear))*sin(h*3.14159);
 float level=h+displacement;
 float advectedAngle=a+.24*turn+.31*entrained*sin(theta-3.*depth);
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
 vec2 lensUV=screen()+vec2(-.106*side+.032*vort,.025*(.64-level)+.095*displacement);
 vec3 refractedLab=textureLod(lab,clamp(lensUV,.01,.99),2.34+.91*body).rgb;
 ice=mix(mix(ice,vec3(transmitted),.56)+vec3(.119,.112,.1),refractedLab*.81+.147,.34);
 ice+=.154*g((side+.373)/.085)*(.51+.49*h);
 ice+=.092*g((side-.65)/.19);
 ice+=.13*g((h-.023)/.022);
 // Cream scatters light broadly. A clear gel transmits the opposite wall
 // with greater absorption along the middle chord than at its edges.
 float transparency=smoothstep(.055,.972,clear)*(.965-.16*cream);
 float optical=transparency+.063*agitated*(1.-transparency);
 vec3 col=mix(milk,ice,optical);
 // Broad ribbons of the medium carry a soft highlight and a neighbouring
 // shadow. They turn with the displaced free surface, including at the rim.
 float rest=turn*.61-sin(level*3.25+turn)*.47;
 float banding=5.52*level+2.35*sin(advectedAngle)+rest+.57*sin(5.3*sin(advectedAngle)-7.12*level+.45*turn);
 float ribbons=sin(2.46*banding+.73*cos(banding*1.3));
 float fold=pow(.5+.5*sin(banding*2.46+.76),5.);
 float satin=body*cream;
 col+=.014*g((level-.53)/.23)+satin*(.034*ribbons+.033*fold-.018);
 col+=vec3(.078,.082,.09)*g((side+.465)/(.037+.115*cream))*(.36+.44*clear);
 col-=vec3(.029,.021,.014)*satin*g((side-.5)/.29);
 float scroll=7.21*level+.93*sin(shear+.72)+.53*cos(theta-3.32*level)-flow.x*.43;
 float ridge=cos(scroll);
 float lip=g((ridge-.53)/.36)-.75*g((ridge+.11)/.34);
 float bevel=entrained*(.48+.52*body)*(.74+.26*facing);
 col+=bevel*(.086*wrap+.068*lip+.051*ribbons-.039);
 col+=vec3(.047,.064,.073)*entrained*clear*sin(2.*scroll+.74);
 if(!mirrorPass&&age>=0.&&age<4.68&&mixing>.001){
   // Integrate the added fraction only. The volume is a dense liquid,
   // so concentration affects refraction and opacity, never emitted light.
   float ds=path/rayCount,addition=0.,wet=0.,bend=0.;
   float radius=kilogram?1.544:1.416;
   for(int i=0;i<36;i++){
      if(float(i)>=rayCount)break;
      vec3 q=p+refracted*(ds*(float(i)+.5));
      vec3 point=vec3(q.x/radius,(q.y-bottom)/H,q.z/radius);
      vec4 dye=readField(field,point);
      float w=ds/(1.+float(i)*.08*cream);
      addition+=dye.a*w;
      wet+=dye.b*w;
      bend+=(dye.g-.5)*dye.a*w;
   }
   float stream=step(.5,form)*(1.-step(1.5,form));
   float fraction=1.-exp(-2.44*addition);
   float trail=1.-exp(-1.35*wet);
   float clarityDelta=clamp((surface.z-beforeDose.z)*1.36+.19*stream,-.62,.62);
   float local=sat(optical+clarityDelta*.54+.09*(stream-.47));
   vec3 tint=mix(milk,ice,local);
   float edgeLight=.049*g((fraction-.416)/.155);
   tint+=vec3(.014,.019,.027)*sin(2.6*scroll+.43*wrap)+edgeLight;
   col=mix(col,tint,mixing*fraction*.46);
   col+=mixing*(.086*bend+.024*trail*sin(scroll)-.043*fraction*(1.-clear));
 }
 float bubbles=.09+.53*clear+.14*agitated;
 vec2 bubbleUV=vec2((a+.18*turn+.134*vort)*1.41,p.y+.67*displacement*H);
 bubbleUV.y-=smoothstep(0.,4.7,age)*(.15+.19*clear);
 col+=microBubbles(bubbleUV*4.68,bubbles);
 col+=microBubbles(bubbleUV*8.15+vec2(.41,-.27),bubbles)*.52;
 float edge=smoothstep(.72,.99,abs(side));
 col*=1.-edge*.088;
 col+=vec3(.043,.061,.084)*g((abs(side)-.987)/.021);
 float top=contactY-p.y;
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
