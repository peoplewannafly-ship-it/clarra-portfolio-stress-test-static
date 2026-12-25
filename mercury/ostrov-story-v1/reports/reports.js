'use strict';
(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const info=JSON.parse($('#data-reports').textContent);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const tabs=all('.dates a'),dlg=$('dialog');
 const media=path=>window.offlineFiles ? window.offlineFiles[path] : '../'+path;
 const pad=x=>String(x).padStart(2,'0');
 let i=0,photo=0;
 function select(n){
   const {photos,id}=info[i];
   photo=(n+photos.length)%photos.length;
   const src=media('reports/photos/'+id+'-'+(photo+1)+'.webp');
   const count=pad(photo+1)+' / '+pad(photos.length);
   for(const node of all('.view')){
     node.alt=photos[photo]; node.src=src;
   }
   $('.caption span').textContent=count;
   $('.caption b').textContent=photos[photo];
   $('dialog p').textContent=count+' · '+photos[photo];
   all('.thumbs button').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===photo)));
 }
 function draw(n){
   i=(n+info.length)%info.length;
   const r=info[i];
   tabs.forEach((a,k)=>{if(k===i)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
   $('time').textContent=r.date+' 2026';
   $('time').dateTime='2026-'+r.id.slice(3)+'-'+r.id.slice(0,2);
   $('h2').textContent=r.title;
   $('ol').replaceChildren(...r.points.map(value=>{const el=document.createElement('li');el.textContent=value;return el}));
   $('.selection').textContent='В подборке '+r.photos.length+' из '+r.total+' фотографий отчёта';
   $('.count').textContent=pad(i+1)+' / '+pad(info.length);
   document.title=r.title+' · Отчёты ЖК «Остров» | Mercury Bureau';
   $('.thumbs').replaceChildren(...r.photos.map((name,k)=>{
     const btn=document.createElement('button'),img=new Image();
     btn.setAttribute('aria-label','Фото '+(k+1)+'. '+name);
     img.alt=''; img.src=media('reports/photos/'+r.id+'-'+(k+1)+'.webp');
     btn.append(img); btn.onclick=()=>select(k);
     return btn;
   }));
   select(0);
   if(!reduced.matches)$('.spread').animate([{opacity:.7},{opacity:1}],{duration:200,easing:'ease-out'});
 }
 function choose(j){
   draw(j);
   if(!window.offlineFiles)history.replaceState(null,'','#'+info[i].id);
 }
 tabs.forEach((a,n)=>a.onclick=e=>{if(!window.offlineFiles&&(e.metaKey||e.ctrlKey||e.shiftKey))return;e.preventDefault();choose(n)});
 all('[data-move]').forEach(b=>b.onclick=()=>{
   choose(i+Number(b.dataset.move));
   if(innerWidth<=740)$('.dates').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
 });
 all('[data-pic]').forEach(b=>b.onclick=()=>select(photo+Number(b.dataset.pic)));
 const current=()=>{const id=window.offlineId||location.hash.slice(1);const index=info.findIndex(r=>r.id===id);return index<0?info.findIndex(r=>r.id==='03-11'):index};
 addEventListener('hashchange',()=>draw(current()));
 addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();
   const step=e.key==='ArrowRight'?1:-1;
   if(!dlg.open&&e.target.closest('.dates')){
     choose(i+step);tabs[i].focus({preventScroll:true});
   }else{
     select(photo+step);
     if(!dlg.open&&e.target.closest('.thumbs'))all('.thumbs button')[photo].focus({preventScroll:true});
   }
 });
 for(const surface of [$('.plate'),$('.zoom')]){
   let start,ignoreClick=false;
   surface.addEventListener('touchstart',e=>{ignoreClick=false;start=e.touches.length===1?e.touches[0]:null},{passive:true});
   surface.addEventListener('touchcancel',()=>start=null,{passive:true});
   surface.addEventListener('touchend',e=>{
     if(!start||e.touches.length)return;
     const t=e.changedTouches[0],x=t.clientX-start.clientX,y=t.clientY-start.clientY;
     if(Math.abs(x)>40&&Math.abs(x)>1.65*Math.abs(y)){select(photo+(x<0?1:-1));ignoreClick=true}
     start=null
   },{passive:true});
   surface.addEventListener('click',e=>{if(ignoreClick&&e.detail){ignoreClick=false;e.stopImmediatePropagation();e.preventDefault()}},true);
 }
 $('.plate').onclick=()=>dlg.showModal();
 $('.close').onclick=()=>dlg.close();
 dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
 if(window.offlineFiles)all('header a').forEach(a=>a.onclick=e=>{e.preventDefault();parent.postMessage({type:'return',to:a.className==='word'?'top':'service'},'*')});
 draw(current());
})();
