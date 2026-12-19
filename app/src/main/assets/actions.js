
let groupFilter='',heldTask=null,questionYes=null,questionNo=null;
const categoryIcons=['archive','book','leaf','sun','days','star','home','clock','plan','pin','task','timer'];
Object.assign(icons,{
 book:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1ZM12 6v14',
 clone:'M8 8h12v13H8zM16 5V3H4v13h1',forward:'M4 18v-3q0-5 5-5h11m-6-6 6 6-6 6',
 filter:'M4 6h16M7 12h10m-7 6h4',magic:'M6 20l12-12-3-3L3 17zM9 11l3 3M5 3v4M3 5h4m11 9v5m-2.5-2.5h5M20 2v2'
});
function askFirst(title,body,label,onYes,cancel='取消',onNo=null){
 questionYes=onYes;questionNo=onNo;
 const root=$('question');
 root.innerHTML=`<div class="prompt" role="dialog" aria-modal="true"><h2>${esc(title)}</h2><div class="promptBody">${body}</div><div class="row"><button class="secondary" id="no" onclick="decide(false)">${esc(cancel)}</button><button class="primary" id="yes" onclick="decide(true)">${esc(label)}</button></div></div>`;
 openLayer(root);
 if(document.activeElement)document.activeElement.blur();
}
function decide(yes){
 const fn=yes?questionYes:questionNo;
 if(fn&&fn()===false)return;
 dismissPrompt()
}
function dismissPrompt(){
 questionYes=questionNo=null;closeLayer($('question'))
}
$('question').onclick=e=>{if(e.target===$('question'))decide(false)};
function groupBy(k){return pref().groups.find(g=>g.id===k)}
function visibleTasks(d){return onDay(d).filter(x=>!groupFilter||(groupFilter==='none'?!groupBy(x.group):x.group===groupFilter))}
function taskColor(x){let g=groupBy(x.group);return g?g.color:x.color}
function groupStamp(x){
 const g=groupBy(x.group);
 return g?`<small class="groupStamp">${icon(g.icon,13)}${esc(g.name)}</small>`:'';
}
function filterTitle(){const g=groupBy(groupFilter);return g?esc(g.name):groupFilter==='none'?'未分类':'全部分类'}
function groupMenu(){
 showSheet('filters','日历选项',`<div class="groupChoices">${[{id:'',name:'全部分类',icon:'grid',color:0},...pref().groups,{id:'none',name:'未分类',icon:'lines',color:5}].map(g=>`<button class="groupChoice ${groupFilter===g.id?'picked':''}" style="${ink(g.color)}" onclick="chooseGroup('${g.id}')">${icon(g.icon,17)}<span>${esc(g.name)}</span>${groupFilter===g.id?icon('check',15):''}</button>`).join('')}</div>
 ${navLine('palette','管理分类',`categoryManager()`)}
 ${navLine('forward','顺延未完成事项',`rollForm('${selected}')`,short(selected))}
 <p class="tip">用日期两侧的按钮翻页，点中间的日期直接跳转。左右滑动切换底部页面，长按事项或点鼠标右键可复制、移动或顺延。</p>`);
}
function chooseGroup(id){groupFilter=id;closeSheet();draw(true)}
function categoryManager(){
 showSheet('groupManage','日程分类',`<p class="tip">名称、图标和颜色会应用到这个分类下的所有安排。</p>
 ${pref().groups.map(g=>`<div class="line" style="${ink(g.color)}"><span class="catIcon">${icon(g.icon,18)}</span><b>${esc(g.name)}</b>${btn('edit','编辑分类',`editGroup('${g.id}')`,'ib subtle',17)}${btn('trash','删除分类',`removeGroup('${g.id}')`,'ib subtle',17)}</div>`).join('')}`,
 `<button class="primary" onclick="editGroup('')">${icon('plus',17)}添加分类</button>`)
}
function removeGroup(k){
 askFirst('删除分类','<p>该分类下的日程会保留，统一移到未分类。</p>','删除',()=>{
  pref().groups=pref().groups.filter(g=>g.id!==k);
  for(const t of db.tasks)if(t.group===k)t.group='';
  if(groupFilter===k)groupFilter='';
  save();draw();categoryManager()
 })
}
function editGroup(k='',inForm=false){
 const g=groupBy(k)||{name:'',icon:'book',color:pref().groups.length%6};
 askFirst(k?'编辑分类':'新建分类',input('groupName',g.name,'text','maxlength=14 placeholder="例如，阅读计划"')+
 `<h3 class="cap">图标</h3><div class="iconSet">${categoryIcons.map(ic=>`<button data-symbol="${ic}" class="ib ${ic===g.icon?'activeSymbol':'light'}" onclick="pickSymbol(this)">${icon(ic,18)}</button>`).join('')}</div>
 <h3 class="cap">颜色</h3>${colorPicker(g.color).replace(/name="tone"/g,'name="gtone"')}`,'保存',()=>{
  const name=val('groupName');
  if(!name||pref().groups.some(a=>a.id!==k&&a.name===name)){toast('请填写不重复的分类名');return false}
  const entity={id:k||makeId(),icon:document.querySelector('.activeSymbol').dataset.symbol,name,color:+document.querySelector('[name=gtone]:checked').value};
  if(k)Object.assign(g,entity);else pref().groups.push(entity);
  for(let t of db.tasks)if(t.group===entity.id)t.color=entity.color;
  if(!save())return;
  draw();
  if(inForm){$('category').innerHTML=groupOptions(entity.id);groupChanged()}
  else categoryManager();
 });
}
function pickSymbol(el){
 document.querySelectorAll('[data-symbol]').forEach(b=>b.className='ib light');el.className='ib activeSymbol'
}
function groupOptions(k){return options([['','未分类'],...pref().groups.map(g=>[g.id,esc(g.name)])],k)}
function groupChanged(){
 let g=groupBy(val('category'));
 $('taskTones').hidden=!!g;
 $('colorSymbol').innerHTML=g?icon(g.icon,18):icon('palette',17);
 $('colorSymbol').style.cssText=ink(g?g.color:tone());
 if(g)document.querySelector(`[name= "tone"][value="${g.color}"]`).checked=true
}
let parsedTask=null;
function watchInput(){
 const parsed=interpret(val('name'),val('date')||selected,today(),pref().groups);
 const wrap=$('suggest');parsedTask=null;
 const action=modal.querySelector('.sheetfoot .primary');
 if(action)action.textContent='保存';
 if(!parsed){wrap.innerHTML='';return}
 if(parsed.error){wrap.innerHTML=`<p class="tip warn">${esc(parsed.error)}</p>`;return}
 parsedTask=parsed;
 const r=parsed;
 if(action)action.textContent='核对安排';
 const cycle=r.repeat==='weekly'?'每周'+r.days.map(n=>dayNames[n]).join('、'):r.repeat==='interval'?'每隔 '+r.every+' 天':r.repeat?rules.find(v=>v[0]===r.repeat)[1]:'';
 const date=r.date.slice(0,4)===today().slice(0,4)?md(r.date):full(r.date);
 const note=[date+' '+weekdayLabel(r.date),r.start?r.start+'–'+r.finish:'',cycle,r.lead!=null?(r.lead<0?'不提醒':r.lead?'提前 '+r.lead+' 分钟':'开始时提醒'):'',r.group?esc(groupBy(r.group).name):''].filter(Boolean).map(v=>'<span>'+v+'</span>').join('');
 wrap.innerHTML=`<div class="suggestion"><div class="row">${icon('magic',16)}<b>${esc(r.name)}</b></div><p class="parsedFields">${note}</p><div class="row"><button class="link" onclick="ignoreSuggestion()">保留原文</button><button class="mini action" onclick="useSuggestion()">填入安排</button></div></div>`;
}
function ignoreSuggestion(){parsedTask=null;$('suggest').innerHTML='';modal.querySelector('.sheetfoot .primary').textContent='保存'}
function useSuggestion(){
 let r=parsedTask;if(!r)return;
 $('name').value=r.name;$('date').value=r.date;
 if(r.start){
  $('timed').checked=true;shown('times',true);$('start').value=r.start;$('finish').value=r.finish
 }
 if(r.lead!=null){
  const custom=!Array.from($('lead').options).some(o=>o.value===String(r.lead));
  $('lead').value=custom?'other':String(r.lead);shown('customLead',custom);if(custom)$('customMinutes').value=r.lead
 }
 if(r.repeat)$('repeat').value=r.repeat;
 if(r.every)$('every').value=r.every;
 document.querySelectorAll('[name=week]').forEach(el=>el.checked=(r.days||[weekDay(r.date)]).includes(+el.value));
 repeatChange();
 if(r.group){$('category').value=r.group;groupChanged()}
 ignoreSuggestion();showOverlap();
}
function showOverlap(){
 if(modalKind!=='task')return;
 const wrap=$('nearby');if(!wrap)return;
 const d=val('date'),start=val('start'),finish=val('finish');
 const list=$('timed').checked&&validDate(d)&&start&&start<finish?onDay(d).filter(x=>x.id!==wrap.dataset.current&&x.start&&x.start<finish&&x.finish>start):[];
 wrap.innerHTML=list.length?`<p class="tip warn">与 ${esc(list[0].name)}（${list[0].start}–${list[0].finish}）${list.length>1?'等 '+list.length+' 项':''}有时间重叠</p>`:'';
}
function guardSchedule(offers,ignore,commit,operation='仍然保存'){
 const list=conflicts(offers,db.tasks,ignore);
 if(!list.length){commit();return}
 const revision=rev;
 askFirst('时间有重叠',`<p>以下安排与已选时段重叠，可返回调整或保留两项。</p>${list.slice(0,4).map(item=>`<div class="overlap"><b>${esc(item.b.name)}</b><small>${item.when}　${item.b.start}–${item.b.finish}</small><small>与「${esc(item.a.name)}」${item.a.start}–${item.a.finish} 重叠</small></div>`).join('')}${list.length>4?`<small>共 ${list.length} 处重叠</small>`:''}`,operation,()=>{
   if(revision!==rev){toast('数据已更新，请再试一次');return}
   commit()
 },'返回调整')
}
function taskActions(id,date){
 const x=byID(db.tasks,id);if(!x)return;
 const next=add(date,1);
 showSheet('taskActions','安排选项',`<div class="summary"><h3>${esc(x.name)}</h3><small>${md(date)}　${x.start?x.start+'–'+x.finish:'待办'}${x.repeat!=='none'?' · 仅本次':''}</small></div>
 ${!complete(x,date)?navLine('forward','顺延一天',`transfer(['${id}'],'${date}','${next}','move')`,md(next)):''}
 ${navLine('clone','复制到其他日期',`copyOrMove('${id}','${date}','copy')`)}
 ${navLine('plan','移动到其他日期',`copyOrMove('${id}','${date}','move')`)}
 ${navLine('edit','编辑安排',`taskForm('${id}',false,'${date}')`)}
 ${navLine('trash','移到回收站',`confirmRemove('tasks','${id}','${date}')`)}`);
}
function copyOrMove(id,source,mode){
 const copy=mode==='copy';
 showSheet('move',copy?'复制安排':'移动安排',field('目标日期',dateInput('moveTo',add(source,1)))+`<p class="tip">保留时段、分类、备注和提醒。重复安排只处理所选日期的这一次。</p>`,
 `<button class="primary" onclick="transfer(['${id}'],'${source}',val('moveTo'),'${mode}')">${copy?'复制':'移动'}</button>`)
}
function rollForm(s){
 const open=visibleTasks(s).filter(x=>!complete(x,s));
 showSheet('roll','顺延未完成事项',`<div class="row between"><h3>${md(s)} · ${filterTitle()}</h3><button class="link" onclick="toggleRoll()">全选 / 取消</button></div>
 ${open.map(x=>`<label class="rollPick"><input type="checkbox" checked name="pickTask" value="${x.id}"><b>${esc(x.name)}</b><small>${x.start||'待办'}</small></label>`).join('')||'<p class="tip">当日没有待顺延的事项</p>'}
 ${open.length?field('移至',dateInput('rollTo',add(s,1)))+`<p class="tip">只移动勾选的事项，原有时段和提醒保留。重复安排只移动本次，后续照常。</p>`:''}`,
 open.length?`<button class="primary" onclick="transfer(Array.from(document.querySelectorAll('[name=pickTask]:checked'),el=>el.value),'${s}',val('rollTo'),'roll')">确认顺延</button>`:'')
}
function toggleRoll(){const a=[...document.querySelectorAll('[name=pickTask]')],all=a.every(el=>el.checked);a.forEach(el=>el.checked=!all)}
function transfer(ids,source,target,mode,patch={}){
 if(!ids.length)return toast('请先选中至少一项');
 if(!validDate(target)||mode==='roll'&&target<=source||mode==='move'&&target===source)return toast(mode==='roll'?'请选择之后的日期':'请选择不同的有效日期');
 const entries=ids.map(k=>byID(db.tasks,k));
 if(entries.some(x=>!x||!occurs(x,source)))return toast('当前安排已变更，请重新选择');
 const offers=entries.map(x=>({...x,date:target,repeat:'none',until:'',days:[],skip:[],done:[],...patch}));
 let ignore=new Map();
 if(mode!=='copy')entries.forEach(t=>ignore.set(t.id,t.repeat==='none'?'*':source));
 guardSchedule(offers,ignore,()=>{
  entries.forEach((x,i)=>{
   if(mode==='copy')db.tasks.push({...offers[i],id:makeId()});
   else if(x.repeat!=='none')detach(x,source,target,patch);
   else Object.assign(x,{date:target,done:complete(x,source)?[target]:[]},patch)
  });
  if(!save())return;
  closeSheet();selected=target;showDone=offers.some(x=>complete(x,target));
  if(pg!=='plan'){pg='plan';view='day';byTime=false}
  draw(mode!=='drag');
  toast(mode==='drag'?'已调整时段':`${entries.length} 项已${mode==='copy'?'复制':'移'}至 ${md(target)}`);
  if(offers.some(x=>x.lead>=0))ask()
 },mode==='copy'?'仍然复制':mode==='drag'?'保留重叠':'仍然移动')
}


// A horizontal gesture follows the actual visible bottom bar. Vertical scrolling,
// reorder handles, timer holds and horizontal rails keep their own gestures.
let gesture=null,quickTap=null;
function clearGesture(snapBack=true){
 if(gesture){
  clearTimeout(gesture.hold);
  if(gesture.tracking&&snapBack)rebound();
 }
 gesture=null
}
shell.addEventListener('pointerdown',e=>{
 clearGesture();quickTap=null;
 if(!e.isPrimary||e.button!==0||modalKind||focusId||sorting||isShown($('question')))return;
 if(e.target.closest('.grip,.resize,[data-reorder],input,select,textarea,[contenteditable]'))return;
 const rail=e.target.closest('.dateRail,.shortcuts');
 if(rail&&rail.scrollWidth>rail.clientWidth+2)return;
 const el=e.target.closest('.check')?null:e.target.closest('[data-when]');
 const tap=e.pointerType==='touch'?e.target.closest('#nav button,.periodNav button,.calhead button,.calendar .segments button,.daysgrid .cell,main .rows button.line'):null;
 const g=gesture={x:e.clientX,y:e.clientY,at:e.timeStamp,p:e.pointerId,el,from:pg,tap};
 if(el)g.hold=setTimeout(()=>{
  if(gesture!==g||!el.isConnected||modalKind||g.tracking||sorting)return;
  taskActions(el.dataset.id,el.dataset.when);
  blockClick=Date.now()+450;g.opened=true
 },490)
});
main.addEventListener('contextmenu',e=>{
 const el=e.target.closest('[data-when]');if(!el)return;
 e.preventDefault();clearGesture();blockClick=Date.now()+180;
 if(!modalKind)taskActions(el.dataset.id,el.dataset.when)
});
shell.addEventListener('pointermove',e=>{
 const g=gesture;
 if(!g||g.p!==e.pointerId||g.opened)return;
 if(sorting||modalKind||focusId||g.from!==pg||isShown($('question'))){clearGesture();return}
 const dx=e.clientX-g.x,dy=e.clientY-g.y,x=Math.abs(dx),y=Math.abs(dy);
 if(x>7||y>7){clearTimeout(g.hold);g.tap=null}
 if(!g.tracking){
  if(y>10&&y>=x){clearGesture();return}
  if(x<12||x<1.45*y)return;
  g.tracking=true;
  if(shell.hasPointerCapture&&!shell.hasPointerCapture(g.p))try{shell.setPointerCapture(g.p)}catch(_){}
 }
 if(e.cancelable)e.preventDefault();
 const order=visiblePages(),dir=dx<=0?1:-1;
 g.to=order[order.indexOf(pg)+dir];
 trackSlide(g.to,dir,dx)
});
// Once a horizontal drag is ours, stop native kinetic scrolling from swallowing
// the next tap. Native vertical scrolling and nested horizontal rails still run.
shell.addEventListener('touchmove',e=>{
 if(gesture&&gesture.tracking&&e.cancelable)e.preventDefault()
},{passive:false});
shell.addEventListener('pointercancel',()=>{quickTap=null;clearGesture()});
shell.addEventListener('touchend',e=>{
 const b=quickTap;quickTap=null;
 if(!b||!b.isConnected||!e.cancelable||e.touches.length||e.defaultPrevented)return;
 const t=e.changedTouches[0];
 if(!t||!b.contains(document.elementFromPoint(t.clientX,t.clientY)))return;
 // Consume the matching native click exactly once on a stationary control.
 e.preventDefault();blockClick=0;b.click()
},{passive:false});
shell.addEventListener('lostpointercapture',e=>{if(e.target===shell&&gesture&&gesture.p===e.pointerId)clearGesture()});
shell.addEventListener('pointerup',e=>{
 const g=gesture;
 if(!g||g.p!==e.pointerId)return;
 clearGesture(false);
 if(g.opened){blockClick=Date.now()+180;return}
 if(!g.tracking){
  if(g.tap&&pg===g.from&&e.timeStamp-g.at<520&&!modalKind&&!focusId&&!isShown($('question'))&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)quickTap=g.tap;
  return
 }
 e.preventDefault();blockClick=Date.now()+135;
 const dx=e.clientX-g.x,dy=e.clientY-g.y,x=Math.abs(dx);
 const threshold=Math.max(48,Math.min(main.clientWidth*.19,96));
 const flick=x>=38&&x/Math.max(1,e.timeStamp-g.at)>.5;
 const order=visiblePages(),to=order[order.indexOf(pg)+(dx<0?1:-1)];
 if(to&&g.to===to&&pg===g.from&&!sorting&&!modalKind&&!isShown($('question'))&&!focusId&&x>Math.abs(dy)*1.2&&(x>=threshold||flick))go(to);
 else rebound();
});
window.addEventListener('blur',()=>clearGesture());
document.addEventListener('keydown',e=>{
 if(modalKind||focusId||isShown($('question'))||pg!=='plan'||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();shift(e.key==='ArrowRight'?1:-1)
});
let sorting=false;
function enableSort(root,sel,scrollBox,onDrop,hold=false){
 if(!root)return;
 let drag=null;
 const reset=()=>{
  if(!drag)return;
  clearTimeout(drag.delay);cancelAnimationFrame(drag.frame);
  if(drag.ghost)drag.ghost.remove();
  if(drag.active)blockClick=Date.now()+260;
  for(let t of root.querySelectorAll(sel))t.classList.remove('moving','dropHere');
  drag=null;sorting=false;
 };
 function moveAt(){
  if(!drag||!drag.active)return;
  const r=scrollBox.getBoundingClientRect();
  if(!root.isConnected){reset();return}
  if(drag.y<r.top+40)scrollBox.scrollTop-=9;
  if(drag.y>r.bottom-40)scrollBox.scrollTop+=9;
  let nearest=null,diff=Infinity;
  root.querySelectorAll(sel).forEach((node,i)=>{
   const b=node.getBoundingClientRect(),score=Math.hypot(drag.x-b.left-b.width/2,drag.y-b.top-b.height/2);
   if(score<diff){nearest=i;diff=score}
  });
  drag.to=nearest;
  root.querySelectorAll(sel).forEach((node,i)=>node.classList.toggle('dropHere',i===nearest&&i!==drag.from));
  drag.ghost.style.transform=`translate(${Math.max(10,Math.min(window.innerWidth-165,drag.x-65))}px,${drag.y-24}px)`;
  drag.frame=requestAnimationFrame(moveAt)
 }
 function start(){
  if(!drag||!drag.item.isConnected){reset();return}
  sorting=true;drag.active=true;
  drag.item.classList.add('moving');drag.ghost=document.createElement('div');
  drag.ghost.className='floatingSort';
  drag.ghost.textContent=drag.item.dataset.title;
  document.body.appendChild(drag.ghost);moveAt()
 }
 root.addEventListener('pointerdown',e=>{
  const item=e.target.closest(sel),grip=e.target.closest('[data-reorder]');
  if(!item||e.button!==0||!e.isPrimary||(!grip&&(!hold||e.target.closest('button'))))return;
  reset();
  drag={item,from:[...root.querySelectorAll(sel)].indexOf(item),x:e.clientX,y:e.clientY,id:e.pointerId};
  e.target.setPointerCapture(e.pointerId);
  if(grip){e.preventDefault();start()}else drag.delay=setTimeout(start,420)
 });
 root.addEventListener('touchmove',e=>{if(drag&&drag.active&&e.cancelable)e.preventDefault()},{passive:false});
 root.addEventListener('contextmenu',e=>e.preventDefault());
 root.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.active&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>8){reset();return}
  if(drag.active){drag.x=e.clientX;drag.y=e.clientY}
 });
 root.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {from,to,active}=drag,box=scrollBox.getBoundingClientRect();
  reset();
  if(active&&to!=null&&from!==to&&e.clientX>=box.left&&e.clientX<=box.right)onDrop(from,to);
 });
 root.addEventListener('pointercancel',reset)
}
function reposition(a,from,to){const [x]=a.splice(from,1);a.splice(to,0,x)}
