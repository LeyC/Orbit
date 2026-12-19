'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 search:'M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z',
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
const btn=(i,label,action,cls='ib',size=20,caption='')=>`<button type="button" class="${cls}" aria-label="${esc(label)}" title="${esc(label)}" onclick="${esc(action)}">${icon(i,size)}${esc(caption)}</button>`;

Object.assign(icons,{
 home:'M3 10l9-7 9 7v10h-6v-7H9v7H3Z',
 grid:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
 lines:'M3 5h18M3 12h18M3 19h18',history:'M3 10A9 9 0 1 1 5 18M3 4v6h6M12 8v5l3 2',
 stop:'M6 6h12v12H6z',save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 leaf:'M20 3Q5 4 5 13a6 6 0 0 0 6 6Q20 19 20 3ZM3 21l11-11',
 star:'M12 2l3 6 7 2-5 5 1 7-6-4-6 4 1-7-5-5 7-2Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 archive:'M3 4h18v5H3zM5 9v11h14V9m-9 4h4',pin:'M12 21v-5M6 15l3-5V4H7h10-2v6l3 5Z'
});
const names=labels(()=>({home:ui('首页',"Home"),plan:ui('日历',"Calendar"),timer:ui('计时',"Timers"),days:ui('计日',"Dates"),settings:ui('设置',"Settings")}));
const themes=labels(()=>([
 [ui('松林',"Pine"),'#f5f6f1','#ffffff','#1d5947','#ddefb4','#1b332c','#62746c','#e5eae3','#e8efe8'],
 [ui('杏茶',"Apricot"),'#faf5ef','#fffefd','#9b4927','#fbd9a9','#442d22','#877063','#eee3d7','#f4e6db'],
 [ui('雾蓝',"Mist"),'#f1f5fb','#ffffff','#355da6','#d1e3ff','#182e4c','#62748c','#dee6f1','#e4ecfb'],
 [ui('暮色',"Dusk"),'#161e21','#222e32','#97d9bc','#385950','#edf6f3','#a4b8b5','#354347','#2d4142'],
 [ui('樱花',"Blossom"),'#fff4f6','#ffffff','#a83561','#ffdae6','#50273a','#875566','#f0dee5','#f8e7ec'],
 [ui('薰衣草',"Lavender"),'#f6f3fc','#ffffff','#654c99','#e6d8ff','#342647','#746684','#e6def0','#eee8f9'],
 [ui('奶油',"Cream"),'#faf7ea','#fffef9','#74543c','#fbe5ab','#433529','#7c6d58','#efe9d2','#f5eedb'],
 [ui('极夜',"Midnight"),'#000000','#151618','#dededf','#3d4046','#ffffff','#b1b4b9','#313239','#282a2f']
]));
const swatches=[
 ['#deefe5','#235e47','#47906f'],['#ffebd9','#924a20','#df8748'],['#e5e9ff','#40478c','#7e84cb'],['#fce4e8','#923b55','#d5718d'],['#dcf0f9','#23597b','#5b9fc2'],['#f5efcd','#725817','#cba13d'],
 ['#fee0dc','#9b312c','#d84440'],['#f8d9e5','#85204e','#ae3268'],['#f7e2fc','#80378b','#bc65cb'],['#eadffd','#5f3691','#8353c2'],['#e2e4fb','#333c80','#484ba1'],
 ['#deebff','#235092','#366fce'],['#d4f4f6','#106376','#15a4be'],['#d1f3ee','#125d55','#0a8678'],['#e9f3d0','#50651d','#8ca937'],['#fcf3c9','#705413','#e9bf21'],
 ['#ffe1cf','#933212','#ea5d1a'],['#f3e6d9','#6e4330','#a56b50'],['#e1e9ef','#354353','#60758b'],['#e4e4e8','#292a30','#35363e']
];
const categoryColorNames=[
 ['松绿','Jade'],['杏橙','Apricot'],['藤紫','Periwinkle'],['蔷薇','Rose'],['天蓝','Sky'],['琥珀','Amber'],
 ['朱红','Vermilion'],['莓红','Berry'],['兰紫','Orchid'],['紫罗兰','Violet'],['靛青','Indigo'],
 ['钴蓝','Cobalt'],['湖蓝','Cyan'],['青碧','Teal'],['草绿','Lime'],['明黄','Sunflower'],
 ['焰橙','Tangerine'],['栗棕','Chestnut'],['蓝灰','Slate'],['墨黑','Ink']
];
const ink=n=>{const [bg,fg,dot]=swatches[n]||swatches[0];return `--tint:${dark?fg+'88':bg};--ink:${dark?bg:fg};--dot:${dot}`};
const N=window.Rixu;

let db,rev,pg,view,selected=today(),dark,compact,sortDays=false,expanded=false,lastDayShown=today();
let modalKind='',focusId='',byTime=false,showDone=false,painted='',userAssets={},monoOffset=0,boot=-1;
const main=$('main'),modal=$('modal'),pref=()=>db.prefs,copy=x=>JSON.parse(JSON.stringify(x));
const key='rixu-demo-v3';
function syncClock(){
 if(N&&typeof N.mono==='function'){boot=N.boot();monoOffset=N.mono()-performance.now()}
}
function active(){return pref().order.filter(k=>!pref().hidden.includes(k))}
let toastTimer;
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2900)}
function showSheet(kind,title,body,footer='',prepare=null){
 stopPull();
 // Mount the dialog once. Swap form content (including its listeners) synchronously.
 const inside=document.createElement('div');
 inside.id='inside';inside.innerHTML=body;
 const previous=modalKind;
 if(previous==='timer')closeAlertEditor();
 let sheet=modal.firstElementChild;
 const from=previous&&previous!==kind&&sheet&&canMove()?sheet.getBoundingClientRect():null;
 if(!sheet){
  sheet=document.createElement('section');sheet.className='sheet';
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');
  sheet.innerHTML=`<div class="handle"></div><div class="sheethead"><h2></h2>${btn('close',ui('关闭',"Close"),'closeSheet()','ib light')}</div><div id="inside"></div><div class="sheetfoot"></div>`;
 }
 const old=sheet.querySelector('#inside'),bar=sheet.querySelector('.sheetfoot');
 const scroll=modalKind===kind?old.scrollTop:0;
 sheet.dataset.kind=kind;sheet.setAttribute('aria-label',title);
 sheet.querySelector('.sheethead h2').textContent=title;
 if(prepare)prepare(inside);
 // Wrap controls before the first measurement, including refreshes of this sheet.
 inside.querySelectorAll(choiceSelector).forEach(enhanceChoice);
 old.replaceWith(inside);
 bar.innerHTML=footer;bar.hidden=!footer;
 if(!sheet.parentNode)modal.appendChild(sheet);
 modalKind=kind;
 if(!previous)openLayer(modal);
 else if(previous!==kind)swapSheet(sheet,from,inside);
 if(scroll)inside.scrollTop=scroll;
}
function closeSheet(){if(failedWrite)return;if(modalKind==='timer'||modalKind==='arrivalStyle')closeAlertEditor();if(modalKind==='restore'){staged=null;if(N)N.discard()}modalKind='';closeLayer(modal)}
modal.onclick=e=>{if(e.target===modal)closeSheet()};

function goBack(){
 if(!$('arrivals').hidden){dismissArrivals();return true}
 if(typeof choosing!=='undefined'&&choosing){closeChoices();return true}
 if(failedWrite)return true;
 if(rescue&&!modalKind)return false;
 if(isShown($('question'))){decide(false);return true}
 if(modalKind){closeSheet();return true}
 if(focusId){exitFocus();return true}
 if(pg==='plan'&&byTime){byTime=false;draw(true);return true}
 if(sortDays){sortDays=false;draw();return true}
 if(pg!==(active()[0]||'settings')){go(active()[0]||'settings');return true}
 return false;
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')goBack()});
function go(p){
 stopPull();
 cancelCardTap();
 if(rescue||failedWrite)return;
 if(isShown($('question')))dismissPrompt();
 if(pg!==p)groupFilter='';
 closeSheet();if(focusId)exitFocus();
 if(pg===p&&p==='plan'){select(today());return}
 byTime=false;pg=p;sortDays=false;draw(true);
}
// Keep full page titles and accessible labels. Use familiar shorter tab names on small screens.
function tabName(p){
 const compact={de:{settings:'Optionen'},fr:{plan:'Agenda'},es:{plan:'Agenda',timer:'Reloj'}};
 return (compact[locale]||{})[p]||names[p]
}
function draw(top=false){
 if(rescue||failedWrite)return;
 const y=top?0:main.scrollTop;
 const homePos=!top&&pg==='home'&&painted===pg?homePosition():null;
 const slide=painted===pg?null:prepareSlide(painted,pg);
 applyTheme();
 nav.innerHTML=visiblePages().map(p=>`<button aria-label="${names[p]}" class="${pg===p?'current':''}" ${pg===p?'aria-current="page"':''} onclick="go('${p}')"><span>${pg===p?'<i class="navMarker"></i>':''}${icon((pref().nav||{})[p]||p,22)}</span>${tabName(p)}</button>`).join('');
 main.innerHTML=`<div class="wrap">${pageContent(pg)}</div>`;
 painted=pg;main.scrollTop=y;paintClocks();
 if(homePos)restoreHomePosition(homePos);
 if(pg==='plan')bindDrag();
 if(pg==='timer')bindTimerOrder();
 finishSlide(slide);
 if(pg==='settings')requestSettingsInfo();
 if(!N&&window.refreshPreview)window.refreshPreview();
}
function resumeApp(page='',day='',id=''){
 if(failedWrite)return;
 syncLanguage();
 if(rescue){recoveryPage();return}
 syncClock();
 if(N&&rev!==N.revision()&&!read())return;
 if(page==='pin'){
  go('timer');pinPrompt(id.split('.').map(key=>db.history.find(x=>x.quick&&x.id===key&&(!day||x.start===Number(day)))).filter(Boolean))
 }else if(page==='stop'||page==='edit'){
  const x=byID(allTimers(),id);
  go('timer');
  if(x&&x.started&&String(x.started)===day){if(page==='edit')timerForm(id);else finish(id)}
  else toast(ui('本次计时已经结束',"This session has ended"));
 }else if(page&&pageIds.includes(page)){
  go(page);
  if(page==='plan'){groupFilter='';selected=day||today();view='day';showDone=true;draw(true)}
  const row=id&&document.querySelector(`[data-id="${id}"]`);
  if(row)row.scrollIntoView({block:'center'});
 }else draw();
 if(modalKind==='access')modal.querySelector('#permissions').innerHTML=permissionRows();
 if(modalKind==='timer'||modalKind==='arrivalStyle')syncAlertForm(true);
 if(focusId&&N)N.focusMode(true);
 if(modalKind==='storage')storageForm();
 if(modalKind==='widgetMenu')widgetMenu();
}
function move(array,i,step){if(i+step>=0&&i+step<array.length)[array[i],array[i+step]]=[array[i+step],array[i]]}
const md=s=>localized()?formatted(s,'date'):english?monthName(s)+" "+Number(s.slice(-2)):`${local(s).getMonth()+1} ${ui("月","Month")} ${local(s).getDate()} ${ui("日","Day")}`;
const short=s=>localized()?formatted(s,'numeric'):`${+s.slice(5,7)}.${+s.slice(8)}`;
const full=s=>localized()?formatted(s,'full'):english?md(s)+", "+s.slice(0,4):s.slice(0,4)+ui(' 年 '," yr ")+md(s);
const labelDay=s=>s===today()?ui('今天',"Today"):s===add(today(),1)?ui('明天',"Tomorrow"):s===add(today(),-1)?ui('昨天',"Yesterday"):md(s);
const byID=(arr,id)=>arr.find(x=>x.id===id);
const plus=action=>btn('plus',ui('新建',"Add"),action,'ib solid',25);
function pageHead(title,sub,actions=''){return `<header><div><h1>${title}</h1><p>${sub}</p></div><div class="row">${actions}</div></header>`}
function art(){
 return `<svg aria-hidden="true" viewBox="0 0 190 110" class="land"><circle cx="119" cy="37" r="21" fill="#ffc379"/><path fill="#c8dd9d" d="M0 110Q46 27 116 61T200 44V110Z"/><path fill="#6da486" d="M25 111Q59 83 105 81T200 37V112Z"/><path d="M40 111Q78 54 200 88V114Z" fill="#23604f"/><path d="M135 114Q68 93 112 81T97 56Q138 65 122 76T164 111" fill="#f2edca"/><g fill="#184f42"><path d="M151 74v-8q-23 1 0-48 22 46 3 47v9ZM67 85v-7Q50 77 67 44q17 31 2 34v7Z"/><path d="M41 37q6-2 10 4 0-7 6-9M76 23q4-2 6 3 2-6 6-6" fill="none" stroke="#31584d" stroke-width="2" stroke-linecap="round"/></g></svg>`;
}
const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1900-01-01'&&iso(local(s))===s;
const field=(label,control,cls='')=>`<label class="field ${cls}"><span>${label}</span>${control}</label>`;
const input=(id,value,type='text',attr='')=>`<input id="${id}" type="${type}" value="${esc(value)}" ${attr}>`;
const options=(pairs,value)=>pairs.map(([k,n])=>`<option value="${k}" ${String(k)===String(value)?'selected':''}>${n}</option>`).join('');
const dropdown=(id,pairs,value,action='')=>`<select id="${id}" onchange="${action}">${options(pairs,value)}</select>`;
const switcher=(id,label,on,action)=>`<label class="switchrow"><span>${label}</span><input id="${id}" type="checkbox" ${on?'checked':''} onchange="${action}"><i></i></label>`;
const val=id=>$(id).value.trim();
const shown=(id,yes)=>$(id).hidden=!yes;
const actionBar=(onSave,id,remove,text=ui('保存',"Save"))=>`${id?btn('trash',ui('删除',"Delete"),remove,'ib danger'):''}<button class="primary" onclick="${onSave}">${text}</button>`;
const titleInput=(x,hint)=>input('name',x.name,'text',`maxlength="60" placeholder="${hint}" class="titleInput" autocomplete="off"`);
function colorPicker(n,expanded=false){
 const choices=expanded?swatches:swatches.slice(0,6);
 return `<div class="row palette${expanded?' categoryTones':''}">${choices.map((s,i)=>{
  const label=ui(...categoryColorNames[i]);
  return `<label style="background:${s[2]}" title="${label}"><input type="radio" name="tone" aria-label="${label}" value="${i}" ${i===n?'checked':''}><span>${icon('check',18)}</span></label>`
 }).join('')}</div>`
}
const tone=()=>+document.querySelector('[name="tone"]:checked').value;
const rules=labels(()=>([['none',ui('不重复',"Never")],['daily',ui('每天',"Daily")],['work',ui('周一至周五',"Weekdays")],['weekly',ui('每周 · 指定星期',"Weekly · Choose days")],['monthly',ui('每月',"Monthly")],['yearly',ui('每年',"Yearly")],['interval',ui('每隔 N 天',"Every N days")]]));
function repeatForm(x,base='date'){
 let days=x.days&&x.days.length?x.days:[weekDay(x[base]||x.date)];
 return `${field(ui('重复周期',"Repeat"),dropdown('repeat',rules,x.repeat||'none','repeatChange()'))}
 <div id="weekly" class="weekday">${weekdays().map((n,i)=>`<label><input type="checkbox" name="week" value="${i}" ${days.includes(i)?'checked':''}><span>${n}</span></label>`).join('')}</div>
 <div id="interval">${field(ui('重复间隔（天）',"Interval (days)"),input('every',x.every||2,'number','min="1" max="999"'))}</div>
 <div id="untilWrap">${field(ui('重复至（留空为长期）',"Until (optional)"),dateInput('until',x.until||''))}<p class="tip" id="ruleHint"></p></div>`;
}
function repeatChange(){
 let rule=val('repeat');shown('weekly',rule==='weekly');shown('interval',rule==='interval');shown('untilWrap',rule!=='none');
 $('ruleHint').textContent=['monthly','yearly'].includes(rule)?ui('如当月没有对应日期，将在该月最后一天重复。',"If the day is missing, the last day of the month is used."):'';
}
function readRule(start){
 let repeat=val('repeat'),days=Array.from(document.querySelectorAll('[name=week]:checked'),e=>+e.value),every=+val('every'),until=repeat==='none'?'':val('until');
 if(repeat==='weekly'&&!days.length)throw Error(ui('请至少选择一个星期',"Select at least one weekday"));
 if(repeat==='interval'&&!(Number.isInteger(every)&&every>0&&every<=999))throw Error(ui('请输入 1 到 999 天的重复间隔',"Choose 1–999 days"));
 if(until&&(!validDate(until)||until<start))throw Error(ui('重复截止日期不能早于开始日期',"The end date must be on or after the first date"));
 let r={repeat,days,every,until};
 if(until&&['work','weekly'].includes(repeat)&&!range(7).some(i=>occurs({...r,date:start},add(start,i))))throw Error(ui('这段时间内没有符合重复条件的日期',"No dates match this recurrence."));
 return r;
}
let alertRequestId=0,settingsRequest=0,settingsInfo=null;
function directAccessInfo(settings){
 const data={};
 const keys=['allowed','exact','fullAllowed','overlayAllowed','timerChannelHigh','alarmMuted'];
 if(!settings)keys.push('hasMotor','usingMedia','quietMode');
 for(const k of keys)if(N[k])data[k]=k==='usingMedia'?N.usingMedia(true):N[k]();
 return data
}
function requestSettingsInfo(){
 if(N&&N.requestAlertInfo&&pg==='settings')N.requestAlertInfo(settingsRequest=++alertRequestId,true)
}
function receiveAlertInfo(id,data){
 if(id===settingsRequest){
  settingsInfo=data;
  const panel=main.querySelector('#permissions'),report=main.querySelector('#report');
  if(pg!=='settings'||!panel)return;
  panel.innerHTML=permissionRows(data);
  if(report)report.textContent=data.report||'';
  return
 }
 const fields=$('alertFields');
 if(!fields||fields.infoId!==id||!isShown(modal))return;
 fields.accessInfo=data;
 if(!fields.hidden)paintAlertInfo(data)
}
function permissionRows(data){
 if(!N)return ui('<p class="tip">电脑预览只演示界面，安卓安装版可开启系统通知和精确闹钟。</p>',"<p class=\"tip\">Use the Android app to enable notifications and exact alarms.</p>");
 const settings=pg==='settings'&&modalKind!=='access';
 if(!data)data=settings&&N.requestAlertInfo?(settingsInfo||{}):directAccessInfo(true);
 const rows=[['notify',ui('通知栏提醒','Notifications'),data.allowed,'bell'],['exact',ui('闹钟和提醒','Alarms & reminders'),data.exact,'clock']];
 if(settings){
  if(data.allowed!==false)rows.push(['progressChannel',ui('计时进度与锁屏显示','Timer lock screen'),true,'clock',ui('系统设置','Settings')]);
  if(N.fullAllowed)rows.push(['full',ui('锁屏全屏提醒','Lock-screen alerts'),data.fullAllowed,'expand']);
  if(N.overlayAllowed)rows.push(['overlay',ui('在其他应用上层显示','Display over other apps'),data.overlayAllowed,'clone']);
  if(data.allowed&&data.timerChannelHigh===false)rows.push(['timerChannel',ui('计时通知优先级','Timer alert priority'),false,'bell',ui('去设置','Settings')]);
  if(data.alarmMuted)rows.push(['volume',ui('闹钟音量为零','Alarm volume is off'),false,'bell',ui('去调整','Adjust')]);
 }
 return rows.map(([kind,title,on,symbol,action])=>`<button class="line" data-access="${kind}" onclick="N.authorize('${kind}')" ${on==null||on&&['exact','full'].includes(kind)?'disabled':''}>${icon(symbol)}<b>${title}</b><span class="${on===false?'warn':''}">${on==null?'…':action||(on?ui('已允许','Allowed'):ui('去开启','Enable'))}</span>${icon('right',16)}</button>`).join('')
}
function ask(){
 if(N&&!sessionAsked&&(!N.allowed()||!N.exact())){
   sessionAsked=true;
   showSheet('access',ui('开启提醒',"Enable reminders"),`<p class="bodycopy">${ui("开启通知，才能在通知栏看到提醒。允许精确闹钟有助于按时提醒，未开启时系统可能延后送达。","Allow notifications to receive alerts. Grant exact alarm access to reduce delays.")}</p><div id="permissions">${permissionRows()}</div>`,`<button class="primary" onclick="closeSheet()">${ui("完成","Done")}</button>`);
 }
}
let sessionAsked=false;
function arrows(i,len,f){
 return `<div class="row tight">${i?btn('up',ui('上移',"Move up"),`${f}(${i},-1)`,'ib',17):''}${i<len-1?btn('down',ui('下移',"Move down"),`${f}(${i},1)`,'ib',17):''}</div>`;
}
const navLine=(ico,name,action,after='')=>`<button class="line" onclick="${action}">${icon(ico)}<b>${name}</b><span>${after}</span>${icon('right',16)}</button>`;
function rangeInput(id,label,number,min,max,step,unit,change){
 return `<label class="slider"><span>${label}<b id="${id}Val">${number}${unit}</b></span>${input(id,number,'range',`min="${min}" max="${max}" step="${step}" oninput="$('${id}Val').textContent=this.value+'${unit}';${change}"`)}</label>`;
}
