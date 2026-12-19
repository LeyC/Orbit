
'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const shell=$('shell'),nav=$('nav');
const easing='cubic-bezier(.22,.76,.2,1)';
const moving=new Map();
const canMove=()=>pref().motion!==false&&!reduced.matches&&typeof main.animate==='function';
function cancelMove(node){
 const a=moving.get(node);if(!a)return;
 a.onfinish=a.oncancel=null;
 moving.delete(node);a.cancel()
}
function glide(node,frames,duration=210,done=null,curve=easing,prime=false){
 if(!node)return;
 cancelMove(node);
 if(!canMove()){if(done)done();return}
 // Hold both endpoints until the owning surface is ready or has been hidden.
 const a=node.animate(frames,{easing:curve,duration,fill:'both'});
 moving.set(node,a);
 if(prime){
  a.pause();a.currentTime=0;
  // Give WebView one painted frame to rasterize the sheet before moving it.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(moving.get(node)===a&&a.playState==='paused')a.play()
  }))
 }
 a.onfinish=a.oncancel=()=>{
  if(moving.get(node)!==a)return;
  moving.delete(node);
  a.onfinish=a.oncancel=null;
  if(done)done();
  a.cancel()
 }
}
const across=x=>`translate3d(${x}px,0,0)`;
const down=y=>`translate3d(0,${y},0)`;
function arrive(node,dx=0,dy=0,ms=175){
 if(!node||!canMove())return;
 glide(node,[{transform:`translate3d(${dx}px,${dy}px,0)`},{transform:'none'}],ms)
}
function endMoves(){
 for(const a of [...moving.values()])try{a.finish()}catch(_){}
}
if(reduced.addEventListener)reduced.addEventListener('change',()=>{if(reduced.matches)endMoves()});

// The backdrop dims independently. A sheet stays opaque even during the first frame.
function isShown(layer){return !layer.hidden&&!layer.hasAttribute('data-exit')}
// Keep these breakpoints aligned with the centered layouts in app.css.
const modalCenter=matchMedia('(min-width:680px)'),choicesCenter=matchMedia('(min-width:650px)');
function centeredLayer(layer){
 return layer.id==='question'||(layer.id==='modal'&&modalCenter.matches)||(layer.id==='choices'&&choicesCenter.matches)
}
function afterSheetMotion(node,run){
 const a=moving.get(modal.firstElementChild)||moving.get($('inside'));
 const ready=()=>{if(node.isConnected&&isShown(modal))run()};
 if(a&&a.finished)a.finished.then(ready,()=>{});else ready()
}
function openLayer(layer){
 const box=layer.firstElementChild,returning=layer.hasAttribute('data-exit');
 if(!box)return;
 const centered=centeredLayer(layer);
 const back=layer.querySelector(':scope > .layerTint');
 const start=returning&&moving.has(box)?getComputedStyle(box).transform:
  centered?'translate3d(0,14px,0) scale(.965)':down('100%');
 const shade=back&&returning?+getComputedStyle(back).opacity:0;
 cancelMove(layer);cancelMove(box);cancelMove(back);
 layer.removeAttribute('data-exit');layer.removeAttribute('aria-hidden');
 box.style.transform='';box.style.opacity='';
 layer.hidden=false;
 if(layer.id==='focus'){glide(layer,[{opacity:0},{opacity:1}],185);arrive(box,0,20,225);return}
 const tint=back||document.createElement('i');
 if(!back){tint.className='layerTint';tint.setAttribute('aria-hidden','true');layer.append(tint)}
 tint.style.opacity='';
 if(!canMove())return;
 const ms=returning?170:centered?185:265;
 glide(tint,[{opacity:shade},{opacity:1}],185,null,easing,!returning);
 glide(box,[{transform:start},{transform:'none'}],ms,null,centered||returning?easing:'cubic-bezier(.30,.50,.20,1)',!returning)
}
function closeLayer(layer){
 if(!isShown(layer))return;
 const box=layer.firstElementChild,tint=layer.querySelector(':scope > .layerTint');
 function clear(){
  if(layer.firstElementChild!==box||!layer.hasAttribute('data-exit'))return;
  cancelMove(layer);cancelMove(tint);cancelMove(box);
  layer.hidden=true;layer.innerHTML='';layer.removeAttribute('data-exit');layer.removeAttribute('aria-hidden');
 }
 if(layer.contains(document.activeElement))document.activeElement.blur();
 layer.setAttribute('data-exit','');layer.setAttribute('aria-hidden','true');
 if(!box||!canMove()){clear();return}
 if(layer.id==='focus'){
  glide(layer,[{opacity:1},{opacity:0}],170,clear);return
 }
 const pulled=!!box.style.transform,centered=centeredLayer(layer)&&!pulled;
 const from=getComputedStyle(box).transform,shade=tint?+getComputedStyle(tint).opacity:1;
 const ms=pulled?155:centered?130:185;
 const dest=centered?'translate3d(0,10px,0) scale(.97)':down(centeredLayer(layer)?(layer.clientHeight-box.offsetTop)+'px':'100%');
 const curve=pulled?'cubic-bezier(.3,0,.7,1)':'cubic-bezier(.42,0,.85,.56)';
 glide(tint,[{opacity:shade},{opacity:0}],ms,null,curve);
 glide(box,[{transform:from,opacity:1},{transform:dest,opacity:centered?0:1}],ms,clear,curve);
 // Until clear() detaches the layer, the scrim must stay transparent.
 if(tint)tint.style.opacity='0'
}
function swapSheet(sheet,from,body){
 cancelMove(sheet);
 if(!from||!canMove())return;
 // Settle the flex viewport just once. Only move the surface or its content.
 const travel=from.top-sheet.getBoundingClientRect().top;
 if(travel>1)arrive(sheet,0,travel,travel>24?215:165);
 else arrive(body,0,8,155)
}
function showPeriodChange(dir,moveGrid=false){
 const distance=dir*12;
 if(!canMove()||pg!=='plan')return;
 arrive(main.querySelector('.periodTitle span'),dir*7,0,155);
 if(moveGrid)arrive(main.querySelector('.daysgrid'),distance,0,190);
 arrive(main.querySelector('.diary'),distance,dir?0:8,190)
}
function highlightNav(oldIndex,newIndex){
 const pill=nav.querySelector('.current span');
 if(!canMove()||!pill||oldIndex<0||newIndex<0||oldIndex===newIndex)return;
 const old=nav.children[oldIndex];
 if(!old)return;
 const delta=old.querySelector('span').getBoundingClientRect().left-pill.getBoundingClientRect().left;
 const mark=pill.querySelector('.navMarker');
 glide(mark,[{transform:across(delta)},{transform:'none'}],240)
}

// A gesture temporarily renders a non-interactive neighbour. No hidden page runs
// event handlers or keeps a duplicate ID after the transition.
let pageSlide=null;
const visiblePages=()=>[...active(),'settings'];
const pageContent=k=>({home:homeView,plan:planner,timer:timers,days:dates,settings:settings})[k]();
function snapshot(k,outgoing){
 const layer=document.createElement('div');
 layer.className='pageSlide';layer.setAttribute('inert','');layer.setAttribute('aria-hidden','true');
 layer.style.height=main.clientHeight+'px';
 const night=applyTheme(k,layer,layer);
 const y=outgoing?main.scrollTop:0;
 if(outgoing)layer.appendChild(main.firstElementChild);
 else{
  const prior=dark;dark=night;
  try{layer.innerHTML=`<div class="wrap">${pageContent(k)}</div>`}
  finally{dark=prior}
 }
 for(const el of layer.querySelectorAll('[id]'))el.removeAttribute('id');
 shell.appendChild(layer);layer.scrollTop=y;
 if(!outgoing)paintClocks();
 return layer;
}
function resetSlide(){
 cancelMove(main);
 if(pageSlide&&pageSlide.layer){cancelMove(pageSlide.layer);pageSlide.layer.remove()}
 pageSlide=null;main.style.transform='';main.style.willChange=''
}
function trackSlide(to,dir,dx){
 if(!canMove())return;
 if(!pageSlide||!pageSlide.tracking||pageSlide.to!==to){
  resetSlide();
  pageSlide={to,dir,tracking:true,layer:to?snapshot(to,false):null};
  main.style.willChange='transform'
 }
 const w=main.clientWidth,x=to?Math.max(-w,Math.min(w,dx)):Math.sign(dx)*Math.min(22,Math.abs(dx)*.14);
 pageSlide.x=x;
 main.style.transform=across(x);
 if(pageSlide.layer)pageSlide.layer.style.transform=across(x+w*dir);
}
function rebound(){
 const slide=pageSlide;
 if(!slide||!slide.tracking)return;
 if(!canMove()){resetSlide();return}
 slide.tracking=false;
 if(slide.layer){
  const before=slide.layer.style.transform;
  slide.layer.style.transform=across(slide.dir*main.clientWidth);
  glide(slide.layer,[{transform:before},{transform:slide.layer.style.transform}],180)
 }
 main.style.transform='';
 glide(main,[{transform:across(slide.x)},{transform:'none'}],180,()=>{if(pageSlide===slide)resetSlide()});
}
function prepareSlide(old,next){
 const pages=visiblePages(),i=pages.indexOf(old),j=pages.indexOf(next);
 const x=pageSlide&&pageSlide.tracking&&pageSlide.to===next?pageSlide.x:0;
 resetSlide();
 if(!canMove()||!old||old===next||i<0||j<0||!main.firstElementChild)return null;
 const layer=snapshot(old,true);
 pageSlide={layer,i,j,x,dir:j>i?1:-1};
 return pageSlide;
}
function finishSlide(slide){
 if(!slide)return;
 const {layer,i,j,x,dir}=slide,w=main.clientWidth;
 const ms=x?Math.round(130+95*(1-Math.abs(x)/w)):245;
 main.style.willChange='transform';
 highlightNav(i,j);
 layer.style.transform=across(-dir*w);
 glide(layer,[{transform:across(x)},{transform:layer.style.transform}],ms);
 glide(main,[{transform:across(dir*w+x)},{transform:'none'}],ms,()=>{if(pageSlide===slide)resetSlide()})
}
window.addEventListener('resize',resetSlide);
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetSlide();endMoves()}});

// A gesture belongs to the topmost sheet for its entire lifetime. Do not
// reinterpret a normal scroll that reaches the top partway through the drag.
function bindSheetPull(layer,dismiss){
 let drag=null;
 const free=()=>isShown(layer)&&!failedWrite&&!rescue&&!sorting&&!isShown($('question'))&&
  (layer!==modal||!isShown($('choices')))&&!$('arrivals').classList.contains('arrivalFull');
 function start(e,p,id){
  if(!free()||drag||e.defaultPrevented)return;
  const box=layer.firstElementChild,hit=e.target;
  if(!box||!box.contains(hit)||hit.closest('input,textarea,select,[contenteditable],[data-reorder],.grip,.resize,.wheel,.clockWheels,#shade,.logWrap,.sheetfoot,.choiceFoot'))return;
  const header=hit.closest('.sheethead,.handle,.choiceHeading');
  const scroll=header?null:hit.closest('.tabbody,.choiceBody,#inside');
  if(!header&&(!scroll||scroll.scrollTop>0))return;
  drag={box,scroll,id,tint:layer.querySelector('.layerTint'),x:p.clientX,y:p.clientY,at:e.timeStamp,dy:0}
 }
 function move(e,p){
  if(!drag)return;
  const d=drag,{box,tint}=d;
  if(!free()||layer.firstElementChild!==box||e.defaultPrevented||!e.cancelable){abort();return}
  const dy=p.clientY-d.y,dx=Math.abs(p.clientX-d.x);
  if(!d.active){
   if(dy<-5||dx>8&&dx>=Math.abs(dy)||d.scroll&&d.scroll.scrollTop>0){drag=null;return}
   if(dy<9||dy<dx*1.3)return;
   d.active=true;
   if(d.id!=='touch')layer.setPointerCapture(d.id);
   for(const node of [box,tint]){
    const a=moving.get(node);
    if(a){a.finish();cancelMove(node)}
   }
   d.height=box.offsetHeight;
   d.threshold=Math.max(62,Math.min(108,d.height*.22))
  }
  e.preventDefault();
  d.dy=Math.max(0,dy-6);
  box.style.transform=down(d.dy+'px');
  tint.style.opacity=String(Math.max(.08,1-d.dy/Math.max(180,d.height)))
 }
 function end(e,cancelled){
  const d=drag;drag=null;
  if(!d||!d.active)return;
  if(e&&e.cancelable)e.preventDefault();
  const {box,tint,dy}=d;
  if(!isShown(layer)||box!==layer.firstElementChild)return;
  blockClick=Date.now()+120;
  const fling=dy>48&&e&&dy/Math.max(1,e.timeStamp-d.at)>.75;
  if(!cancelled&&free()&&(dy>=d.threshold||fling)){
   dismiss();
   return
  }
  const from=box.style.transform,shade=tint.style.opacity;
  box.style.transform='';tint.style.opacity='';
  glide(box,[{transform:from},{transform:'none'}],175);
  glide(tint,[{opacity:+shade},{opacity:1}],175)
 }
 const abort=()=>end(null,true);
 layer.addEventListener('touchstart',e=>{
  if(e.touches.length!==1)abort();else start(e,e.touches[0],'touch')
 },{passive:true});
 layer.addEventListener('touchmove',e=>{
  if(!drag||drag.id!=='touch')return;
  if(e.touches.length!==1)abort();else move(e,e.touches[0])
 },{passive:false});
 for(const type of ['touchend','touchcancel']){
  layer.addEventListener(type,e=>{if(drag&&drag.id==='touch')end(e,type!=='touchend')},{passive:false})
 }
 layer.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'&&e.isPrimary&&e.button===0)start(e,e,e.pointerId)
 });
 layer.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId)move(e,e)});
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(type,e=>{
   if(drag&&drag.id===e.pointerId&&(type!=='lostpointercapture'||e.target===layer))end(e,type!=='pointerup')
  })
 }
 for(const event of ['blur','resize'])window.addEventListener(event,abort);
 document.addEventListener('visibilitychange',abort)
}
bindSheetPull(modal,()=>closeSheet());
bindSheetPull($('choices'),()=>closeChoices());

