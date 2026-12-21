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
 float lod=clamp(log2(float(textureSize(lab,0).y)/360.)+.13,.42,1.92);
 vec3 c=environment(viewUV,lod*(1.-wide*.72));
 // Diffusion in the lens, strongest near the overhead practicals.
 vec3 bloom=textureLod(lab,viewUV,3.88).rgb;
 float spot=smoothstep(.426,.715,bloom.b);
 c+=vec3(.176,.241,.314)*spot*spot*(1.-smoothstep(.2,.52,bloom.r-bloom.b));
 c+=.049*max(0.,bloom.g-.31);
 c*=.923+.076*smoothstep(.22,.63,c.b);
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
 float fres=.029+.93*pow(1.-nv,4.1);
 vec3 studioLight=studio(R,.039);
 float glint=smoothstep(.974,1.48,studioLight.b);
 float rim=smoothstep(1.105,1.265,y);
 float foot=1.-smoothstep(-3.79,-3.608,y);
 float curl=clamp(abs(N.y)*1.58,0.,1.);
 float bevel=max(rim,foot);
 float outside=smoothstep(1.495,1.54,radius);
 float bands=sin(56.*y+3.*cos(a*2.7)+3.6*N.y);
 float contour=g((nv-.225)/.041)+.86*g((nv-.318)/.02);
 float strip=.55*g((R.x+.861)/.057)*smoothstep(.0,.45,R.z)+.49*g((R.x-.785)/.053)*smoothstep(.1,.61,R.z);
 vec3 c=mix(vec3(.047,.128,.241),vec3(.864,.933,.999),.28+.186*bands+.42*glint);
 c=mix(c,min(studioLight,vec3(1.13)),.55+(.34-.28*glint)*(1.-bevel));
 c+=strip+.13*curl+.165*glint;
 float alpha=fres+.026+(.189+.092*bevel)*glint+.157*strip+.17*bevel+.2*curl;
 c=mix(c,vec3(.046,.115,.218),.79*contour);
 alpha+=.5*contour;
 float black=band(y,-3.819,.008,.024)+band(y,-3.673,.014,.025)+band(y,1.198,.011,.024);
 c=mix(c,vec3(.05,.088,.137),.74*black);
 alpha+=black*.41;
 float line=band(y,-3.762,.009,.014)+band(y,-3.691,.007,.015)+band(y,1.649,.009,.019);
 c+=vec3(.59,.68,.764)*line;
 alpha+=line*.29;
 // Long soft reflections from the two windows.
 float soft=.258*g((nv-.754)/.138)+.135*g((nv-.46)/.06);
 c+=vec3(.196,.276,.34)*soft;
 alpha+=soft*.24;
 float lightbar=g((nv-.858)/.009)+.75*g((nv-.475)/.014);
 alpha+=lightbar*.152*(1.-bevel);
 c+=vec3(.224,.25,.3)*lightbar;
 if(!gl_FrontFacing)alpha*=.55;
 alpha=clamp(alpha,0.,1.);
 vec2 uv=vec2((a+2.74)/3.80,(y+3.705)/4.795);
 vec3 ink=texture2D(artwork,clamp(uv,vec2(.0001),vec2(.9999))).rgb;
 float inkAlpha=1.-min(ink.r,min(ink.g,ink.b));
 if(gl_FrontFacing&&uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.&&outside>.8&&inkAlpha>.012) {
    vec3 raw=clamp(1.-(1.-ink)/inkAlpha,0.,1.);
    float logo=step(.552,uv.x)*smoothstep(.705,.72,uv.y)*(1.-smoothstep(.802,.826,uv.y));
    float opacity=printStrength*(1.-mixing*(.966-.274*logo));
    float cover=opacity*clamp(inkAlpha*1.25,0.,1.);
    raw=raw*vec3(.97,.925,.943)+.039+.046*glint;
    float combined=cover+alpha*(1.-cover);
    c=(raw*cover+c*alpha*(1.-cover))/max(.001,combined);
    alpha=combined;
 }
 gl_FragColor=vec4(clamp(c,.0,1.),alpha);
}
`;
