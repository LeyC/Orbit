'use strict';

// Dates stay in local civil time (YYYY-MM-DD) throughout; never parse a
// date-only value as a UTC instant. The button is the form value.
function civilLabel(s){
 return localized()?formatted(s,'full'):english?`${monthName(s)} ${+s.slice(-2)}, ${s.slice(0,4)}`:`${s.slice(0,4)}年${+s.slice(5,7)}月${+s.slice(8)}日`
}
function civilWeek(s){return (english?'':'周')+weekdays()[weekDay(s)]}
function dateCaption(id,s){
 const small=id==='alertDate'||id==='logDate';
 const blank=id==='logDate'?ui('全部日期','All dates'):ui('不设截止日期','No end date');
 const label=!s?blank:small?s:civilLabel(s);
 return `${icon('plan',18)}<b>${esc(label)}</b>${s&&!small?`<small>${civilWeek(s)}</small>`:''}${small?'':icon('down',16)}`
}
function dateInput(id,s,source=''){
 return `<button class="dateValue" type="button" aria-haspopup="dialog" data-source="${esc(source)}" id="${id}" value="${esc(s)}" onclick="pickDate(this)">${dateCaption(id,s)}</button>`
}
function setDateField(id,s,notify=false){
 const field=$(id);
 field.value=s;field.innerHTML=dateCaption(id,s);
 if(notify)field.dispatchEvent(new Event('change',{bubbles:true}))
}
function typedDate(raw){
 const m=/^(\d{4})(?:[-./](\d{1,2})[-./](\d{1,2})|(\d{2})(\d{2}))$/.exec(raw.trim());
 return m?`${m[1]}-${pad(m[2]||m[4])}-${pad(m[3]||m[5])}`:''
}
function dateChoices(id,base,start,past){
 if(id==='rollTo')return [[start,ui('次日','Next day')],[add(start,2),ui('三天后','+3 days')],[add(start,6),ui('一周后','+1 week')]];
 if(id==='jump')return [[nearPlanDay(base,-1),ui('上个日程日','Previous')],[today(),ui('今天','Today')],[nearPlanDay(base,1),ui('下个日程日','Next')]];
 if(id==='until')return [[add(start,7),ui('一周后','+1 week')],[monthShift(start,1),ui('一月后','+1 month')],[monthShift(start,12),ui('一年后','+1 year')]];
 if(past)return [[add(today(),-7),ui('一周前','Last week')],[add(today(),-1),ui('昨天','Yesterday')],[today(),ui('今天','Today')]];
 return [[today(),ui('今天','Today')],[add(today(),1),ui('明天','Tomorrow')],[add(today(),7),ui('一周后','Next week')]]
}

// Reuse the confirmation layer so a date dialog never unmounts the parent
// editor or discards its scroll position, unsaved fields or validation hooks.
function pickDate(field=null){
 if(failedWrite||rescue||isShown($('question')))return;
 stopPull();cancelCardTap();
 const id=field?field.id:'jump',jump=id==='jump',history=id==='logDate',until=id==='until';
 const past=id==='date'&&modalKind==='date'&&val('mode')==='up';
 const todayKey=today(),base=jump?selected:field.value;
 const dates=history?[...new Set(db.history.map(x=>iso(new Date(x.end))).filter(validDate))].sort():[];
 if(history&&!dates.length)return;
 const source=field?field.dataset.source:'';
 const first=until?val(modalKind==='date'?'alertDate':'date'):id==='rollTo'&&validDate(source)?add(source,1):'';
 if(first&&!validDate(first))return toast(ui('日期超出可选范围','Date out of range'));
 const min=history?dates[0]:validDate(first)?first:'1900-01-01';
 const max=history?dates[dates.length-1]:past?todayKey:'9999-12-31';
 const available=new Set(dates),months=[...new Set(dates.map(d=>d.slice(0,7)))];
 const allowed=s=>validDate(s)&&s>=min&&s<=max&&(id!=='moveTo'||s!==source)&&(!history||available.has(s));
 const hasPeriod=key=>key>=min.slice(0,key.length)&&key<=max.slice(0,key.length)&&(!history||months.some(m=>m.startsWith(key)));
 const start=history?max:until||id==='rollTo'?min:todayKey;
 let choice=allowed(base)?base:start,viewMonth=choice.slice(0,7),mode='days',yearPage=0;
 const title=jump?ui('前往日期','Go to date'):field.parentElement.querySelector('span').textContent.split(/[（(]/)[0].trim();
 const choices=history?dates.slice(-3).reverse().map(d=>[d,d===todayKey?ui('今天','Today'):d.slice(0,4)===todayKey.slice(0,4)?short(d):d.slice(2).replace(/-/g,'.')]):dateChoices(id,base,min,past);
 const opener=field||document.activeElement,layer=$('question');
 if(document.activeElement)document.activeElement.blur();
 const toggleText=ui('键盘输入','Type a date'),toggleDays=ui('日历选择','Use calendar');
 layer.innerHTML=`<div class="dateDialog${jump?' jumpPicker':''}" role="dialog" aria-modal="true" aria-labelledby="pickerTitle">
  <div class="pickHead">
   <div><span id="pickerTitle">${esc(title)}</span>
    <div id="pickSummary" aria-live="polite"></div>
   </div>
   <button type="button" class="pickMode ib light" aria-label="${toggleText}">${icon('edit',19)}</button>
  </div>
  <div class="pickBody">
   <div class="pickCalendar">
    <div class="dateShortcuts">${choices.map(([s,label])=>`<button type="button" class="mini" data-fast="${s}" ${allowed(s)?'':'disabled'}>${label}</button>`).join('')}</div>
    <div class="pickNav"></div>
    <div class="pickArea"></div>
    ${jump?`<div class="peekHint">${ui('长按日期预览日程','Hold a date to preview events')}</div>`:''}
   </div>
   ${jump?'<div class="dayPeek" hidden></div>':''}
   <div class="pickManual" hidden>
    <label class="field"><span>${ui('年 / 月 / 日','Year / Month / Day')}</span>
     <input id="pickerText" inputmode="numeric" autocomplete="off" placeholder="YYYY-MM-DD" maxlength="10" enterkeyhint="done" aria-describedby="pickMessage">
    </label>
    <p id="pickMessage" aria-live="polite"></p>
   </div>
  </div>
  <div class="pickFoot">
   ${until||history?`<button type="button" class="pickClear">${history?ui('全部日期','All dates'):ui('不限','No end')}</button>`:''}
   <button type="button" class="pickCancel" id="no">${ui('取消','Cancel')}</button>
   <button type="button" class="pickOK" id="yes">${ui('确定','OK')}</button>
  </div>
 </div>`;
 const dialog=layer.firstElementChild,find=s=>dialog.querySelector(s);
 const nav=find('.pickNav'),area=find('.pickArea'),toggle=find('.pickMode'),input=$('pickerText'),ok=$('yes');
 const yr=()=>+viewMonth.slice(0,4);
 const preview=find('.dayPeek'),calendar=find('.pickCalendar'),cancel=$('no'),body=find('.pickBody');
 let peekDate='',scrollBeforePeek=0,lastBase='';
 function heading(s){
  $('pickSummary').innerHTML=`<b>${civilLabel(s)}</b><span>${civilWeek(s)}</span>`
 }
 function summarize(){
  heading(choice);
  if(jump&&lastBase!==choice){
   const targets=lastBase?dateChoices(id,choice,min,past):choices;
   lastBase=choice;
   dialog.querySelectorAll('[data-fast]').forEach((b,i)=>{
    const [d,label]=targets[i],enabled=allowed(d);
    b.disabled=!enabled;b.dataset.fast=d;
    const hint=enabled?(d.slice(0,4)===choice.slice(0,4)?md(d):d):ui('暂无','None');
    b.innerHTML=`<b>${label}</b><small>${hint}</small>`;
    b.setAttribute('aria-label',label+' · '+(enabled?civilLabel(d):hint))
   })
  }
  for(const b of dialog.querySelectorAll('[data-fast]'))b.setAttribute('aria-pressed',String(b.dataset.fast===choice))
 }
 function peek(s){
  if(!jump||mode!=='days'||peekDate||!allowed(s)||!dialog.isConnected||!isShown(layer))return;
  const items=visibleTasks(s),done=items.filter(x=>complete(x,s)).length;
  const total=countLabel(items.length,'项安排','event');
  const status=done?` · ${ui('已完成 ','Done ')}${done}`:'';
  peekDate=s;scrollBeforePeek=body.scrollTop;
  const box=getComputedStyle(calendar);
  preview.style.minHeight=calendar.offsetHeight+parseFloat(box.marginTop)+parseFloat(box.marginBottom)+'px';
  preview.innerHTML=`<div class="peekCount">${total}${status}</div>`+(items.length?items.map(x=>{
   const when=x.start?x.start+' – '+x.finish:ui('未定时间','Anytime');
   return `<div class="peekItem" style="${ink(taskColor(x))}"><span class="dot"></span><div><b>${esc(x.name)}</b><small>${esc(when)}${groupStamp(x)}</small></div>${complete(x,s)?icon('check',18):''}</div>`
  }).join(''):`<p class="tip">${ui('当天没有安排','No events on this day')}</p>`);
  calendar.hidden=toggle.hidden=true;preview.hidden=false;body.scrollTop=0;
  $('pickerTitle').textContent=ui('日程预览','Day preview');heading(s);
  cancel.textContent=ui('返回','Back');ok.textContent=ui('前往','Go to date');
  dialog.focus({preventScroll:true})
 }
 function backToMonth(){
  const s=peekDate;peekDate='';
  preview.hidden=true;calendar.hidden=toggle.hidden=false;body.scrollTop=scrollBeforePeek;
  $('pickerTitle').textContent=title;heading(choice);
  cancel.textContent=ui('取消','Cancel');ok.textContent=ui('确定','OK');
  find(`[data-date="${s}"]`).focus({preventScroll:true})
 }
 function navTarget(dir){
  if(mode==='years'){
   const firstYear=yearPage+dir*20;
   return firstYear+19>=+min.slice(0,4)&&firstYear<=+max.slice(0,4)?firstYear:null
  }
  if(mode==='months'){
   const y=yr()+dir;
   return y>=+min.slice(0,4)&&y<=+max.slice(0,4)?String(y)+viewMonth.slice(4):null
  }
  if(history)return (dir<0?[...months].reverse():months).find(m=>dir<0?m<viewMonth:m>viewMonth)||null;
  const s=monthShift(viewMonth+'-01',dir);
  return validDate(s)&&hasPeriod(s.slice(0,7))?s.slice(0,7):null
 }
 function dayGrid(){
  const firstDay=monday(viewMonth+'-01');
  const labels=weekdays().map(w=>`<span>${w}</span>`).join('');
  const cells=range(42).map(i=>{
   const s=add(firstDay,i);
   if(!validDate(s))return '<span></span>';
   const enabled=allowed(s),outside=!s.startsWith(viewMonth);
   return `<button type="button" class="pickDay${outside?' adjacent':''}" data-date="${s}" aria-label="${s}" aria-pressed="${s===choice}" ${s===todayKey?'aria-current="date"':''} ${enabled?'':'disabled'}>
    <i>${+s.slice(-2)}</i>${jump?scheduleDots(visibleTasks(s),s):''}</button>`
  }).join('');
  return `<div class="pickWeek">${labels}</div><div class="pickDays">${cells}</div>`
 }
 function render(dir=0){
  const years=mode==='years',days=mode==='days';
  if(area.lastElementChild)cancelMove(area.lastElementChild);
  const navLabel=days?ui('月','month'):years?ui('组年份','20 years'):ui('年','year');
  const arrow=n=>`<button class="pickArrow" type="button" data-shift="${n}" aria-label="${(n<0?ui('上一','Previous '):ui('下一','Next '))+navLabel}" ${navTarget(n)==null?'disabled':''}>${icon(n<0?'left':'right',19)}</button>`;
  const year=`<button class="pickPeriod" data-mode="years" aria-expanded="${years}">${years?`${yearPage} – ${yearPage+19}`:yr()+ui('年','')}${icon(years?'up':'down',15)}</button>`;
  const month=years?'':`<button class="pickPeriod" data-mode="months" aria-expanded="${!days}">${english?monthName(viewMonth):+viewMonth.slice(5)+'月'}${icon(days?'down':'up',15)}</button>`;
  nav.innerHTML=`<div aria-live="polite">${english&&!['ko','ja','zh-Hant'].includes(locale)?month+year:year+month}</div>${arrow(-1)}${arrow(1)}`;
  area.dataset.mode=mode;
  if(days)area.innerHTML=dayGrid();
  else{
   area.innerHTML=`<div class="pickPeriods">${range(years?20:12).map(i=>{
    const key=years?String(yearPage+i):yr()+'-'+pad(i+1);
    const label=years?key:english?monthName(key):i+1+'月';
    return `<button type="button" data-period="${key}" aria-pressed="${viewMonth.startsWith(key)}" ${hasPeriod(key)?'':'disabled'}>${label}</button>`
   }).join('')}</div>`
  }
  if(dir)arrive(area.lastElementChild,dir*16,0,155);
  summarize()
 }
 function shiftBy(dir){
  const target=navTarget(dir);if(target==null)return;
  if(mode==='years')yearPage=target;
  else viewMonth=target;
  render(dir)
 }
 function choose(s){
  if(!allowed(s))return;
  choice=s;mode='days';
  const next=s.slice(0,7),dir=next===viewMonth?0:next<viewMonth?-1:1;
  viewMonth=next;render(dir)
 }
 function checkText(){
  const v=typedDate(input.value),valid=allowed(v);
  ok.disabled=!valid;
  let msg=ui('输入 8 位数字，例如 20080229','Enter 8 digits, e.g. 20080229');
  if(valid){choice=v;summarize();msg=ui('可直接输入 8 位数字，自动添加分隔符。','Type 8 digits to add separators automatically.')}
  else if(input.value.replace(/\D/g,'').length>=8||v){
   msg=!validDate(v)?ui('日期无效，请检查年月日','Check the year, month and day'):
    history?ui('当天没有计时记录','No sessions on that date'):
    id==='moveTo'&&v===source?ui('请选择不同的日期','Choose another day'):
    past?ui('不能晚于今天','Choose today or an earlier date'):
    ui('不能早于 ','Choose a date on or after ')+min
  }
  $('pickMessage').textContent=msg;$('pickMessage').classList.toggle('error',!valid&&!!v);
  input.setAttribute('aria-invalid',String(!valid&&!!v));
  return valid
 }
 function manual(on){
  find('.pickCalendar').hidden=on;find('.pickManual').hidden=!on;
  toggle.innerHTML=icon(on?'plan':'edit',19);toggle.setAttribute('aria-label',on?toggleDays:toggleText);
  ok.disabled=false;
  if(on){
   mode='text';input.value=choice;checkText();
   input.focus({preventScroll:true});input.select()
  }else{
   input.blur();choose(choice)
  }
 }
 input.oninput=()=>{
  const s=input.value;
  if(/^\d{8}$/.test(s))input.value=typedDate(s);
  checkText()
 };
 function focusSource(){if(opener&&opener.isConnected)opener.focus({preventScroll:true})}
 function commit(s){
  if(jump)select(s);
  else if(field.isConnected)setDateField(id,s,true);
  focusSource()
 }
 questionYes=()=>{
  if(mode==='text'&&!checkText())return false;
  const target=peekDate||choice;
  if(!allowed(target))return false;
  commit(target)
 };
 questionNo=()=>{
  if(peekDate){backToMonth();return false}
  focusSource()
 };
 toggle.onclick=()=>manual(mode!=='text');
 ok.onclick=()=>decide(true);$('no').onclick=()=>decide(false);
 if(find('.pickClear'))find('.pickClear').onclick=()=>{commit('');dismissPrompt()};
 find('.dateShortcuts').onclick=e=>{
  const b=e.target.closest('[data-fast]');if(!b||b.disabled)return;
  choose(b.dataset.fast);if(jump)decide(true)
 };
 nav.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.shift){shiftBy(+b.dataset.shift);return}
  mode=mode===b.dataset.mode?'days':b.dataset.mode;
  if(mode==='years')yearPage=Math.floor(yr()/20)*20;
  render()
 };
 area.onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.date){
   const s=b.dataset.date;choose(s);
   if(!e.detail)find(`[data-date="${s}"]`).focus({preventScroll:true});
   return
  }
  if(mode==='years'){viewMonth=b.dataset.period+viewMonth.slice(4);mode='months'}
  else{viewMonth=b.dataset.period;mode='days'}
  render()
 };
 bindPickerSwipe(area,shiftBy,jump?peek:null);
 dialog.onkeydown=e=>{
  if(e.key==='Tab'){
   const tabs=[...dialog.querySelectorAll('button:enabled,input')].filter(b=>b.getClientRects().length);
   const next=tabs.indexOf(e.target)+(e.shiftKey?-1:1);
   if(next<0||next>=tabs.length){e.preventDefault();tabs[next<0?tabs.length-1:0].focus()}
  }else if(peekDate)return;
  else if(jump&&e.target.dataset.date&&e.shiftKey&&e.key==='F10'){e.preventDefault();peek(e.target.dataset.date)}
  else if(e.target===input&&mode==='text'&&e.key==='Enter'){e.preventDefault();if(checkText())decide(true)}
  else if((e.key==='PageUp'||e.key==='PageDown')&&mode!=='text'){e.preventDefault();shiftBy(e.key==='PageUp'?-1:1);toggle.focus({preventScroll:true})}
  else if(mode==='days'&&e.target.dataset.date&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
   const next=add(e.target.dataset.date,n);
   if(allowed(next)){choose(next);find(`[data-date="${next}"]`).focus({preventScroll:true})}
  }
 };
 render();openLayer(layer);
 dialog.tabIndex=-1;dialog.focus({preventScroll:true})
}
function bindPickerSwipe(area,shiftBy,peek){
 let start=null,block=false,hold;
 function stopHold(){clearTimeout(hold)}
 area.addEventListener('pointerdown',e=>{
  stopHold();block=false;
  start=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  const b=e.target.closest('.pickDay');
  if(peek&&start&&b&&!b.disabled){
   hold=setTimeout(()=>{
    if(!start||block||!b.isConnected)return;
    block=true;start=null;peek(b.dataset.date)
   },440)
  }
 });
 if(peek)area.addEventListener('contextmenu',e=>{
  const b=e.target.closest('.pickDay');if(!b)return;
  e.preventDefault();stopHold();
  if(!block&&!b.disabled){start=null;block=true;peek(b.dataset.date)}
 });
 area.addEventListener('pointermove',e=>{
  if(!start||start.id!==e.pointerId||block)return;
  const dx=Math.abs(e.clientX-start.x),dy=Math.abs(e.clientY-start.y);
  if(dx>8||dy>8)stopHold();
  if(dy>9&&dy>=dx){start=null;return}
  if(dx>10&&dx>dy*1.35){block=true;area.setPointerCapture(e.pointerId)}
 });
 // Prevent a horizontal fling from consuming the first tap on the new month.
 area.addEventListener('touchmove',e=>{
  if(start&&block&&e.cancelable)e.preventDefault()
 },{passive:false});
 area.addEventListener('pointercancel',()=>{stopHold();start=null});
 area.addEventListener('pointerleave',stopHold);
 area.addEventListener('pointerup',e=>{
  stopHold();
  if(!start||start.id!==e.pointerId)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  start=null;
  if(Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(dy)*1.4){
   block=true;shiftBy(dx<0?1:-1)
  }
 });
 area.addEventListener('click',e=>{
  if(block&&e.detail){e.stopImmediatePropagation();e.preventDefault()}
 },true)
}
