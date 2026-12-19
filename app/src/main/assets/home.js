
const sectionNames=labels(()=>({progress:ui('今日进度',"Daily progress"),focus:ui('今日计时',"Time today"),featured:ui('指定计日',"Pinned date"),running:ui('正在计时',"Active timers"),next:ui('下一项日程',"Next event"),agenda:ui('待办速览',"Task overview"),counter:ui('计日列表',"Date list"),quick:ui('快捷计时',"Quick timers")}));
const moduleIcons={progress:'task',focus:'timer',featured:'days',running:'clock',next:'plan',agenda:'lines',counter:'days',quick:'play'};
const widths=labels(()=>({1:ui('半宽',"Half"),2:ui('整行',"Full"),3:ui('加大',"Large")}));
const layoutFields=['modules','off','sizes','quickOff','featured','partNames'];
function partName(k,fallback=sectionNames[k]){return esc(pref().partNames[k]||fallback)}
function namePart(k){
 const p=pref();
 askFirst(ui('命名首页卡片',"Name home card"),field(sectionNames[k],input('partName',p.partNames[k]||'','text',ui('maxlength="12" placeholder="留空恢复默认名称"',"maxlength=\"12\" placeholder=\"Leave empty for default\"")))+
 ui('<p>名称会跟随布局方案保存，不影响原有日程、计日或计时器。</p>',"<p>Card names are saved with the layout. Your data is unchanged.</p>"),ui('保存',"Save"),()=>{
  const name=val('partName');
  if(name)pref().partNames[k]=name;else delete pref().partNames[k];
  resetLayoutLabel();if(save()){draw();homeForm(true)}
 })
}

function currentLayout(){
 const p=pref();return copy({modules:p.modules,off:p.off,sizes:p.sizes,quickOff:p.quickOff||[],featured:p.featured||'',partNames:p.partNames})
}
function resetLayoutLabel(){pref().layoutName=ui('自定义',"Custom")}
const builtins=labels(()=>([
 {name:ui('日常',"Daily"),modules:['progress','focus','featured','running','next','agenda','quick','counter'],sizes:{focus:1,featured:1},off:['counter']},
 {name:ui('工作',"Work"),modules:['next','focus','agenda','running','quick','progress','featured','counter'],sizes:{next:1,focus:1,agenda:3,running:2,progress:1},off:['counter','featured']},
 {name:ui('学习',"Study"),modules:['featured','focus','running','quick','agenda','next','progress','counter'],sizes:{featured:1,focus:1,running:3,quick:3},off:['next','progress','counter']}
]));
function homeTitle(label,action,mini=false){
 return `<div class="homeLabel"><h3>${label}</h3><button class="link" onclick="${action}">${mini?'':ui('查看',"View")}${icon('right',15)}</button></div>`;
}
function quickFace(seconds){return seconds>=3600?clock(seconds):clock(seconds).slice(3)}
function shortcutTime(x,s){
 return quickFace(!x.started&&!s.up?x.seconds:s.time)
}
function shortcutDetail(x,s){
 if(s.up)return modeNames.up;
 if(x.kind==='loop'){
  const label=s.rest?ui('休息','Rest'):ui('专注','Focus');
  return x.started?`${label} ${s.round}/${x.rounds}`:countLabel(x.rounds,'轮','round')
 }
 return x.started?'/ '+quickFace(x.seconds):''
}
function shortcut(x){
 const s=snap(x),k=x.id,paused=x.started&&!s.running&&!s.done;
 const action=s.running?ui('暂停','Pause'):paused?ui('继续','Resume'):s.done?ui('再来一次','Restart'):ui('开始','Start');
 return `<div class="quickClock${paused?' paused':''}" data-quick="${k}" style="${ink(x.color)}">
 <button type="button" class="quickToggle" onclick="run('${k}')" aria-label="${esc(action+' · '+x.name)}">
  <span class="quickName">${esc(x.name)}</span>
  <span class="quickRead"><strong data-quick-time="${k}">${shortcutTime(x,s)}</strong><small>${shortcutDetail(x,s)}</small></span>
  <span class="quickAct">${icon(s.running?'pause':s.done?'reset':'play',16)}${action}</span>
 </button>
 ${paused?`<button type="button" class="quickStop" onclick="finish('${k}')" aria-label="${esc(ui('停止并记录','Stop and log')+' · '+x.name)}">${icon('stop',16)}${ui('停止','Stop')}</button>`:''}
 </div>`
}
function updateShortcut(el,x,s){
 const time=shortcutTime(x,s),detail=shortcutDetail(x,s);
 if(el.textContent!==time)el.textContent=time;
 if(el.nextElementSibling.textContent!==detail)el.nextElementSibling.textContent=detail;
 el.parentNode.classList.toggle('wideTime',time.length+detail.length>13);
}
function runningControls(x){
 const k=x.id;
 return `<div class="runningControls"><button class="play" data-play="${k}" onclick="run('${k}')"></button>
 ${!x.since&&x.started?btn('stop',ui('停止并记录','Stop and log'),`finish('${k}')`,'ib light runningStop',18):''}</div>`
}
// Starting a timer adds a whole section above the shortcuts. Keep the
// currently visible row still, even when it is scrolled to the last timer.
function homePosition(){
 const rail=main.querySelector('.shortcuts');
 if(!rail)return null;
 const rect=rail.getBoundingClientRect(),view=main.getBoundingClientRect();
 return {left:rail.scrollLeft,top:rect.top,visible:rect.top<view.bottom&&rect.bottom>view.top}
}
function restoreHomePosition(pos){
 const rail=main.querySelector('.shortcuts');
 if(!rail)return;
 rail.scrollLeft=pos.left;
 if(pos.visible)main.scrollTop+=rail.getBoundingClientRect().top-pos.top
}
function homeView(){
 const s=today(),all=onDay(s),pending=all.filter(x=>!complete(x,s)),n=all.length-pending.length;
 const now=new Date(),time=hm(now.getHours()*60+now.getMinutes()),p=pref();
 const next=pending.find(x=>x.start&&x.finish>time);
 const running=allTimers().filter(x=>!!x.started);
 const quick=db.timers.filter(x=>!(p.quickOff||[]).includes(x.id));
 const plan=active().includes('plan'),timer=active().includes('timer'),days=active().includes('days');
 const logs=db.history.filter(x=>iso(new Date(x.end))===s),mins=Math.round(logs.reduce((sum,x)=>sum+x.ms,0)/60000);
 const feature=byID(db.dates,p.featured)||db.dates[0];
 const blocks={
 progress:small=>plan?`<section class="welcome dayHero"><div><small>${weekdayLabel(s)} · ${partName('progress')}</small>
 <h2>${all.length?(pending.length?english?pending.length+' left':ui('还剩 ',"Remaining ")+pending.length+ui(' 项'," items"):ui('今天全部完成',"All done today")):ui('今天还没有安排',"No plans today")}</h2>
 ${all.length?`<div class="meter"><i style="width:${n/all.length*100}%"></i></div><small>${ui("已完成","Completed")} ${n} / ${all.length}</small>`:`<button class="mini action" onclick="taskForm('',false,today())">${icon('plus',16)}${ui("添加安排","Add event")}</button>`}</div>${small?'':art()}</section>`:'',
 focus:small=>timer?`<button class="metric timeMetric" onclick="historyForm('${s}')"><span>${icon('timer',16)}<em>${partName('focus')}</em></span><div>${mins>=60?`<b>${Math.floor(mins/60)}</b> ${ui("时","hr")} `:''}<b>${mins%60}</b> ${ui("分","min")}</div><small>${ui("已记录","Logged")} ${countLabel(logs.length,"次","session")}</small></button>`:'',
 featured:small=>{if(!days)return '';const [w,v]=feature?dayText(feature):['',0];
 return `<button class="metric dateMetric" style="${ink(feature?feature.color:1)}" onclick="dayForm('${feature?feature.id:''}')"><span>${icon('days',16)}<em>${partName('featured',feature?feature.name:ui('重要日子',"Key dates"))}</em></span>
 <div>${feature?w+(v?` <b>${v}</b> ${dayUnit(v,w)}`:''):ui('添加计日',"Add date")}</div><small>${feature?full(targetOf(feature)):ui('选择想记住的日子',"Choose a date to remember")}</small></button>`},
 running:(small,large)=>timer&&running.length?homeTitle(partName('running'),"go('timer')",small)+`<div class="card runningBox">${running.slice(0,small?1:large?20:3).map(x=>`<div class="line${!x.since?' pausedRow':''}" style="${ink(x.color)}"><i class="dot"></i><button class="entryName" onclick="enterFocus('${x.id}')"><strong>${esc(x.name)}</strong><small data-stage="${x.id}"></small></button><b data-watch="${x.id}"></b>${runningControls(x)}</div>`).join('')}</div>`:'',
 next:small=>plan&&next?homeTitle(partName('next',next.start<=time?ui('进行中',"In progress"):ui('接下来',"Up next")),'todayPlan()',small)+`<div class="card ledger">${rowItem(next,s)}</div>`:'',
 agenda:(small,large)=>{
  const group=pending.filter(x=>x!==next||p.off.includes('next'));
  return plan&&group.length?homeTitle(partName('agenda'),'todayPlan()',small)+`<div class="card ledger">${group.slice(0,small?2:large?10:4).map(x=>rowItem(x,s)).join('')}</div>`:'';
 },
 counter:(small,large)=>days&&db.dates.length?homeTitle(partName('counter',ui('重要日子',"Key dates")),"go('days')",small)+`<div class="dateRail">${db.dates.slice(0,large?12:6).map(x=>{let [w,n]=dayText(x);return `<button class="dayChip" style="${ink(x.color)}" onclick="dayForm('${x.id}')"><span>${esc(x.name)}</span><div>${w} ${n?`<b>${n}</b> ${dayUnit(n,w)}`:''}</div></button>`}).join('')}</div>`:'',
 quick:(small,large)=>timer&&quick.length?homeTitle(partName('quick'),"go('timer')",small)+`<div class="shortcuts">${quick.map(shortcut).join('')}</div>`:''
 };
 const parts=[];
 for(let k of p.modules){
  if(p.off.includes(k))continue;
  const size=p.sizes[k]||2,content=blocks[k](size===1,size===3);
  if(content)parts.push({k,size,content});
 }
 // A lone half-width card expands when its neighbour has no data.
 let body='';
 for(let i=0;i<parts.length;i++){
  const x=parts[i],y=parts[i+1],pair=x.size===1&&y&&y.size===1;
  body+=`<div class="module ${pair?'half':x.size===3?'large':''}" data-part="${x.k}">${x.size===1&&!pair?blocks[x.k](false,false):x.content}</div>`;
  if(pair){body+=`<div class="module half" data-part="${y.k}">${y.content}</div>`;i++}
 }
 return `<header class="homeHeader"><div><h1>${md(s)}</h1><button class="modeLabel" onclick="layouts()">${esc(layoutTitle(p.layoutName||ui('当前布局',"Current layout")))}${icon('down',13)}</button></div>
 <div class="row">${btn('settings',ui('编辑首页',"Edit home"),'homeForm()','ib light')}${plan?plus("taskForm('',false,today())"):''}</div></header>
 <div class="homeBoard">${body||`<div class="welcome tall"><h2>${ui("首页暂时没有内容","No cards to show")}</h2><button class="mini action" onclick="homeForm()">${ui("编辑首页","Edit home")}</button>${art()}</div>`}</div>`;
}
function todayPlan(){view='day';selected=today();byTime=false;go('plan')}
function checkList(key,id,yes){
 let a=pref()[key]||[];
 pref()[key]=yes?a.filter(i=>i!==id):[...new Set([...a,id])];if(key!=='hidden')resetLayoutLabel();if(!save())return;draw()
}
function reorder(which,index,step){move(pref()[which],index,step);if(!save())return;draw()}
function homeForm(keep=false){
 const y=keep&&$('inside')?$('inside').scrollTop:0,p=pref();
 showSheet('home',ui('编辑首页',"Edit home"),`<div class="row between homeEditHead"><button class="mini" onclick="layouts()">${icon('grid',16)}${ui("切换布局","Choose layout")}</button><button class="link" onclick="keepProfile()">${icon('save',16)}${ui("保存为方案","Save layout")}</button></div>
 <p class="tip">${ui("拖动把手排序，点卡片名称改名，点宽度切换尺寸。相邻的半宽卡片并排显示，落单时自动铺满一行。","Drag to reorder, tap a name to rename, or change its width. Two half-width cards fit on one row.")}</p>
 <div id="blocks">${p.modules.map((k,i)=>`<div class="line orderItem" data-title="${partName(k)}"><span data-reorder>${icon('drag',18)}</span><b><button class="editPart" aria-label="${ui("命名","Rename")}${sectionNames[k]}" onclick="namePart('${k}')"><span>${partName(k)}</span>${icon('edit',12)}</button></b><button class="widthChoice ${(p.sizes[k]||2)===1?'little':''}" onclick="rotateSize('${k}')">${widths[p.sizes[k]||2]}</button>${arrows(i,sections.length,'movePart')}${switcher('sec'+i,'',!p.off.includes(k),`checkList('off','${k}',this.checked)`)}</div>`).join('')}</div>
 ${field(ui('指定计日',"Pinned date"),dropdown('feature',[['',ui('计日列表第一项',"First in list")],...db.dates.map(x=>[x.id,esc(x.name)])],p.featured||'',`pref().featured=this.value;resetLayoutLabel();if(!save())return;draw()`))}
 <h3 class="cap">${ui("显示在快捷计时中","Show in quick timers")}</h3>${db.timers.map(x=>switcher('quick'+x.id,esc(x.name),!(p.quickOff||[]).includes(x.id),`checkList('quickOff','${x.id}',this.checked)`)).join('')}`,
 `<button class="primary" onclick="closeSheet()">${ui("完成","Done")}</button>`);
 $('inside').scrollTop=y;
 enableSort($('blocks'),'.orderItem',$('inside'),(from,to)=>movePart(from,to-from));
}
function movePart(i,step){
 reposition(pref().modules,i,i+step);resetLayoutLabel();if(!save())return;draw();homeForm(true)
}
function rotateSize(k){
 const p=pref();p.sizes[k]=(p.sizes[k]||2)%3+1;
 resetLayoutLabel();if(!save())return;draw();homeForm(true)
}
function layouts(){
 const p=pref();
 showSheet('layout',ui('切换布局',"Choose layout"),`<p class="tip">${ui("当前","Current")} · ${esc(layoutTitle(p.layoutName||ui('当前布局',"Current layout")))}。${ui("切换前可以将当前排列保存为自己的方案。","Save this layout before switching if you want to reuse it.")}</p>
 ${builtins.map((x,i)=>navLine(['sun','archive','book'][i],x.name,`applyLayout(${i},true)`)).join('')}
 <h3 class="cap">${ui("我的方案","My layouts")}</h3>
 ${p.profiles.map((x,i)=>`<div class="line"><button class="profileName" onclick="applyLayout(${i},false)">${esc(x.name)}</button><b></b>${btn('trash',ui('删除方案',"Delete layout"),`deleteProfile(${i})`,'ib subtle')}</div>`).join('')||ui('<p class="tip">还没有保存的自定义方案</p>',"<p class=\"tip\">No saved layouts</p>")}`,
 `<button class="secondary" onclick="homeForm()">${ui("编辑首页","Edit home")}</button><button class="primary" onclick="keepProfile()">${ui("保存当前布局","Save current layout")}</button>`)
}
function keepProfile(){
 askFirst(ui('保存首页布局',"Save layout"),input('profileName','','text',ui('placeholder="例如，周末" maxlength="16"',"placeholder=\"e.g. Weekend\" maxlength=\"16\""))+ui('<p>同名时更新已保存的自定义方案。</p>',"<p>Reusing a name updates its saved layout.</p>"),ui('保存',"Save"),()=>{
  const name=val('profileName');
  if(!name||[...builtins.map(a=>a.name),ui('自定义',"Custom")].includes(name)){toast(ui('请填写其他方案名',"Choose a different name"));return false}
  const p=pref(),i=p.profiles.findIndex(a=>a.name===name),item={name,...currentLayout()};
  if(i<0)p.profiles.push(item);else p.profiles[i]=item;
  p.layoutName=name;if(!save())return;draw();layouts()
 });
}
function deleteProfile(i){
 askFirst(ui('删除布局方案',"Delete layout"),ui('<p>只删除这份已保存的方案，当前首页保持不变。</p>',"<p>Only the saved preset is deleted. Your home screen stays the same.</p>"),ui('删除',"Delete"),()=>{
  let [removed]=pref().profiles.splice(i,1);if(pref().layoutName===removed.name)resetLayoutLabel();if(!save())return;draw();layouts()
 })
}
function applyLayout(i,preset){
 const p=pref(),layout=copy((preset?builtins:p.profiles)[i]);
 if(preset)p.partNames={};
 for(const k of layoutFields)if(k in layout)p[k]=layout[k];
 p.layoutName=layout.name;
 if(save()){closeSheet();draw(true);toast(ui('已切换到「',"Switched to “")+layout.name+'」')}
}
