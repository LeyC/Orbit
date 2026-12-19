
let groupFilter='',heldTask=null,questionYes=null,questionNo=null;
const categorySymbols=[
 ['briefcase','工作','Work'],['book','学习','Study'],['flask','实验','Lab'],['people','会议','Meeting'],['laptop','编程','Code'],
 ['home','家务','Home'],['cart','购物','Shopping'],['meal','用餐','Meals'],['wallet','财务','Money'],['medical','就医','Health'],
 ['fitness','运动','Fitness'],['car','通勤','Transit'],['plane','旅行','Travel'],['days','家人','Family'],['gift','庆祝','Party'],
 ['music','音乐','Music'],['camera','摄影','Photo'],['palette','绘画','Art'],['leaf','园艺','Garden'],['star','重点','Priority']
];
const categoryIcons=categorySymbols.map(([key])=>key);
// Keep previously saved symbols valid, including those retired from the grid.
const legacySymbols={archive:'briefcase',sun:'fitness',clock:'people',plan:'people',pin:'star',task:'briefcase',timer:'fitness'};
const storedSymbols=[...categoryIcons,...Object.keys(legacySymbols)];
Object.assign(icons,{
 briefcase:'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM8 7V5q0-2 2-2h4q2 0 2 2v2M3 11q9 5 18 0M12 13v3',
 flask:'M8 3h8M10 3v6L4 18q-1.4 3 2 3h12q3.4 0 2-3l-6-9V3M7 14q2-1 5 0t5 0',
 people:'M12 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM2 20v-1q0-5 6.5-5t6.5 5v1M16 5a3.5 3.5 0 0 1 0 6.7M18 14.5q4 1 4 5',
 laptop:'M4 17V5h16v12M2 17h20l-2 3H4ZM10 9l-2 2 2 2m4-4 2 2-2 2',
 cart:'M2 4h3l3 12h11l2-9H6M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0m9 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
 meal:'M4 3v6q0 3 3.5 3T11 9V3M7.5 3v6m0 3v9M19 21V3q-5 2-5 11h5',
 wallet:'M20 7H5a2 2 0 0 1 0-4h12v4M3 5v13q0 2 2 2h15V7m0 4h-4a2.5 2.5 0 0 0 0 5h4',
 medical:'M6 4h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2V6q0-2 2-2ZM8 12h8m-4-4v8',
 fitness:'M6 5v14m-3-11v8m3-4h12m0-7v14m3-11v8',
 car:'M3 11l2.5-6h13l2.5 6v7H3ZM3 11h18M6 14h1m10 0h1M5 18v2m14-2v2',
 plane:'M10 9V5q0-3 2-3t2 3v4l8 5v2l-8-2v4l2 2v1l-4-1-4 1v-1l2-2v-4l-8 2v-2Z',
 gift:'M3 8h18v4H3ZM5 12v9h14v-9M12 8v13M12 8Q4 9 6 4q4-4 6 4 2-8 6-4 2 5-6 4',
 music:'M9 17V6l11-3v12M9 17a3.2 3 0 1 1-6.4 0 3.2 3 0 1 1 6.4 0m11-2a3.2 3 0 1 1-6.4 0 3.2 3 0 1 1 6.4 0',
 camera:'M4 7h3l2-3h6q1 2 2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
});
Object.assign(icons,{
 book:'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1ZM12 6v14',
 clone:'M8 8h12v13H8zM16 5V3H4v13h1',forward:'M4 18v-3q0-5 5-5h11m-6-6 6 6-6 6',
 filter:'M4 6h16M7 12h10m-7 6h4',magic:'M6 20l12-12-3-3L3 17zM9 11l3 3M5 3v4M3 5h4m11 9v5m-2.5-2.5h5M20 2v2'
});
function askFirst(title,body,label,onYes,cancel=ui('取消',"Cancel"),onNo=null){
 questionYes=onYes;questionNo=onNo;
 const root=$('question');
 root.innerHTML=`<div class="prompt" role="dialog" aria-modal="true"><h2>${esc(title)}</h2><div class="promptBody">${body}</div><div class="row"><button class="secondary" id="no" onclick="decide(false)">${esc(cancel)}</button><button class="primary" id="yes" onclick="decide(true)">${esc(label)}</button></div></div>`;
 openLayer(root);
 if(document.activeElement)document.activeElement.blur();
}
function decide(yes){
 const fn=yes?questionYes:questionNo;
 if(failedWrite||(fn&&fn()===false)||failedWrite)return;
 dismissPrompt()
}
function dismissPrompt(){
 questionYes=questionNo=null;closeLayer($('question'))
}
$('question').onclick=e=>{if(e.target===$('question'))decide(false)};
function groupLabel(g){
 const pair={work:['工作','Work'],learn:['学习','Study'],life:['生活','Personal'],sport:['运动','Exercise']}[g.id];
 if(!Array.isArray(pair)||g.customName)return g.name;
 return [...pair,...catalog[pair[1]]].includes(g.name)?ui(...pair):g.name
}
function groupBy(k){return pref().groups.find(g=>g.id===k)}
function inCurrentGroup(x){return !groupFilter||(groupFilter==='none'?!groupBy(x.group):x.group===groupFilter)}
function visibleTasks(d){return onDay(d).filter(inCurrentGroup)}
function taskColor(x){let g=groupBy(x.group);return g?g.color:x.color}
function groupStamp(x){
 const g=groupBy(x.group);
 return g?`<small class="groupStamp">${icon(g.icon,13)}${esc(groupLabel(g))}</small>`:'';
}
function filterTitle(){const g=groupBy(groupFilter);return g?esc(groupLabel(g)):groupFilter==='none'?ui('未分类',"Uncategorized"):ui('全部分类',"All categories")}
function groupMenu(){
 showSheet('filters',ui('日历选项',"Calendar options"),`<div class="groupChoices">${[{id:'',name:ui('全部分类',"All categories"),icon:'grid',color:0},...pref().groups,{id:'none',name:ui('未分类',"Uncategorized"),icon:'lines',color:5}].map(g=>`<button class="groupChoice ${groupFilter===g.id?'picked':''}" style="${ink(g.color)}" onclick="chooseGroup('${g.id}')">${icon(g.icon,17)}<span>${esc(groupLabel(g))}</span>${groupFilter===g.id?icon('check',15):''}</button>`).join('')}</div>
 ${navLine('palette',ui('管理分类',"Edit categories"),`categoryManager()`)}
 ${navLine('forward',ui('顺延未完成事项',"Reschedule unfinished tasks"),`rollForm('${selected}')`,short(selected))}
 <p class="tip">${ui("用日期两侧的按钮翻页，点中间的日期直接跳转。左右滑动切换底部页面，长按事项或点鼠标右键可复制、移动或顺延。","Use the arrows to move through dates. Tap the date to jump. Swipe to switch tabs. Hold or right-click a task to copy or move it.")}</p>`);
}
function chooseGroup(id){groupFilter=id;closeSheet();draw(true)}
function categoryManager(){
 showSheet('groupManage',ui('日程分类',"Categories"),`<p class="tip">${ui("名称、图标和颜色会应用到这个分类下的所有安排。","Changes apply to all events in this category.")}</p>
 ${pref().groups.map(g=>`<div class="line" style="${ink(g.color)}"><span class="catIcon">${icon(g.icon,18)}</span><b>${esc(groupLabel(g))}</b>${btn('edit',ui('编辑分类',"Edit category"),`editGroup('${g.id}')`,'ib subtle',17)}${btn('trash',ui('删除分类',"Delete category"),`removeGroup('${g.id}')`,'ib subtle',17)}</div>`).join('')}`,
 `<button class="primary" onclick="editGroup('')">${icon('plus',17)}${ui("添加分类","Add category")}</button>`)
}
function removeGroup(k){
 askFirst(ui('删除分类',"Delete category"),ui('<p>该分类下的日程会保留，统一移到未分类。</p>',"<p>Events will be kept and moved to Uncategorized.</p>"),ui('删除',"Delete"),()=>{
  pref().groups=pref().groups.filter(g=>g.id!==k);
  for(const t of db.tasks)if(t.group===k)t.group='';
  if(groupFilter===k)groupFilter='';
  if(!save())return;draw();categoryManager()
 })
}
function editGroup(k='',inForm=false){
 const g=groupBy(k)||{name:'',icon:'book',color:pref().groups.length%swatches.length};
 askFirst(k?ui('编辑分类',"Edit category"):ui('新建分类',"New category"),input('groupName',groupLabel(g),'text',ui('maxlength=14 placeholder="例如，阅读计划"',"maxlength=14 placeholder=\"e.g. Reading\""))+
 `<h3 class="cap">${ui("图标","Icon")}</h3><div class="iconSet">${categorySymbols.map(([ic,zh,en])=>{
   const selected=ic===(legacySymbols[g.icon]||g.icon);
   return `<button data-symbol="${ic}" aria-pressed="${selected}" class="${selected?'activeSymbol':'light'}" onclick="pickSymbol(this)">${icon(ic,20)}<span>${ui(zh,en)}</span></button>`
 }).join('')}</div>
 <h3 class="cap">${ui("颜色","Color")}</h3>${colorPicker(g.color,true).replace(/name="tone"/g,'name="gtone"')}`,ui('保存',"Save"),()=>{
  const name=val('groupName');
  if(!name||pref().groups.some(a=>a.id!==k&&groupLabel(a)===name)){toast(ui('请填写不重复的分类名',"Enter a unique category name"));return false}
  const entity={id:k||makeId(),icon:document.querySelector('.activeSymbol').dataset.symbol,name,color:+document.querySelector('[name=gtone]:checked').value};
  if(k){if(name!==groupLabel(g))entity.customName=true;Object.assign(groupBy(k),entity)}else pref().groups.push(entity);
  for(let t of db.tasks)if(t.group===entity.id)t.color=entity.color;
  for(let r of db.trash)if(r.list==='tasks'&&r.x.group===entity.id)r.x.color=entity.color;
  if(!save())return;
  draw();
  if(inForm){$('category').innerHTML=groupOptions(entity.id);groupChanged()}
  else categoryManager();
 });
}
function pickSymbol(el){
 for(const b of $('question').querySelectorAll('[data-symbol]')){
  b.className=b===el?'activeSymbol':'light';b.setAttribute('aria-pressed',String(b===el))
 }
}
function groupOptions(k){return options([['',ui('未分类',"Uncategorized")],...pref().groups.map(g=>[g.id,esc(groupLabel(g))])],k)}
function groupChanged(){
 let g=groupBy(val('category'));
 $('taskTones').hidden=!!g;
 $('colorSymbol').innerHTML=g?icon(g.icon,18):icon('palette',17);
 $('colorSymbol').style.cssText=ink(g?g.color:tone());
 if(g)document.querySelector(`[name= "tone"][value="${g.color}"]`).checked=true
}
let parsedTask=null;
function watchInput(){
 const parsed=interpret(val('name'),val('date')||selected,today(),pref().groups.map(g=>({...g,name:groupLabel(g)})));
 const wrap=$('suggest');parsedTask=null;
 const action=modal.querySelector('.sheetfoot .primary');
 if(action)action.textContent=ui('保存',"Save");
 if(!parsed){wrap.innerHTML='';return}
 if(parsed.error){wrap.innerHTML=`<p class="tip warn">${esc(parsed.error)}</p>`;return}
 parsedTask=parsed;
 const r=parsed;
 if(action)action.textContent=ui('核对安排',"Review");
 const cycle=r.repeat==='weekly'?ui('每周',"Weekly ")+r.days.map(n=>weekdays()[n]).join(english?', ':'、'):r.repeat==='interval'?ui('每隔 ',"Every ")+r.every+ui(' 天'," days"):r.repeat?rules.find(v=>v[0]===r.repeat)[1]:'';
 const date=r.date.slice(0,4)===today().slice(0,4)?md(r.date):full(r.date);
 const note=[date+' '+weekdayLabel(r.date),r.start?r.start+'–'+r.finish:'',cycle,r.lead!=null?(r.lead<0?ui('不提醒',"No reminder"):r.lead?ui('提前 ',"Notify  ")+r.lead+ui(' 分钟'," min"):ui('开始时提醒',"At start")):'',r.group?esc(groupLabel(groupBy(r.group))):''].filter(Boolean).map(v=>'<span>'+v+'</span>').join('');
 wrap.innerHTML=`<div class="suggestion"><div class="row">${icon('magic',16)}<b>${esc(r.name)}</b></div><p class="parsedFields">${note}</p><div class="row"><button class="link" onclick="ignoreSuggestion()">${ui("保留原文","Keep text")}</button><button class="mini action" onclick="useSuggestion()">${ui("填入安排","Fill in")}</button></div></div>`;
}
function ignoreSuggestion(){parsedTask=null;$('suggest').innerHTML='';modal.querySelector('.sheetfoot .primary').textContent=ui('保存',"Save")}
function useSuggestion(){
 let r=parsedTask;if(!r)return;
 $('name').value=r.name;setDateField('date',r.date);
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
 wrap.innerHTML=list.length?`<p class="tip warn">${ui("与","Overlaps ")} ${esc(list[0].name)}（${list[0].start}–${list[0].finish}）${list.length>1?ui('等 ',"and  ")+list.length+ui(' 项'," items"):''}${ui("有时间重叠"," overlap")}</p>`:'';
}
function guardSchedule(offers,ignore,commit,operation=ui('仍然保存',"Save anyway")){
 const list=conflicts(offers,db.tasks,ignore);
 if(!list.length){commit();return}
 const revision=rev;
 askFirst(ui('时间有重叠',"Time conflict"),`<p>${ui("以下安排与已选时段重叠，可返回调整或保留两项。","The following events overlap. Adjust the time or keep both.")}</p>${list.slice(0,4).map(item=>`<div class="overlap"><b>${esc(item.b.name)}</b><small>${item.when}　${item.b.start}–${item.b.finish}</small><small>${ui("与","Overlaps ")}「${esc(item.a.name)}」${item.a.start}–${item.a.finish} ${ui("重叠","overlap")}</small></div>`).join('')}${list.length>4?`<small>${ui("共","Total")} ${list.length} ${ui("处重叠","conflicts")}</small>`:''}`,operation,()=>{
   if(revision!==rev){toast(ui('数据已更新，请再试一次',"Data changed. Try again."));return}
   commit()
 },ui('返回调整',"Adjust time"))
}
function taskActions(id,date){
 const x=byID(db.tasks,id);if(!x)return;
 const next=add(date,1);
 showSheet('taskActions',ui('安排选项',"Task options"),`<div class="summary"><h3>${esc(x.name)}</h3><small>${md(date)}　${x.start?x.start+'–'+x.finish:ui('待办',"Task")}${x.repeat!=='none'?ui(' · 仅本次'," · This date only"):''}</small></div>
 ${!complete(x,date)?navLine('forward',ui('顺延一天',"Move to tomorrow"),`transfer(['${id}'],'${date}','${next}','move')`,md(next)):''}
 ${navLine('clone',ui('复制到其他日期',"Copy to another day"),`copyOrMove('${id}','${date}','copy')`)}
 ${navLine('plan',ui('移动到其他日期',"Move to another day"),`copyOrMove('${id}','${date}','move')`)}
 ${navLine('edit',ui('编辑安排',"Edit event"),`taskForm('${id}',false,'${date}')`)}
 ${navLine('trash',ui('移到回收站',"Move to trash"),`confirmRemove('tasks','${id}','${date}')`)}`);
}
function copyOrMove(id,source,mode){
 const copy=mode==='copy';
 showSheet('move',copy?ui('复制安排',"Copy event"):ui('移动安排',"Move event"),field(ui('目标日期',"New date"),dateInput('moveTo',add(source,1),copy?'':source))+`<p class="tip">${ui("保留时段、分类、备注和提醒。重复安排只处理所选日期的这一次。","Times, notes, categories and alerts are kept. Only this occurrence changes.")}</p>`,
 `<button class="primary" onclick="transfer(['${id}'],'${source}',val('moveTo'),'${mode}')">${copy?ui('复制',"Copy"):ui('移动',"Move")}</button>`)
}
function rollForm(s){
 const open=visibleTasks(s).filter(x=>!complete(x,s));
 showSheet('roll',ui('顺延未完成事项',"Reschedule unfinished tasks"),`<div class="row between"><h3>${md(s)} · ${filterTitle()}</h3><button class="link" onclick="toggleRoll()">${ui("全选 / 取消","Select all / none")}</button></div>
 ${open.map(x=>`<label class="rollPick"><input type="checkbox" checked name="pickTask" value="${x.id}"><b>${esc(x.name)}</b><small>${x.start||ui('待办',"Task")}</small></label>`).join('')||ui('<p class="tip">当日没有待顺延的事项</p>',"<p class=\"tip\">No tasks left to move</p>")}
 ${open.length?field(ui('移至',"Move to"),dateInput('rollTo',add(s,1),s))+`<p class="tip">${ui("只移动勾选的事项，原有时段和提醒保留。重复安排只移动本次，后续照常。","Only selected tasks move. Times, reminders and future occurrences stay the same.")}</p>`:''}`,
 open.length?`<button class="primary" onclick="transfer(Array.from(document.querySelectorAll('[name=pickTask]:checked'),el=>el.value),'${s}',val('rollTo'),'roll')">${ui("确认顺延","Move tasks")}</button>`:'')
}
function toggleRoll(){const a=[...document.querySelectorAll('[name=pickTask]')],all=a.every(el=>el.checked);a.forEach(el=>el.checked=!all)}
function transfer(ids,source,target,mode,patch={}){
 if(!ids.length)return toast(ui('请先选中至少一项',"Choose at least one item"));
 if(!validDate(target)||mode==='roll'&&target<=source||mode==='move'&&target===source)return toast(mode==='roll'?ui('请选择之后的日期',"Choose a later day"):ui('请选择不同的有效日期',"Choose another valid date"));
 const entries=ids.map(k=>byID(db.tasks,k));
 if(entries.some(x=>!x||!occurs(x,source)))return toast(ui('当前安排已变更，请重新选择',"This event changed. Please select it again."));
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
  toast(english&&mode!=='drag'?msg('',mode==='copy'?'Copied {0} to {1}':'Moved {0} to {1}',entries.length,md(target)):mode==='drag'?ui('已调整时段',"Time updated"):`${entries.length} ${ui("项已","items ")}${mode==='copy'?ui('复制',"Copy"):ui('移',"moved")}${ui("至"," to ")} ${md(target)}`);
  if(offers.some(x=>x.lead>=0))ask()
 },mode==='copy'?ui('仍然复制',"Copy anyway"):mode==='drag'?ui('保留重叠',"Keep overlap"):ui('仍然移动',"Move anyway"))
}


// A horizontal gesture follows the actual visible bottom bar. Vertical scrolling,
// reorder handles, timer holds and horizontal rails keep their own gestures.
// Horizontal strips own their gesture, including a drag beyond the first
// or last card. Leave vertical motion to main and pull-to-refresh.
function horizontalStrip(el){
 const row=el.closest('.shortcuts,.dateRail');
 return row&&row.scrollWidth>row.clientWidth+2?row:null
}
let stripTouch=null,stripMouse=null;
main.addEventListener('touchstart',e=>{
 const row=horizontalStrip(e.target);
 stripTouch=row&&e.touches.length===1?{row,x:e.touches[0].clientX,y:e.touches[0].clientY}:null
},{passive:true});
for(const event of ['touchend','touchcancel'])main.addEventListener(event,()=>{stripTouch=null},{passive:true});
main.addEventListener('touchmove',e=>{
 if(!stripTouch||e.touches.length!==1)return;
 const {row,x,y}=stripTouch,dx=e.touches[0].clientX-x,dy=e.touches[0].clientY-y;
 if(Math.abs(dx)<=Math.abs(dy))return;
 const edge=dx>0?row.scrollLeft<=1:row.scrollLeft+row.clientWidth>=row.scrollWidth-1;
 if(edge&&e.cancelable)e.preventDefault()
},{passive:false});
main.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'||e.button!==0)return;
 const row=horizontalStrip(e.target);
 stripMouse=row?{row,id:e.pointerId,x:e.clientX,y:e.clientY,initial:row.scrollLeft,held:false}:null
});
main.addEventListener('pointermove',e=>{
 if(!stripMouse||stripMouse.id!==e.pointerId)return;
 const {row,x,y,initial}=stripMouse,dx=e.clientX-x;
 if(!stripMouse.held){
  if(Math.abs(e.clientY-y)>Math.abs(dx)&&Math.abs(e.clientY-y)>7){stripMouse=null;return}
  if(Math.abs(dx)<8)return;
  stripMouse.held=true;row.setPointerCapture(e.pointerId)
 }
 row.scrollLeft=initial-dx
});
for(const type of ['pointercancel','pointerup']){
 document.addEventListener(type,e=>{
  if(!stripMouse||stripMouse.id!==e.pointerId)return;
  if(stripMouse.held)blockClick=Date.now()+100;
  stripMouse=null
 })
}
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
 if(rescue||failedWrite||!e.isPrimary||e.button!==0||modalKind||focusId||sorting||isShown($('question')))return;
 if(e.target.closest('.grip,.resize,[data-reorder],input,select,textarea,[contenteditable]'))return;
 if(horizontalStrip(e.target))return;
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
  cancelCardTap();sorting=true;drag.active=true;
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
