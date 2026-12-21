import * as T from 'three';
import plate from './lab.webp';
import overview from './wide.webp';
import {softwareLiquid} from './lite-fluid.js';

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const rgb=(r,g,b,a=1)=>'rgba('+Math.round(r)+','+Math.round(g)+','+Math.round(b)+','+a+')';
const tau=2*Math.PI;
function ellipse(c,x,y,rx,ry,fill,stroke,width=1){
 c.beginPath();c.ellipse(x,y,Math.abs(rx),Math.max(.14,Math.abs(ry)),0,0,tau);
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function band(c,x0,y0,x1,y1,stops){
 const g=c.createLinearGradient(x0,y0,x1,y1);
 for(const [position,color] of stops)g.addColorStop(position,color);
 return g
}
function cylinder(c,r,top,base,a,b){
 c.beginPath();
 c.ellipse(0,top,r,a,0,Math.PI,tau);
 c.ellipse(0,base,r,b,0,0,Math.PI);
 c.closePath()
}
function pigmentMap(image){
 const cv=document.createElement('canvas');
 cv.width=Math.min(image.width,1440);cv.height=Math.round(cv.width*image.height/image.width);
 const g=cv.getContext('2d',{willReadFrequently:true});
 g.drawImage(image,0,0,cv.width,cv.height);
 const data=g.getImageData(0,0,cv.width,cv.height),a=data.data;
 for(let i=0;i<a.length;i+=4){
   const alpha=255-Math.min(a[i],a[i+1],a[i+2]);
   for(let j=0;j<3;j++)a[i+j]=10+237*(1-(255-a[i+j])/Math.max(1,alpha));
   a[i+3]=alpha<4?0:alpha*1.1;
 }
 g.putImageData(data,0,0);return cv
}

export function makeLite(viewport,u,model,request){
 const cv=document.createElement('canvas');cv.id='liteWorld';cv.setAttribute('aria-hidden','true');
 viewport.prepend(cv);
 const c=cv.getContext('2d',{alpha:false});
 if(!c){
   viewport.classList.add('fallback');cv.hidden=true;
   return {resize(){},render(){}}
 }
 const load=url=>{const img=new Image();img.onload=()=>request();img.src=url;return img};
 const room=load(plate),wideRoom=load(overview);
 const liquid=softwareLiquid(),pos=new T.Vector3(),pt=new T.Vector3(),grain=new T.Matrix4();
 let width,height,ratio,ink,prior='',cache=document.createElement('canvas'),cachedLabel='';
 function resize(w,h){
   if(w===width&&h===height)return;
   width=w;height=h;
   prior='';
   ratio=Math.min(1.7,Math.max(1,devicePixelRatio),Math.sqrt(1050000/(w*h)));
   cv.width=Math.round(width*ratio);cv.height=Math.round(height*ratio)
 }
 function render(cam,pan,tilt){
   if(!width||!height)return;
   const body=u.surface.value.x,cream=u.surface.value.y,clear=u.surface.value.z;
   const kg=u.kilogram.value,wide=u.wide.value,roll=u.orbit.value+pan,ang=u.lens.value;
   const mix=u.mixing.value,fill=u.fill.value,full=u.closeView.value;
   const baseY=kg?-3.89:0,capY=kg?1.67:1.635;
   const project=(x,y,z)=>{pos.set(x,y,z).project(cam);return [(pos.x+1)*width*.5,(1-pos.y)*height*.5]};
   const [cx,cy]=project(0,baseY,0);
   const p=y=>project(0,y,0)[1];
   const Y=p(fill),lip=p(capY),shoulder=p(kg?1.17:1.3);
   const px=Math.abs(project(Math.cos(roll),fill,-Math.sin(roll))[0]-cx);
   const r=(kg?1.56:1.66)*px;
   const ratioAt=y=>clamp((cam.position.y-y)/Math.max(.1,cam.position.distanceTo(pt.set(0,y,0))),.02,1);
   const a=ratioAt(fill)*r,b=ratioAt(baseY)*r;
   const rim=(kg?.946:.926)*r;
   c.setTransform(ratio,0,0,ratio,0,0);
   // In a stationary close-up, invalidate only the part of the frame
   // covered by the tool, the vessel and its contact shadow.
   c.save();
   const key=[cx,cy,Math.round(r*.1),roll,ang,room.naturalWidth,wideRoom.naturalWidth,wide,full,kg].join(',');
   if(key===prior&&wide===0&&full===0&&ang<.4){
     c.beginPath();c.rect(Math.floor((cx-1.6*r)*ratio)/ratio,0,Math.ceil(r*3.35*ratio)/ratio,cv.height/ratio);c.clip()
   }
   prior=key;
   c.fillStyle='#213c55';c.fillRect(0,0,width,height);
   // Static room plates come from the same lab camera; only the specimen
   // is rendered live. Panning is intentionally bounded in this mode.
   function back(img,alpha){
     if(alpha<=0||!img.naturalWidth)return;
     const scale=Math.max(height/img.height,(width+2*Math.abs(cx-width/2))/img.width)*(1.015+.43*wide+.23*full);
     const W=img.width*scale,H=img.height*scale;
     const x=clamp(cx-W*.5-Math.sin(roll)*W*(.046+.126*wide),width-W,0);
     const offset=clamp(cy-H*(wide>.5?.543:.797)-tilt*height+(ang-.241)*height*.16,height-H,0);
     c.globalAlpha=alpha;c.drawImage(img,x,offset,W,H);c.globalAlpha=1
   }
   back(room,1);back(wideRoom,wide);
   c.save();c.translate(cx,0);
   if(full>.014){
     c.fillStyle=rgb(33,47,63,full*.48);c.fillRect(-cx,0,width,height)
   }
   const edge=Math.max(.56,px*.012);
   for(let i=8;i>=0;i--)ellipse(c,px*.1,cy+px*.028,r*(1+.05*i),b*(.98+.06*i),'#08142415');
   c.save();
   c.beginPath();c.rect(-r*1.1,cy,r*2.2,r+b);c.clip();
   for(let i=0;i<6;i++)ellipse(c,0,cy+b+r*.22,r*(.94+.026*i),b+r*.45,rgb(163,182,206,.049-.012*clear));
   c.restore();
   const glass=band(c,-r,0,r,0,[[0,'#e1f4ffaf'],[.023,'#16304791'],[.045,'#f8fcff82'],[.085,'#dbedff04'],[.18,'#f6fbff5c'],[.23,'#ffffff0a'],[.55,'#a8c1da03'],[.83,'#acd5ff09'],[.87,'#ffffff5c'],[.91,'#b3cce100'],[.97,'#15334660'],[1,'#fdffffd9']]);
   const metal=band(c,-r,0,r,0,[[0,'#234060'],[.11,'#e8f4ff'],[.18,'#819ab0'],[.37,'#385373'],[.75,'#eef7ff'],[1,'#3b5270']]);
   cylinder(c,r,shoulder,cy,r*ratioAt(kg?1.17:1.3),b);
   c.fillStyle='#afc4db21';c.fill();c.strokeStyle='#e2f5ffb3';c.lineWidth=edge;c.stroke();
   const R=kg?r*.991:r*.874,B=p(kg?-3.793:.245),fluidA=a*R/r;
   const darkness=.68*clear*(1-.18*cream)+mix*(.39-.22*clear);
   const dye=(gain,warm=0)=>rgb(247*gain-143*darkness+warm,249*gain-119*darkness,251*gain-98*darkness-6*cream-warm);
   cylinder(c,R,Y,B,fluidA,b*R/r);
   c.save();c.clip();
   c.fillStyle=band(c,-R,0,R,0,[[0,dye(.74)],[.044,dye(.88)],[.155,dye(.85,3)],[.287,dye(.974)],[.38,dye(.998)],[.62,dye(.952)],[.84,dye(.868,2)],[.94,dye(.91)],[1,dye(.72)]]);
   c.fillRect(-r,Y-a,2*r,Math.max(1,B+b-Y+a));
   c.fillStyle=band(c,0,Y-fluidA,0,B+b,[[0,'#122c4655'],[.14,'#5d7d9300'],[.8,'#8194b100'],[.965,'#f8fbff27'],[1,'#2b476244']]);c.fillRect(-r,Y-a,2*r,B+b-Y+a);
   if(full<.89){
     if(mix>.02){
       const age=u.age.value;
       const k=clamp(.06+(age-.24)*.51);
       const wake=band(c,0,Y,0,B,[[0,'#506a8700'],[k*.87,'#506a8700'],[Math.min(.99,k+.13),rgb(243,245,248,clamp((1-u.beforeDose.value.z)*.59*mix*(1-k)))]]);
       c.fillStyle=wake;c.fillRect(-R,Y,2*R,B-Y+b);
     }
     liquid.bulk(c,Y,B+.42*b,R,roll,ang,u)
   }
   for(let i=1;i<13+80*clear;i++){
      const seed=i*17.148;
      const x=Math.sin(seed+roll)*R*.89;
      const y=Y+(B-Y)*((i*.61803)%1)-Math.min(u.age.value,4)*(.018+i%7*.006)*r;
      const size=(.0023+.004*(i%4)/3)*r;
      ellipse(c,x,y,size,size,'#edfaff64','#223d5f73',.6);
      ellipse(c,x-size*.3,y-size*.34,.38*size,.38*size,'#ffffffc0')
   }
   c.restore();
   const surface=liquid.top(u,roll);
   const relief=r*.115*body*cream*(1-full);
   const ry=fluidA+relief;
   ellipse(c,0,Y-relief,R,ry,dye(.955));
   c.save();c.clip();
   c.drawImage(surface,-R,Y-relief-ry,R*2,ry*2);
   const shadow=band(c,0,Y-ry-relief,0,Y+ry-relief,[[0,'#1b385733'],[.49,'#b9d1e700'],[.91,'#eefaff24'],[1,'#3b57783e']]);
   c.fillStyle=shadow;c.fillRect(-R,Y-ry-relief,2*R,2*ry);
   c.restore();
   ellipse(c,0,Y-relief,R,ry,null,'#ffffffa1',edge*1.14);
   cylinder(c,r,shoulder,cy,r*ratioAt(kg?1.17:1.3),b);c.fillStyle=glass;c.fill();
   c.beginPath();c.ellipse(0,cy,r,b,0,0,Math.PI);
   c.strokeStyle=metal;c.lineWidth=edge*2;c.stroke();
   c.beginPath();c.ellipse(0,cy-edge*2,r*.993,b*.997,0,0,Math.PI);
   c.strokeStyle='#e1f0ff95';c.lineWidth=edge*.8;c.stroke();
   c.save();
   if(kg&&u.artwork.value.image?.width&&u.printStrength.value>.008){
      ink??=pigmentMap(u.artwork.value.image);
      const top=p(1.09),base=p(-3.705);
      const topA=ratioAt(1.09)*r,baseA=ratioAt(-3.705)*r;
      const key=[Math.round(r*ratio),roll.toFixed(3),ang.toFixed(3)].join('/');
      if(cachedLabel!==key) {
        cache.width=Math.max(2,Math.round(r*2*ratio));cache.height=Math.max(2,Math.round((base-top+baseA)*ratio));
        const g=cache.getContext('2d');
        for(let i=0;i<cache.width;i++){
          const x=(i+.5)/cache.width*2-1;
          const az=Math.asin(x)+roll;
          const uv=(Math.atan2(Math.sin(az),Math.cos(az))+2.74)/3.8;
          if(uv<0||uv>1)continue;
          const d=Math.sqrt(1-x*x);
          g.drawImage(ink,uv*(ink.width-1),0,Math.max(1,ink.width/(cache.width*1.69)),ink.height,i,topA*d*ratio,1,(base-top+(baseA-topA)*d)*ratio);
        }
        cachedLabel=key
      }
      c.globalAlpha=(1-.934*mix)*u.printStrength.value*(1-.93*full);c.drawImage(cache,-r,top,2*r,base-top+baseA)
   }else if(!kg){
      c.globalAlpha=(1-mix)*.87*(1-full);c.font='bold '+r*.26+'px Noah,Arial';c.fillStyle='#192847';c.textAlign='center';c.fillText('ProActive',0,p(.772)+.74*a)
   }
   c.restore();
   const rimA=ratioAt(capY)*rim;
   c.save();c.globalAlpha=.52*(1-full);
   cylinder(c,rim,lip,shoulder,rimA,ratioAt(kg?1.17:1.3)*rim);
   c.fillStyle=glass;c.fill();c.strokeStyle='#f0f7ff8f';c.lineWidth=edge;c.stroke();c.restore();
   for(let j=kg?3:1;j>=0;j--){
     const y=p(capY-j*(kg?.132:.056));
     ellipse(c,0,y,rim,rimA,null,metal,edge*1.55);
     ellipse(c,0,y-edge*.6,rim,rimA,null,'#f2faff95',edge*.62)
   }
   const pip=model.dispenser;
   if(pip.visible){
     const [x,y]=project(...pip.position.toArray());
     c.save();c.translate(x-cx,y);c.rotate(.48);
     const tube=model.powderTube.visible?.206:.104;
     c.scale(px,px);
     c.fillStyle=band(c,-tube,0,tube,0,[[0,'#f5fbffbe'],[.33,'#7b9ab477'],[.65,'#d7e5ef99'],[1,'#40627c9b']]);
     c.strokeStyle='#eef8ff98';c.lineWidth=.014;c.beginPath();c.moveTo(-tube*.7,0);c.lineTo(-tube*1.77,-.44);c.lineTo(-tube*1.77,-4);c.lineTo(tube*1.77,-4);c.lineTo(tube*1.77,-.44);c.lineTo(tube*.7,0);c.closePath();c.fill();c.stroke();c.restore()
   }
   if(model.drop.visible){
     const [x,y]=project(...model.drop.position.toArray()),r=px*model.drop.scale.x;
     if(model.thread.visible){const [tx,ty]=project(...pip.position.toArray());c.strokeStyle='#c9e6f4ab';c.beginPath();c.moveTo(tx-cx,ty);c.lineTo(x-cx,y);c.lineWidth=px*model.thread.scale.x*1.6;c.stroke()}
     const pearl=c.createRadialGradient(x-cx-r*.34,y-r*.38,.04*r,x-cx,y,r*1.12);
     pearl.addColorStop(0,'#ffffff');pearl.addColorStop(.69,'#8caac9ae');pearl.addColorStop(1,'#f7ffff');
     ellipse(c,x-cx,y,r,px*model.drop.scale.y,pearl,'#f7ffffc7',.73)
   }
   if(model.dust.visible){
     for(let i=0;i<model.dust.count;i++){
       pt.setFromMatrixPosition(grain.fromArray(model.dust.instanceMatrix.array,i*16));
       const [x,y]=project(pt.x,pt.y,pt.z);
       if(y<Y+a)ellipse(c,x-cx,y,.013*px,.012*px,'#fff8e4')
     }
   }
   if(model.instrument.visible){
     const [x,y]=project(...model.instrument.position.toArray());
     c.save();c.translate(x-cx,y);c.rotate(.47);
     c.fillStyle=band(c,-.12*px,0,.12*px,0,[[0,'#506480'],[.4,'#edf9ff'],[1,'#2a4158']]);
     c.fillRect(-.04*px,-5*px,.08*px,4.6*px);
     ellipse(c,0,-px*.29,px*.122,px*.38,c.fillStyle,'#f4fcff',1);c.restore()
   }
   c.restore();c.restore()
 }
 return {resize,render}
}
