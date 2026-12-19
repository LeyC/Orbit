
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
function glide(node,frames,duration=210,done=null,curve=easing){
 if(!node)return;
 cancelMove(node);
 if(!canMove()){if(done)done();return}
 const a=node.animate(frames,{easing:curve,duration});
 moving.set(node,a);
 a.onfinish=a.oncancel=()=>{
  if(moving.get(node)!==a)return;
  moving.delete(node);if(done)done()
 };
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
 cancelMove(layer);layer.removeAttribute('data-exit');layer.removeAttribute('aria-hidden');
 layer.hidden=false;
 const box=layer.firstElementChild;
 if(!box)return;
 cancelMove(box);
 if(!canMove())return;
 if(layer.id==='focus'){glide(layer,[{opacity:0},{opacity:1}],185);arrive(box,0,20,225);return}
 const centered=centeredLayer(layer);
 const start=centered?'translate3d(0,14px,0) scale(.965)':down('100%');
 const ms=centered?185:255;
 glide(box,[{transform:start},{transform:'none'}],ms)
}
function closeLayer(layer){
 if(!isShown(layer))return;
 const box=layer.firstElementChild;
 function clear(){
  if(layer.firstElementChild!==box||!layer.hasAttribute('data-exit'))return;
  cancelMove(layer);cancelMove(box);
  layer.hidden=true;layer.innerHTML='';layer.removeAttribute('data-exit');layer.removeAttribute('aria-hidden');
 }
 const centered=centeredLayer(layer);
 if(layer.contains(document.activeElement))document.activeElement.blur();
 layer.setAttribute('data-exit','');layer.setAttribute('aria-hidden','true');
 if(!box||!canMove()){clear();return}
 const from=moving.has(box)?getComputedStyle(box).transform:'none';
 const ms=layer.id==='focus'?170:centered?130:185;
 if(layer.id==='focus'){
  glide(layer,[{opacity:1},{opacity:0}],ms,clear);
  return
 }
 const dest=centered?'translate3d(0,10px,0) scale(.97)':down('100%');
 glide(box,[{transform:from,opacity:1},{transform:dest,opacity:centered?0:1}],ms,clear,'cubic-bezier(.42,0,.85,.56)')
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

