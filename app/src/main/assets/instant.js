'use strict';
const allTimers=()=>db.timers.concat(db.instant||[]);
const quickDurations=[300,600,1800,3600,7200];
let quickSelection=null,customQuick=0;
function quickLabel(n){
 if(n%3600===0)return (n/3600)+ui(' 小时',' h');
 if(n%60===0)return (n/60)+ui(' 分钟',' min');
 return clock(n)
}
function instantPanel(){
 const multi=!!quickSelection,items=db.instant||[];
 const extra=multi&&customQuick&&!quickDurations.includes(customQuick)?[customQuick]:[];
 const selected=n=>multi&&quickSelection.has(n);
 const control=(n,label)=>`<button type="button" data-duration="${n}" aria-pressed="${!!selected(n)}" onclick="chooseInstant(${n})">${selected(n)?icon('check',14):''}<span>${label}</span></button>`;
 return `<section class="card instantPanel">
 <div class="instantHeader"><h3>${icon('timer',18)}${ui('临时倒计时','Quick timer')}</h3>
 <button type="button" id="quickMulti" onclick="toggleQuick()">${multi?ui('取消','Cancel'):ui('多选','Select')}</button>
 ${btn('bell',ui('到点提醒设置','Quick timer alerts'),"arrivalStudio('quick')",'quickAlertSettings',16,ui('提醒','Alerts'))}</div>
 <div class="instantOptions">${[...quickDurations,...extra].map(n=>control(n,quickLabel(n))).join('')}
 <button type="button" id="customQuick" onclick="customInstant()">${icon('plus',15)}${localized()?ui('自选','Choose time'):ui('自选','Custom')}</button></div>
 ${multi?`<button class="primary startPicked" onclick="launchInstant([...quickSelection])" ${quickSelection.size?'':'disabled'}>${icon('play',16)}${quickSelection.size?msg('一起启动 {0} 个计时',quickSelection.size===1?'Start {0} timer':'Start {0} timers',quickSelection.size):ui('选择一个或多个时长','Choose one or more durations')}</button>`:''}
 ${items.map(x=>`<div class="instantRow" data-id="${x.id}" style="${ink(x.color)}">
 <button class="instantClock" onclick="changeRemaining('${x.id}')" aria-label="${ui('修改剩余时间','Edit time left')}"><b data-watch="${x.id}"></b><small>${!x.since?ui('已暂停 · ','Paused · '):''}${esc(x.name)}</small></button>
 <button class="play" data-play="${x.id}" onclick="run('${x.id}')"></button>
 ${btn('expand',ui('全屏专注','Focus mode'),`enterFocus('${x.id}')`,'ib subtle',18)}
 ${btn('stop',ui('停止并记录','Stop and log'),`finish('${x.id}')`,'ib subtle',17)}</div>`).join('')}
 </section>`
}
function toggleQuick(){
 quickSelection=quickSelection?null:new Set();customQuick=0;draw()
}
function chooseInstant(n){
 if(!quickSelection)return launchInstant([n]);
 if(quickSelection.has(n))quickSelection.delete(n);else quickSelection.add(n);
 draw()
}
function customInstant(){
 const n=customQuick||300;
 askFirst(ui('自选倒计时','Custom countdown'),`<div class="three">${[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map((v,i)=>field([ui('时','hr'),ui('分','min'),ui('秒','sec')][i],input('instant'+i,pad(v),'number',`inputmode="numeric" min="0" max="${i?59:99}" onfocus="this.select()"`))).join('')}</div>`,quickSelection?ui('加入所选','Add to selection'):ui('立即启动','Start now'),()=>{
  const parts=[0,1,2].map(i=>val('instant'+i));
  const seconds=+parts[0]*3600+parts[1]*60+(+parts[2]);
  if(!seconds||parts.some((v,i)=>!/^\d{1,2}$/.test(v)||+v>(i?59:99))){toast(ui('请输入 1 秒到 99 时 59 分 59 秒','Enter 1 second to 99:59:59'));return false}
  if(!quickSelection)return launchInstant([seconds]);
  if(customQuick&&!quickDurations.includes(customQuick))quickSelection.delete(customQuick);
  quickSelection.add(seconds);customQuick=seconds;draw()
 })
}
function launchInstant(durations){
 if(!durations.length||durations.some(n=>!Number.isInteger(n)||n<1||n>359999))return false;
 const rows=db.instant||(db.instant=[]);
 if(rows.length+durations.length>20){toast(ui('临时计时最多同时运行 20 个','Up to 20 quick timers at once'));return false}
 const now=Date.now(),mono=monoNow(),alert=timerOptions({alert:pref().quickAlert||{full:true}});
 for(const seconds of durations){
  const base=ui('临时 · ','Quick · ')+quickLabel(seconds);
  let name=base,index=1;
  while(rows.some(r=>r.name===name))name=base+' ('+(++index)+')';
  rows.push({id:makeId(),name,quick:true,seconds,kind:'down',color:rows.length%6,alert:{...alert},rounds:4,rest:300,elapsed:0,started:now,since:now,mono,boot})
 }
 if(!save())return false;
 quickSelection=null;customQuick=0;
 draw();ask()
}
function quickTarget(a){
 return a.quickId&&a.quickStart?{id:a.quickId,start:a.quickStart}:null
}
function beginPin(){
 const list=[...pendingArrivals.values()].filter(a=>!a.sample).map(quickTarget).filter(Boolean);
 if(!list.length)return;
 dismissArrivals();
 if(focusId)exitFocus();
 pinPrompt(list)
}
function pinPrompt(list){
 if(N&&rev!==N.revision()&&!read())return;
 const rows=list.map(a=>db.history.find(x=>x.id===a.id&&x.start===a.start&&x.quick)).filter(Boolean);
 if(!rows.length)return toast(ui('该计时已固定或记录已删除','Already saved or record removed'));
 if(db.timers.length>=20)return toast(ui('常用计时器已满，腾出位置后可从历史固定','20 saved timers. Free a slot and pin from history.'));
 const multi=rows.length>1;
 askFirst(ui('固定为常用计时器','Save as a timer'),`<p>${multi?ui('勾选要保留的时间并命名。','Select durations and give them names.'):ui('下次轻点即可再次开始。','Start it again with one tap.')}</p>`+rows.map((x,i)=>`<div class="pinItem">
 ${multi?switcher('keep'+i,esc(x.name),i===0,''):`<strong>${esc(quickLabel(x.quick.seconds))}</strong>`}
 ${field(ui('计时器名称','Timer name'),input('pinName'+i,'','text',`maxlength="40" placeholder="${esc(x.name)}"`))}</div>`).join(''),ui('固定','Save timer'),()=>{
  const chosen=rows.map((x,i)=>({x,i})).filter(({i})=>!multi||$('keep'+i).checked);
  if(!chosen.length){toast(ui('请选择要固定的计时','Select a timer'));return false}
  if(db.timers.length+chosen.length>20){toast(ui('常用计时器最多 20 个','Up to 20 saved timers'));return false}
  const found=chosen.map(({x})=>db.history.find(t=>t.id===x.id&&t.start===x.start&&t.quick));
  if(found.some(x=>!x)){toast(ui('记录已变化，请重新选择','This record changed. Try again.'));return}
  found.forEach((x,n)=>{
   const name=val('pinName'+chosen[n].i)||quickLabel(x.quick.seconds);
   const id=byID(allTimers(),x.id)?makeId():x.id;
   db.timers.push({id,name,kind:'down',seconds:x.quick.seconds,color:x.quick.color,alert:timerOptions(x.quick),rounds:4,rest:300});
   x.name=name;delete x.quick
  });
  if(!save())return false;
  reversible=null;
  if(modalKind==='history')historyForm();
  draw();toast(ui('已固定到常用计时器','Timer saved'))
 },ui('不固定','Not now'))
}
