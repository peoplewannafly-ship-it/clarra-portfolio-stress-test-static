import * as T from './three.js';

// Coordinates in the metric furnishing drawing, 200 drawing units per metre.
const host=document.querySelector('#model'), scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,50,9000);
import {software} from './software.js';
let renderer;
try {
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
 renderer=context?new T.WebGLRenderer({canvas,context,antialias:true,alpha:true}):software();
} catch { renderer=software() }
host.append(renderer.domElement);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.shadowMap.needsUpdate=true;
const cx=1457, cz=959, pi=Math.PI;
const world=new T.Group();
world.position.set(-cx,0,-cz); scene.add(world);
const sun=new T.DirectionalLight('#fff1dc',2.24);
sun.position.set(-1450,2700,-2250);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-1580,right:1580,top:1500,bottom:-1500,near:250,far:6500});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=1.5; sun.shadow.bias=-.00015; sun.shadow.radius=3;
scene.add(sun,new T.HemisphereLight('#fffaf1','#c4b099',1.73));
const fill=new T.DirectionalLight('#d5e0ff',.68);
fill.position.set(1,2,2); scene.add(fill);
const ivory='#f2eade', plaster='#ebdfcd',wall='#d9cdbb',alabaster='#fff8e9',oak='#ad805c',walnut='#73503b',smoke='#65564a',metal='#342f28',steel='#999384',brass='#a8824f',linen='#d4c4ae',sand='#c1a788',olive='#8b8b68';
const glass=new T.MeshStandardMaterial({color:'#bbe0e0',opacity:.23,transparent:true,depthWrite:false,roughness:.22});
const mats=new Map(),geoms=new Map();
let seed=17;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function mat(c){
 if(typeof c==='object')return c;
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.83}));
 return mats.get(c);
}
let current=-1;
const items=[];
function put(g,c,x,y,z,cast=true){
 const m=new T.Mesh(g,mat(c));
 m.position.set(x,y,z);m.castShadow=cast&&c!==glass;m.receiveShadow=c!==glass;
 m.userData.room=current;
 world.add(m);items.push(m);return m;
}
function box(x,z,w,d,y,h,c,r=0,a=0){
 const k=[w,h,d,r].join('/');
 if(!geoms.has(k))geoms.set(k,r?new T.RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d));
 const p=put(geoms.get(k),c,x+w/2,y+h/2,z+d/2);
 p.rotation.y=a;
 if(y<=12&&h>=30)occlude(x,z,w,d);
 return p;
}
function drum(x,z,r,y,h,c,r2=r,a=0,arc=pi*2){
 const m=put(new T.CylinderGeometry(r,r2,h,32,1,arc!==pi*2,-arc/2,arc),c,x,y+h/2,z);
 m.rotation.y=a; return m;
}
function oval(x,z,w,d,y,h,c){
 const m=put(new T.SphereGeometry(1,24,16),c,x,y+h/2,z);
 m.scale.set(w/2,h/2,d/2);return m;
}
function slab(x,z,w,d,y,h,c,r){
 const s=new T.Shape();
 s.moveTo(r,0);s.lineTo(w-r,0);s.absarc(w-r,r,r,-pi/2,0);
 s.lineTo(w,d-r);s.absarc(w-r,d-r,r,0,pi/2);
 s.lineTo(r,d);s.absarc(r,d-r,r,pi/2,pi);
 s.lineTo(0,r);s.absarc(r,r,r,pi,1.5*pi);
 const m=put(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}),c,x,y,z+d);
 m.rotation.x=-pi/2;return m;
}
const floor=document.createElement('canvas'); floor.width=2200;floor.height=1600;
const ctx=floor.getContext('2d');ctx.translate(-360,-160);
ctx.fillStyle='#aa8563';ctx.fillRect(360,160,2200,1600);
for(let x=360;x<2560;x+=38){
 for(let z=160-random()*380;z<1760;z+=380){
  ctx.fillStyle='hsl(32 34% '+(61+random()*8)+'%)';ctx.fillRect(x,z,37.25,379.3);
  for(let i=0;i<60;i++){
   ctx.fillStyle=random()>.5?'#5c351013':'#fff4bf20';ctx.fillRect(x+random()*37,z+random()*280,.4+random(),random()*95);
  }
 }
}
function tile(x,z,w,d){
 ctx.save();ctx.beginPath();ctx.rect(x,z,w,d);ctx.clip();ctx.fillStyle='#9e9485';ctx.fillRect(x,z,w,d);
 for(let i=x;i<x+w;i+=120)for(let j=z;j<z+d;j+=120){
  ctx.fillStyle='hsl(36 14% '+(67+random()*8)+'%)';ctx.fillRect(i,j,119,119);
 }
 ctx.restore();
}
tile(430,1290,1080,392);tile(835,1220,680,108);tile(1530,1360,300,370);
function occlude(x,z,w,d){
 ctx.save();ctx.shadowColor='rgba(56,29,13,.44)';ctx.shadowBlur=29;ctx.fillStyle='#48301d24';ctx.fillRect(x,z,w,d);
 ctx.shadowBlur=8;ctx.fillRect(x,z,w,d);ctx.restore();
}
const edges=[[372,177],[2420,177],[2420,292],[2542,292],[2542,1560],[2470,1560],[2470,1657],[2025,1657],[2025,1738],[897,1738],[897,1640],[372,1640]];
const shape=new T.Shape(edges.map(([x,z])=>({x,y:-z})));
const texture=new T.CanvasTexture(floor); texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
const base=new T.ExtrudeGeometry(shape,{depth:52,bevelEnabled:false});
const pp=base.attributes.position;
for(let i=0;i<pp.count;i++)base.attributes.uv.setXY(i,(pp.getX(i)-360)/2200,(1760+pp.getY(i))/1600);
const foot=put(base,[new T.MeshStandardMaterial({map:texture}),mat('#897a68')],0,-52,0,false);foot.rotation.x=-pi/2;
function partition(x,z,x2,z2,h=210){
 if(z>=1540)h=128;box(x,z,x2-x,z2-z,0,h,wall);box(x,z,x2-x,z2-z,h,5,alabaster);
}
[[372,177,432,1640],[432,177,486,377],[486,294,510,377],[919,177,1173,256],[919,256,1025,377],[1025,355,1118,377],
 [1592,177,1812,256],[1742,256,1812,377],[1812,292,1862,377],[2306,177,2420,343],[2340,343,2420,377],[2420,292,2481,377],[2481,292,2542,1560],
 [1096,377,1117,979],[1096,1138,1117,1215],[1117,835,1357,855],[1337,855,1357,975],[1357,955,1376,975],[1537,955,1761,975],[1742,377,1761,955],
 [815,1038,835,1295],[432,1276,815,1295],[835,1215,850,1235],[1009,1215,1165,1235],[1117,1195,1319,1215],[1479,1195,1529,1235],[1488,1235,1529,1680],[1145,1235,1165,1580],[1165,1580,1194,1680],[606,1436,626,1580],[606,1295,626,1315],
 [1872,1455,1892,1680],[1892,1522,2062,1542],[2042,1542,2062,1597],[1892,1542,2042,1680],[2410,1500,2481,1560],
 [432,1580,1165,1640],[897,1640,1194,1738],[1194,1680,1551,1738],[1733,1680,2025,1738],[1966,1597,2025,1680],[2025,1597,2470,1657],[2410,1560,2470,1597]].forEach(v=>partition(...v));
function windowAt(x,z,w,count,h,trim){
 box(x,z,w,8,2,h,glass);
 [0,h-6].forEach(y=>box(x,z-2,w,12,y,7,trim));
 for(let i=0;i<=count;i++)box(x+i*(w-7)/count,z-3,7,14,0,h,trim);
}
windowAt(486,185,433,3,118,steel);windowAt(510,346,409,3,215,metal);
windowAt(1173,210,419,3,215,metal);windowAt(1812,185,494,3,118,steel);windowAt(1862,346,478,3,215,metal);
box(1551,1680,182,24,0,145,walnut,2);box(1564,1673,23,9,92,5,brass);
function cabinet(x,z,w,d,h,n,c=oak){
 const cross=d>w;
 box(x+3,z+3,w-6,d-6,0,h-4,smoke);
 for(let i=0;i<n;i++)box(x+(cross?0:i*w/n),z+(cross?i*d/n:0),cross?w:w/n-1.6,cross?d/n-1.6:d,7,h-7,c,1);
}
function lamp(x,z,y,h){
 drum(x,z,23,y,5,metal);drum(x,z,2,y,h,brass);
 drum(x,z,31,y+h-15,37,ivory,36);drum(x,z,24,y+h+22,1,sand);
}
function seat(x,z,a,c=linen,s=1){
 const p=drum(x,z,42*s,69*s,55*s,mat(c),42*s,a,pi*.94);p.material.side=T.DoubleSide;
 drum(x,z,45*s,69*s,54*s,c,45*s,a,pi*.94);
 drum(x,z,45*s,63*s,11*s,walnut);
 oval(x,z,89*s,89*s,68*s,31*s,c);
 for(let i=0;i<4;i++){const j=a+pi/4+i*pi/2;drum(x+Math.sin(j)*31*s,z+Math.cos(j)*31*s,3.8,0,70*s,metal,2.4)}
}
function books(x,z,y){
 box(x,z,47,37,y,6,metal,1);box(x+4,z+4,42,30,y+6,5,ivory,1,.18);
}
function vase(x,z,y){
 oval(x,z,32,32,y,37,smoke);drum(x,z,8,y+30,17,smoke);
 for(let i=0;i<6;i++)oval(x+Math.sin(i)*10,z+Math.cos(i)*8,13,9,y+33,38+random()*25,olive).rotation.z=Math.sin(i)*.45;
}
// Master bedroom and open wardrobe
current=2;
box(433,378,13,661,0,206,walnut,2);
for(let z=385;z<1038;z+=19)box(446,z,7,5,0,204,oak,1);
box(451,518,436,381,9,47,sand,12);
box(466,527,408,363,54,39,ivory,15);
box(594,520,285,377,86,26,linen,12);
box(597,520,49,377,105,14,alabaster,6);
for(let i=0;i<2;i++){
 box(476,540+171*i,98,161,88,36,alabaster,17,i?.024:-.03);
 box(457,439+i*464,70,77,2,85,walnut,4);lamp(492,477+i*464,87,46);
}
box(752,518,77,381,110,10,"#8c9088",4);
cabinet(1026,418,67,557,80,5,oak);
box(1082,577,9,259,106,82,metal);
cabinet(446,1156,369,120,198,4,smoke);
cabinet(446,1040,114,116,140,1,oak);
cabinet(1118,856,219,116,188,2,oak);
box(834,1038,242,5,0,178,glass);
box(834,1038,242,5,178,4,metal);
// Study
current=1;
box(1119,295,198,121,140,8,oak,3);
[1121,1304].forEach(x=>box(x,298,9,115,0,140,walnut));
seat(1215,450,0,smoke);books(1140,322,148);
box(1200,313,78,7,152,46,metal,2);box(1204,358,67,26,148,5,steel,1);
cabinet(1556,836,185,118,186,2,oak);cabinet(1681,715,60,117,131,1,walnut);
box(1541,334,199,338,12,43,sand,9);
for(let i=0;i<2;i++){
 box(1543,349+i*154,155,152,52,30,linen,12);
 box(1672,350+i*154,61,150,68,76,linen,13);
 box(1543,332+i*319,197,20,43,69,linen,8);
}
seat(1237,719,-1.18,'#e3b347',1.69);lamp(1165,612,0,165);
// Living and dining
current=0;
cabinet(1762,417,60,398,78,5,smoke);box(1764,541,12,222,97,99,metal);
box(1761,816,120,159,139,8,oak,3);box(1761,960,120,14,0,139,walnut);
seat(1886,893,pi/2);books(1775,923,147);
box(2121,417,360,219,8,39,sand,9);box(2260,636,221,221,8,39,sand,9);
[[2121,456,164,179],[2286,456,153,179],[2261,637,179,179]].forEach(([x,z,w,d])=>box(x,z,w,d,43,44,ivory,15));
box(2121,417,355,43,35,111,linen,13);
box(2438,454,42,400,35,111,linen,13);
box(2261,816,188,40,36,80,linen,11);
box(2170,456,84,38,77,62,"#8fa6ac",15,-.2).rotation.x=.29;
box(2387,678,49,81,78,70,sand,16,.21).rotation.z=-.22;
lamp(2425,898,0,189);
slab(2161,1055,320,160,142,10,oak,79);
[2242,2391].forEach(x=>drum(x,1135,35,0,142,walnut,39));
seat(2272,1002,pi);seat(2397,1002,pi);seat(2160,1135,-pi/2);
vase(2323,1138,152);
cabinet(1893,1454,517,68,171,5,"#798f96");cabinet(2062,1522,348,74,171,3,"#798f96");
cabinet(2361,1215,119,239,171,3,"#798f96");
box(1893,1453,519,69,171,10,plaster,1);
box(2062,1522,350,75,171,10,plaster,1);
box(2360,1215,120,239,171,10,plaster,1);
box(2360,1454,120,46,170,11,plaster,1);
box(2371,1316,101,119,181,4,metal,2);
for(let i=0;i<4;i++)drum(2395+51*(i%2),1346+56*Math.floor(i/2),19,185,1,smoke);
box(2073,1479,97,94,181,3,steel,1);box(2080,1486,83,80,184,1,smoke,1);
drum(2120,1583,5,181,43,brass);box(2117,1549,6,37,222,5,brass,2);
cabinet(1733,1195,158,259,205,2,'#69838a');
box(1890,1349,4,99,79,71,metal);
box(1894,1353,4,91,136,6,brass);
// Entrance
current=3;
cabinet(1733,1454,138,226,194,3,oak);
box(1529,1383,51,150,132,9,walnut);
drum(1580,1490,38,3,69,'#874048');oval(1580,1490,77,77,66,15,'#974646');
vase(1554,1408,141);
function sink(x,z,w,d){
 cabinet(x,z,w,d,143,2,walnut);
 box(x,z,w,d,143,9,ivory,3);
 box(x+w/2-48,z+13,96,72,152,15,alabaster,7);box(x+w/2-41,z+20,82,57,167,1,'#cfc7bc',.4);
 drum(x+w/2,z+d-11,4,152,44,brass);box(x+w/2-3,z+d-40,6,31,193,6,brass,2);
}
function wc(x,z,a=0){
 const m=slab(x-35,z-54,70,108,36,44,ivory,34);
 m.geometry.translate(-35,-54,0);m.position.set(x,36,z);m.rotation.z=a;
 oval(x,z,65,91,77,13,alabaster).rotation.y=a;
}
current=4;
sink(785,1480,171,100);wc(706,1481);
box(626,1540,159,40,0,159,plaster);
slab(990,1243,147,328,0,104,ivory,72);
slab(999,1252,129,310,104,2,'#b4b1a6',64);slab(1006,1259,115,296,106,1,'#dedfd8',57);
drum(1064,1313,7,107,1,steel);
box(1132,1397,11,9,64,69,brass);box(1100,1397,42,9,132,8,brass);
box(433,1297,171,280,0,7,'#b9af9f');
box(607,1315,5,121,0,194,glass);box(607,1315,5,121,194,4,metal);
box(433,1427,81,7,178,6,brass);drum(510,1430,26,172,7,brass);
current=5;
sink(1196,1579,130,100);wc(1242,1420,pi/2);
box(1165,1351,28,229,0,159,plaster);
cabinet(1165,1217,139,132,199,1,linen);
box(1326,1565,16,115,0,175,plaster);
box(1425,1475,63,18,0,175,plaster);
box(1317,1526,128,5,0,174,glass,0,pi/4);
box(1317,1526,128,5,174,4,metal,0,pi/4);
drum(1428,1603,25,174,6,brass);box(1425,1603,6,76,177,6,brass);
texture.needsUpdate=true;
const rooms=[
 [2030,820,'Кухня-гостиная'],
 [1410,565,'Кабинет'],
 [848,755,'Спальня и гардеробная'],
 [1637,1258,'Прихожая'],
 [817,1409,'Ванная'],
 [1284,1450,'Гостевой санузел']
];
function openRoom(n){
 if(n>=0 && n<rooms.length)parent.postMessage({kind:'ostrov-room',room:n},"https://mercury-bureau.com");
}
const pins=rooms.map(([x,z,label],i)=>{
 const btn=document.createElement('button');btn.type='button';
 btn.setAttribute('aria-label',label);
 btn.textContent=String(i+1).padStart(2,'0');host.append(btn);
 btn.addEventListener('click',e=>{if(!e.detail||!dragged)openRoom(i)});
 return {btn,v:new T.Vector3(x-cx,130,z-cz)};
});
const ray=new T.Raycaster();
function pick(x,y){
 ray.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera);
 const hit=ray.intersectObjects(items,false)[0];
 if(!hit)return -1;
 if(hit.object.userData.room>=0)return hit.object.userData.room;
 const u=hit.point.x+cx,v=hit.point.z+cz;
 if(v<980)return u<1117?2:u<1761?1:0;
 if(u<1165)return v>(u<835?1285:1225)?4:u<1100?2:3;
 if(u<1528&&v>1206)return 5;
 if(u<1760)return 3;
 return 0;
}
const V=new T.Vector3();
const home=.195;
let angle=home,tilt=.97,W,H,drag=null,dragged=false,frame=0,resetFrame=0;
function draw(){
 frame=0;
 const ratio=W/H;
 camera.position.set(3900*Math.sin(angle)*Math.cos(tilt),3900*Math.sin(tilt)+82,3900*Math.cos(angle)*Math.cos(tilt));
 camera.lookAt(0,82,0);camera.updateMatrixWorld();
 let x1=1e6,x2=-1e6,y1=1e6,y2=-1e6;
 for(const [x,z] of edges)for(const y of [-52,215]){
  V.set(x-cx,y,z-cz).applyMatrix4(camera.matrixWorldInverse);
  x1=Math.min(x1,V.x);x2=Math.max(x2,V.x);y1=Math.min(y1,V.y);y2=Math.max(y2,V.y);
 }
 const halfH=.529*Math.max((x2-x1)/ratio,y2-y1),ox=(x2+x1)/2,oy=(y2+y1)/2;
 Object.assign(camera,{top:oy+halfH,bottom:oy-halfH,left:ox-halfH*ratio,right:ox+halfH*ratio});
 camera.updateProjectionMatrix();renderer.render(scene,camera);
 for(const {btn,v} of pins){
  V.copy(v).project(camera);
  btn.style.transform='translate3d('+((V.x+1)*W/2)+'px,'+((1-V.y)*H/2)+'px,0) translate(-50%,-50%)';
 }
}
function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
function resize(){
 W=Math.max(host.clientWidth,1);H=Math.max(host.clientHeight,1);
 renderer.setPixelRatio(Math.min(2.5,devicePixelRatio||1));renderer.setSize(W,H,false);schedule();
}
resize();new ResizeObserver(resize).observe(host);
host.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 cancelAnimationFrame(resetFrame);
 dragged=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:angle,t:tilt};
 host.classList.add('drag');e.target.setPointerCapture(e.pointerId);
});
host.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId){
  if(e.pointerType==='mouse')host.style.cursor=pick(e.clientX,e.clientY)>=0?'pointer':'grab';
  return;
 }
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!dragged&&Math.hypot(dx,dy)<5)return;
 dragged=true;
 angle=drag.a-dx*4.8/W;
 if(e.pointerType==='mouse')tilt=T.MathUtils.clamp(drag.t+dy*1.1/H,.68,1.48);
 host.style.cursor='grabbing';schedule();
});
function endDrag(e){
 if(!drag||drag.id!==e.pointerId)return;
 drag=null;host.classList.remove('drag');host.style.cursor='';
 if(!dragged&&e.type==='pointerup'&&e.target===renderer.domElement)openRoom(pick(e.clientX,e.clientY));
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,endDrag);
host.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();cancelAnimationFrame(resetFrame);angle+=e.key==='ArrowLeft'?.15:-.15;schedule();
 }
});
window.addEventListener('message',e=>{
 if(e.origin!=="https://mercury-bureau.com"||e.source!==parent||e.data?.kind!=='ostrov-reset')return;
 cancelAnimationFrame(resetFrame);
 const a=angle,t=tilt,da=Math.atan2(Math.sin(home-a),Math.cos(home-a)),start=performance.now();
 function reset(now){
  const p=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(now-start)/510);
  const k=p*p*(3-2*p);angle=a+da*k;tilt=t+(.97-t)*k;draw();
  if(p<1)resetFrame=requestAnimationFrame(reset);
 }
 resetFrame=requestAnimationFrame(reset);
});
