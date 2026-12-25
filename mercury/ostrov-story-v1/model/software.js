// Orthographic fallback for devices that disable WebGL. Rasterize the same
// triangles into a depth buffer, keeping the drawing and room links in sync.
import {Vector3, Color} from './three.js';
export function software(){
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
 let ratio=1,w,h,cache;
 function compile(scene){
  scene.updateMatrixWorld(true);
  const pts=[],faces=[],V=new Vector3(),A=new Vector3(),B=new Vector3(),C=new Vector3();
  const S=new Vector3(-1450,2700,-2250).normalize(),fill=new Vector3(1,2,2).normalize(),col=new Color();
  let img,ox,oz;
  scene.traverse(m=>{
   if(!m.isMesh)return;
   const g=m.geometry,attr=g.attributes.position,id=g.index?.array,ofs=pts.length/3,mat=m.material;
   for(let i=0;i<attr.count;i++){
    V.fromBufferAttribute(attr,i).applyMatrix4(m.matrixWorld);
    pts.push(V.x,V.y,V.z);
   }
   for(let i=0;i<(id?.length||attr.count);i+=3){
    const c=Array.isArray(mat)?mat[g.groups.find(group=>i>=group.start&&i<group.start+group.count)?.materialIndex||0]:mat;
    if(c.transparent)continue;
    const a=ofs+(id?id[i]:i),b=ofs+(id?id[i+1]:i+1),d=ofs+(id?id[i+2]:i+2);
    A.fromArray(pts,3*a);B.fromArray(pts,3*b).sub(A);C.fromArray(pts,3*d).sub(A);
    const n=B.cross(C).normalize();
    const k=.48+.16*n.y+.60*Math.max(0,n.dot(S))+.22*Math.max(0,n.dot(fill));
    col.copy(c.color).multiplyScalar(k).convertLinearToSRGB();
    let packed=(255<<24)|(Math.min(255,col.b*255)<<16)|(Math.min(255,col.g*255)<<8)|Math.min(255,col.r*255);
    if(c.map&&n.y>.9){
      packed=0;
      if(!img){
       const f=c.map.image;img=new Uint32Array(f.getContext('2d').getImageData(0,0,f.width,f.height).data.buffer);
       ox=-m.parent.position.x-360;oz=-m.parent.position.z-160;
      }
    }
    faces.push(3*a,3*b,3*d,packed);
   }
  });
  return {pts:new Float32Array(pts),faces:new Int32Array(faces),projected:new Float32Array(pts.length),img,ox,oz};
 }
 function render(scene,camera){
  if(!cache)cache=compile(scene);
  const {pts:p,faces:f,projected:q,img,ox,oz}=cache;
  const scale=Math.min(ratio,1750/Math.max(w,h)),W=Math.round(w*scale),H=Math.round(h*scale);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const out=ctx.createImageData(W,H),pix=new Uint32Array(out.data.buffer),depth=new Float32Array(W*H);
  const M=camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements;
  for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2];
   q[i]=(M[0]*x+M[4]*y+M[8]*z+M[12]+1)*W*.5;
   q[i+1]=(1-M[1]*x-M[5]*y-M[9]*z-M[13])*H*.5;
   q[i+2]=1-M[2]*x-M[6]*y-M[10]*z-M[14];
  }
  for(let i=0;i<f.length;i+=4){
   const a=f[i],b=f[i+1],c=f[i+2],color=f[i+3];
   const x=q[a],y=q[a+1],xb=q[b],yb=q[b+1],xc=q[c],yc=q[c+1];
   const dx1=xb-x,dy1=yb-y,dx2=xc-x,dy2=yc-y;
   const det=dx1*dy2-dx2*dy1;
   if(det>=-.00001)continue;
   const x1=Math.max(0,Math.ceil(Math.min(x,xb,xc))),x2=Math.min(W-1,Math.floor(Math.max(x,xb,xc)));
   const y1=Math.max(0,Math.ceil(Math.min(y,yb,yc))),y2=Math.min(H-1,Math.floor(Math.max(y,yb,yc)));
   for(let Y=y1;Y<=y2;Y++)for(let X=x1;X<=x2;X++){
    const u=((X-x)*dy2-(Y-y)*dx2)/det;
    if(u<0)continue;
    const v=((Y-y)*dx1-(X-x)*dy1)/det,t=1-u-v;
    if(v<0||t<0)continue;
    const j=Y*W+X,z=q[a+2]*t+q[b+2]*u+q[c+2]*v;
    if(z<=depth[j])continue;
    depth[j]=z;
    pix[j]=color||img[Math.floor(p[a]*t+p[b]*u+p[c]*v+ox)+2200*Math.floor(p[a+2]*t+p[b+2]*u+p[c+2]*v+oz)];
   }
  }
  ctx.putImageData(out,0,0);
 }
 return {domElement:canvas,setPixelRatio(r){ratio=r},setSize(x,y){w=x;h=y},shadowMap:{},render};
}
