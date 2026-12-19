
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 plan:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M8 15h2m4 0h2',
 timer:'M9 2h6m-3 0v3m6 2 2-2M12 9v5l3 1M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 days:'M12 21 4.1 13.3C-1 8.2 5.4 1 10.5 5.1L12 6.6l1.5-1.5c5.1-4.1 11.5 3.1 6.4 8.2Z',
 settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2.6 2.6 0 1 1-5.2 0A2.6 2.6 0 1 1 11 7Zm7 10a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 1 1 5.2 0Z',
 plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5L20 6',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',
 reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',pause:'M8 6v12m8-12v12',play:'M7 4.5 19 12 7 19.5Z',
 bell:'M5 10a7 7 0 1 1 14 0c0 6 2 6 2 7H3c0-1 2-1 2-7m5 10q2 2 4 0',
 repeat:'M3 11V9a3 3 0 0 1 3-3h14l-3-3m3 3-3 3m4 4v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3',
 task:'M4 6l2 2 4-4m3 3h7M4 16l2 2 4-4m3 3h7',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
 edit:'M4 20l1-5L16 4a3 3 0 0 1 4 4L9 19Zm10-14 4 4',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 widget:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM17 14v6m-3-3h6',
 drag:'M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1',
 more:'M5 12h.2M12 12h.2M19 12h.2',palette:'M12 3a9 9 0 1 0 0 18c3 0-1-6 4-6h1c7 0 5-12-5-12ZM7 11h.2M10 7h.2M15 8h.2',
 expand:'M4 10V4h6m4 16h6v-6M4 4l6 6m10 10-6-6',photo:'M3 5h18v14H3ZM3 16l5-5 4 4 3-3 6 5M15 9h.2',
 sort:'M6 4v16m-3-3 3 3 3-3M12 5h9m-9 7h7m-7 7h5'
};
function icon(n,size=20){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${n==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${n==='more'||n==='drag'?3.1:n==='pause'?3:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`;
}
const btn=(i,label,action,cls='ib',size=20)=>`<button type="button" class="${cls}" aria-label="${label}" title="${label}" onclick="${action}">${icon(i,size)}</button>`;
const names={plan:'日历',timer:'倒计时',days:'计日',settings:'设置'};
const themes=[
 ['松林','#f5f6f1','#ffffff','#1d5947','#ddefb4','#1b332c','#687b72','#e5eae3','#e8efe8'],
 ['杏茶','#faf5ef','#fffefd','#9b4927','#fbd9a9','#442d22','#877063','#eee3d7','#f4e6db'],
 ['蓝调','#f1f5fb','#ffffff','#355da6','#d1e3ff','#182e4c','#62748c','#dee6f1','#e4ecfb'],
 ['暮色','#161e21','#222e32','#97d9bc','#385950','#edf6f3','#a4b8b5','#354347','#2d4142']
];
const swatches=[
 ['#deefe5','#235e47','#47906f'],['#ffebd9','#924a20','#df8748'],['#e5e9ff','#40478c','#7e84cb'],['#fce4e8','#923b55','#d5718d'],['#dcf0f9','#23597b','#5b9fc2'],['#f5efcd','#725817','#cba13d']
];
const ink=n=>{const [bg,fg,dot]=swatches[n%6];return `--tint:${dark?fg+'88':bg};--ink:${dark?bg:fg};--dot:${dot}`};
const N=window.Rixu;
let db,rev,pg,selected=today(),view,dark,compact,modalKind='',widgetKind='plan',lastDayShown=today(),ticker=0,expanded=false,collapsed=false,sortDays=false;
const main=$('main'),modal=$('modal');
const pref=()=>db.prefs;
function read(){
 rev=N?N.revision():0;
 let raw=N?N.load():localStorage.getItem('rixu-preview');
 db=raw?JSON.parse(raw):initial();
 if(!raw){if(!N&&window.example)window.example(db);if(N){if(N.save(JSON.stringify(db),rev))rev++;else toast('本地初始化失败，请检查可用空间')}else save()}
}
function save(){
 if(N){
  if(!N.save(JSON.stringify(db),rev)){
   read();closeSheet();draw();toast('数据已更新，请重新操作');return false;
  }
  rev++;
 }else localStorage.setItem('rixu-preview',JSON.stringify(db));
 return true;
}
function active(){return pref().order.filter(k=>!pref().hidden.includes(k))}
let toastTimer;
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2900)}
function showSheet(kind,title,body,footer=''){
 modalKind=kind;modal.hidden=false;
 modal.innerHTML=`<section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="handle"></div><div class="sheethead"><h2>${title}</h2>${btn('close','关闭','closeSheet()','ib light')}</div><div id="inside">${body}</div>${footer?`<div class="sheetfoot">${footer}</div>`:''}</section>`;
}
function closeSheet(){modal.hidden=true;modal.innerHTML='';modalKind=''}
modal.onclick=e=>{if(e.target===modal)closeSheet()};
function goBack(){if(modalKind){closeSheet();return true}if(sortDays){sortDays=false;draw();return true}if(pg!==(active()[0]||'settings')){go(active()[0]||'settings');return true}return false}
document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack()});
function go(p){closeSheet();if(p==='plan'&&pg===p){selected=today();expanded=false}pg=p;sortDays=false;draw(true)}
function applyTheme(){
 const custom=pref().pages[pg]||{},index=custom.theme==null?pref().theme:custom.theme;
 const theme=themes[index];dark=index===3;
 compact=custom.compact;
 const root=document.documentElement;
 ['bg','paper','primary','lime','text','muted','line','soft'].forEach((name,i)=>root.style.setProperty('--'+name,theme[i+1]));
 root.classList.toggle('dark',dark);root.classList.toggle('compact',!!compact);
 root.style.setProperty('--scale',(custom.scale||100)/100);
 root.style.setProperty('--radius',(custom.radius==null?22:custom.radius)+'px');
 if(N)N.theme(theme[1],dark);
}
function draw(top=false){
 let y=top?0:main.scrollTop;
 applyTheme();
 $('nav').innerHTML=[...active(),'settings'].map(p=>`<button class="${pg===p?'current':''}" onclick="go('${p}')"><span>${icon(p,22)}</span>${names[p]}</button>`).join('');
 main.innerHTML=`<div class="wrap">${({plan:planner,timer:timers,days:dates,settings:settings})[pg]()}</div>`;
 main.scrollTop=y;tick();bindDrag();
}
function resumeApp(page='',day='',id=''){
 let changed=N&&rev!==N.revision();
 if(changed)read();
 if(page&&active().includes(page)){
  if(page==='plan'){selected=day||today();view='day';expanded=false;collapsed=false}
  go(page);
  if(id){const target=document.querySelector(`[data-id="${id}"]`);if(target)target.scrollIntoView({block:'center'})}
 }else if(changed||pg==='settings'||pg==='timer'||pg==='plan')draw();
 if($('permissions'))$('permissions').innerHTML=permissionRows();
}
function move(array,i,step){if(i+step>=0&&i+step<array.length)[array[i],array[i+step]]=[array[i+step],array[i]]}
const md=s=>`${local(s).getMonth()+1} 月 ${local(s).getDate()} 日`;
const short=s=>`${+s.slice(5,7)}.${+s.slice(8)}`;
const full=s=>s.slice(0,4)+' 年 '+md(s);
const labelDay=s=>s===today()?'今天':s===add(today(),1)?'明天':s===add(today(),-1)?'昨天':md(s);
const byID=(arr,id)=>arr.find(x=>x.id===id);
const plus=action=>btn('plus','新建',action,'ib solid',25);
function pageHead(title,sub,actions=''){return `<header><div><h1>${title}</h1><p>${sub}</p></div><div class="row">${actions}</div></header>`}
function art(){
 return `<svg aria-hidden="true" viewBox="0 0 190 110" class="land"><circle cx="119" cy="37" r="21" fill="#ffc379"/><path fill="#c8dd9d" d="M0 110Q46 27 116 61T200 44V110Z"/><path fill="#6da486" d="M25 111Q59 83 105 81T200 37V112Z"/><path d="M40 111Q78 54 200 88V114Z" fill="#23604f"/><path d="M135 114Q68 93 112 81T97 56Q138 65 122 76T164 111" fill="#f2edca"/><g fill="#184f42"><path d="M151 74v-8q-23 1 0-48 22 46 3 47v9ZM67 85v-7Q50 77 67 44q17 31 2 34v7Z"/><path d="M41 37q6-2 10 4 0-7 6-9M76 23q4-2 6 3 2-6 6-6" fill="none" stroke="#31584d" stroke-width="2" stroke-linecap="round"/></g></svg>`;
}
const onDay=s=>itemsOn(db.tasks,s);
const dots=arr=>`<span class="dots">${arr.slice(0,3).map(x=>`<i style="background:${swatches[x.color][2]}"></i>`).join('')}</span>`;
function select(s){selected=s;expanded=false;draw(true)}
function shift(n){select(view==='month'?monthShift(selected,n):add(selected,n*(view==='week'?7:1)))}
function setView(k){view=k;collapsed=k==='week';pref().view=k;save();draw(true)}
function jump(){
 showSheet('jump','前往日期',`<input id="target" type="date" value="${selected}" min="1900-01-01" max="9999-12-31">`,`<button class="primary" onclick="if(validDate($('target').value)){select($('target').value);closeSheet()}else toast('请选择有效日期')">确定</button>`);
}
function calCell(s,month){
 let a=onDay(s);
 return `<button class="cell ${s===selected?'sel':''} ${s===today()?'today':''} ${month&&s.slice(0,7)!==selected.slice(0,7)?'outside':''}" aria-label="${s}" onclick="select('${s}')" ${month?`data-day="${s}"`:''}>${month?'':`<small>${dayNames[weekDay(s)]}</small>`}<b>${+s.slice(8)}</b>${dots(a)}</button>`;
}
function cal(){
 let first=selected.slice(0,8)+'01',start=monday(view==='month'?first:selected);
 let len=Math.ceil((weekDay(first)+lastDay(local(first).getFullYear(),local(first).getMonth()))/7)*7;
 return `<div class="calendar ${view}" id="calendar">
 <div class="calhead"><button class="datejump" onclick="jump()"><b>${+selected.slice(5,7)}月</b><span>${selected.slice(0,4)}</span>${icon('down',15)}</button><div class="row tight"><button class="todayBtn" onclick="select(today())">今天</button><div class="segments">${[['day','日'],['week','周'],['month','月']].map(([v,t])=>`<button class="${v===view?'chosen':''}" onclick="setView('${v}')">${t}</button>`).join('')}</div></div></div>
 <div class="daysgrid">${view==='month'?[...dayNames].map(t=>`<small>${t}</small>`).join(''):''}${range(view==='month'?len:7).map(i=>calCell(add(start,i),view==='month')).join('')}</div></div>`;
}
function doneButton(x,s){
 const checked=complete(x,s);return `<button aria-label="${checked?'标为未完成':'完成'} ${esc(x.name)}" class="check ${checked?'checked':''}" onclick="event.stopPropagation();toggle('${x.id}','${s}')"><span>${checked?icon('check',14):''}</span></button>`;
}
function toggle(id,s){
 let item=byID(db.tasks,id);if(!item)return;
 item.done=complete(item,s)?item.done.filter(d=>d!==s):[...(item.done||[]),s];save();draw();
}
function meta(x){return `${x.repeat!=='none'?icon('repeat',14):''}${x.lead>=0?icon('bell',14):''}`}
function taskRow(x){
 return `<div data-id="${x.id}" style="${ink(x.color)}" class="task ${complete(x,selected)?'done':''}">
 ${doneButton(x,selected)}<button class="taskname" onclick="taskForm('${x.id}')">${esc(x.name)}${x.start?`<small>${x.start} – ${x.finish}</small>`:''}</button>
 ${meta(x)}${!x.start?btn('clock','安排时间',`taskForm('${x.id}',true)`,'ib subtle',17):''}
 <span class="grip" title="拖动安排时间" aria-label="拖动安排时间" data-drag="${x.id}">${icon('drag',18)}</span></div>`;
}
function checklist(arr){
 const n=arr.filter(x=>complete(x,selected)).length;
 return `<section class="card list"><div class="row between"><button class="row" onclick="collapsed=!collapsed;draw()"><h3>待办清单</h3><span class="count">${n} / ${arr.length}</span>${icon(collapsed?'down':'up',15)}</button>${btn('plus','添加待办','taskForm()','ib light')}</div>
 ${collapsed?'':arr.length?`<div class="meter"><i style="width:${100*n/arr.length}%"></i></div>${arr.map(taskRow).join('')}`:`<button class="emptyline" onclick="taskForm()"><span class="blankcircle"></span>记下要做的事</button>`}</section>`;
}
function timeline(){
 let weekly=view==='week',ds=weekly?range(7).map(i=>add(monday(selected),i)):[selected];
 let sets=ds.map(d=>onDay(d).filter(x=>x.start)),flat=[].concat(...sets);
 let begin=expanded?0:Math.min(7,...flat.map(x=>Math.floor(minutes(x.start)/60)));
 let end=expanded?24:Math.max(22,...flat.map(x=>Math.ceil(minutes(x.finish)/60)));
 let unit=weekly?(compact?46:58):(compact?54:72);
 let now=new Date(),time=now.getHours()*60+now.getMinutes();
 let cols=ds.map((s,i)=>{
   const events=packing(sets[i]);
   return `<div class="column ${s===today()?'nowCol':''}" data-col="${s}" onclick="slot(event,'${s}')">
    ${events.map(({x,col,cols,start,end})=>{
     let shortBox=end-start<(weekly?60:45), done=complete(x,s);
     return `<div class="event ${shortBox?'short':''} ${done?'done':''}" data-id="${x.id}" style="${ink(x.color)};top:${(start/60-begin)*unit}px;height:${(end-start)*unit/60-2}px;left:calc(${col*100/cols}% + 2px);width:calc(${100/cols}% - 4px)" onclick="event.stopPropagation();taskForm('${x.id}',false,'${s}')">
     ${!weekly?doneButton(x,s):''}<div class="eventText"><strong>${esc(x.name)}</strong>${!shortBox?`<small>${x.start}${weekly?'':' – '+x.finish}</small>`:''}</div>
     ${!weekly?`<div class="meta">${meta(x)}</div>`:''}<span class="resize" data-resize="${x.id}" data-date="${s}"></span></div>`;
    }).join('')}
    ${s===today()?`<div id="nowLine" class="nowline" style="top:${(time/60-begin)*unit}px"></div>`:''}</div>`;
 }).join('');
 return `<div class="timeline ${weekly?'weekly':''}" id="timeline" data-begin="${begin}" data-unit="${unit}" style="--unit:${unit}px">
 ${weekly?`<div class="weeklabels"><span></span>${ds.map(s=>`<button onclick="select('${s}')">${+s.slice(8)}</button>`).join('')}</div>`:''}
 <div class="hours" style="height:${(end-begin)*unit}px"><div class="ticks">${range(end-begin+1).map(i=>`<span style="top:${i*unit}px">${pad(i+begin)}:00</span>`).join('')}</div>${cols}</div></div>`;
}
function planner(){
 let arr=onDay(selected), timed=arr.filter(x=>x.start);
 let summary=arr.length?`${timed.length} 项日程，${arr.filter(x=>!complete(x,selected)).length} 项待完成`:'给今天留点空白';
 let empty=!arr.length&&view==='day';
 return `${cal()}<div class="sectionTitle"><div class="row"><h2>${labelDay(selected)}<span>周${dayNames[weekDay(selected)]}</span></h2></div><div class="row tight">${btn('left','上一'+({day:'天',week:'周',month:'月'})[view],'shift(-1)','ib',17)}${btn('right','下一'+({day:'天',week:'周',month:'月'})[view],'shift(1)','ib',17)}</div></div>
 <div class="board"><div class="side">
 ${empty?`<section class="welcome"><h2>${selected===today()?summary:'这一天还没有安排'}</h2><p>${full(selected)}</p>${art()}</section>`:''}
 ${checklist(view==='month'?arr.filter(x=>!x.start):arr)}
 ${view==='week'?`<p class="tip">选择周几查看当天待办，拖动右侧把手安排时间。</p>`:''}</div>
 <div class="schedule"><div class="sectionTitle"><button class="row" ${view==='month'?'disabled':''} onclick="expanded=!expanded;draw()"><h3>${view==='week'?'本周日程':view==='month'?'当日日程':'时间表'}</h3>${view==='month'?'':`<small>${expanded?'收起':'全天'}</small>`}</button>
 <button class="mini action" onclick="taskForm('',true)">${icon('plus',17)}新建日程</button></div>
 ${view==='month'?`<div class="card list">${timed.map(taskRow).join('')||`<button class="emptyline" onclick="taskForm('',true)">这一天暂无定时安排</button>`}</div>`:timeline()}</div></div>`;
}
function atMinute(y,el){let box=el.getBoundingClientRect();return Math.round(((y-box.top)/Number($('timeline').dataset.unit)*60+Number($('timeline').dataset.begin)*60)/15)*15}
function slot(e,s){
 if(Date.now()<blockClick)return;
 const start=Math.max(0,Math.min(1425,atMinute(e.clientY,e.currentTarget)));
 taskForm('',true,s,start);
}


let blockClick=0;
function bindDrag(){
 let c=$('calendar');
 if(!c)return;
 let sx,sy;
 c.ontouchstart=e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY};
 c.ontouchend=e=>{
  let t=e.changedTouches[0],dx=t.clientX-sx;
  if(Math.abs(dx)>55&&Math.abs(t.clientY-sy)<38){if(view==='day')select(add(selected,dx>0?-7:7));else shift(dx>0?-1:1)}
 };
 document.querySelectorAll('[data-drag],[data-resize]').forEach(h=>{
  h.onpointerdown=e=>{
   e.preventDefault();e.stopPropagation();
   const resize=!!h.dataset.resize, x=byID(db.tasks,h.dataset.drag||h.dataset.resize),source=h.dataset.date||selected;
   let target=null,m=0,y=e.clientY,px=e.clientX,moved=false,raf;
   const ghost=document.createElement('div');ghost.className='ghost';document.body.append(ghost);
   h.setPointerCapture(e.pointerId);
   const step=()=>{
    if(moved){
     const r=main.getBoundingClientRect();
     if(y>r.bottom-45)main.scrollTop+=7;else if(y<r.top+35)main.scrollTop-=7;
     let point=document.elementFromPoint(px,y),hit=point&&point.closest('[data-col],[data-day]');
     if(resize)hit=h.closest('[data-col]');
     target=hit?(hit.dataset.col||hit.dataset.day||''):'';
     if(hit&&hit.dataset.col)m=Math.max(resize?minutes(x.start)+1:0,Math.min(1439,atMinute(y,hit)));
     else m=-1;
     ghost.textContent=target?`${short(target)}  ${m<0?'移至当天':(resize?'结束 ':'')+hm(m)}`:'拖到时间表或日期上';
     ghost.style.cssText=`display:block;left:${Math.max(6,Math.min(innerWidth-164,px-74))}px;top:${Math.max(10,y-60)}px`;
    }
    raf=requestAnimationFrame(step);
   };
   step();
   h.onpointermove=ev=>{y=ev.clientY;px=ev.clientX;if(Math.hypot(px-e.clientX,y-e.clientY)>6)moved=true};
   function stop(ev){
    cancelAnimationFrame(raf);ghost.remove();h.onpointermove=h.onpointerup=h.onpointercancel=null;
    if(ev.type!=='pointerup')return;
    blockClick=Date.now()+300;
    if(!moved&&!resize){taskForm(x.id,true);return}
    if(!target||!moved)return;
    let change={};
    if(resize){change.finish=hm(m)}
    else if(m>=0){change.start=hm(m);change.finish=hm(Math.min(1439,m+(x.start?minutes(x.finish)-minutes(x.start):60)));if(m>=1439)return}
    if(x.repeat!=='none')detach(x,source,target,change);
    else Object.assign(x,{date:target,done:complete(x,source)?[target]:[]},change);
    selected=target;save();draw();toast(resize?'已调整结束时间':'已安排到 '+md(target));
   }
   h.onpointerup=h.onpointercancel=stop;
  };
 });
}
document.addEventListener('click',e=>{if(Date.now()<blockClick||e.target.closest('.resize')){e.preventDefault();e.stopImmediatePropagation()}},true);
function detach(x,source,target,change){
 x.skip=[...(x.skip||[]),source];
 db.tasks.push({...x,date:target,id:makeId(),repeat:'none',until:'',skip:[],done:complete(x,source)?[target]:[],...change});
}
const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1900-01-01'&&iso(local(s))===s;
const field=(label,control,cls='')=>`<label class="field ${cls}"><span>${label}</span>${control}</label>`;
const input=(id,value,type='text',attr='')=>`<input id="${id}" type="${type}" value="${esc(value)}" ${attr}>`;
const dateInput=(id,s)=>input(id,s,'date','min="1900-01-01" max="9999-12-31"');
const options=(pairs,value)=>pairs.map(([k,n])=>`<option value="${k}" ${String(k)===String(value)?'selected':''}>${n}</option>`).join('');
const dropdown=(id,pairs,value,action='')=>`<select id="${id}" onchange="${action}">${options(pairs,value)}</select>`;
const switcher=(id,label,on,action)=>`<label class="switchrow"><span>${label}</span><input id="${id}" type="checkbox" ${on?'checked':''} onchange="${action}"><i></i></label>`;
const val=id=>$(id).value.trim();
const shown=(id,yes)=>$(id).hidden=!yes;
const actionBar=(onSave,id,remove,text='保存')=>`${id?btn('trash','删除',remove,'ib danger'):''}<button class="primary" onclick="${onSave}">${text}</button>`;
const titleInput=(x,hint)=>input('name',x.name,'text',`maxlength="60" placeholder="${hint}" class="titleInput" autocomplete="off"`);
function colorPicker(n){return `<div class="row palette">${swatches.map((s,i)=>`<label style="background:${s[2]}"><input type="radio" name="tone" value="${i}" ${i===n?'checked':''}><span>${icon('check',18)}</span></label>`).join('')}</div>`}
const tone=()=>+document.querySelector('[name="tone"]:checked').value;
const rules=[['none','不重复'],['daily','每天'],['work','周一至周五'],['weekly','每周 · 指定星期'],['monthly','每月'],['yearly','每年'],['interval','每隔 N 天']];
function repeatForm(x,base='date'){
 let days=x.days&&x.days.length?x.days:[weekDay(x[base]||x.date)];
 return `${field('重复周期',dropdown('repeat',rules,x.repeat||'none','repeatChange()'))}
 <div id="weekly" class="weekday">${[...dayNames].map((n,i)=>`<label><input type="checkbox" name="week" value="${i}" ${days.includes(i)?'checked':''}><span>${n}</span></label>`).join('')}</div>
 <div id="interval">${field('重复间隔（天）',input('every',x.every||2,'number','min="1" max="999"'))}</div>
 <div id="untilWrap">${field('重复至（留空为长期）',dateInput('until',x.until||''))}<p class="tip" id="ruleHint"></p></div>`;
}
function repeatChange(){
 let rule=val('repeat');shown('weekly',rule==='weekly');shown('interval',rule==='interval');shown('untilWrap',rule!=='none');
 $('ruleHint').textContent=['monthly','yearly'].includes(rule)?'如当月没有对应日期，将在该月最后一天重复。':'';
}
function readRule(start){
 let repeat=val('repeat'),days=Array.from(document.querySelectorAll('[name=week]:checked'),e=>+e.value),every=+val('every'),until=repeat==='none'?'':val('until');
 if(repeat==='weekly'&&!days.length)throw Error('请至少选择一个星期');
 if(repeat==='interval'&&!(Number.isInteger(every)&&every>0&&every<=999))throw Error('请输入 1 到 999 天的重复间隔');
 if(until&&(!validDate(until)||until<start))throw Error('重复截止日期不能早于开始日期');
 let r={repeat,days,every,until};
 if(until&&['work','weekly'].includes(repeat)&&!range(7).some(i=>occurs({...r,date:start},add(start,i))))throw Error('这段时间内没有符合重复条件的日期');
 return r;
}
function confirmRemove(list,id,occurrence=''){
 let x=byID(db[list],id);
 let series=!!occurrence&&x.repeat!=='none';
 showSheet('delete','确认删除',`<p class="bodycopy">${esc(x.name)}${series?' 是重复日程。可以仅跳过这一天，或删除整个系列。':' 删除后无法恢复。'}</p>`,
 `${series?`<button class="secondary" id="skipOnly">仅此日</button>`:''}<button class="primary red" id="removeAll">${series?'删除全部':'删除'}</button>`);
 if(series)$('skipOnly').onclick=()=>{x.skip=[...(x.skip||[]),occurrence];save();closeSheet();draw()};
 $('removeAll').onclick=()=>{db[list]=db[list].filter(x=>x.id!==id);save();closeSheet();draw()};
}
function permissionRows(){
 if(!N)return '<p class="tip">电脑预览只演示界面，安卓安装版可开启系统通知和精确闹钟。</p>';
 return [['notify','通知栏提醒',N.allowed()],['exact','闹钟和提醒',N.exact()]].map(([kind,title,on])=>`<button class="line" onclick="N.authorize('${kind}')" ${on&&kind==='exact'?'disabled':''}>${icon(kind==='notify'?'bell':'clock')}<b>${title}</b><span class="${on?'':'warn'}">${on?'已允许':'去开启'}</span>${icon('right',16)}</button>`).join('');
}
function ask(){
 if(N&&(!N.allowed()||!N.exact())&&!sessionAsked){
   sessionAsked=true;
   showSheet('access','开启提醒',`<p class="bodycopy">开启通知，才能在通知栏看到提醒。允许精确闹钟有助于按时提醒，未开启时系统可能延后送达。</p><div id="permissions">${permissionRows()}</div>`,`<button class="primary" onclick="closeSheet()">完成</button>`);
 }
}
let sessionAsked=false;
function taskForm(id='',timed=false,s=selected,minute){
 const x=byID(db.tasks,id)||{date:s,color:0},hasTime=!!x.start||timed;
 const now=new Date();
 const m=minute!=null?minute:(s===today()?Math.min(1380,(now.getHours()+1)*60):540);
 const rec=id&&x.repeat!=='none';
 let leads=[[-1,'不提醒'],[0,'开始时'],[5,'提前 5 分钟'],[10,'提前 10 分钟'],[15,'提前 15 分钟'],[30,'提前 30 分钟'],[60,'提前 1 小时'],[1440,'提前 1 天'],['other','自定义分钟数']];
 let lead=hasTime?(x.start?x.lead:10):10;
 showSheet('task',id?'编辑安排':hasTime?'新建日程':'新建待办',
 `${titleInput(x,'准备做什么？')}${colorPicker(x.color)}
 ${rec?field('修改范围',dropdown('scope',[['one','仅这一天'],['all','整个重复系列']],'one',`scopeChange('${s}','${x.date}')`)):''}
 ${field('日期',dateInput('date',s))}
 ${switcher('timed','安排具体时间',hasTime,"shown('times',this.checked)")}
 <div id="times" ${hasTime?'':'hidden'}><div class="two">${field('开始',input('start',x.start||hm(m),'time','onchange="adjustEnd()"'))}${field('结束',input('finish',x.finish||hm(Math.min(m+60,1439)),'time'))}</div>
 ${field('通知栏提醒',dropdown('lead',leads,leads.some(a=>a[0]===lead)?lead:'other',`shown('customLead',this.value==='other')`))}
 <div id="customLead">${field('提前分钟数',input('customMinutes',lead>0?lead:20,'number','min="0" max="43200"'))}</div></div>
 <div id="rules" ${rec?'hidden':''}>${repeatForm(x)}</div>
 ${field('备注',`<textarea id="note" rows="2" maxlength="1000" placeholder="地点、准备事项等">${esc(x.note)}</textarea>`)}`,
 actionBar(`saveTask('${id}','${s}')`,id,`confirmRemove('tasks','${id}','${s}')`));
 repeatChange();shown('customLead',val('lead')==='other');
}
function adjustEnd(){if(val('start')&&(!val('finish')||val('start')>=val('finish')))$('finish').value=hm(Math.min(1439,minutes(val('start'))+60))}
function scopeChange(s,first){let all=val('scope')==='all';$('date').value=all?first:s;shown('rules',all)}
function saveTask(id,s){
 try{
 let x=byID(db.tasks,id),single=$('scope')&&val('scope')==='one';
 let date=val('date'),name=val('name'),timed=$('timed').checked,start=timed?val('start'):'',finish=timed?val('finish'):'';
 if(!name||!validDate(date))throw Error('请填写名称和有效日期');
 if(timed&&(!start||!finish||finish<=start))throw Error('请选择同一天内的开始和结束时间');
 let lead=timed?+(val('lead')==='other'?val('customMinutes'):val('lead')):-1;
 if((timed&&val('lead')==='other'&&(!val('customMinutes')||lead<0))||!Number.isInteger(lead)||lead>43200||lead< -1)throw Error('提醒提前量最多为 43200 分钟');
 let fields={date,name,start,finish,lead,note:val('note'),color:tone(),...(!single?readRule(date):{})};
 if(single)detach(x,s,date,fields);
 else if(x){
  if(x.repeat==='none'&&date!==x.date)x.done=complete(x,x.date)?[date]:[];
  Object.assign(x,fields);
 }else db.tasks.push({id:makeId(),...fields,done:[],skip:[]});
 selected=(!single&&x&&occurs(x,s))?s:date;
 if(!save())return;
 closeSheet();draw();if(lead>=0){
  if((single||fields.repeat==='none')&&new Date(date+'T'+start).getTime()-lead*60000<=Date.now())toast('已保存，提醒时间已过');
  else ask();
 }
 }catch(e){toast(e.message)}
}


function duration(n){return [Math.floor(n/3600)?Math.floor(n/3600)+' 小时':'',Math.floor(n%3600/60)?Math.floor(n%3600/60)+' 分':'',n%60?n%60+' 秒':''].filter(Boolean).join(' ')}
function timers(){
 let arr=db.timers;
 return `${pageHead('倒计时',`${arr.length} / 20 个计时器`,plus('timerForm()'))}
 <div class="timergrid">${arr.map(x=>`<section class="card timer" style="${ink(x.color)}" data-id="${x.id}">
 <div class="row between"><button class="row label" onclick="timerForm('${x.id}')"><span class="dot"></span><h3>${esc(x.name)}</h3></button>${btn('edit','编辑倒计时',`timerForm('${x.id}')`,'ib subtle',17)}</div>
 <div class="row between"><div class="timerText"><strong id="clock${x.id}">${clock(remaining(x))}</strong><small id="state${x.id}"></small></div>
 <div class="row controls">${btn('reset','复位',`resetTimer('${x.id}')`,'ib subtle',21)}
 <button id="run${x.id}" class="play" onclick="run('${x.id}')"></button></div></div>
 <div class="meter"><i id="bar${x.id}"></i></div></section>`).join('')}</div>
 ${arr.length<20?`<button class="addmore" onclick="timerForm()">${icon('plus')}添加倒计时</button>`:''}
 <p class="tip">记住上次设置的时长。计时结束后，点播放键即可再来一次。</p>`;
}
function timerForm(id=''){
 if(!id&&db.timers.length>=20){toast('最多可保存 20 个倒计时');return}
 let x=byID(db.timers,id)||{seconds:600,color:db.timers.length%6};
 let n=x.seconds;
 showSheet('timer',id?'编辑倒计时':'新建倒计时',`${titleInput(x,'例如，泡茶')}${colorPicker(x.color)}
 <div class="three">${[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map((v,i)=>field(['时','分','秒'][i],input('n'+i,pad(v),'number',`min="0" max="${i===0?99:59}" inputmode="numeric" onfocus="this.select()"`))).join('')}</div>
 <div class="row quick">${[1,5,10,15,25,45].map(n=>`<button onclick="quick(${n})">${n} 分</button>`).join('')}</div>
 ${id&&(x.end>Date.now()||x.left)?'<p class="tip">改变时长会重置本次计时。</p>':''}`,actionBar(`saveTimer('${id}')`,id,`confirmRemove('timers','${id}')`));
}
function quick(n){$('n0').value='00';$('n1').value=pad(n);$('n2').value='00'}
function saveTimer(id){
 let x=byID(db.timers,id),values=range(3).map(i=>+val('n'+i)),[h,m,s]=values,seconds=h*3600+m*60+s;
 if(!val('name'))return toast('请给倒计时取个名字');
 if(!seconds||!values.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=(i===0?99:59)))return toast('请输入 1 秒到 99 时 59 分 59 秒的时长');
 if(!x){if(db.timers.length>=20)return toast('已达 20 个上限');x={id:makeId()};db.timers.push(x)}
 if(x.seconds!==seconds){delete x.end;delete x.left}
 Object.assign(x,{name:val('name'),color:tone(),seconds});
 save();closeSheet();draw();
}
function resetTimer(id){let x=byID(db.timers,id);delete x.end;delete x.left;save();draw()}
function run(id){
 let x=byID(db.timers,id),now=Date.now(),running=x.end>now;
 if(running){x.left=remaining(x,now);delete x.end}
 else{x.end=now+1000*(x.left||x.seconds);delete x.left}
 save();draw();if(!running)ask();
}
const notified=new Set();
function tick(){
 const now=Date.now();
 if(lastDayShown!==today()){
  if(selected===lastDayShown)selected=today();lastDayShown=today();draw(true);return;
 }
 let ended=[];
 for(let x of db.timers){
   let n=remaining(x,now),running=x.end>now,finished=x.end&&n===0;
   if(finished&&!notified.has(x.id+x.end)){
    notified.add(x.id+x.end);
    if(now-x.end<120000)ended.push(x.name);
   }
   if(pg!=='timer'||!$('clock'+x.id))continue;
   $('clock'+x.id).textContent=clock(n);
   let b=$('run'+x.id),mode=running?'pause':'play';
   if(b.dataset.mode!==mode){
    b.dataset.mode=mode;b.innerHTML=icon(mode,25);b.setAttribute('aria-label',running?'暂停':'开始');
    b.classList.toggle('running',running);
   }
   $('state'+x.id).textContent=(running?'进行中 · ':finished?'已结束 · ':x.left?'已暂停 · ':'')+duration(x.seconds);
   $('bar'+x.id).style.width=(100*n/x.seconds)+'%';
 }
 if(ended.length){if(N)N.check();toast(ended.join('、')+' 计时结束')}
 const line=$('nowLine');
 if(line){
  let d=new Date(),t=$('timeline').dataset,top=(d.getHours()+d.getMinutes()/60-t.begin)*t.unit;
  line.hidden=top<0||top>=line.parentElement.clientHeight;line.style.top=top+'px';
 }
}
function dates(){
 return `${pageHead('计日',`${db.dates.length} 个重要日子`,(db.dates.length>1?`<button class="mini" onclick="sortDays=!sortDays;draw()">${sortDays?'完成':icon('sort',18)+'排序'}</button>`:'')+plus('dayForm()'))}
 ${!db.dates.length?`<div class="welcome tall"><h2>记录一个日子</h2><p>从纪念日到下一次旅行</p><button class="mini action" onclick="dayForm()">${icon('plus',16)}添加计日</button>${art()}</div>`:''}
 <div class="dategrid">${db.dates.map((x,i)=>{
 let [word,n]=dayText(x);
 return `<section class="counter" style="${ink(x.color)}" data-id="${x.id}"><button class="counterMain" onclick="dayForm('${x.id}')">
 <div><span class="tag">${x.mode==='up'?'正计日':'倒计日'}${x.alert?icon('bell',14):''}</span><h2>${esc(x.name)}</h2><small>${full(x.date)}</small></div>
 <div class="number"><span>${word}</span>${n?`<strong>${n}</strong>天`:''}</div></button>${sortDays?arrows(i,db.dates.length,'moveDay'):''}</section>`;
 }).join('')}</div>
 ${db.dates.length?`<button class="addmore" onclick="dayForm()">${icon('plus')}添加计日</button>`:''}
 <button class="line widgetLink" onclick="widgetForm('days')">${icon('widget')}<b>计日桌面小组件</b>${icon('right',16)}</button>`;
}
function dayForm(id=''){
 let x=byID(db.dates,id)||{mode:'down',color:(db.dates.length+1)%6,date:add(today(),30)};
 let enabled=!!x.alert;
 showSheet('date',id?'编辑计日':'新建计日',`${titleInput(x,'例如，出发去旅行')}${colorPicker(x.color)}
 ${field('计日方式',dropdown('mode',[['down','倒计日 · 距离目标'],['up','正计日 · 从这天起']],x.mode,'modeChange()'))}
 ${field('基准日期',dateInput('date',x.date))}<p class="tip" id="countHint"></p>
 ${switcher('alertOn','通知栏提醒',enabled,`shown('alertWrap',this.checked)`)}
 <div id="alertWrap" ${enabled?'':'hidden'}><div class="two">${field('首次提醒日期',dateInput('alertDate',x.alertDate||x.date))}${field('提醒时间',input('alert',x.alert||'09:00','time'))}</div>${repeatForm(x,'alertDate')}</div>`,actionBar(`saveDate('${id}')`,id,`confirmRemove('dates','${id}')`));
 $('date').onchange=()=>{if(val('date'))$('alertDate').value=val('date')<today()?today():val('date');hintCount()};repeatChange();hintCount();
}
function modeChange(){
 if(val('mode')==='up'&&val('date')>today())$('date').value=today();
 if(val('mode')==='down'&&val('date')<today())$('date').value=add(today(),30);
 $('date').onchange();
}
function hintCount(){if(validDate(val('date'))){const [w,n]=dayText({date:val('date'),mode:val('mode')});$('countHint').textContent=n?w+' '+n+' 天':'基准日为第 0 天'}}
function saveDate(id){
 try{
 let date=val('date'),name=val('name'),mode=val('mode'),enabled=$('alertOn').checked,alertDate=val('alertDate'),alert=val('alert');
 if(!validDate(date)||!name)throw Error('请填写名称和有效日期');
 if(mode==='up'&&date>today())throw Error('正计日的起点不能晚于今天');
 if(enabled&&(!validDate(alertDate)||!alert))throw Error('请设置提醒日期和时间');
 let data={id:id||makeId(),date,name,mode,color:tone(),alertDate:enabled?alertDate:'',alert:enabled?alert:'',...(enabled?readRule(alertDate):{repeat:'none'})};
 if(id)db.dates[db.dates.findIndex(x=>x.id===id)]=data;else db.dates.push(data);
 save();closeSheet();draw();
 if(enabled){
  if(data.repeat==='none'&&new Date(alertDate+'T'+alert)<=new Date())toast('已保存，提醒时间已过');
  else ask();
 }
 }catch(e){toast(e.message)}
}
function arrows(i,len,f){
 return `<div class="row tight">${i?btn('up','上移',`${f}(${i},-1)`,'ib',17):''}${i<len-1?btn('down','下移',`${f}(${i},1)`,'ib',17):''}</div>`;
}
function moveDay(i,step){move(db.dates,i,step);save();draw();if(modalKind==='widget')widgetForm('days',true)}


const navLine=(ico,name,action,after='')=>`<button class="line" onclick="${action}">${icon(ico)}<b>${name}</b><span>${after}</span>${icon('right',16)}</button>`;
function themePick(current,action,all=false){
 return `<div class="themes">${(all?[-1,0,1,2,3]:[0,1,2,3]).map(i=>{
 let t=themes[i<0?pref().theme:i];
 return `<button onclick="${action}(${i})" class="${i===current?'picked':''}"><span style="background:${t[1]};color:${t[3]}"><i style="background:${t[3]}"></i><i style="background:${t[4]}"></i></span>${i<0?'跟随':t[0]}</button>`;
 }).join('')}</div>`;
}
function settings(){
 return `${pageHead('设置','日序  ·  离线版 1.0')}
 <h3 class="cap">应用主题</h3><section class="card">${themePick(pref().theme,'themeChange')}</section>
 <h3 class="cap">页面与导航</h3><section class="card rows">${pref().order.map((p,i)=>`<div class="line">${icon(p)}<b>${names[p]}</b>${btn('palette','美化'+names[p],`pageStyle('${p}')`,'ib subtle')}${arrows(i,3,'movePage')}${switcher('vis'+p,'',active().includes(p),`visibilityChange('${p}')`)}</div>`).join('')}
 ${navLine('palette','设置页外观',"pageStyle('settings')")}</section>
 <p class="tip">点调色盘单独美化页面。第一项可见功能作为首页，隐藏页面会保留数据和提醒。</p>
 <h3 class="cap">桌面小组件</h3><section class="card rows">${navLine('task','今日待办',"widgetForm('plan')")}${navLine('days','我的计日',"widgetForm('days')")}</section>
 <h3 class="cap">提醒权限</h3><section class="card rows" id="permissions">${permissionRows()}</section>
 <p class="tip">请允许通知和精确闹钟。省电限制可能延迟提醒。</p>
 <p class="tip footnote">数据和背景图仅保存在本机，卸载或清除应用数据后将丢失。</p>`;
}
function themeChange(i){pref().theme=i;save();draw()}
function movePage(i,step){move(pref().order,i,step);save();draw()}
function visibilityChange(p){let a=pref().hidden;pref().hidden=a.includes(p)?a.filter(x=>x!==p):[...a,p];save();draw()}
let editingPage;
function rangeInput(id,label,number,min,max,step,unit,change){
 return `<label class="slider"><span>${label}<b id="${id}Val">${number}${unit}</b></span>${input(id,number,'range',`min="${min}" max="${max}" step="${step}" oninput="$('${id}Val').textContent=this.value+'${unit}';${change}"`)}</label>`;
}
function pageStyle(p){
 editingPage=p;
 let a=pref().pages[p]||{};
 showSheet('pageStyle',names[p]+'外观',`<h3 class="cap">页面配色</h3><div id="pickPage">${themePick(a.theme==null?-1:a.theme,'choosePage',true)}</div>
 ${rangeInput('fontScale','字体大小',a.scale||100,85,120,5,'%','demoStyle()')}
 ${rangeInput('corners','卡片圆角',a.radius==null?22:a.radius,0,30,2,'','demoStyle()')}
 ${switcher('dense','紧凑间距',a.compact,'demoStyle()')}
 <div id="styleSample"></div>`,`<button class="secondary" onclick="delete pref().pages[editingPage];save();closeSheet();draw()">恢复默认</button><button class="primary" onclick="setPage()">保存</button>`);
 $('pickPage').dataset.index=a.theme==null?-1:a.theme;demoStyle();
}
function choosePage(i){$('pickPage').dataset.index=i;$('pickPage').innerHTML=themePick(i,'choosePage',true);demoStyle()}
function demoStyle(){
 let i=+$('pickPage').dataset.index,t=themes[i<0?pref().theme:i];
 $('styleSample').innerHTML=`<div class="row" style="background:${t[1]};color:${t[3]};border:1px solid ${t[7]};padding:${$('dense').checked?10:20}px;border-radius:${val('corners')}px;font-size:${val('fontScale')}%">${icon(editingPage)}<b>${names[editingPage]}预览</b></div>`;
}
function setPage(){
 let theme=+$('pickPage').dataset.index;pref().pages[editingPage]={theme:theme<0?null:theme,scale:+val('fontScale'),radius:+val('corners'),compact:$('dense').checked};save();closeSheet();draw()
}
const widget=()=>pref().widgets[widgetKind];
let photoURL='';
function getPicture(k){return N?N.photo(k):localStorage.getItem('rixu-photo-'+k)||''}
function widgetForm(k,keep=false){
 let top=keep&&$('inside')?$('inside').scrollTop:0;
 widgetKind=k;const a=widget(),plan=k==='plan';photoURL=a.photo?getPicture(k):'';
 showSheet('widget',(plan?'今日待办':'我的计日')+'小组件',`<div id="sample"></div><p class="tip">外观即时保存，同类小组件共用。长按桌面上的小组件，拖动边框缩放。</p>
 <div class="row">${btn('photo','更换背景图片','pickPhoto()','ib light')}<button class="link" onclick="pickPhoto()">${a.photo?'更换':'选择'}背景图</button>${a.photo?`<button class="link warn" onclick="clearPhoto()">移除图片</button>`:''}</div>
 <input hidden id="file" type="file" accept="image/*" onchange="browserPhoto(this)">
 <div class="three colors">${[['bg','底色'],['fg','文字'],['accent','强调色']].map(([key,n])=>field(n,input(key,a[key],'color',`oninput="widgetChange('${key}',this.value)"`))).join('')}</div>
 ${rangeInput('opacity','底色不透明度',a.opacity,0,100,1,'%',`widgetChange('opacity',+this.value)`)}
 ${rangeInput('size','文字大小',a.size,12,23,1,' sp',`widgetChange('size',+this.value)`)}
 ${rangeInput('radius','背景圆角',a.radius,0,36,2,'',`widgetChange('radius',+this.value)`)}
 ${field('字体',dropdown('font',[['sans','系统默认'],['serif','衬线体'],['monospace','等宽体']],a.font,`widgetChange('font',this.value)`))}
 ${switcher('bold','粗体',a.bold,`widgetChange('bold',this.checked)`)}
 ${plan?switcher('hideDone','隐藏已完成',a.hideDone,`widgetChange('hideDone',this.checked)`):`<h3 class="cap">计日顺序</h3>${db.dates.map((x,i)=>`<div class="line"><b>${esc(x.name)}</b>${arrows(i,db.dates.length,'moveDay')}</div>`).join('')||'<p class="tip">添加计日后可在此排序。</p>'}`}
 <p class="tip">字体效果和最小尺寸取决于手机系统与桌面。</p>`,
 `<button class="secondary" onclick="resetWidget()">恢复默认</button><button class="primary" onclick="pinWidget()">${icon('widget',18)}添加到桌面</button>`);
 updateSample();$('inside').scrollTop=top;
}
function updateSample(){
 const a=widget(),plan=widgetKind==='plan',d=today();
 let data=plan?onDay(d).filter(x=>!a.hideDone||!complete(x,d)).map(x=>[(complete(x,d)?'✓  ':'○  ')+x.name,x.start]):db.dates.map(x=>{let [word,n]=dayText(x);return [x.name,word+(n?' '+n+' 天':'')]});
 if(!data.length)data=plan?[['○  晨间阅读','08:00'],['○  散步','18:30']]:[['旅行','还有 12 天'],['开始阅读','已坚持 23 天']];
 const tone=a.bg+Math.round(a.opacity*2.55).toString(16).padStart(2,'0');
 $('sample').innerHTML=`<div style="border-radius:${a.radius}px;background:linear-gradient(${tone},${tone}),${photoURL?'url('+photoURL+') center/cover':'transparent'};color:${a.fg};font-family:${a.font==='sans'?'sans-serif':a.font};font-size:${a.size}px;font-weight:${a.bold?700:400}">
 <div class="row between"><b>${plan?'今日待办':'我的计日'}　${short(d)}</b>${icon('right',16)}</div>${data.slice(0,3).map(([x,text])=>`<div class="row between"><span>${esc(x)}</span><span style="color:${a.accent}">${text}</span></div>`).join('')}</div>`;
}
function widgetChange(k,v){widget()[k]=v;updateSample();if(!['size','opacity','radius','bg','fg','accent'].includes(k))save()}
document.addEventListener('change',e=>{if(modalKind==='widget'&&['color','range'].includes(e.target.type))save()});
function resetWidget(){pref().widgets[widgetKind]=initial().prefs.widgets[widgetKind];clearPhoto()}
function pinWidget(){save();if(N)N.pin(widgetKind);else toast('请在安卓安装版中添加桌面小组件')}
function pickPhoto(){if(N)N.choose(widgetKind);else $('file').click()}
function clearPhoto(){if(N)N.removePhoto(widgetKind);else localStorage.removeItem('rixu-photo-'+widgetKind);widget().photo=false;save();widgetForm(widgetKind,true)}
function photoReady(k){pref().widgets[k].photo=true;if(pref().widgets[k].opacity>65)pref().widgets[k].opacity=44;save();if(modalKind==='widget'&&widgetKind===k)widgetForm(k,true);else widgetForm(k)}
function browserPhoto(el){
 if(!el.files[0])return;
 const reader=new FileReader();reader.onload=()=>{
 const img=new Image();img.onload=()=>{
 const c=document.createElement('canvas'),s=Math.min(1,800/Math.max(img.width,img.height));c.width=img.width*s;c.height=img.height*s;
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 localStorage.setItem('rixu-photo-'+widgetKind,c.toDataURL('image/jpeg',.8));photoReady(widgetKind)
 };img.src=reader.result;
 };reader.readAsDataURL(el.files[0]);
}
read();view=pref().view;collapsed=view==='week';pg=active()[0]||'settings';draw(true);
ticker=setInterval(tick,500);

