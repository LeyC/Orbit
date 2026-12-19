function duration(n){return [Math.floor(n/3600)?Math.floor(n/3600)+' 小时':'',Math.floor(n%3600/60)?Math.floor(n%3600/60)+' 分':'',n%60?n%60+' 秒':''].filter(Boolean).join(' ')}

const modeNames={up:'正计时',loop:'循环计时',down:'倒计时'};
const monoNow=()=>boot<0?-1:Math.round(performance.now()+monoOffset);
const snap=x=>timerSnapshot(x,Date.now(),monoNow(),boot);
const durationText=n=>duration(n)||'0 秒';
const face=(s)=>clock(s.time);
const faceNote=(x,s)=>s.done?'已完成':x.started?(s.running?'':'已暂停 · ')+s.phase:x.kind==='loop'?`${x.rounds} 轮 · 休 ${durationText(x.rest)}`:modeNames[x.kind];
function timers(){
 const two=pref().columns===2;
 return `${pageHead('计时',`${db.timers.filter(x=>snap(x).running).length} 个进行中 · ${db.timers.length} / 20`,btn('sort','计时器排序','timerOrderSheet()','ib light')+btn('history','计时历史','historyForm()','ib light')+btn(two?'lines':'grid',two?'每行一个':'每行两个','changeLayout()','ib light')+plus('timerForm()'))}
 <div class="timers ${two?'pairs':''}">${db.timers.map(timerTile).join('')}</div>
 ${db.timers.length<20?`<button class="addmore" onclick="timerForm()">${icon('plus')}添加计时器</button>`:''}
 <p class="tip">双击卡片进入专注，长按拖动排序。结束后 8 秒内可撤销。</p>`;
}
function changeLayout(){pref().columns=pref().columns===2?1:2;save();draw(true)}
function timerTile(x){
 const k=x.id;
 return `<section class="card tile" data-title="${esc(x.name)}" data-id="${k}" style="${ink(x.color)}" onclick="tapTile(event,'${k}')">
 <div class="row"><i class="dot"></i><h3>${esc(x.name)}</h3>${btn('edit','编辑'+esc(x.name),`timerForm('${k}')`,'ib subtle',16)}</div>
 <div class="digits" data-watch="${k}"></div><div class="timerNote" data-stage="${k}"></div>
 <div class="meter"><i data-meter="${k}"></i></div><div class="row controls between">
 ${btn('stop','停止并记录',`finish('${k}')`,'ib subtle',17)}<button class="play" data-play="${k}" onclick="run('${k}')"></button>
 ${btn('expand','全屏专注',`enterFocus('${k}')`,'ib subtle',17)}</div></section>`;
}
let lastTap={};
function tapTile(e,k){
 if(e.target.closest('button')){lastTap={};return}
 const now=Date.now();
 if(lastTap.k===k&&now-lastTap.at<440){lastTap={};enterFocus(k)}
 else lastTap={k,at:now};
}
function timerForm(id=''){
 if(!id&&db.timers.length>=20)return toast('最多保存 20 个计时器');
 const x=byID(db.timers,id)||{kind:'down',seconds:600,color:db.timers.length%6};
 const n=x.seconds||600;
 showSheet('timer',id?'编辑计时器':'新建计时器',`${titleInput(x,'例如，晨间阅读')}${colorPicker(x.color)}
 ${field('计时方式',dropdown('kind',[['down','倒计时'],['up','正计时'],['loop','循环计时']],x.kind,'switchTimer()'))}
 <div id="spanFields"><div class="three">${[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map((v,i)=>field(['时','分','秒'][i],input('n'+i,pad(v),'number',`min="0" max="${i===0?99:59}" inputmode="numeric" onfocus="this.select()"`))).join('')}</div>
 <div class="row quick">${[1,5,10,15,25,45].map(n=>`<button onclick="quick(${n})">${n} 分</button>`).join('')}</div></div>
 <div id="loopFields"><div class="three">${field('专注轮数',input('rounds',x.rounds||4,'number','min=2 max=99'))}${field('休息 · 分',input('restM',x.rest==null?5:Math.floor(x.rest/60),'number','min=0 max=999'))}${field('休息 · 秒',input('restS',(x.rest||0)%60,'number','min=0 max=59'))}</div>
 <p class="tip">上方时长为每轮专注时间。两轮之间自动休息，休息设为 0 可连续循环。最后一轮后结束。</p></div>
 ${x.started?'<p class="tip warn">变更计时方式或时长将记录并结束当前计时。</p>':''}`,
 actionBar(`saveTimer('${id}')`,id,`confirmRemove('timers','${id}')`));
 switchTimer();
}
function switchTimer(){shown('spanFields',val('kind')!=='up');shown('loopFields',val('kind')==='loop')}
function quick(n){$('n0').value='00';$('n1').value=pad(n);$('n2').value='00'}
function saveTimer(id,approved=false){
 let x=byID(db.timers,id),kind=val('kind'),name=val('name');
 let v=['n0','n1','n2','rounds','restM','restS'].map(k=>+val(k));
 let [h,m,s,rounds,r,q]=v,seconds=kind==='up'?0:h*3600+m*60+s,rest=r*60+q;
 if(!name)return toast('请给计时器取个名字');
 if(kind!=='up'&&(!seconds||v.slice(0,3).some((n,i)=>!Number.isInteger(n)||n<0||n>(i?59:99))))return toast('请输入 1 秒到 99 时 59 分 59 秒的时长');
 if(kind==='loop'&&(!v.slice(3).every(n=>Number.isInteger(n)&&n>=0)||rounds<2||rounds>99||r>999||q>59))return toast('轮数限 2–99，休息秒数限 0–59');
 if(!x){if(db.timers.length>=20)return toast('已达 20 个上限');x={id:makeId()};db.timers.push(x)}
 if(x.kind!==kind||x.seconds!==seconds||(kind==='loop'&&(x.rounds!==rounds||x.rest!==rest))){
  if(x.started&&!approved)return askFirst('更改计时设置？','<p>修改时长或模式会结束并保存当前这次计时。</p>','结束并保存',()=>saveTimer(id,true),'返回');
  if(x.started)endSession(db,x,snap(x).done,Date.now(),monoNow(),boot);
  freeze(x);x.finished=false;
 }
 Object.assign(x,{name,seconds,color:tone(),kind,rounds:kind==='loop'?rounds:4,rest:kind==='loop'?rest:300});
 save();closeSheet();draw();
}
function run(id){
 const x=byID(db.timers,id);if(!x)return;
 const s=snap(x),now=Date.now();
 if(s.running)freeze(x,s.used);
 else{
  if(s.done&&x.started)endSession(db,x,true,now,monoNow(),boot);
  if(!x.started){x.started=now;x.finished=false;x.elapsed=0}
  x.since=now;x.mono=monoNow();x.boot=boot;
 }
 if(save()){draw();if(!s.running)ask()}
}

function timerOrderSheet(){
 showSheet('timerOrder','排列计时器',`<p class="tip">拖动左侧把手或用箭头调整顺序，首页快捷计时会跟随更改。</p>
 <div id="orderRows">${db.timers.map((x,i)=>`<div class="line orderItem" data-title="${esc(x.name)}" style="${ink(x.color)}"><span data-reorder title="拖动排序">${icon('drag',21)}</span><i class="dot"></i><b>${esc(x.name)}</b>${arrows(i,db.timers.length,'arrowTimer')}</div>`).join('')}</div>`,`<button class="primary" onclick="closeSheet()">完成</button>`);
 enableSort($('orderRows'),'.orderItem',$('inside'),(a,b)=>sortTimers(a,b,true));
}
function arrowTimer(i,d){sortTimers(i,i+d,true)}
function bindTimerOrder(){enableSort(main.querySelector('.timers'),'.tile',main,sortTimers,true)}
function sortTimers(from,to,panel=false){
 const y=panel?$('inside').scrollTop:0;
 reposition(db.timers,from,to);lastTap={};
 if(!save())return;
 draw();
 if(panel){timerOrderSheet();$('inside').scrollTop=y}
}
let reversible=null;
function stopUndo(){
 const a=reversible;reversible=null;
 if(!a)return;
 const t=byID(db.timers,a.x.id);
 if(!t||t.started||t.kind!==a.x.kind||t.name!==a.x.name||t.seconds!==a.x.seconds||t.rest!==a.x.rest||t.rounds!==a.x.rounds||Date.now()>a.expires)return toast('计时状态已经改变，无法撤销');
 const k=db.history.findIndex(v=>v.id===a.x.id&&v.start===a.x.started&&v.end===a.end);
 if(k>=0)db.history.splice(k,1);
 Object.assign(t,a.x);
 if(snap(t).done)endSession(db,t,true,Date.now(),monoNow(),boot);
 if(save()){draw();toast('已恢复本次计时')}
}
function finish(id,confirmed=false){
 const x=byID(db.timers,id);if(!x)return;
 const t=snap(x);
 if(!confirmed&&x.started&&!t.done){
  const nonce=x.started;
  return askFirst('结束本次计时？',`<p>「${esc(x.name)}」${t.running?'正在计时':'已暂停'}。结束会记录本次时间并复位。</p>`,'确认结束',()=>{
   const current=byID(db.timers,id);
   if(!current||current.started!==nonce){toast('本次计时已经结束');return}
   finish(id,true);
  },'保留计时')
 }
 if(!x.started&&!x.finished){toast('还没有开始计时');return}
 const prior=copy(x),now=Date.now(),recorded=x.started&&t.used>=500;
 endSession(db,x,t.done,now,monoNow(),boot);x.finished=false;
 if(focusId===id)exitFocus();
 if(!save())return;
 draw();
 if(!prior.started||t.done)return toast('已复位');
 reversible={x:prior,end:now,expires:now+8000};
 clearTimeout(toastTimer);
 $('toast').hidden=false;
 $('toast').innerHTML=`${recorded?'已记入计时历史':'已停止'}<button onclick="stopUndo()">撤销</button>`;
 toastTimer=setTimeout(()=>{$('toast').hidden=true;reversible=null},8000)
}
function enterFocus(id){
 const x=byID(db.timers,id);if(!x)return;
 if(!snap(x).running)run(id);
 focusId=id;
 $('focus').hidden=false;
 $('focus').innerHTML=`<section style="${ink(x.color)}"><div class="focusTop">${btn('close','退出全屏','exitFocus()','ib',25)}<h2>${esc(x.name)}</h2><span></span></div>
 <div class="face"><div data-stage="${id}"></div><strong data-watch="${id}"></strong>
 <div class="meter"><i data-meter="${id}"></i></div></div>
 <div class="row focusBtns">${btn('stop','停止并记录',`finish('${id}')`)}<button class="play" data-play="${id}" onclick="run('${id}')"></button>${btn('expand','收起并继续','exitFocus()')}</div></section>`;
 if(N)N.focusMode(true);
 else if(!document.fullscreenElement&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
 paintClocks();
}
document.addEventListener('fullscreenchange',()=>{if(!N&&!document.fullscreenElement&&focusId)exitFocus()});
function exitFocus(){
 focusId='';$('focus').hidden=true;$('focus').innerHTML='';
 if(N)N.focusMode(false);
 else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
}
function historyForm(filter='',id=''){
 const all=[...db.history].sort((a,b)=>b.end-a.end);
 const byDay=x=>iso(new Date(x.end));
 const data=all.filter(x=>(!filter||filter===byDay(x))&&(!id||id===x.id));
 const sum=(a,k)=>Math.round(a.reduce((n,x)=>n+x[k],0)/1000);
 const ids=[...new Map(all.map(x=>[x.id,esc(x.name)])).entries()];
 showSheet('history','计时历史',`<div class="two">
 ${field('结束日期',dropdown('logDate',[['','全部日期'],...[...new Set(all.map(byDay))].map(s=>[s,s===today()?'今天':s])],filter,`historyForm(this.value,val('logId'))`))}
 ${field('按计时器查看',dropdown('logId',[['','全部计时器'],...ids],id,`historyForm(val('logDate'),this.value)`))}</div>
 <div class="historyBrief"><small>${filter?labelDay(filter):'累计计时'} · ${data.length} 次</small><h2>${durationText(sum(data,'ms'))}</h2><p>扣除循环休息后 ${durationText(sum(data,'focus'))}</p></div><div id="logRows"></div>
 ${data.length?'':`<p class="tip">${all.length?'这一天没有符合条件的记录。':'计时结束或点停止后，记录会出现在这里。'}</p>`}<button class="link" id="logMore">更多记录</button>`);
 let i=0;
 $('logMore').onclick=()=>{
  for(const x of data.slice(i,i+40)){
   let d=new Date(x.end),sub=x.kind==='loop'?`第 ${x.round} 轮 · 专注 ${durationText(Math.round(x.focus/1000))}`:modeNames[x.kind];
   $('logRows').insertAdjacentHTML('beforeend',`<div class="line log"><b>${esc(x.name)}<small>${iso(d)}　${pad(d.getHours())}:${pad(d.getMinutes())}</small><small>${sub}</small></b><div>${clock(Math.round(x.ms/1000))}<small>${x.done?'完成':'手动结束'}</small></div></div>`);
  }
  i+=40;$('logMore').hidden=i>=data.length;
 };
 $('logMore').click();
}
function paintClocks(){
 for(const x of db.timers){
  const s=snap(x);
  document.querySelectorAll(`[data-watch="${x.id}"]`).forEach(el=>{el.textContent=face(s);el.classList.toggle('long',s.time>=360000)});
  document.querySelectorAll(`[data-stage="${x.id}"]`).forEach(el=>el.textContent=faceNote(x,s));
  document.querySelectorAll(`[data-meter="${x.id}"]`).forEach(el=>el.style.width=(s.up||s.done?s.value:1-s.value)*100+'%');
  document.querySelectorAll(`[data-play="${x.id}"]`).forEach(el=>{
   const mode=s.running?'pause':s.done?'reset':'play';
   if(el.dataset.state===mode)return;
   el.dataset.state=mode;el.innerHTML=icon(mode,23);el.classList.toggle('running',s.running);el.setAttribute('aria-label',s.running?'暂停':s.done?'再来一次':'开始');
  });
 }
 paintLine();
}
let lastBeat=0,lastMinute=-1,phaseKeys={};
function tick(){
 const now=Date.now();
 if(document.hidden)return;
 let redraw=false;
 if(lastDayShown!==today()){if(selected===lastDayShown)selected=today();lastDayShown=today();redraw=true}
 if(N&&now-lastBeat>=900){lastBeat=now;if(rev!==N.revision()){read();redraw=true}}
 if(focusId&&!byID(db.timers,focusId))exitFocus();
 const minute=Math.floor(now/60000);
 if(minute!==lastMinute){lastMinute=minute;if((pg==='plan'||pg==='home')&&!document.querySelector('.ghost'))redraw=true}
 let changed=false,check=false;
 for(const x of db.timers){
  if(!x.since){delete phaseKeys[x.id];continue}
  const s=snap(x),phase=x.started+':'+s.phase;
  if(s.done){
   if(N)check=true;
   else{endSession(db,x,true,now);changed=true}
   toast(x.name+' 计时结束');
  }else if(phaseKeys[x.id]&&phaseKeys[x.id]!==phase){
   toast(x.name+' · '+s.phase);check=true;
  }
  phaseKeys[x.id]=phase;
 }
 if(N&&check){N.check();read();redraw=true}
 if(changed){save();redraw=true}
 if(redraw&&!sorting)draw();else paintClocks();
}
function dates(){
 return `${pageHead('计日',`${db.dates.length} 个重要日子`,(db.dates.length>1?`<button class="mini" onclick="sortDays=!sortDays;draw()">${sortDays?'完成':icon('sort',18)+'排序'}</button>`:'')+plus('dayForm()'))}
 ${!db.dates.length?`<div class="welcome tall"><h2>记录一个日子</h2><p>从纪念日到下一次旅行</p><button class="mini action" onclick="dayForm()">${icon('plus',16)}添加计日</button>${art()}</div>`:''}
 <div class="dategrid">${db.dates.map((x,i)=>{
 let [word,n]=dayText(x),goal=targetOf(x);
 return `<section class="counter" style="${ink(x.color)}" data-id="${x.id}"><button class="counterMain" onclick="dayForm('${x.id}')">
 <div><span class="tag">${x.annual?'每年 · 倒计日':x.mode==='up'?'正计日':'倒计日'}${x.alert?icon('bell',14):''}</span><h2>${esc(x.name)}</h2><small>${full(goal)}</small><small class="spanText">${spanText(x)}</small></div>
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
 ${field('基准日期',dateInput('date',x.date))}
 <div id="annualBox" ${x.mode==='up'?'hidden':''}>${switcher('annual','生日或纪念日 · 每年更新',x.annual,'annualChange()')}</div>
 ${switcher('inclusive','把起始日计为第 1 天',x.inclusive,'hintCount()')}<p class="tip" id="countHint"></p>
 ${switcher('alertOn','通知栏提醒',enabled,`shown('alertWrap',this.checked);if(this.checked&&$('annual').checked&&val('repeat')==='none')annualChange()`)}
 <div id="alertWrap" ${enabled?'':'hidden'}><div class="two">${field('首次提醒日期',dateInput('alertDate',x.alertDate||x.date))}${field('提醒时间',input('alert',x.alert||'09:00','time'))}</div>${repeatForm(x,'alertDate')}</div>`,actionBar(`saveDate('${id}')`,id,`confirmRemove('dates','${id}')`));
 $('date').onchange=()=>{if(val('date'))$('alertDate').value=$('annual').checked?val('date'):(val('date')<today()?today():val('date'));hintCount()};repeatChange();hintCount();
}
function annualChange(){
 if($('annual').checked){$('repeat').value='yearly';$('alertDate').value=val('date');repeatChange()}
 hintCount()
}
function modeChange(){
 shown('annualBox',val('mode')==='down');if(val('mode')==='up')$('annual').checked=false;
 if(val('mode')==='up'&&val('date')>today())$('date').value=today();
 if(val('mode')==='down'&&val('date')<today())$('date').value=add(today(),30);
 $('date').onchange();
}
function hintCount(){if(validDate(val('date'))){let f={date:val('date'),mode:val('mode'),annual:$('annual').checked,inclusive:$('inclusive').checked};let [w,n]=dayText(f);$('countHint').textContent=(n?w+' '+n+' 天':'就是今天')+' · '+spanText(f)+(f.annual?' · 下次 '+targetOf(f):'')}}
function saveDate(id){
 try{
 let date=val('date'),name=val('name'),mode=val('mode'),enabled=$('alertOn').checked,alertDate=val('alertDate'),alert=val('alert');
 if(!validDate(date)||!name)throw Error('请填写名称和有效日期');
 if(mode==='up'&&date>today())throw Error('正计日的起点不能晚于今天');
 if(enabled&&(!validDate(alertDate)||!alert))throw Error('请设置提醒日期和时间');
 let data={id:id||makeId(),date,name,mode,annual:mode==="down"&&$("annual").checked,inclusive:$("inclusive").checked,color:tone(),alertDate:enabled?alertDate:'',alert:enabled?alert:'',...(enabled?readRule(alertDate):{repeat:'none'})};
 if(id)db.dates[db.dates.findIndex(x=>x.id===id)]=data;else db.dates.push(data);
 save();closeSheet();draw();
 if(enabled){
  if(data.repeat==='none'&&new Date(alertDate+'T'+alert)<=new Date())toast('已保存，提醒时间已过');
  else ask();
 }
 }catch(e){toast(e.message)}
}
function moveDay(i,step){move(db.dates,i,step);save();draw()}
