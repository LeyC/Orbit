// Serialized only into the standalone desktop preview. Keep demo data out of
// the Android assets, including when the standalone page has a narrow viewport.
function installPreviewExamples(){
 const slots=[
  [0,"learn","晨间阅读","Morning reading","07:30","08:00",5,true],
  [0,"learn","整理阅读笔记","Review reading notes","09:30","10:45",10,false,"把手写笔记归档到书单","File handwritten notes"],
  [0,"work","周会 · 进度同步","Weekly check-in","14:00","15:00",15,false,"三楼会议室","Third floor"],
  [0,"sport","傍晚散步","Evening walk","18:00","18:40",5,false],
  [0,"life","给阳台的植物浇水","Water the plants","","",-1,false],
  [0,"life","取回洗好的外套","Pick up dry cleaning","","",-1,true],
  [-1,"life","约朋友喝咖啡","Coffee with a friend","15:30","16:30",10,false],
  [1,"life","整理书架","Organize bookshelf","","",-1,false],
  [2,"learn","去图书馆","Visit the library","09:00","10:30",10,false],
  [-2,"sport","骑自行车","Cycling","17:00","18:30",5,false],
  [0,"learn","睡前读几页书","Bedtime reading","21:50","22:20",10,false],
  [1,"sport","在公园慢跑","Run in the park","08:00","08:35",10,false],
  [1,"work","列本周重点","Set priorities for the week","10:00","10:30",10,false],
  [2,"life","试做新菜","Try a new recipe","18:00","19:00",10,false],
  [2,"learn","整理课程资料","Sort class materials","","",-1,false],
  [3,"work","项目讨论","Project discussion","09:30","10:20",10,false],
  [3,"learn","练习速写","Sketching practice","19:30","20:00",10,false],
  [3,"life","采购水果","Buy fruit","","",-1,false],
  [4,"sport","午间拉伸","Stretch break","12:40","13:00",10,false],
  [4,"work","更新项目清单","Update project checklist","15:00","15:45",10,false],
  [4,"life","清理相册","Organize photos","","",-1,false],
  [5,"learn","听一节公开课","Online lecture","10:10","11:00",10,false],
  [5,"life","和朋友吃晚饭","Dinner with friends","18:30","20:00",10,false],
  [5,"life","更换床单","Change sheets","","",-1,false],
  [6,"sport","沿河骑行","Riverside ride","08:30","10:00",10,false],
  [6,"life","逛花市","Visit the flower market","14:00","15:30",10,false],
  [6,"life","给家人打电话","Call family","","",-1,false],
  [7,"work","周计划复盘","Weekly review","10:00","10:40",10,false],
  [7,"learn","读书交流","Book club","15:00","16:30",10,false],
  [7,"sport","准备运动装备","Pack gym bag","","",-1,false]
 ];
 // Include both labels in the duplicate check so switching language is safe.
 function populate(d,initial=false){
  const s=today();
  const slotsNow=slots.slice();
  if(new Date().getHours()>=22)slotsNow.push([0,'life','整理明日计划','Plan tomorrow','22:20','23:59',-1,false]);
  const before=d.tasks.length;
  for(let offset=initial?-2:0;offset<=7;offset++){
   const day=add(s,offset);
   // Bind future groups to weekdays so crossing midnight will not stack
   // a different set of demo tasks on top of each existing day.
   const slot=offset<=0?offset:weekDay(day)+1;
   const candidates=slotsNow.filter(row=>row[0]===slot);
   const existing=itemsOn(d.tasks,day);
   let left=candidates.length-existing.length;
   if(left<=0)continue;
   for(const [,category,zh,en,start,finish,lead,done,note='',noteEn=''] of candidates){
    if(existing.some(x=>x.name===zh||x.name===en||(catalog[en]||[]).includes(x.name)))continue;
    const g=d.prefs.groups.find(x=>x.id===category);
    d.tasks.push({name:ui(zh,en),date:day,start,finish,lead,done:done?[day]:[],skip:[],note:ui(note,noteEn),
     color:g?g.color:0,group:g?category:'',id:makeId(),repeat:'none'});
    if(--left===0)break
   }
  }
  return d.tasks.length-before
 }
 window.example=function(d){
  const s=today();
  populate(d,true);
  d.history.push({id:makeId(),name:ui('晨间阅读','Morning reading'),start:Date.now()-1500000,end:Date.now(),kind:'down',round:1,ms:1500000,focus:1500000,done:true});
  d.prefs.widgetNames={w101:ui('书桌清单','Desk'),w201:ui('出行计划','Travel')};
  d.prefs.layoutName=ui('日常','Daily');
  d.dates=[[ui('去海边的日子','Beach trip'),23,4],[ui('开始阅读','Reading habit'),-107,0],[ui('朋友的生日','Friend’s birthday'),46,1]].map(([name,n,color],i)=>({name,date:i===2?monthShift(add(s,n),-12):add(s,n),mode:n<0?'up':'down',annual:i===2,inclusive:i===1,color,repeat:'none',id:makeId()}))
 };
 const marker=key+'-examples-351';
 let checked='';
 function fill(manual){
  if(N||!readyUI||rescue||failedWrite)return;
  const s=today();
  if(!manual){
   if(checked===s)return;
   try{if(localStorage.getItem(marker)===s){checked=s;return}}catch{return}
  }
  checked=s;
  const count=populate(db);
  if(count&&!save()){checked='';return}
  // Mark even a fully populated day. Reloading or refreshing the same day
  // should respect deletions made while trying the planner.
  try{localStorage.setItem(marker,s)}catch{}
  // Keep the top of Home visible when populating an initially empty day.
  if(count)draw(pg==='home'&&main.scrollTop===0);
  if(manual)toast(count?ui('已补充示例日程 · ','Sample tasks added · ')+count:ui('今天及未来七天已有示例','Samples already added'))
 }
 window.addWeekExamples=()=>fill(true);
 window.checkWeekExamples=()=>{
  // Called by the preview after drawing, including on local day changes.
  // Defer to avoid nesting a save inside an active render or storage write.
  if(checked!==today())Promise.resolve().then(()=>fill(false))
 }
}
const demo='('+installPreviewExamples.toString()+')();';
const desktop="\nconst demoStyles={plan:'',days:''};\nlet demoLocked=false,followDemo=[];\nconst laterKey=key+'-later';\ntry{\n const list=JSON.parse(localStorage.getItem(laterKey)||'[]');\n if(Array.isArray(list))followDemo=list.filter(x=>x&&typeof x.id==='string'&&/^[a-z0-9]+$/.test(x.id)&&typeof x.name==='string'&&(Number.isFinite(x.at)||x.held>0))\n}catch(e){}\nconst restDemo=x=>x.held||Math.max(0,x.at-Date.now());\nfunction keepDemo(){\n try{localStorage.setItem(laterKey,JSON.stringify(followDemo))}catch(e){}\n demoAlerts()\n}\nwindow.deferPreview=(items,mins)=>{\n const now=Date.now();\n for(const item of items){\n  const id='s'+now.toString(36)+Math.random().toString(36).slice(2,10);\n  followDemo.push({...item,id,tag:'later.'+id,at:now+mins*60000,held:0})\n }\n keepDemo()\n};\nfunction demoBeat(){\n if(rescue||failedWrite)return;\n const due=followDemo.filter(x=>!restDemo(x));\n if(due.length){\n  followDemo=followDemo.filter(x=>!due.includes(x));keepDemo();\n  for(const x of due)if(Date.now()-x.at<300000)showArrival({...x,detail:ui('稍后提醒','Snoozed reminder')})\n }\n for(const x of followDemo){\n  const time=$('remain'+x.id);if(time)time.textContent=clock(Math.ceil(restDemo(x)/1000))\n }\n if($('demoClock'))$('demoClock').textContent=new Date().toTimeString().slice(0,5)\n}\nfunction demoChange(id,op){\n const x=followDemo.find(item=>item.id===id);if(!x||!restDemo(x))return;\n if(op==='toggle'){\n  if(x.held){x.at=Date.now()+x.held;x.held=0}else x.held=restDemo(x);\n  keepDemo();return\n }\n if(op==='stop'){\n  askFirst(ui('取消这次提醒？','Cancel this reminder?'),`<p>${esc(x.name)}</p>`,ui('取消提醒','Cancel reminder'),()=>{\n   followDemo=followDemo.filter(item=>item!==x);keepDemo()\n  },ui('保留','Keep'));return\n }\n const seconds=Math.ceil(restDemo(x)/1000);\n askFirst(ui('修改剩余时间','Edit time left'),`<div class=\"two\">${[Math.floor(seconds/60),seconds%60].map((v,i)=>field(i?ui('秒','sec'):ui('分','min'),input('later'+i,pad(v),'number',`inputmode=\"numeric\" min=\"0\" max=\"${i?59:60}\" onfocus=\"this.select()\"`))).join('')}</div><p>${ui('最长 60 分钟','Up to 60 minutes')}</p>`,ui('确认修改','Apply'),()=>{\n  if(!followDemo.includes(x)||!restDemo(x))return;\n  const m=val('later0'),s=val('later1'),ms=(+m*60+(+s))*1000;\n  if(!/^\\d{1,2}$/.test(m)||!/^\\d{1,2}$/.test(s)||+s>=60||ms<1000||ms>3600000){toast(ui('请输入 1 秒到 60 分钟','Enter 1 sec to 60 min'));return false}\n  if(x.held)x.held=ms;else x.at=Date.now()+ms;\n  keepDemo()\n })\n}\nfunction demoAlerts(){\n const dest=$('demoAlerts');if(!dest)return;\n const active=allTimers().filter(x=>x.started&&!snap(x).done);\n dest.hidden=!active.length&&!followDemo.length;\n dest.classList.toggle('lockPreview',demoLocked);\n const header=`<div class=\"demoTop\"><span>${demoLocked?ui('锁屏示意','Lock screen preview'):ui('计时通知模拟','Timer notification preview')}</span><button type=\"button\" id=\"lockToggle\" onclick=\"demoLocked=!demoLocked;demoAlerts()\">${demoLocked?ui('看通知栏','Show panel'):ui('看锁屏','Show lock screen')}</button></div>`;\n const clockFace=demoLocked?`<strong id=\"demoClock\">${new Date().toTimeString().slice(0,5)}</strong>`:'';\n const card=(x,later)=>{\n  const running=later?!x.held:snap(x).running;\n  const label=(running?'':ui('已暂停 · ','Paused · '))+(later?ui('稍后提醒 · ','Snoozed · '):'');\n  const timer=later?`<b id=\"remain${x.id}\">${clock(Math.ceil(restDemo(x)/1000))}</b>`:`<b data-watch=\"${x.id}\">${face(snap(x))}</b>`;\n  return `<div class=\"demoAlert${later?' demoLater':''}\"><div><small>${label}${esc(x.name)}</small>${timer}</div>\n  ${btn(running?'pause':'play',running?ui('暂停','Pause'):ui('继续','Resume'),later?`demoChange('${x.id}','toggle')`:`run('${x.id}')`,'alertBtn')}\n  ${btn('edit',ui('修改','Edit'),later?`demoChange('${x.id}','edit')`:demoLocked&&x.kind==='down'?`changeRemaining('${x.id}')`:`resumeApp('edit','${x.started}','${x.id}')`,'alertBtn')}\n  ${btn('stop',later?ui('取消提醒','Cancel reminder'):ui('结束','Stop'),later?`demoChange('${x.id}','stop')`:`resumeApp('stop','${x.started}','${x.id}')`,'alertBtn')}</div>`\n };\n dest.innerHTML=header+clockFace+active.map(x=>card(x,false)).join('')+followDemo.map(x=>card(x,true)).join('')\n}\nsetInterval(demoBeat,400);\nfunction refreshPreview(){\n if(rescue||failedWrite)return;\n checkWeekExamples();\n if(pg==='settings'&&!$('addWeekCompact')){\n  const b=document.createElement('button');\n  b.id='addWeekCompact';b.className='mini';b.onclick=addWeekExamples;\n  b.textContent=ui('补充今天及未来 7 天的示例日程','Add samples for today and the next 7 days');\n  main.querySelector('.wrap').appendChild(b)\n }\n demoAlerts();\n for(let k of ['plan','days']){\n  let instance=demoStyles[k];\n  const s=widgetStyle(k,instance);\n  const picker=$('desktop'+k);if(picker)picker.innerHTML=options(widgetLabels(k),instance);\n  const elem=$('desk'+k);if(elem)elem.innerHTML=widgetHTML(k,s,3,true,instance);\n }\n}\nfunction changeExample(k,s){if(demoStyles[k]===s)return;demoStyles[k]=s;refreshPreview()}\nfunction openExample(k){if(!focusId&&!rescue&&!failedWrite)widgetForm(k,demoStyles[k])}\nfunction wideMode(){\n document.body.classList.toggle('wideDemo');\n wideText();\n}\nfunction wideText(){$('wideBtn').textContent=document.body.classList.contains('wideDemo')?ui('返回手机预览','Phone view'):ui('展开应用','Expand app')}\nfunction drawDesk(){\n if(rescue)return;\n $('brandName').textContent=ui('星回','Xinghui');\n $('addWeek').textContent=ui('补充今天及未来 7 天的示例日程','Add sample tasks for today and the next 7 days');\n $('deskNote').textContent=ui('开始计时后，可在这里切换通知栏与锁屏示意。到点后试试「5 分钟后提醒我」，再修改或取消这条提醒。','Start a timer to preview notifications and the lock screen here. When it finishes, snooze it, then edit or cancel the reminder.');\n $('deskLocal').textContent=ui('预览数据只存于此浏览器。提醒、桌面小组件和自动备份请在安卓端体验。','Preview data stays in this browser. Use the Android app for reminders, home screen widgets and automatic backups.');\n wideText();\n $('deskTools').innerHTML=['plan','days'].map(k=>`<div class=\"deskGroup\"><div class=\"row between\"><button onclick=\"openExample('${k}')\">${kindLabel(k)} ${icon('edit',15)}</button>${dropdown('desktop'+k,widgetLabels(k),'',`changeExample('${k}',this.value)`)}</div><div id=\"desk${k}\"></div></div>`).join('');\nrefreshPreview();\n}\ndrawDesk();\n",css="#addWeekCompact{display:block;width:100%;margin:16px auto 0;min-height:44px}@media(min-width:860px){body:not(.wideDemo) #addWeekCompact{display:none}}#desk,#wideBtn{display:none}\n@media(min-width:860px){\n body:not(.wideDemo){--frame:414px;--fh:min(886px,calc(100dvh - 48px));--fx:calc(50% - 405px);--fy:calc((100dvh - var(--fh))/2);background:radial-gradient(ellipse at 15% 9%,#daeaf8,transparent 47%),linear-gradient(135deg,#eff5fa,#e0e9f5);color-scheme:light}\n body:not(.wideDemo) #saveIssue,body:not(.wideDemo) #question,body:not(.wideDemo) #choices,body:not(.wideDemo) #wall,body:not(.wideDemo) #shell,body:not(.wideDemo) #modal,body:not(.wideDemo) #arrivals,body:not(.wideDemo) #focus{position:fixed;left:var(--fx);top:var(--fy);width:var(--frame);height:var(--fh);border-radius:34px;overflow:hidden}\n body:not(.wideDemo) #shell{box-shadow:0 0 0 7px #172b46,0 27px 63px #1b362c2b}\n body:not(.wideDemo) .wrap{padding:0 18px 38px}body:not(.wideDemo) .daysgrid{gap:5px}\n body:not(.wideDemo) .month .cell{min-height:0}\n body:not(.wideDemo) nav{padding:8px 10px 10px}\n body:not(.wideDemo) nav button{flex-direction:column;gap:2px;font-size:.76rem}\n body:not(.wideDemo) nav button span{height:30px}\n body:not(.wideDemo) .dategrid{grid-template-columns:1fr}\n body:not(.wideDemo) #modal{align-items:end}\n body:not(.wideDemo) .sheet{border-radius:24px 24px 0 0;max-height:95%}\n body:not(.wideDemo) .face strong{font-size:76px}:fullscreen body #arrivals:not([hidden]),:fullscreen body #focus:not([hidden]){width:100vw;height:100dvh;left:0;top:0;border-radius:0}:fullscreen body #focus .face strong{font-size:min(19vw,30vh)}\n body:not(.wideDemo) #toast{left:calc(var(--fx) + 207px);max-width:370px}\n body:not(.wideDemo) .dayHero .land{width:52%;bottom:-2px}\n body:not(.wideDemo) #desk{display:flex;flex-direction:column;justify-content:safe center;position:fixed;left:calc(50% + 72px);width:342px;top:var(--fy);height:var(--fh);overflow:auto;color:#1c4236;font-family:system-ui,\"Microsoft YaHei\",sans-serif;font-size:15px;scrollbar-width:none}\n #desk h1{font-size:31px;letter-spacing:0}#desk h1 em{font-weight:500;font-style:normal;font-size:16px;color:#517360}\n #desk p{font-size:14px;color:#5b7568;line-height:1.75;margin:10px 0}\n #desk .deskGroup{margin:14px 0 22px}\n #desk .deskGroup>.row{margin:0 0 10px 2px}\n #desk .deskGroup button{font-weight:600}\n #deskTools select{width:auto;max-width:186px;min-height:30px;border-radius:30px;background:#ffffffa0;color:#274c40;font-size:13px;padding:3px 11px}\n #desk .widgetBox{background-color:#ced9c9;box-shadow:0 9px 20px #11261512}\n #deskplan .widgetCell{cursor:pointer}\n #wideBtn{display:inline-flex;position:fixed;right:24px;top:20px;border-radius:28px;background:#ffffffc0;padding:9px 15px;color:#305648;z-index:6;font-size:13px}\n body:not(.wideDemo) #wideBtn{right:max(13px,calc(50% - 415px));top:max(10px,calc(var(--fy) + 3px))}\n @media(max-height:810px){body:not(.wideDemo) #wideBtn{position:fixed;top:6px;right:8px}}\n}\n#demoAlerts{max-height:174px;overflow:auto;flex:none;margin-top:8px}\n.demoAlert{background:white;border-radius:20px;display:flex;gap:6px;align-items:center;padding:8px 12px;margin:7px 0;color:#182e55}\n.demoAlert div{flex:1;min-width:0}.demoAlert small{display:block;color:#647089;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}\n.demoAlert b{font-size:24px;line-height:1.2;font-variant-numeric:tabular-nums}\n.alertBtn{border-radius:50%;width:44px;height:44px;background:#244ab2;color:white}\n.alertBtn:nth-child(3){color:#2347a3;background:#ddeaff}.alertBtn:last-child{color:#b22b3c;background:#ffe5e7}\n#desk .skin-air{background:linear-gradient(120deg,#425573,#697e87)}\n\n.demoTop{display:flex;align-items:center;justify-content:space-between;font-size:13px;padding:0 4px;color:#4c6484}\n#lockToggle{background:#fff9;color:#244ab2;font-size:13px;border-radius:20px;padding:6px 13px;font-weight:600}\n#demoAlerts.lockPreview{max-height:388px;border-radius:28px;padding:15px;background:radial-gradient(ellipse at 20% 0,#376487 0,transparent 60%),linear-gradient(130deg,#192f59,#0b1d3c);box-shadow:0 6px 24px #12224420}\n.lockPreview .demoTop{color:#deefff}.lockPreview #lockToggle{background:#d7eaff20;color:white}\n#demoClock{display:block;font-size:54px;font-weight:350;text-align:center;letter-spacing:.02em;line-height:1.15;color:white;padding:6px 0 18px;font-variant-numeric:tabular-nums}\n.lockPreview .demoAlert{background:#f2f7fffa;margin:8px 0}.lockPreview .demoAlert:last-child{margin-bottom:0}\n.lockPreview .demoAlert .alertBtn{width:41px;height:41px}\n@media(min-width:860px){body:not(.wideDemo) #arrivals.arrivalFull{overflow-y:auto}}";
const fs=require('node:fs'),path=require('node:path');
const load=f=>fs.readFileSync(path.join(__dirname,'app/src/main/assets',f),'utf8');
let html=load('index.html').replace('<title>星回</title>','<title>星回 3.6.0 · 交互预览</title>').replace('<link rel="stylesheet" href="app.css">',()=>'<style>'+load('app.css')+'\n'+css+'</style>');
html=html.replace(/<script src="([\w.-]+)"><\/script>/g,(s,f)=>'<script>'+(f==='init.js'?demo+'\n':'')+load(f)+'</script>');
html=html.replace('</body>',()=>`<section id="desk"><h1><svg width="48" height="48" style="margin-right:12px;border-radius:12px" viewBox="0 0 1254 1254"><rect width="1254" height="1254" fill="#DFEFFF"/><path fill="#009EAA" d="M404,206 C418,313 465,360 571,374 C465,388 418,436 404,542 C390,436 342,388 236,374 C342,360 390,313 404,206Z"/><path fill="#244AB2" d="M646,835 L908,314 L810,834 Z M224,811 Q433,778 666,757 L625,835 Z M322,721 C25,807 298,906 626,905 C958,906 1222,804 925,721 C1004,737 1096,766 1076,831 C1032,997 821,1051 626,1051 C429,1051 215,986 178,830 C161,773 238,738 322,721Z"/></svg><span id="brandName">星回</span> <em>3.6.0</em></h1><p id="deskNote"></p><div id="demoAlerts" hidden></div><button class="mini" id="addWeek" onclick="addWeekExamples()"></button><div id="deskTools"></div><p id="deskLocal"></p></section><button onclick="wideMode()" id="wideBtn">展开应用</button><script>${desktop}</script></body>`);
if(/<script src=/.test(html))throw Error("Preview contains an external script");
fs.writeFileSync(process.argv[2]||'Xinghui-3.6.0-preview.html',html);
