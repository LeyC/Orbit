
const sectionNames={progress:'今日进度',focus:'今日计时',featured:'指定计日',running:'正在计时',next:'下一项日程',agenda:'待办速览',counter:'计日列表',quick:'快捷计时'};
const moduleIcons={progress:'task',focus:'timer',featured:'days',running:'clock',next:'plan',agenda:'lines',counter:'days',quick:'play'};
const widths={1:'半宽',2:'整行',3:'加大'};
const layoutFields=['modules','off','sizes','quickOff','featured','partNames'];
function partName(k,fallback=sectionNames[k]){return esc(pref().partNames[k]||fallback)}
function namePart(k){
 const p=pref();
 askFirst('命名首页卡片',field(sectionNames[k],input('partName',p.partNames[k]||'','text','maxlength="12" placeholder="留空恢复默认名称"'))+
 '<p>名称会跟随布局方案保存，不影响原有日程、计日或计时器。</p>','保存',()=>{
  const name=val('partName');
  if(name)p.partNames[k]=name;else delete p.partNames[k];
  resetLayoutLabel();if(save()){draw();homeForm(true)}
 })
}

function currentLayout(){
 const p=pref();return copy({modules:p.modules,off:p.off,sizes:p.sizes,quickOff:p.quickOff||[],featured:p.featured||'',partNames:p.partNames})
}
function resetLayoutLabel(){pref().layoutName='自定义'}
const builtins=[
 {name:'日常',modules:['progress','focus','featured','running','next','agenda','quick','counter'],sizes:{focus:1,featured:1},off:['counter']},
 {name:'工作',modules:['next','focus','agenda','running','quick','progress','featured','counter'],sizes:{next:1,focus:1,agenda:3,running:2,progress:1},off:['counter','featured']},
 {name:'学习',modules:['featured','focus','running','quick','agenda','next','progress','counter'],sizes:{featured:1,focus:1,running:3,quick:3},off:['next','progress','counter']}
];
function homeTitle(label,action,mini=false){
 return `<div class="homeLabel"><h3>${label}</h3><button class="link" onclick="${action}">${mini?'':'查看'}${icon('right',15)}</button></div>`;
}
function homeView(){
 const s=today(),all=onDay(s),pending=all.filter(x=>!complete(x,s)),n=all.length-pending.length;
 const now=new Date(),time=hm(now.getHours()*60+now.getMinutes()),p=pref();
 const next=pending.find(x=>x.start&&x.finish>time);
 const running=db.timers.filter(x=>!!x.started);
 const quick=db.timers.filter(x=>!(p.quickOff||[]).includes(x.id));
 const plan=active().includes('plan'),timer=active().includes('timer'),days=active().includes('days');
 const logs=db.history.filter(x=>iso(new Date(x.end))===s),mins=Math.round(logs.reduce((sum,x)=>sum+x.ms,0)/60000);
 const feature=byID(db.dates,p.featured)||db.dates[0];
 const blocks={
 progress:small=>plan?`<section class="welcome dayHero"><div><small>${weekdayLabel(s)} · ${partName('progress')}</small>
 <h2>${all.length?(pending.length?'还剩 '+pending.length+' 项':'今天全部完成'):'今天还没有安排'}</h2>
 ${all.length?`<div class="meter"><i style="width:${n/all.length*100}%"></i></div><small>已完成 ${n} / ${all.length}</small>`:`<button class="mini action" onclick="taskForm('',false,today())">${icon('plus',16)}添加安排</button>`}</div>${small?'':art()}</section>`:'',
 focus:small=>timer?`<button class="metric timeMetric" onclick="historyForm('${s}')"><span>${icon('timer',16)}<em>${partName('focus')}</em></span><div>${mins>=60?`<b>${Math.floor(mins/60)}</b> 时 `:''}<b>${mins%60}</b> 分</div><small>已记录 ${logs.length} 次</small></button>`:'',
 featured:small=>{if(!days)return '';const [w,v]=feature?dayText(feature):['',0];
 return `<button class="metric dateMetric" style="${ink(feature?feature.color:1)}" onclick="dayForm('${feature?feature.id:''}')"><span>${icon('days',16)}<em>${partName('featured',feature?feature.name:'重要日子')}</em></span>
 <div>${feature?w+(v?` <b>${v}</b> 天`:''):'添加计日'}</div><small>${feature?full(targetOf(feature)):'选择想记住的日子'}</small></button>`},
 running:(small,large)=>timer&&running.length?homeTitle(partName('running'),"go('timer')",small)+`<div class="card runningBox">${running.slice(0,small?1:large?20:3).map(x=>`<div class="line" style="${ink(x.color)}"><i class="dot"></i><button class="entryName" onclick="enterFocus('${x.id}')"><strong>${esc(x.name)}</strong><small data-stage="${x.id}"></small></button><b data-watch="${x.id}"></b><button class="play" data-play="${x.id}" onclick="run('${x.id}')"></button></div>`).join('')}</div>`:'',
 next:small=>plan&&next?homeTitle(partName('next',next.start<=time?'进行中':'接下来'),'todayPlan()',small)+`<div class="card ledger">${rowItem(next,s)}</div>`:'',
 agenda:(small,large)=>{
  const group=pending.filter(x=>x!==next||p.off.includes('next'));
  return plan&&group.length?homeTitle(partName('agenda'),'todayPlan()',small)+`<div class="card ledger">${group.slice(0,small?2:large?10:4).map(x=>rowItem(x,s)).join('')}</div>`:'';
 },
 counter:(small,large)=>days&&db.dates.length?homeTitle(partName('counter','重要日子'),"go('days')",small)+`<div class="dateRail">${db.dates.slice(0,large?12:6).map(x=>{let [w,n]=dayText(x);return `<button class="dayChip" style="${ink(x.color)}" onclick="dayForm('${x.id}')"><span>${esc(x.name)}</span><div>${w} ${n?`<b>${n}</b> 天`:''}</div></button>`}).join('')}</div>`:'',
 quick:(small,large)=>timer&&quick.length?homeTitle(partName('quick'),"go('timer')",small)+`<div class="shortcuts">${quick.map(x=>`<button style="${ink(x.color)}" onclick="run('${x.id}')">${icon(snap(x).running?'pause':'play',15)}<span>${esc(x.name)}</span></button>`).join('')}</div>`:''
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
 return `<header class="homeHeader"><div><h1>${md(s)}</h1><button class="modeLabel" onclick="layouts()">${esc(p.layoutName||'当前布局')}${icon('down',13)}</button></div>
 <div class="row">${btn('settings','编辑首页','homeForm()','ib light')}${plan?plus("taskForm('',false,today())"):''}</div></header>
 <div class="homeBoard">${body||`<div class="welcome tall"><h2>首页暂时没有内容</h2><button class="mini action" onclick="homeForm()">编辑首页</button>${art()}</div>`}</div>`;
}
function todayPlan(){view='day';selected=today();byTime=false;go('plan')}
function checkList(key,id,yes){
 let a=pref()[key]||[];
 pref()[key]=yes?a.filter(i=>i!==id):[...new Set([...a,id])];if(key!=='hidden')resetLayoutLabel();save();draw()
}
function reorder(which,index,step){move(pref()[which],index,step);save();draw()}
function homeForm(keep=false){
 const y=keep&&$('inside')?$('inside').scrollTop:0,p=pref();
 showSheet('home','编辑首页',`<div class="row between homeEditHead"><button class="mini" onclick="layouts()">${icon('grid',16)}切换布局</button><button class="link" onclick="keepProfile()">${icon('save',16)}保存为方案</button></div>
 <p class="tip">拖动把手排序，点卡片名称改名，点宽度切换尺寸。相邻的半宽卡片并排显示，落单时自动铺满一行。</p>
 <div id="blocks">${p.modules.map((k,i)=>`<div class="line orderItem" data-title="${partName(k)}"><span data-reorder>${icon('drag',18)}</span><b><button class="editPart" aria-label="命名${sectionNames[k]}" onclick="namePart('${k}')"><span>${partName(k)}</span>${icon('edit',12)}</button></b><button class="widthChoice ${(p.sizes[k]||2)===1?'little':''}" onclick="rotateSize('${k}')">${widths[p.sizes[k]||2]}</button>${arrows(i,sections.length,'movePart')}${switcher('sec'+i,'',!p.off.includes(k),`checkList('off','${k}',this.checked)`)}</div>`).join('')}</div>
 ${field('指定计日',dropdown('feature',[['','计日列表第一项'],...db.dates.map(x=>[x.id,esc(x.name)])],p.featured||'',`pref().featured=this.value;resetLayoutLabel();save();draw()`))}
 <h3 class="cap">显示在快捷计时中</h3>${db.timers.map(x=>switcher('quick'+x.id,esc(x.name),!(p.quickOff||[]).includes(x.id),`checkList('quickOff','${x.id}',this.checked)`)).join('')}`,
 `<button class="primary" onclick="closeSheet()">完成</button>`);
 $('inside').scrollTop=y;
 enableSort($('blocks'),'.orderItem',$('inside'),(from,to)=>movePart(from,to-from));
}
function movePart(i,step){
 reposition(pref().modules,i,i+step);resetLayoutLabel();save();draw();homeForm(true)
}
function rotateSize(k){
 const p=pref();p.sizes[k]=(p.sizes[k]||2)%3+1;
 resetLayoutLabel();save();draw();homeForm(true)
}
function layouts(){
 const p=pref();
 showSheet('layout','切换布局',`<p class="tip">当前 · ${esc(p.layoutName||'当前布局')}。切换前可以将当前排列保存为自己的方案。</p>
 ${builtins.map((x,i)=>navLine(['sun','archive','book'][i],x.name,`applyLayout(${i},true)`)).join('')}
 <h3 class="cap">我的方案</h3>
 ${p.profiles.map((x,i)=>`<div class="line"><button class="profileName" onclick="applyLayout(${i},false)">${esc(x.name)}</button><b></b>${btn('trash','删除方案',`deleteProfile(${i})`,'ib subtle')}</div>`).join('')||'<p class="tip">还没有保存的自定义方案</p>'}`,
 `<button class="secondary" onclick="homeForm()">编辑首页</button><button class="primary" onclick="keepProfile()">保存当前布局</button>`)
}
function keepProfile(){
 askFirst('保存首页布局',input('profileName','','text','placeholder="例如，周末" maxlength="16"')+'<p>同名时更新已保存的自定义方案。</p>','保存',()=>{
  const name=val('profileName');
  if(!name||[...builtins.map(a=>a.name),'自定义'].includes(name)){toast('请填写其他方案名');return false}
  const p=pref(),i=p.profiles.findIndex(a=>a.name===name),item={name,...currentLayout()};
  if(i<0)p.profiles.push(item);else p.profiles[i]=item;
  p.layoutName=name;save();draw();layouts()
 });
}
function deleteProfile(i){
 askFirst('删除布局方案','<p>只删除这份已保存的方案，当前首页保持不变。</p>','删除',()=>{
  let [removed]=pref().profiles.splice(i,1);if(pref().layoutName===removed.name)resetLayoutLabel();save();draw();layouts()
 })
}
function applyLayout(i,preset){
 const p=pref(),layout=copy((preset?builtins:p.profiles)[i]);
 if(preset)p.partNames={};
 for(const k of layoutFields)if(k in layout)p[k]=layout[k];
 p.layoutName=layout.name;
 if(save()){closeSheet();draw(true);toast('已切换到「'+layout.name+'」')}
}
