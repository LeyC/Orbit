const onDay=s=>itemsOn(db.tasks,s);
const dots=arr=>`<span class="dots">${arr.slice(0,3).map(x=>`<i style="background:${swatches[x.color][2]}"></i>`).join('')}</span>`;

function select(s){
 if(!validDate(s))return toast('日期超出可选范围');
 const old=selected,dir=Math.sign(delta(s,old));
 const pinned=main.querySelector('.periodNav');
 const scrolled=pinned&&main.scrollTop>0&&pinned.getBoundingClientRect().top<=main.getBoundingClientRect().top+.5;
 selected=s;expanded=false;draw(true);
 if(scrolled){
  const row=main.querySelector('.periodNav');
  if(row)main.scrollTop=row.getBoundingClientRect().top-main.getBoundingClientRect().top;
 }
 if(dir)showPeriodChange(dir,view==='month'?old.slice(0,7)!==s.slice(0,7):monday(s)!==monday(old));
}
function shift(n){select(view==='month'?monthShift(selected,n):add(selected,n*(view==='week'?7:1)))}
function setView(k){
 const order=['day','week','month'],dir=Math.sign(order.indexOf(k)-order.indexOf(view));
 if(!dir&&!byTime)return;
 view=k;byTime=false;showDone=false;pref().view=k;save();draw(true);
 showPeriodChange(dir,true)
}
function jump(){
 showSheet('jump','前往日期',`<input id="target" type="date" value="${selected}" min="1900-01-01" max="9999-12-31">
 <div class="dateShortcuts">${[[-7,'上周同一天'],[0,'今天'],[7,'下周同一天']].map(([n,label])=>`<button class="mini" onclick="select(${n?'add(selected,'+n+')':'today()'});closeSheet()">${label}</button>`).join('')}</div>`,
 `<button class="primary" onclick="if(validDate($('target').value)){select($('target').value);closeSheet()}else toast('请选择有效日期')">确定</button>`);
}
function calCell(s,month){
 let a=visibleTasks(s).filter(x=>!complete(x,s));
 return `<button class="cell ${s===selected?'sel':''} ${s===today()?'today':''} ${month&&s.slice(0,7)!==selected.slice(0,7)?'outside':''}" aria-label="${s}" onclick="select('${s}')" ${month?`data-day="${s}"`:''}>${month?'':`<small>${dayNames[weekDay(s)]}</small>`}<b>${+s.slice(8)}</b>${dots(a)}</button>`;
}
function doneButton(x,s){
 const checked=complete(x,s);return `<button aria-label="${checked?'标为未完成':'完成'} ${esc(x.name)}" class="check ${checked?'checked':''}" onclick="event.stopPropagation();toggle('${x.id}','${s}')"><span>${checked?icon('check',14):''}</span></button>`;
}
function toggle(id,s){
 let item=byID(db.tasks,id);if(!item)return;
 item.done=complete(item,s)?item.done.filter(d=>d!==s):[...(item.done||[]),s];save();draw();
}
function meta(x){return `${x.repeat!=='none'?icon('repeat',14):''}${x.lead>=0?icon('bell',14):''}`}


function periodTitle(){
 const a=monday(selected),b=add(a,6);
 if(view==='week')return `${short(a)} – ${short(b)}`;
 if(view==='month')return selected.slice(0,4)+' 年 '+Number(selected.slice(5,7))+' 月';
 return md(selected);
}
function periodNav(){
 const unit=view==='day'?'一天':view==='week'?'一周':'个月';
 return `<div class="periodNav" role="group" aria-label="切换日期">
 <button class="periodStep" onclick="shift(-1)" aria-label="上${unit}">${icon('left',19)}上${unit}</button>
 <button class="periodTitle" onclick="jump()" aria-label="前往日期"><span aria-live="polite">${periodTitle()}</span>${icon('down',14)}</button>
 <button class="periodStep" onclick="shift(1)" aria-label="下${unit}">下${unit}${icon('right',19)}</button></div>`;
}
function cal(){
 const first=selected.slice(0,8)+'01',month=view==='month',start=monday(month?first:selected),n=month?Math.ceil((weekDay(first)+lastDay(local(first).getFullYear(),local(first).getMonth()))/7)*7:7;
 return `<div class="calendar ${view}" id="calendar">
 <div class="calhead"><button class="datejump" onclick="jump()"><b>日历</b><span>${selected.slice(0,4)}</span>${icon('down',16)}</button><div class="row">
 ${btn('filter','分类与顺延','groupMenu()',groupFilter?'ib solid':'ib light',20)}<button class="todayBtn" onclick="select(today())">今天</button>${btn('plus','添加安排',`taskForm()`,'ib solid',23)}</div></div>
 <div class="segments wide">${[['day','日'],['week','周'],['month','月']].map(([v,n])=>`<button class="${view===v?'chosen':''}" onclick="setView('${v}')">${n}</button>`).join('')}</div>
 </div>${periodNav()}<div class="calendarStrip ${view}">${view==='week'?'':`<div class="daysgrid">${month?[...dayNames].map(t=>`<small>${t}</small>`).join(''):''}${range(n).map(i=>calCell(add(start,i),month)).join('')}</div>`}</div>`;
}
const weekdayLabel=s=>'周'+dayNames[weekDay(s)];
const dayLabel=s=>`${labelDay(s)} <span>${weekdayLabel(s)}</span>`;
function rowItem(x,s,drag=false){
 const checked=complete(x,s);
 const now=new Date(),hh=hm(now.getHours()*60+now.getMinutes());
 const current=s===today()&&x.start&&x.start<=hh&&x.finish>hh&&!checked;
 return `<div data-id="${x.id}" data-when="${s}" class="entry ${checked?'done':''} ${current?'happening':''}" style="${ink(x.color)}">
 <button class="slotTime" aria-label="${x.start?'编辑时间':'安排时间'}" onclick="taskForm('${x.id}',true,'${s}')">${x.start?`<b>${x.start}</b><small>${x.finish}</small>`:'<small>待办</small>'}</button>
 <button class="entryName" onclick="taskForm('${x.id}',false,'${s}')"><strong>${esc(x.name)}</strong>
 ${current||x.note||groupBy(x.group)?`<span class="entrySub">${groupStamp(x)}${current||x.note?`<small>${current?'进行中':esc(x.note)}</small>`:''}</span>`:''}</button>
 <div class="flags">${meta(x)}</div>${doneButton(x,s)}${drag?`<span class="grip" data-drag="${x.id}">${icon('drag',18)}</span>`:''}</div>`;
}
function emptyDay(s){
 return `<div class="welcome tall"><h2>这一天还没有安排</h2><p>${md(s)} · ${weekdayLabel(s)}</p><button class="mini action" onclick="taskForm('',false,'${s}')">${icon('plus',16)}记一件事</button>${art()}</div>`;
}
function daily(s){
 let arr=visibleTasks(s),pending=arr.filter(x=>!complete(x,s)),finished=arr.filter(x=>complete(x,s));
 if(byTime&&view==='day'){
   let floating=arr.filter(x=>!x.start);
   return `<div class="line axisTitle"><b>时间轴</b><button class="mini" onclick="expanded=!expanded;draw()">${expanded?'日间':'全天'}</button><button class="mini" onclick="openAxis(false)">${icon('lines',15)}清单</button></div>
    ${floating.length?`<div class="card ledger">${floating.map(x=>rowItem(x,s,true)).join('')}</div><p class="tip">拖动待办右侧的把手安排时间</p>`:''}${timeline()}`;
 }
 return `<div class="dayMeta"><div><h2>${dayLabel(s)}</h2><small>${pending.length?`${pending.length} 项待完成`:arr.length?'全部完成':'暂无安排'}</small></div>
 <div class="row tight">${pending.length?btn('forward','顺延未完成事项',`rollForm('${s}')`,'ib subtle',18):''}<button class="mini" onclick="openAxis(true)">${icon('clock',15)}时间轴</button></div></div>
 ${arr.length?`${pending.length?`<div class="card ledger">${pending.map(x=>rowItem(x,s)).join('')}</div>`:''}
 ${finished.length?`<button class="finished" onclick="showDone=!showDone;draw()">${icon('check',17)}已完成 · ${finished.length}${icon(showDone?'up':'down',15)}</button>${showDone?`<div class="card ledger">${finished.map(x=>rowItem(x,s)).join('')}</div>`:''}`:''}`:emptyDay(s)}`;
}
function openAxis(on){
 if(on)view='day';byTime=on;expanded=false;draw(true);showPeriodChange(0);
 if(on&&selected===today()&&!onDay(selected).some(x=>!x.start)&&$('nowLine')&&!$('nowLine').hidden){
  main.scrollTop=Math.max(0,$('nowLine').getBoundingClientRect().top-main.getBoundingClientRect().top-280);
 }
}
function weekly(){
 return range(7).map(i=>{
  let d=add(monday(selected),i),arr=visibleTasks(d);
  return `<section class="weekGroup"><div class="row between"><button class="dayJump ${d===today()?'live':''}" onclick="view='day';select('${d}')"><b>${weekdayLabel(d)}</b> ${short(d)} ${d===today()?' · 今天':''}</button>${btn('plus','添加到'+md(d),`taskForm('',false,'${d}')`,'ib',20)}</div>
  ${arr.length?`<div class="card ledger">${arr.map(x=>rowItem(x,d)).join('')}</div>`:`<button class="nothing" onclick="taskForm('',false,'${d}')">暂无安排</button>`}</section>`;
 }).join('');
}
function planner(){
 return `${cal()}
 ${groupFilter?`<button class="mini filterState" onclick="chooseGroup('')">${filterTitle()} ${icon('close',14)}</button>`:''}<div class="diary">${view==='week'?weekly():daily(selected)}</div>`;
}
function paintLine(){
 let line=$('nowLine');
 if(!line)return;
 let d=new Date(),t=$('timeline').dataset,top=(d.getHours()+d.getMinutes()/60-t.begin)*t.unit;
 line.hidden=top<0||top>=line.parentElement.clientHeight;line.style.top=top+'px';
}
function packing(events){
  const out=[];let group=[],ends=[],limit=0;
  const flush=()=>{group.forEach(v=>v.cols=ends.length);group=[];ends=[]};
  for(const x of events){
    const start=minutes(x.start),end=Math.max(start+20,minutes(x.finish));
    if(start>=limit){flush();limit=0}
    let col=ends.findIndex(t=>t<=start);if(col<0)col=ends.length;
    ends[col]=end;limit=Math.max(limit,end);
    let v={x,col,start,end};group.push(v);out.push(v);
  }
  flush();return out;
}
function timeline(){
 let weekly=false,ds=[selected];
 let sets=ds.map(d=>visibleTasks(d).filter(x=>x.start)),flat=[].concat(...sets);
 let begin=expanded?0:Math.min(7,...flat.map(x=>Math.floor(minutes(x.start)/60)));
 let end=expanded?24:Math.max(22,...flat.map(x=>Math.ceil(minutes(x.finish)/60)));
 let unit=weekly?(compact?46:58):(compact?54:72);
 let now=new Date(),time=now.getHours()*60+now.getMinutes();
 let cols=ds.map((s,i)=>{
   const events=packing(sets[i]);
   return `<div class="column ${s===today()?'nowCol':''}" data-col="${s}" onclick="slot(event,'${s}')">
    ${events.map(({x,col,cols,start,end})=>{
     let shortBox=end-start<(weekly?60:45), done=complete(x,s);
     return `<div class="event ${shortBox?'short':''} ${done?'done':''}" data-id="${x.id}" data-when="${s}" style="${ink(x.color)};top:${(start/60-begin)*unit}px;height:${(end-start)*unit/60-2}px;left:calc(${col*100/cols}% + 2px);width:calc(${100/cols}% - 4px)" onclick="event.stopPropagation();taskForm('${x.id}',false,'${s}')">
     ${!weekly?doneButton(x,s):''}<div class="eventText"><strong>${esc(x.name)}</strong>${!shortBox?`<small>${x.start}${weekly?'':' – '+x.finish}</small>`:''}</div>
     ${!weekly?`<div class="meta">${meta(x)}</div>`:''}<span class="resize" data-resize="${x.id}" data-date="${s}"></span></div>`;
    }).join('')}
    ${s===today()?`<div id="nowLine" class="nowline" style="top:${(time/60-begin)*unit}px"></div>`:''}</div>`;
 }).join('');
 return `<div class="timeline ${weekly?'weekly':''}" id="timeline" data-begin="${begin}" data-unit="${unit}" style="--unit:${unit}px">
 ${weekly?`<div class="weeklabels"><span></span>${ds.map(s=>`<button onclick="select('${s}')">${+s.slice(8)}</button>`).join('')}</div>`:''}
 <div class="hours" style="height:${(end-begin)*unit}px"><div class="ticks">${range(end-begin+1).map(i=>`<span style="top:${i*unit}px">${pad(i+begin)}:00</span>`).join('')}</div>${cols}</div></div>`;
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
    transfer([x.id],source,target,'drag',change);
   }
   h.onpointerup=h.onpointercancel=stop;h.onlostpointercapture=()=>{cancelAnimationFrame(raf);ghost.remove()};
  };
 });
}
document.addEventListener('click',e=>{if(Date.now()<blockClick||e.target.closest('.resize')){e.preventDefault();e.stopImmediatePropagation()}},true);
function detach(x,source,target,change){
 x.skip=[...(x.skip||[]),source];
 db.tasks.push({...x,date:target,id:makeId(),repeat:'none',until:'',skip:[],done:complete(x,source)?[target]:[],...change});
}
function taskForm(id='',timed=false,s=selected,minute){
 const x=byID(db.tasks,id)||{date:s,color:0},hasTime=!!x.start||timed;
 const now=new Date();
 const m=minute!=null?minute:(s===today()?Math.min(1380,(now.getHours()+1)*60):540);
 const rec=id&&x.repeat!=='none';
 let leads=[[-1,'不提醒'],[0,'开始时'],[5,'提前 5 分钟'],[10,'提前 10 分钟'],[15,'提前 15 分钟'],[30,'提前 30 分钟'],[60,'提前 1 小时'],[1440,'提前 1 天'],['other','自定义分钟数']];
 let lead=hasTime?(x.start?x.lead:10):10;
 showSheet('task',id?'编辑安排':'添加安排',
 `${titleInput(x,id?'准备做什么？':'明天下午3点开会，提前15分钟提醒')}
 <div id="suggest"></div>
 <div class="groupSelect"><span id="colorSymbol" class="catIcon"></span><select aria-label="日程分类" id="category" onchange="groupChanged()">${groupOptions(id?x.group:groupFilter)}</select>${btn('plus','新建分类',"editGroup('',true)",'ib light',18)}</div>
 <div id="taskTones">${colorPicker(x.color)}</div>
 ${rec?field('修改范围',dropdown('scope',[['one','仅这一天'],['all','整个重复系列']],'one',`scopeChange('${s}','${x.date}')`)):''}
 ${field('日期',dateInput('date',s))}
 ${switcher('timed','安排具体时间',hasTime,"shown('times',this.checked)")}
 <div id="times" ${hasTime?'':'hidden'}><div class="two">${field('开始',input('start',x.start||hm(m),'time','onchange="adjustEnd()"'))}${field('结束',input('finish',x.finish||hm(Math.min(m+60,1439)),'time'))}</div><div id="nearby" data-current="${id}"></div>
 ${field('通知栏提醒',dropdown('lead',leads,leads.some(a=>a[0]===lead)?lead:'other',`shown('customLead',this.value==='other')`))}
 <div id="customLead">${field('提前分钟数',input('customMinutes',lead>0?lead:20,'number','min="0" max="43200"'))}</div></div>
 <div id="rules" ${rec?'hidden':''}>${repeatForm(x)}</div>
 ${field('备注',`<textarea id="note" rows="2" maxlength="1000" placeholder="地点、准备事项等">${esc(x.note)}</textarea>`)}`,
 actionBar(`saveTask('${id}','${s}')`,id,`confirmRemove('tasks','${id}','${s}')`));
 parsedTask=null;groupChanged();showOverlap();
 if(!id)$('name').oninput=watchInput;
 $('inside').addEventListener('change',showOverlap);
 if(!id)$('date').addEventListener('change',()=>{if(validDate(val('date')))document.querySelectorAll('[name=week]').forEach(e=>e.checked=+e.value===weekDay(val('date')))});
 repeatChange();shown('customLead',val('lead')==='other');
}
function adjustEnd(){if(val('start')&&(!val('finish')||val('start')>=val('finish')))$('finish').value=hm(Math.min(1439,minutes(val('start'))+60))}
function scopeChange(s,first){let all=val('scope')==='all';$('date').value=all?first:s;shown('rules',all)}
function saveTask(id,s){
 if(!id&&parsedTask){
  useSuggestion();toast('识别结果已填入，请核对后保存');return;
 }
 try{
 let x=byID(db.tasks,id),single=$('scope')&&val('scope')==='one';
 let date=val('date'),name=val('name'),timed=$('timed').checked,start=timed?val('start'):'',finish=timed?val('finish'):'';
 if(!name||!validDate(date))throw Error('请填写名称和有效日期');
 if(timed&&(!start||!finish||finish<=start))throw Error('请选择同一天内的开始和结束时间');
 let lead=timed?+(val('lead')==='other'?val('customMinutes'):val('lead')):-1;
 if((timed&&val('lead')==='other'&&(!val('customMinutes')||lead<0))||!Number.isInteger(lead)||lead>43200||lead< -1)throw Error('提醒提前量最多为 43200 分钟');
 let fields={date,name,start,finish,lead,group:val("category"),note:val('note'),color:tone(),...(!single?readRule(date):{})};
 const offer={...(x||{}),...fields,...(single?{repeat:'none',skip:[],until:''}:{})};
 const ignore=new Map();if(id)ignore.set(id,single?s:'*');
 guardSchedule([offer],ignore,()=>{
 if(single)detach(x,s,date,fields);
 else if(x){
  if(x.repeat==='none'&&date!==x.date)x.done=complete(x,x.date)?[date]:[];
  Object.assign(x,fields);
 }else db.tasks.push({id:makeId(),...fields,done:[],skip:[]});
 selected=(!single&&x&&occurs(x,s))?s:date;
 if(!single&&['weekly','work'].includes(fields.repeat)&&!occurs(fields,selected)){
   selected=range(7).map(i=>add(date,i)).find(d=>occurs(fields,d))||date;
 }
 if(groupFilter&&groupFilter!==(fields.group||'none'))groupFilter='';
 if(!save())return;
 closeSheet();draw();if(lead>=0){
  if((single||fields.repeat==='none')&&new Date(date+'T'+start).getTime()-lead*60000<=Date.now())toast('已保存，提醒时间已过');
  else ask();
 }
 });
 }catch(e){toast(e.message)}
}
