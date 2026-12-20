'use strict';
// Keep the reader's selected day, view and filters. Reconcile with the same
// local store and Android timer service used on resume, without reloading WebView.
function refreshLocal(){
 syncClock();
 if(!read(false))return false;
 if(N&&N.check){
  N.check();
  if(N.revision()!==rev&&!read(false))return false
 }
 syncLanguage();
 if(pg!=='settings'&&!active().includes(pg))pg=active()[0]||'settings';
 tick();
 if(rescue||failedWrite)return false;
 draw(true);
 return true
}

const stopPull=(()=>{
 const verses={
  home:['星回于天，数将几终。','《礼记·月令》','The stars return as the year draws to a close.','Book of Rites','Book of Rites · Monthly Ordinances'],
  plan:['凡事豫则立，不豫则废。','《礼记·中庸》','With foresight, things succeed. Without it, they fail.','Book of Rites','Book of Rites · Doctrine of the Mean'],
  timer:['逝者如斯夫！不舍昼夜。','《论语·子罕》','Time flows like this river, ceaseless day and night.','Analects','Analects · Zi Han'],
  days:['如月之恒，如日之升。','《诗经·小雅·天保》','Like the waxing moon, like the rising sun.','Book of Songs','Book of Songs · Tian Bao'],
  settings:['工欲善其事，必先利其器。','《论语·卫灵公》','To do fine work, first sharpen your tools.','Analects','Analects · Wei Ling Gong']
 };
 const notice=$('pullNotice'),threshold=104;
 let drag=null,settle=0;
 function available(){
  return readyUI&&!rescue&&!failedWrite&&!modalKind&&!focusId&&!isShown($('question'))
   &&!pageSlide&&!sorting&&!sortDays&&main.scrollTop<=0&&!document.hidden
 }
 function state(name){
  if(notice.dataset.state===name)return;
  notice.dataset.state=name;
  $('pullText').textContent={
   pull:ui('下拉刷新','Pull to refresh'),ready:ui('松开刷新','Release to refresh'),
   busy:ui('正在刷新','Refreshing'),done:ui('已刷新','Refreshed')
  }[name];
  $('pullMark').innerHTML=icon(name==='done'?'check':name==='busy'?'reset':'down',15)
 }
 function offset(px){
  shell.style.setProperty('--pullY',Math.round(px)+'px')
 }
 function clear(){
  drag=null;clearTimeout(settle);
  shell.classList.remove('pulling','settling');
  shell.style.removeProperty('--pullY');
  notice.hidden=true;
  delete notice.dataset.state
 }
 function close(){
  if(notice.hidden||!canMove()){clear();return}
  shell.classList.add('settling');offset(0);
  settle=setTimeout(clear,215)
 }
 function start(e,p,id){
  if(!available()||e.target.closest('.grip,.resize,[data-reorder],input,select,textarea,[contenteditable]'))return;
  drag={id,x:p.clientX,y:p.clientY,page:pg,active:false,ready:false}
 }
 function move(e,p){
  if(!drag)return;
  if(!available()||drag.page!==pg||(gesture&&gesture.tracking)||e.defaultPrevented){clear();return}
  const dy=p.clientY-drag.y,dx=Math.abs(p.clientX-drag.x);
  if(!drag.active){
   if(dy < -6||dx>10&&dx>=Math.abs(dy)){drag=null;return}
   if(dy<9||dy<1.25*dx)return;
   if(!e.cancelable){drag=null;return}
   clearGesture();quickTap=null;cancelCardTap();
   drag.active=true;
   if(drag.id!=='touch')main.setPointerCapture(drag.id);
   const [line,source,translation,book,chapter]=verses[pg];
   const traditional=locale==='zh-Hant';
   $('pullVerse').lang=traditional?'zh-Hant':'zh-CN';
   $('pullVerse').textContent=traditional?ui(line,translation):line;
   $('pullTranslation').lang=locale;
   $('pullTranslation').textContent=ui('',translation);
   $('pullTranslation').hidden=!english||traditional;
   $('pullSource').textContent=ui(source,traditional?chapter:book);
   $('pullSource').title=ui(source,chapter);
   $('pullSource').setAttribute('aria-label',ui(source,chapter));
   notice.classList.toggle('bilingual',english&&!traditional);
   notice.hidden=false;shell.classList.add('pulling');
   state('ready');
   drag.height=notice.offsetHeight
  }
  if(e.cancelable)e.preventDefault();
  drag.ready=dy>=threshold;
  state(drag.ready?'ready':'pull');
  const y=Math.max(0,dy);
  offset(y<=threshold?drag.height*y/threshold:drag.height+Math.min(31,Math.sqrt(y-threshold)*2.5))
 }
 function end(e,cancelled){
  const d=drag;drag=null;
  if(!d||!d.active)return;
  if(e.cancelable)e.preventDefault();
  quickTap=null;blockClick=Date.now()+110;
  if(cancelled||!d.ready||d.page!==pg||!available()){close();return}
  shell.classList.add('settling');offset(d.height);state('busy');
  try{
   if(!refreshLocal()||pg!==d.page){clear();return}
   state('done');settle=setTimeout(close,english?2600:1550)
  }catch(err){
   clear();toast(ui('刷新失败，请稍后再试','Could not refresh. Try again later.'))
  }
 }
 // On Android a native vertical pan may cancel pointer events. Intercept only
 // a downward touch from the very top. Other gestures retain normal scrolling.
 shell.addEventListener('pointerdown',()=>{if(!drag&&!notice.hidden)clear()},true);
 main.addEventListener('touchstart',e=>{
  if(e.touches.length!==1){clear();return}
  start(e,e.touches[0],'touch')
 },{passive:true});
 main.addEventListener('touchmove',e=>{
  if(!drag||drag.id!=='touch')return;
  if(e.touches.length!==1){clear();return}
  move(e,e.touches[0])
 },{passive:false});
 for(const type of ['touchend','touchcancel']){
  main.addEventListener(type,e=>{if(drag&&drag.id==='touch')end(e,type==='touchcancel')},{passive:false})
 }
 main.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'&&e.isPrimary&&e.button===0)start(e,e,e.pointerId)
 });
 main.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId)move(e,e)});
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(type,e=>{if(drag&&drag.id===e.pointerId&&(type!=='lostpointercapture'||e.target===main))end(e,type!=='pointerup')})
 }
 window.addEventListener('blur',clear);
 window.addEventListener('resize',clear);
 document.addEventListener('visibilitychange',clear);
 return clear
})();
