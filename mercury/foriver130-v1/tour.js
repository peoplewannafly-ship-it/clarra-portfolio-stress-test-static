const $=s=>document.getElementById(s), stage=$('stage'), ghost=$('ghost'), marks=$('marks');
const {PI, sin,cos,tan,atan,abs,min,max}=Math, tau=2*PI,clamp=(n,a,b)=>max(a,min(n,b)),wrap=a=>a-tau*Math.floor((a+PI)/tau),rad=x=>x*(tau/1774);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let width,height,hx,hy,lat,ratio,pixel,camX=0,camY=0,goalX=0,goalY=0,scale=1,targetScale=1,spin=false,index=-1,frame=0,last=0;
let image=null, marksList=[],perform,token=0,blend=null;
const pictures=new Map(),assets=new Map();
const rooms=[
 {n:'Гостиная',id:'living',ref:11,x:876,y:496,markers:[[1,779,423],[2,549,484]]},
 {n:'Кухня',id:'island',ref:17,x:955,y:486,markers:[[0,204,472],[2,565,483]]},
 {n:'Прихожая',id:'hall',ref:2,x:1140,y:478,markers:[[0,234,463],[3,1493,499],[4,1330,502],[5,1583,430],[10,588,450],[9,705,517]]},
 {n:'Детская',id:'child',ref:20,x:901,y:470,markers:[[2,75,469],[9,1645,522]]},
 {n:'Гостевая',id:'guest',ref:27,x:880,y:473,markers:[[2,380,487]]},
 {n:'Спальня',id:'bed',ref:35,x:858,y:475,markers:[[6,603,469],[2,197,492],[7,483,544]]},
 {n:'Гардеробная',id:'closet',ref:42,x:568,y:457,markers:[[5,1000,482],[8,739,500]]},
 {n:'Ванная',id:'master',ref:48,x:1000,y:488,markers:[[5,1490,484],[8,655,465]]},
 {n:'Постирочная',id:'utility',ref:53,x:588,y:491,markers:[[7,898,490]]},
 {n:'Детский санузел',id:'kidsbath',ref:57,x:495,y:476,markers:[[2,776,470]]},
 {n:'Гостевой санузел',id:'shower',ref:6,x:733,y:487,markers:[[2,1585,478]]}
];
let scene=-1,light=null;
const mobile=matchMedia('(max-width:900px)').matches
function read(key){
 if(!pictures.has(key)){
  let img=new Image()
  img.src='pano/'+(mobile?'m':'')+key+'.webp'
  pictures.set(key,img.decode().then(()=>img).catch(()=>{pictures.delete(key);throw Error('load')}))
 }
 return pictures.get(key)
}
// The same inverse Panini projection is used for the texture and the clickable points.
// Vertical shift keeps room edges upright as the viewer looks down at furniture.
function gpu(canvas){
 const g=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true,depth:false,stencil:false});
 if(!g)return null;
 const pr=g.createProgram();
 function add(kind,code){
   const shader=g.createShader(kind);g.shaderSource(shader,code);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(shader));
   g.attachShader(pr,shader);
 }
 add(g.VERTEX_SHADER,`attribute vec2 a; varying vec2 uv;
 void main(){uv=a; gl_Position=vec4(a,0.,1.);}`);
 add(g.FRAGMENT_SHADER,`precision highp float; varying vec2 uv;
 uniform sampler2D pano;
 uniform vec4 cfg; uniform float edgeWidth;
 const float pi=3.14159265;
 void main(){
   vec2 v=uv*cfg.zw;
   float x=fract(cfg.x+atan(v.x*0.25)*2.0/pi);
   float y=cfg.y-atan(v.y/(1.0+0.085*v.x*v.x))/pi;
   if(edgeWidth<0.) {
      float pitch=(cfg.y-0.5)*pi;
      float c=cos(pitch),s=sin(pitch);
      vec3 ray=vec3(v.x,s-v.y*c,c+v.y*s);
      x=fract(cfg.x+atan(ray.x,ray.z)/(2.0*pi));
      y=0.5+atan(ray.y,length(ray.xz))/pi;
   }
   float d=min(x,1.-x);
   vec2 p=vec2(x,y);
   vec3 col=texture2D(pano,p).rgb;
   if(d<edgeWidth){
     vec3 opp=texture2D(pano,vec2(1.-x,y)).rgb;
     col=mix(opp,col,0.5+0.5*smoothstep(0.,0.0045,d));
   }
   gl_FragColor=vec4(col,1.);
 }`);
 g.linkProgram(pr);
 if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr))
 g.useProgram(pr);
 const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);
 g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
 const a=g.getAttribLocation(pr,'a');g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);g.enableVertexAttribArray(a);
 const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
 for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
 for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);
 let old;const limit=g.getParameter(g.MAX_TEXTURE_SIZE);
 const cfg=g.getUniformLocation(pr,'cfg'), edge=g.getUniformLocation(pr,'edgeWidth');
 return (c,img,x,y,h,v)=>{
  if(img!==old){
   let src=img;
   if(img.width>limit){
     src=document.createElement('canvas');src.width=limit;src.height=limit/2;
     src.getContext('2d').drawImage(img,0,0,src.width,src.height)
   }
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);old=img
  }
  g.viewport(0,0,c.width,c.height);g.uniform4f(cfg,x,y,h,v);g.uniform1f(edge,0.0045);
  g.drawArrays(g.TRIANGLES,0,3);
 };
}
// Per-column canvas fallback for webviews without a WebGL context.
function cpu(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});
 return (c,img,x,y,h,v)=>{
  const w=c.width,ht=c.height,rows=28;
  for(let col=0;col<w;col+=2){
    let u=h*((2*col+2)/w-1),d=1+0.085*u*u,ix=(x+atan(u*.25)*2/PI+3)%1;
    let lastY=(y-atan(v/d)/PI)*img.height;
    for(let r=1;r<=rows;r++){
      let iy=(y+atan((r*2/rows-1)*v/d)/PI)*img.height;
      ctx.drawImage(img,min(img.width-1,ix*img.width),lastY,1,iy-lastY,col,Math.floor((r-1)*ht/rows),2,Math.floor(r*ht/rows)-Math.floor((r-1)*ht/rows));
      lastY=iy;
    }
  }
 };
}
perform=gpu(stage);const low=!perform;if(low)perform=cpu(stage);
stage.addEventListener('webglcontextlost',e=>e.preventDefault());
stage.addEventListener('webglcontextrestored',()=>{perform=gpu(stage);redraw()});
function fit(){
 width=stage.clientWidth||1;height=stage.clientHeight||1;ratio=width/height;
 pixel=low?min(1,930/width,850/height):min(window.devicePixelRatio||1,2,3600/width,2400/height);
 stage.width=Math.round(width*pixel);stage.height=Math.round(height*pixel);
 redraw()
}
function offsets(){
 const widen=index===0?1.06:1;
 hx=min(1.11,1.005*ratio**.9)*widen/scale;
 if(index>=0)hx=clamp(1.28*ratio**.72,.73,1.31)/scale;
 hy=index>=0 ? min(1.5/scale, hx/ratio*(ratio>=1?1.13:1)):hx/ratio;
 lat=max(0,(index<0?1.47:1.28)-atan(hy));
 camY=clamp(camY,-lat,lat);goalY=clamp(goalY,-lat,lat)
}
function redraw(){
 if(!image)return;
 offsets();
 perform(stage,image,(1+camX/tau)%1,camY/PI+.5,hx,hy);
 const used=[];
 for(const [el,x,y] of marksList){
  const u=4*tan(wrap(rad(x)-camX)/4),v=(rad(y-443.5)-camY);
  let a=(1+u/hx)*width/2,b=(1+tan(v)*(1+0.085*u*u)/hy)*height/2;
  if(index<0&&!low){
    const dx=rad(x)-camX,dy=rad(y-443.5),rz=cos(dx)*cos(dy),z=rz*cos(camY)+sin(dy)*sin(camY);
    a=z<=0?-1:(1+sin(dx)*cos(dy)/z/hx)*width/2;
    b=(1+(sin(dy)*cos(camY)-rz*sin(camY))/z/hy)*height/2;
  }
  const radius=min(width*.46,16+el.firstElementChild.textContent.length*4.4);const left=clamp(a,radius,width-radius);
  const show=abs(v)<1.5&&a>=27&&a<=width-88&&b>min(150,height*.36)&&b<height-(width<=760&&height>520?190:110)&&!used.some(([i,j])=>abs(i-a)<133&&abs(j-b)<78);
  el.hidden=!show;
  if(show){
    used.push([a,b]);
    el.style.transform='translate3d('+a+'px,'+b+'px,0) translate(-50%,-50%)';
    el.firstElementChild.style.transform='translateX('+(left-a)+'px)';
  }
 }
}
function update(now){
 const dt=min(48,(now-last)||16);last=now;
 if(spin)goalX+=dt*0.000095;
 let ease= reduced?1:1-Math.exp(-dt/(touches.size?28:74));
 camX+=wrap(goalX-camX)*ease;
 camY+=(goalY-camY)*ease;
 scale+=(targetScale-scale)*ease;
 if(abs(camX)>tau*2){const z=tau*Math.round(camX/tau);camX-=z;goalX-=z}
 redraw();frame=0;
 if(spin||abs(wrap(goalX-camX))+abs(goalY-camY)+abs(scale-targetScale)>.00008)schedule()
}
function schedule(){if(!frame)frame=requestAnimationFrame(update)}
function auto(value){
 spin=value;$('spin').setAttribute('aria-pressed',String(value));$('spin').innerHTML=icon(value?'pause':'spin');
 $('spin').title=value?'Остановить':'Автовращение';$('spin').setAttribute('aria-label',$('spin').title);schedule();
}
function dismiss(){ $('hint').style.opacity=0; if(spin)auto(false) }
function zoom(by){dismiss();targetScale=clamp(targetScale*by,.83,1.92);schedule()}
function center(n){
 const room=rooms[n];goalX=rad(room.x);goalY=rad(room.y-443.5);targetScale=1;
}
const touches=new Map();
let speed=0,prevAt,dist=0;
function pinch(){const [a,b]=Array.from(touches.values());return Math.hypot(a.x-b.x,a.y-b.y)}
stage.onpointerdown=e=>{
 if(e.button!==0)return;
 dismiss();stage.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 speed=0;prevAt=performance.now();goalX=camX;goalY=camY;
 if(touches.size===2)dist=pinch();
}
stage.onpointermove=e=>{
 const p=touches.get(e.pointerId);if(!p)return;
 let dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(touches.size===2){let newDist=pinch();if(dist>0&&newDist>0)zoom(newDist/dist);dist=newDist;speed=0;return}
 if(touches.size!==1)return;
 let now=performance.now(),delta=-dx*2*hx/width;
 goalX+=delta;goalY=clamp(goalY-dy*2*hy/height,-lat,lat);
 speed=.65*speed+.35*delta/max(7,now-prevAt);prevAt=now;schedule()
}
function release(e){
 if(!touches.delete(e.pointerId))return
 if(!touches.size&&e.type==='pointerup'&&!reduced&&performance.now()-prevAt<65)goalX+=clamp(speed*94,-.5,.5);
 speed=0;schedule();
}
for(const t of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(t,release)
stage.addEventListener('wheel',e=>{
 if(!$("tour").classList.contains("expanded")&&!document.fullscreenElement&&!e.ctrlKey&&!e.metaKey)return;
 e.preventDefault();zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?18:1),-110,110)*.0021))
},{passive:false});
stage.ondblclick=()=>{dismiss();targetScale=targetScale>1.16?1:1.55;schedule()};
window.addEventListener('resize',fit);
new ResizeObserver(fit).observe(stage);fit();

const symbols={back:'M21 12H3m7-7-7 7 7 7',phone:'M6 3H4a1.5 1.5 0 0 0-1.5 1.7A19 19 0 0 0 19.3 21.5 1.5 1.5 0 0 0 21 20v-3.1a1.8 1.8 0 0 0-1.5-1.7l-3.1-.8a1.8 1.8 0 0 0-1.7.5L13 16.4A15.5 15.5 0 0 1 7.6 11l1.5-1.7a1.8 1.8 0 0 0 .5-1.7L8.7 4.5A1.8 1.8 0 0 0 7 3Z',down:'M12 3v18m-7-7 7 7 7-7',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 exit:'M8 3v5H3m13-5v5h5m0 8h-5v5M3 16h5v5',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 info:'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M12 11v5m0-9v.4',
 x:'M5 5l14 14m0-14L5 19',open:'M5 19 18 6M6 6h12v12',
 go:'M5 15l7-7 7 7',check:'M4 13l5 5L20 6',
 image:'M4 3.5h16q1 0 1 1v15q0 1-1 1H4q-1 0-1-1v-15q0-1 1-1M3 16l5-5 5 5 3-3 5 5M15 9a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
 move:'M2 12h20M6 7l-4 5 4 5m12-10 4 5-4 5',
 spin:'M7 17a10 5 0 1 1 6 1.1M7 13l4 4.5-4 3M12 3v7',
 pause:'M8 5v14m8-14v14',
 grid:'M2 2h8v8H2zM14 2h8v8h-8zM2 14h8v8H2zM14 14h8v8h-8z'
}
function icon(name){return '<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="'+(name==='go'||name==='pause'?2.15:1.55)+'" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+symbols[name]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(n=>n.insertAdjacentHTML('afterbegin',icon(n.dataset.i)));
const number=n=>String(n).padStart(2,'0'),modal=id=>{dismiss();$(id).showModal()};
document.querySelectorAll('dialog .close').forEach(el=>el.onclick=()=>el.closest('dialog').close())
let activeDialog=()=>document.querySelector('dialog[open]');
function hot(m){
 return m.map(([to,x,y])=>{
  const btn=document.createElement('button');btn.className='node';
  btn.innerHTML='<span>'+rooms[to].n+'</span><i>'+icon('go')+'</i>';
  btn.onclick=()=>go(to);btn.setAttribute('aria-label','Перейти · '+rooms[to].n);
  marks.append(btn);return [btn,x,y]
 });
}
const tour=$('tour'), rail=$('rail')
const tabs=rooms.map(({n,ref},i)=>{
 const btn=document.createElement('button');btn.innerHTML='<img src="tiny/'+ref+'.webp" alt="">'+n;
 btn.onclick=()=>go(i);rail.append(btn);return btn
})
function focusRoom(n,angle){
 center(n); if(angle!=null)goalX=angle*tau
}
async function go(n,mode=light,angle=null){
 n=(n+rooms.length)%rooms.length
 const id=++token,key=rooms[n].id
 if(index!==-1)dismiss()
 if(key===scene){$('loadLine').hidden=true;if(true){focusRoom(n,angle);schedule()}return}
 $('loadLine').hidden=false
 let nextImage
 try{nextImage=await read(key)}catch(e){if(token===id){$('loadLine').hidden=true;$('hint').textContent='Попробуйте ещё раз';$('hint').style.opacity=1}return}
 if(id!==token)return
 $('loadLine').hidden=true
 const first=index===-1,same=n===index
 if(!first&&!reduced){
   if(blend)blend.cancel()
   ghost.width=stage.width;ghost.height=stage.height
   ghost.getContext('2d').drawImage(stage,0,0)
   blend=ghost.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:same?'scale(1)':'scale(1.055)'}],{duration:same?680:450,easing:'cubic-bezier(.33,.06,.2,1)'})
 }
 scene=key;index=n;image=nextImage

 if(!same||angle!=null){
  focusRoom(n,angle);camX=goalX;camY=goalY;scale=targetScale=1
 }
 marks.replaceChildren();marksList=hot(rooms[n].markers)
 $('current').textContent=rooms[n].n;$('index').textContent=number(n+1)
 tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===n)))
 rail.scrollTo({left:tabs[n].offsetLeft+tabs[n].offsetWidth/2-rail.clientWidth/2,behavior:reduced?'instant':'smooth'})
 redraw()
 if(first){stage.style.opacity=1;$('poster').hidden=true;setTimeout(()=>$('hint').style.opacity=0,4500)}
 while(pictures.size>(mobile?2:3)){
  const stale=[...pictures.keys()].find(k=>k!==key)
  pictures.delete(stale)
 }
}
$('prev').onclick=()=>go(index-1);$('next').onclick=()=>go(index+1)
$('spin').onclick=()=>{$('hint').style.opacity=0;auto(!spin)}
$('less').onclick=()=>zoom(.82);$('more').onclick=()=>zoom(1.22)
function wide(on){
 tour.classList.toggle('expanded',on)
 $('full').innerHTML=icon(on?'exit':'full')
 $('full').setAttribute('aria-label',on?'Свернуть':'На весь экран')
 parent.postMessage({wide:on},'https://mercury-bureau.com')
 requestAnimationFrame(fit)
}
$('full').onclick=()=>wide(!tour.classList.contains('expanded'))
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){wide(false);return}
 const a={ArrowRight:[.32,0],ArrowLeft:[-.32,0],ArrowUp:[0,-.17],ArrowDown:[0,.17]}[e.key]
 if(!a)return
 e.preventDefault();dismiss();goalX+=a[0];goalY+=a[1];schedule()
})
window.atPhoto=(r,angle)=>go(r,null,angle)
$('map').onclick=()=>{dismiss();parent.postMessage({openMap:true,room:index},'https://mercury-bureau.com')}
window.closeFull=()=>wide(false)
go(0)

const host='https://mercury-bureau.com';
addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==host)return;
 const d=e.data;
 if(d?.type==='photo'&&Number.isInteger(d.room)&&rooms[d.room]&&(d.angle==null||Number.isFinite(d.angle))&&[undefined,0,1].includes(d.mode)) window.atPhoto(d.room,d.angle,d.mode);
 if(d?.type==='close')wide(false);
 if(d?.type==='sync')parent.postMessage({tourReady:true},host)
});
parent.postMessage({tourReady:true},host);
