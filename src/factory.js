import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Static manufactured parts. Bake the local transforms only once and batch
// the small pieces by keeping a finish attribute on every vertex.
export const steel=0, gunmetal=1, lamp=2, enamel=3, wall=4, cobalt=5, timber=6, face=7, gasket=8, windowPane=9, fluid=10, opal=11;
const V=T.Vector3, M=T.Matrix4;
const axis=new V(0,1,0);
export class Batch {
 constructor(){
  this.matrix=new M();
  this.stack=[];
  this.chunks=[];
  this.count=0;this.length=0;
 }
 group(x,y,z,ry,fn,rx=0,rz=0){
  this.stack.push(this.matrix);
  this.matrix=this.matrix.clone().multiply(new M().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z));
  fn();this.matrix=this.stack.pop();
 }
 piece(geo,material,x,y,z,rotate,k=1){
  const local=new M();
  if(rotate?.isQuaternion)local.makeRotationFromQuaternion(rotate);
  else if(rotate)local.makeRotationFromEuler(new T.Euler(...rotate,'YXZ'));
  local.setPosition(x,y,z);
  geo.applyMatrix4(local.premultiply(this.matrix));
  const size=geo.attributes.position.count;
  this.chunks.push([geo,material,k]);
  this.count+=size;this.length+=geo.index?.count||size;
 }
 box(id,x,y,z,w,h,d,rad=0,k=1){
  this.piece(rad?new RoundedBoxGeometry(w,h,d,1,rad):new T.BoxGeometry(w,h,d),id,x,y,z,null,k)
 }
 rod(id,a,b,r,n=10,k=1,rTop=r){
  const from=new V(...a),to=new V(...b),dir=to.clone().sub(from);
  const mid=to.add(from).multiplyScalar(.5);
  this.piece(new T.CylinderGeometry(rTop,r,dir.length(),n,1,false),id,mid.x,mid.y,mid.z,new T.Quaternion().setFromUnitVectors(axis,dir.normalize()),k)
 }
 tube(id,list,r,k=1,n=10){
  const pts=list.map(p=>new V(...p));
  const path=new T.CatmullRomCurve3(pts,false,'centripetal');
  this.piece(new T.TubeGeometry(path,Math.max(14,list.length*4),r,n,false),id,0,0,0,null,k)
 }
 disc(id,x,y,z,r,h,k=1,n=24){
  this.rod(id,[x,y-h*.5,z],[x,y+h*.5,z],r,n,k)
 }
 ring(id,x,y,z,r,s,normal='y',k=1,n=30){
  const rot=normal==='y'?[Math.PI*.5,0,0]:normal==='x'?[0,Math.PI*.5,0]:null;
  this.piece(new T.TorusGeometry(r,s,6,n),id,x,y,z,rot,k)
 }
 lathe(id,x,y,z,pts,n=40,k=1){
  const path=new T.CatmullRomCurve3(pts.map(([r,h])=>new V(r,h,0)),false,'centripetal');
  const profile=path.getPoints(3*(pts.length-1)).map(p=>new T.Vector2(Math.max(.001,p.x),p.y));
  this.piece(new T.LatheGeometry(profile,n),id,x,y,z,null,k)
 }
 build(mat,name){
  const points=new Float32Array(this.count*3),normals=new Float32Array(this.count*3),uv=new Float32Array(this.count*2),finish=new Float32Array(this.count*2);
  const index=this.count>65534?new Uint32Array(this.length):new Uint16Array(this.length);
  let p=0,j=0;
  for(const [g,id,k] of this.chunks){
   const {position,normal,uv:coord}=g.attributes;
   points.set(position.array,p*3);normals.set(normal.array,p*3);uv.set(coord.array,p*2);
   for(let i=0;i<position.count;i++){finish[2*(i+p)]=id;finish[2*(i+p)+1]=k}
   if(g.index){for(let i=0;i<g.index.count;i++)index[j++]=g.index.array[i]+p}
   else for(let i=0;i<position.count;i++)index[j++]=i+p;
   p+=position.count;g.dispose()
  }
  this.chunks=[];
  const geom=new T.BufferGeometry();
  for(const [label,data,n] of [['position',points,3],['normal',normals,3],['uv',uv,2],['finish',finish,2]])geom.setAttribute(label,new T.BufferAttribute(data,n));
  geom.setIndex(new T.BufferAttribute(index,1));
  const mesh=new T.Mesh(geom,mat);mesh.name=name;mesh.matrixAutoUpdate=false;return mesh
 }
}
