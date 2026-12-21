// The room texture is rendered from the current camera and 3D geometry.
// Defocus is applied only to the distant hall, not the table or the product.
export const backdrop=`
uniform sampler2D lab;
uniform vec2 pixels;
uniform float lens, orbit, closeView, mixing, printStrength, form, wide;
uniform bool kilogram,mirrorPass;
vec2 screen(){return gl_FragCoord.xy/pixels;}
vec3 environment(vec2 uv,float lod){
 vec2 rad=exp2(lod)/vec2(textureSize(lab,0));
 vec3 c=2.*textureLod(lab,uv,lod).rgb;
 for(int i=0;i<6;i++) {
   float a=1.04719755*float(i)+.29;
   c+=textureLod(lab,uv+vec2(sin(a),cos(a))*rad*.83,lod).rgb;
 }
 return c*.125;
}
`;
export const benchVertex=`
varying vec2 viewUV;
void main(){
 viewUV=uv;
 gl_Position=vec4(position.xy,.99999,1.);
}`;
export const benchFragment=`
varying vec2 viewUV;
void main(){
 float lod=clamp(log2(float(textureSize(lab,0).y)/275.)+.26,.5,2.38);
 vec3 c=environment(viewUV,lod*(1.-wide*.81));
 // Diffusion in the lens, strongest near the overhead practicals.
 vec3 bloom=textureLod(lab,viewUV,3.88).rgb;
 float spot=smoothstep(.426,.715,bloom.b);
 c+=vec3(.176,.241,.314)*spot*spot*(1.-smoothstep(.2,.52,bloom.r-bloom.b));
 c+=.049*max(0.,bloom.g-.31);
 c*=.81+.158*wide+.048*smoothstep(.22,.63,c.b);
 c=mix(c,vec3(dot(c,vec3(.24,.64,.12))),.153*(1.-wide));
 c*=1.-.388*smoothstep(.785,1.,viewUV.y)*(1.-.66*smoothstep(.53,.87,c.g));
 c*=1.-.34*dot(viewUV-.5,viewUV-.5);
 gl_FragColor=vec4(c,1.);
}`;
// The three coloured inks are applied to the outside of the clear wall.
// White on the print sheet means unprinted substrate. No white sleeve.
export const clearPack=`
uniform sampler2D artwork;
void main(){
 vec3 N=normalize(wn),V=normalize(cameraPosition-wp);
 if(!gl_FrontFacing) N=-N;
 float nv=clamp(dot(N,V),0.,1.);
 float y=wp.y, a=atan(wp.x,wp.z), radius=length(wp.xz);
 vec3 R=reflect(-V,N);
 // Thin polymer. A broad key, narrow reflected strip and fill from the room.
 float az=atan(R.x,R.z+.00001);
 float edge=pow(1.-nv,4.7);
 float outside=smoothstep(1.495,1.54,radius);
 float thread=smoothstep(1.195,1.265,y);
 float shoulder=smoothstep(.04,.77,abs(N.y));
 float foot=1.-smoothstep(-3.82,-3.756,y);
 float key=band(az,-1.47,.134,.134)*(.77+.21*cos(y*.986+.117));
 float kicker=band(az,1.872,.037,.06);
 float wrap=g((az+.84)/.46)*(.63+.3*sin(y*.854));
 float glint=key+.86*kicker+.37*wrap;
 vec3 lights=studio(R,.091);
 vec3 c=mix(vec3(.157,.261,.387),min(lights,vec3(1.)),.69);
 c=mix(c,vec3(.977,.993,1.),clamp(glint+edge*.44,0.,1.));
 float alpha=.031+.6*edge+.158*key+.237*kicker+.088*wrap;
 float pixel=min(.025,fwidth(y));
 float topLine=band(y,1.65,.006,.012+pixel)*(.012/(.012+.52*pixel));
 float footLine=band(y,-3.827,.005,.024+pixel);
 float roll=smoothstep(.36,1.16,lights.b);
 c+=vec3(.20,.226,.255)*(topLine+footLine+shoulder*roll);
 alpha+=.082*thread+.124*foot+(.174+.21*roll)*shoulder+.2*topLine+.16*footLine;
 // A darker contact at the shoulder and base gives the shell one clean outline.
 float seam=.31*band(y,1.19,.004,.012)+.36*band(y,-3.862,.005,.013);
 c=mix(c,vec3(.06,.107,.166),seam*1.72);
 alpha+=seam;
 if(!gl_FrontFacing)alpha*=.42;
 // Keep the fill line readable through the thread during a pour.
 alpha*=1.-.64*thread*mixing;
 alpha=clamp(alpha,0.,1.);
 vec2 uv=vec2((a+2.74)/3.80,(y+3.705)/4.795);
 vec3 ink=texture2D(artwork,clamp(uv,vec2(.0001),vec2(.9999))).rgb;
 float inkAlpha=1.-min(ink.r,min(ink.g,ink.b));
 if(gl_FrontFacing&&uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.&&outside>.8&&inkAlpha>.012) {
    vec3 raw=clamp(1.-(1.-ink)/inkAlpha,0.,1.);
    float logo=step(.552,uv.x)*smoothstep(.705,.72,uv.y)*(1.-smoothstep(.802,.826,uv.y));
    float opacity=printStrength*(1.-mixing*(.861-.168*logo));
    float cover=opacity*clamp(inkAlpha*1.13,0.,1.);
    raw=raw*vec3(.97,.925,.943)+.039+.046*glint;
    float combined=cover+alpha*(1.-cover);
    c=(raw*cover+c*alpha*(1.-cover))/max(.001,combined);
    alpha=combined;
 }
 gl_FragColor=vec4(clamp(c,.0,1.),alpha);
}
`;
