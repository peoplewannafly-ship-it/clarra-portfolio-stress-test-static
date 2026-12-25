'use strict';
(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const info=JSON.parse($('#data-reports').textContent);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const tabs=all('.dates a'),modes=all('[data-mode]'),dlg=$('dialog');
 const media=path=>window.offlineFiles ? window.offlineFiles[path] : path.startsWith('https://')?path:'../'+path;
 let i=0,mode='render';
 function updateMedia(key){
   const item=info[i];
   mode=key;
   const photo=key==='photo',plan=key==='plan';
   $('.map').hidden=!plan;
   $('.view').hidden=plan;
   $('.plate').classList.toggle('onplan',plan);
   if(plan){
     $('.map i').style.cssText='left:'+item.pin[0]+'%;top:'+item.pin[1]+'%';
   }else{
     $('.view').alt=photo?'Манометры на узле водоснабжения':item.alt;
     $('.view').style.objectPosition=photo?'50% 49%':item.position;
     $('.view').src=media(photo?'reports/'+item.attachment:'https://go.clarra.ru/mercury/foriver130-v1/img/'+item.pic+'.jpg');
   }
   $('.photoCaption').textContent=photo?'Фото с объекта · Манометры':item.room+' · '+(plan?'План':'Эскиз');
   modes.forEach(b=>{
     b.hidden=b.dataset.mode==='photo'&&!item.attachment;
     b.setAttribute('aria-pressed',String(key===b.dataset.mode));
   });
 }
 function draw(n){
   i=(n+info.length)%info.length;
   const r=info[i];
   tabs.forEach((a,k)=>{if(k===i)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
   $('time').textContent=r.date+' 2026';
   $('time').dateTime='2026-'+r.id.slice(3)+'-'+r.id.slice(0,2);
   $('#status').textContent=r.label;
   $('h2').textContent=r.title;
   $('ol').replaceChildren(...r.points.map(value=>{const el=document.createElement('li');el.textContent=value;return el}));
   $('.next p').textContent=r.next;
   $('.count').textContent='0'+(i+1)+' / 0'+info.length;
   document.title=r.title+' · Отчёты Foriver | Mercury Bureau';
   updateMedia(mode==='plan'?'plan':'render');
   if(!reduced.matches)$('.spread').animate([{opacity:.55},{opacity:1}],{duration:240,easing:'ease-out'});
 }
 function choose(j){
   draw(j);
   const id=info[i].id;
   if(window.offlineFiles) parent.postMessage({type:'read',id},'*');
   else history.replaceState(null,'','#'+id);
 }
 tabs.forEach((a,n)=>a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();choose(n)});
 modes.forEach(b=>b.onclick=()=>updateMedia(b.dataset.mode));
 all('[data-move]').forEach(b=>b.onclick=()=>{choose(i+Number(b.dataset.move));if(innerWidth<=740)$('.dates').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})});
 const current=()=>Math.max(0,info.findIndex(r=>r.id===(window.offlineId||location.hash.slice(1))));
 addEventListener('hashchange',()=>draw(current()));
 function move(k){choose(i+k);if(document.activeElement.closest('.dates'))tabs[i].focus({preventScroll:true})}
 addEventListener('keydown',e=>{if(dlg.open||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();move(e.key==='ArrowRight'?1:-1)});
 let start;
 $('.plate').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 $('.plate').addEventListener('touchend',e=>{if(!start||e.touches.length)return;const t=e.changedTouches[0],x=t.clientX-start.clientX,y=t.clientY-start.clientY;if(Math.abs(x)>50&&Math.abs(x)>1.65*Math.abs(y))move(x<0?1:-1);start=null},{passive:true});
 $('.plate').onclick=()=>{
   const p=mode==='plan';
   const copy=$(p?'.map':'.view').cloneNode(true);
   $('.zoom').replaceChildren(copy);
   $('dialog p').textContent=$('.photoCaption').textContent;
   dlg.showModal();
 };
 $('.close').onclick=()=>dlg.close();
 dlg.onclick=e=>{if(!e.target.closest('.map,.view,.close'))dlg.close()};
 if(location.search.includes('price=off'))all('header a').forEach(a=>{let u=new URL(a.href);u.search='?price=off';a.href=u.href});
 if(window.offlineFiles) all('header a').forEach(a=>a.onclick=e=>{e.preventDefault();parent.postMessage({type:'return',to:a.className==='word'?'top':'service'},'*')});
 draw(current());
})();
