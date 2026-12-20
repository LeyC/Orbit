'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const app=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const desktop=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-4.0.1-preview.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 const errors=[];
 let n=0;
 async function page(url,width,height,locale='zh-CN'){
  const p=await browser.newPage({viewport:{width,height},locale,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.setDefaultTimeout(4400);
  await p.goto(url);
  return p
 }
 try{
  let p=await page(app,389,807);
  const run=s=>p.evaluate(s),tap=selector=>p.locator(selector).first().tap();
  const check=async test=>{assert.equal(await run(`!!(${test})`),true,test);n++};
  await check('!rescue&&!failedWrite&&db.tasks.length===0&&!window.example');
  await run("go('plan');select('2028-02-20');jump()");
  await check(`document.querySelectorAll('.dateShortcuts button:disabled').length===2`);
  await tap('#no');
  await run(`{
   const item=(name,date,group,more={})=>({id:makeId(),name,group,date,color:groupBy(group)?.color||0,lead:-1,start:'',finish:'',done:[],skip:[],repeat:'none',...more});
   db.tasks=[
    item('已结束','2028-02-07','work',{done:['2028-02-07']}),
    item('读书','2028-02-20','learn'),item('抄录','2028-02-20','learn'),
    item('报告','2028-02-20','work'),item('忽略','2028-02-21','work',{skip:['2028-02-21']}),
    item('写作','2028-02-29','learn',{start:'13:30',finish:'14:00',repeat:'yearly',skip:['2029-02-28']}),
    item('清理书桌','2028-04-01',''),item('收尾','2030-04-01','work')
   ];save();draw()
  }`);
  await check(`document.querySelector('.rollButton').innerText.includes('顺延未完成')&&!!main.querySelector('[onclick="openAxis(true)"]')`);
  await tap('.rollButton');await check(`document.querySelectorAll('.rollPick').length===3`);await run('closeSheet()');
  await tap('[onclick="openAxis(true)"]');await check('byTime&&view==="day"');
  await run(`setView('month');openAxis(true)`);
  await check(`view==='month'&&!byTime&&!main.querySelector('[onclick*="openAxis"]')&&main.querySelector('.rollButton')`);
  await run("setView('week')");await check(`!main.querySelector('[onclick*="openAxis"]')`);
  await run("setView('day')");await tap('.periodTitle');
  await check(`document.querySelector('[data-fast="2028-02-07"]')&&document.querySelector('[data-fast="2028-02-29"]')`);
  await check(`document.querySelectorAll('[data-date="2028-02-20"].pickDay .dots i').length===2`);
  await check(`getComputedStyle(document.querySelector('[data-date="2028-02-07"].pickDay .dots i')).backgroundColor==='rgb(164, 171, 178)'`);
  await check(`!document.querySelector('[data-date="2028-02-21"].pickDay .dots i')`);
  const c=await p.context().newCDPSession(p);
  const press=async date=>{
   const b=await p.locator(`.pickDay[data-date="${date}"]`).boundingBox();
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:b.x+b.width/2,y:b.y+b.height/2}]});
   await p.waitForTimeout(570);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.waitForTimeout(120)
  };
  await press('2028-02-29');
  await check(`!document.querySelector('.dayPeek').hidden&&$('question').innerText.includes('写作')&&$('question').innerText.includes('13:30')&&selected==='2028-02-20'`);
  await tap('#no');
  await check(`document.querySelector('.dayPeek').hidden&&document.querySelector('.pickDay[aria-pressed=true]').dataset.date==='2028-02-20'`);
  await p.locator('.pickDay[data-date="2028-02-29"]').click({button:'right'});await tap('#yes');
  await check(`selected==='2028-02-29'&&!isShown($('question'))`);
  await tap('.periodTitle');await tap('.pickDay[data-date="2028-02-19"]');
  await check(`document.querySelector('.dateShortcuts button:last-child').dataset.fast==='2028-02-20'`);
  await tap('.dateShortcuts button:last-child');
  await check(`selected==='2028-02-20'&&!isShown($('question'))`);
  await run(`groupFilter='work';draw();jump()`);
  await check(`document.querySelector('[data-fast="2030-04-01"]')&&!document.querySelector('.pickDay[data-date="2028-02-29"] .dots i')`);
  await tap('.dateShortcuts button:first-child');await check(`selected==='2028-02-07'&&groupFilter==='work'`);
  await run(`groupFilter='learn'`);await check(`nearPlanDay('2028-02-29',1)==='2030-02-28'&&nearPlanDay('2030-02-28',-1)==='2028-02-29'`);
  await run(`groupFilter='none'`);await check(`nearPlanDay('2028-02-29',1)==='2028-04-01'&&nearPlanDay('2028-04-01',1)===''`);
  await check(`nearPlanDay('1900-01-01',-1)===''&&nearPlanDay('9999-12-31',1)===''`);
  await check(`(()=>{
   for(const repeat of ['daily','work','interval','weekly','monthly','yearly']){
    const x={date:'2024-01-31',repeat,days:[0,4],every:11,skip:['2024-02-29','2024-03-01','2024-02-11','2025-01-31'],until:'2026-04-20'};
    const days=range(880).map(i=>add('2024-01-20',i)).filter(d=>occurs(x,d));
    for(let i=0;i<880;i+=9){
     const ref=add('2024-01-20',i);
     if(directionalOccurrence(x,ref,1)!==(days.find(d=>d>=ref)||'')||directionalOccurrence(x,ref,-1)!==([...days].reverse().find(d=>d<=ref)||''))return false
    }
   }
   return true
  })()`);
  await run("groupFilter='';draw()");await tap('.findBtn');
  const empty=`!$('matches').childElementCount&&$('moreHits').hidden&&!modal.querySelector('.queryInfo').textContent`;
  await check(empty);await p.fill('#findText','  　');await check(empty);await p.fill('#findText','写作');
  await check(`$('matches').childElementCount===1&&$('matches').innerText.includes('写作')`);
  await p.fill('#findText','');await check(empty);await p.fill('#findText','读书');await tap('.hit');
  await check(`selected==='2028-02-20'&&!modalKind`);
  await run(`go('settings');categoryManager();editGroup('learn')`);
  await check(`categoryIcons.length===20&&new Set(categoryIcons).size===20&&new Set(swatches.map(v=>v[2])).size===20`);
  await check(`document.querySelectorAll('[data-symbol]').length===20&&document.querySelectorAll('[name=gtone]').length===20&&[...document.querySelectorAll('[data-symbol]')].every(b=>b.textContent.trim()&&b.querySelector('path').getTotalLength()>5)`);
  await tap('[data-symbol="flask"]');await tap('#question .categoryTones label:last-child');await tap('#yes');
  await check(`groupBy('learn').icon==='flask'&&groupBy('learn').color===19&&db.tasks.filter(t=>t.group==='learn').every(t=>t.color===19)`);
  await run(`closeSheet();go('plan');taskForm(db.tasks[1].id,false,selected)`);
  await check(`tone()===19&&$('taskTones').hidden`);await run(`closeSheet();pref().widgets.plan.filter='c19';save()`);
  await check(`cleanDB(copy(db),Date.now()).prefs.widgets.plan.filter==='c19'&&validated(JSON.stringify(db)).tasks[1].color===19`);
  await check(`Object.keys(legacySymbols).every(symbol=>{const test=copy(db);test.prefs.groups[0].icon=symbol;return validated(JSON.stringify(test)).prefs.groups[0].icon===symbol})`);
  await check(`[['tasks',20],['timers',6]].every(([list,v])=>{const test=copy(db);test[list][0].color=v;try{cleanDB(test,Date.now());return false}catch{return true}})`);
  await p.reload();await check(`!rescue&&groupBy('learn').color===19&&db.tasks[1].color===19`);
  await p.close();
  for(const [locale,w,h] of [['zh-CN',320,568],['en-US',320,568],['en-US',390,844],['zh-CN',390,844]]){
   p=await page(desktop,w,h,locale);
   await check(`range(8).every(i=>onDay(add(today(),i)).length>=2)&&onDay(today()).some(x=>complete(x,today()))&&onDay(today()).some(x=>!x.start&&!complete(x,today()))`);
   await check(`[...document.querySelectorAll('.entrySub .groupStamp:only-child')].every(x=>x.scrollWidth<=x.clientWidth+1)`);
   await run(`go('plan');jump()`);
   const fits=selector=>check(`[...document.querySelectorAll('${selector}')].every(x=>x.scrollWidth<=x.clientWidth+1)`);
   await fits('.pickBody,.dateShortcuts button,.pickFoot,.dayMeta,.dayActions');
   await run(`decide(false);go('settings');categoryManager();editGroup('work')`);
   await fits('.promptBody,.iconSet,.iconSet button,.categoryTones');
   await p.close()
  }
  p=await page(desktop,1300,900);
  await run(`window.countBefore=db.tasks.length;window.keep=db.tasks[0].id;db.tasks=db.tasks.filter(x=>x.date!==add(today(),7));save()`);
  await tap('#addWeek');await tap('#addWeek');await check(`db.tasks.length===countBefore&&db.tasks[0].id===keep&&onDay(add(today(),7)).length>=2`);
  await p.reload();await check(`!rescue&&!failedWrite&&onDay(add(today(),7)).length>=2`);
  assert.deepEqual(errors,[]);console.log(n,'calendar navigation, search, touch, categories, backup and desktop sample checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
