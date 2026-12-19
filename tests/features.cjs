
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('path'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.0.4-preview.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-component-update']});
 let n=0,logs=[];
 const newPage=async()=>{
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
  p.on('pageerror',e=>{logs.push(e.message);console.log('error',e)});
  p.on('console',m=>{if(m.type()==='error')logs.push(m.text())});
  p.setDefaultTimeout(4500);return p;
 };
 let page=await newPage();
 const e=s=>page.evaluate(s),click=s=>page.locator(s).first().click(),tap=s=>page.locator(s).first().tap(),fill=(s,v)=>page.fill(s,v),choose=(s,v)=>page.selectOption(s,v);
 async function ok(s){assert.ok(await e(s),s);n++}

 const text=t=>page.getByText(t,{exact:true}).first().click();

 await page.goto(url);
 await e(`window.parseExample=t=>interpret(t,'2026-12-16','2026-12-16',groupDefaults())`);
 for(const [raw,expected] of [
  ['明天下午3点开组会，提前15分钟提醒 #工作',{date:'2026-12-17',start:'15:00',finish:'16:00',lead:15,group:'work',name:'开组会'}],
  ['提醒我明天上午9点面试',{date:'2026-12-17',lead:0,name:'面试',start:'09:00'}],
  ['每周一到周五早上8点出门',{repeat:'work',start:'08:00',name:'出门'}],
  ['每周二、四晚上八点练琴半小时',{repeat:'weekly',days:[1,3],start:'20:00',finish:'20:30',name:'练琴'}],
  ['周二和周四 下午三点练琴',{repeat:'weekly',days:[1,3],date:'2026-12-17',name:'练琴'}],
  ['下周一上午九点半到十一点读书',{date:'2026-12-21',start:'09:30',finish:'11:00',name:'读书'}],
  ['今天14:00-15:00汇报',{start:'14:00',finish:'15:00',name:'汇报'}],
  ['明早七点半跑步半小时',{start:'07:30',finish:'08:00',name:'跑步'}],
  ['每周五至周一下午三点看书',{days:[4,5,6,0],repeat:'weekly',date:'2026-12-18'}],
  ['每隔3天晚上8点浇水，提前20分钟提醒',{repeat:'interval',every:3,start:'20:00',lead:20,name:'浇水'}],
  ['2027年1月1日早上９：３０散步',{date:'2027-01-01',start:'09:30',name:'散步'}]
 ]){
  const actual=await page.evaluate(t=>parseExample(t),raw);
  for(const [k,v] of Object.entries(expected))assert.deepEqual(actual[k],v,raw+' '+k);
  n++;
 }
 await ok(`parseExample('2027年2月29日开会').error&&parseExample('明晚23:50散步30分钟').error&&parseExample('备忘录')===null`);
 await e(`window.work1={id:'a',date:'2026-12-16',repeat:'weekly',days:[1],start:'09:00',finish:'10:00'};window.work2={id:'b',date:'2026-12-16',repeat:'work',start:'09:30',finish:'10:15'}`);
 await ok(`conflicts([work1],[work2])[0].when==='2026-12-22'`);
 await ok(`!conflicts([work1],[{...work2,start:'10:00'}]).length&&!conflicts([work1],[{...work2,until:'2026-12-18'}]).length`);
 await ok(`conflicts([work1],[{...work2,skip:['2026-12-22']}])[0].when==='2026-12-29'`);
 await ok(`!conflicts([work1],[work1],new Map([['a','*']])).length`);
 await e(`window.v2=initial();v2.version=2;v2.prefs.modules=['quick','running','next','counter','agenda','progress'];v2.prefs.off=['progress'];v2.prefs.columns=1;for(let key of ['groups','profiles','sizes','widgetNames'])delete v2.prefs[key];window.restored=cleanDB(v2,Date.now());window.upgraded=migrate(copy(v2))`);
 await ok(`[restored,upgraded].every(x=>x.version===3&&x.prefs.columns===1&&x.prefs.modules[0]==='quick'&&x.prefs.groups.length===4&&x.prefs.off.join()==='progress,focus,featured')`);
 await e(`todayPlan()`);
 await click('[aria-label="添加安排"]');await fill('#name','明天下午3点开组会，提前15分钟提醒 #工作');
 await ok(`$('suggest').innerText.includes('15:00')&&$('suggest').innerText.includes('工作')&&db.tasks.length===0`);
 await click('.suggestion .action');
 await ok(`val('name')==='开组会'&&val('lead')==='15'&&val('category')==='work'&&val('date')===add(today(),1)&&val('finish')==='16:00'`);
 await click('.sheetfoot .primary');
 await ok(`db.tasks.length===1&&db.tasks[0].color===1&&db.tasks[0].group==='work'&&selected===add(today(),1)`);
 await click('[aria-label="添加安排"]');await fill('#name','下午三点半练琴30分钟 #学习');await click('.sheetfoot .primary');
 await ok(`val('name')==='练琴'&&val('finish')==='16:00'&&$('nearby').innerText.includes('开组会')`);
 await click('.sheetfoot .primary');await ok(`isShown($('question'))&&db.tasks.length===1&&$('question').innerText.includes('开组会')`);
 await click('#no');await ok(`modalKind==='task'&&val('start')==='15:30'`);await click('.sheetfoot .primary');await click('#yes');
 await ok(`db.tasks.length===2&&!modalKind&&!isShown($('question'))`);
 await click('[aria-label="分类与顺延"]');await click('.groupChoice:nth-child(2)');await ok(`visibleTasks(selected).length===1&&groupFilter==='work'`);
 await click('.filterState');await ok(`visibleTasks(selected).length===2`);
 await click('[aria-label="分类与顺延"]');await text('管理分类');await click('.sheetfoot .primary');
 await fill('#groupName','排练');await click('[data-symbol="star"]');await click('#yes');
 await ok(`pref().groups[4].name==='排练'&&pref().groups[4].icon==='star'`);await click('#inside .line:last-child [aria-label="编辑分类"]');await fill('#groupName','旅行');await click('#yes');
 await ok(`pref().groups[4].name==='旅行'`);await e('closeSheet()');

 const wait=t=>page.waitForTimeout(t);
 const swipe=async (x,y,u,v)=>{
  await page.waitForFunction(()=>!pageSlide&&moving.size===0);
  await page.mouse.move(x,y);await page.waitForTimeout(60);
  await page.mouse.down();await page.mouse.move(u,v,{steps:9});await page.mouse.up();await wait(320);
  await page.waitForFunction(()=>!pageSlide&&moving.size===0)
 };
 const pos=async selector=>{
  const b=await page.locator(selector).first().boundingBox();assert.ok(b,selector);return [b.x+b.width/2,b.y+b.height/2]
 };
 const hold=async (source,target='',delay=540)=>{
  await page.evaluate(()=>Promise.allSettled(document.getAnimations().map(a=>a.finished)));
  const [x,y]=await pos(source),end=target?await pos(target):[];
  await page.mouse.move(x,y);await page.mouse.down();await wait(delay);
  if(target){await page.mouse.move(...end,{steps:12});await wait(90)}
  await page.mouse.up();await wait(470)
 };

 await swipe(260,345,58,350);await ok(`!modalKind&&pg==='timer'&&selected===add(today(),1)`);
 await swipe(64,390,310,395);await ok(`!modalKind&&pg==='plan'&&selected===add(today(),1)`);
 await swipe(300,222,60,224);await ok(`pg==='timer'&&selected===add(today(),1)`);
 await swipe(55,250,350,250);await ok(`pg==='plan'&&selected===add(today(),1)`);
 await click('[aria-label="下一天"]');await ok(`selected===add(today(),2)`);
 await click('[aria-label="上一天"]');await ok(`selected===add(today(),1)`);
 await e(`setView('week')`);await click('[aria-label="下一周"]');await ok(`selected===add(today(),8)`);
 await click('[aria-label="上一周"]');await ok(`selected===add(today(),1)`);
 await e(`select('2026-01-31');setView('month')`);await click('[aria-label="下个月"]');await ok(`selected==='2026-02-28'`);
 await click('[aria-label="上个月"]');await ok(`selected==='2026-01-28'`);
 await e(`setView('day');select(add(today(),1))`);await hold('.entryName');
 await ok(`modalKind==='taskActions'`);await text('顺延一天');
 await ok(`db.tasks[0].date===add(today(),2)&&db.tasks[0].lead===15&&db.tasks[0].group==='work'&&db.tasks[1].date===add(today(),1)`);
 await page.locator('.entryName').first().click({button:'right'});await wait(265);await text('复制到其他日期');await click('.sheetfoot .primary');
 await ok(`db.tasks.length===3&&db.tasks[2].id!==db.tasks[0].id&&selected===add(today(),3)`);
 await e(`window.makeTask=(name,done=false,repeat='none')=>db.tasks.push({id:makeId(),date:today(),color:1,group:'work',name,lead:-1,start:'',finish:'',skip:[],done:done?[today()]:[],repeat});makeTask('寄快递');makeTask('已完成',true);makeTask('日常拉伸',false,'daily');save();select(today())`);
 await click('[aria-label="顺延未完成事项"]');await ok(`document.querySelectorAll('.rollPick').length===2&&!$('inside').innerText.includes('已完成')`);
 await click('.sheetfoot .primary');
 await ok(`selected===add(today(),1)&&onDay(today()).length===1&&onDay(today())[0].name==='已完成'&&db.tasks[5].skip[0]===today()`);
 await ok(`onDay(selected).filter(t=>t.name==='日常拉伸').length===2&&onDay(add(selected,1)).filter(t=>t.name==='日常拉伸').length===1`);
 console.log('Parser, conflicts, upgrade, calendar and recurring rollover passed',n);

 await e(`go('timer');window.firstId=db.timers[0].id`);await wait(360);
 await hold('.tile:first-child .digits','.tile:nth-child(3) .digits');
 await ok(`db.timers[2].id===firstId&&!focusId&&!db.timers[2].started`);
 await click('[aria-label="计时器排序"]');await wait(230);
 await hold('#orderRows .orderItem:nth-child(3) [data-reorder]','#orderRows .orderItem:nth-child(1) b',70);
 await ok(`db.timers[0].id===firstId`);await click('#orderRows [aria-label="下移"]');await click('.sheetfoot .primary');
 await page.reload();await e(`go('timer')`);await ok(`db.timers[1].name==='专注'`);
 await click('.tile:nth-child(2) .play');await wait(750);
 await click('.tile:nth-child(2) [aria-label="停止并记录"]');
 await ok(`isShown($('question'))&&snap(db.timers[1]).running&&db.history.length===0`);await click('#no');
 await ok(`snap(db.timers[1]).running&&db.history.length===0`);
 await e(`resumeApp('stop','100',db.timers[1].id)`);await ok(`!isShown($('question'))&&snap(db.timers[1]).running`);
 await e(`resumeApp('stop',String(db.timers[1].started),db.timers[1].id)`);await ok(`isShown($('question'))`);
 await click('#yes');await ok(`!db.timers[1].started&&db.history.length===1`);
 await click('#toast button');await ok(`snap(db.timers[1]).running&&snap(db.timers[1]).used>750&&db.history.length===0`);
 await click('.tile:nth-child(2) .play');await click('.tile:nth-child(2) [aria-label="停止并记录"]');await click('#yes');await click('#toast button');
 await ok(`db.timers[1].started&&!snap(db.timers[1]).running&&db.history.length===0`);
 await e(`go('settings');widgetMenu()`);await click('.namedWidget .link');await fill('#newLabel','书桌 <A>');await click('#yes');
 await ok(`widgetName('w101')==='书桌 <A>'&&!widgetName('w102')&&document.querySelector('.namedWidget').innerText.includes('书桌 <A>')`);
 await e(`widgetForm('days','w201')`);await click('[aria-label="命名小组件"]');await fill('#newLabel','我的旅程');await click('#yes');
 await ok(`widgetName('w201')==='我的旅程'&&$('sample').innerText.includes('我的旅程')`);
 await e(`go('home')`);await ok(`document.querySelectorAll('.module.half').length===2`);
 await click('[aria-label="编辑首页"]');await wait(270);
 await hold('#blocks .orderItem:nth-child(1) [data-reorder]','#blocks .orderItem:nth-child(3) b',60);
 await ok(`pref().modules[2]==='progress'`);await click('#blocks .orderItem:nth-child(3) .widthChoice');await ok(`pref().sizes.progress===3&&document.querySelector('.module.large[data-part=progress]')`);
 await click('[aria-label="命名今日进度"]');await fill('#partName','周末任务');await click('#yes');
 await ok(`pref().partNames.progress==='周末任务'&&main.innerText.includes('周末任务')`);
 await click('.homeEditHead .link');await fill('#profileName','周末');await click('#yes');
 await ok(`pref().profiles.length===1&&pref().layoutName==='周末'`);await click('#inside .line');await ok(`pref().modules[0]==='progress'&&pref().layoutName==='日常'`);
 await click('.modeLabel');await click('.profileName');await ok(`pref().sizes.progress===3&&pref().layoutName==='周末'`);
 await page.reload();await ok(`pref().sizes.progress===3&&pref().layoutName==='周末'&&widgetName('w201')==='我的旅程'&&db.timers[1].name==='专注'`);
 await e(`window.loaded=cleanDB(copy(db),Date.now())`);
 await ok(`loaded.prefs.profiles[0].sizes.progress===3&&loaded.prefs.partNames.progress==='周末任务'&&loaded.prefs.layoutName==='周末'&&loaded.prefs.groups[4].name==='旅行'&&loaded.prefs.widgetNames.w101==='书桌 <A>'&&loaded.tasks[0].group==='work'`);
 page=await newPage();await page.setViewportSize({width:1240,height:850});await page.goto(preview);
 await choose('#desktopplan','w101');await click('#desk .deskGroup button');await click('[aria-label="命名小组件"]');await fill('#newLabel','阅读安排');await click('#yes');
 await ok(`$('desktopplan').selectedOptions[0].textContent.includes('阅读安排')&&$('deskplan').textContent.includes('阅读安排')`);
 await e('closeSheet()');
 for(const w of [320,360,390,412]){
  await page.setViewportSize({width:w,height:760});
  for(let layout=0;layout<3;layout++){
   await e(`go('home');applyLayout(${layout},true)`);
   await ok(`main.scrollWidth<=main.clientWidth+1`);
  }
  for(const form of ["homeForm()","timerOrderSheet()","taskForm()","widgetForm('plan','w101')","groupMenu()","editGroup()"]){
   await e(`go('home');${form}`);
   await ok(`[...document.querySelectorAll('#inside,.promptBody')].every(el=>el.scrollWidth<=el.clientWidth+1)`);
  }
 }
 assert.deepEqual(logs,[]);console.log('Passed',n,'new checks');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
