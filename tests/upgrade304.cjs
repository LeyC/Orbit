const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{
 const load=await b.newPage({locale:'zh-CN',reducedMotion:'reduce'});
 await load.goto(pathToFileURL(process.env.XINGHUI_304).href);
 const old=await load.evaluate(()=>{
  go('settings');widgetForm('plan','w101');template(3);widgetForm('days','w201');template(2);
  pref().widgetNames.w201='远行';pref().partNames.progress='周计划';pref().off=['agenda'];pref().widgets.plan.omit=[db.tasks[2].id];
  db.timers[1].name='小睡';db.timers[1].started=Date.now()-25000;db.timers[1].elapsed=25000;db.timers[1].bonus=60;
  db.tasks[0].note='读第5章';save();return copy(db)
 });
 // Compare in-memory state to what the installed version reads after a reload.
 // It normalizes a missing photo to an empty pic string.
 await load.reload();
 const before=await load.evaluate('copy(db)');
 const p=await b.newPage({locale:'zh-CN',reducedMotion:'reduce'});
 await p.addInitScript(d=>{
  window.Rixu={revision:()=>+(localStorage.rev||14),load:()=>localStorage.data||JSON.stringify(d),save:(s,r)=>{
   if(window.simulateFailure||+r!==Rixu.revision())return false;localStorage.data=s;localStorage.rev=r+1;return true
  },mono:()=>performance.now(),boot:()=>10,night:()=>false,theme(){},focusMode(){},photo(){return ''},allowed:()=>true,exact:()=>true,report:()=>'',autoInfo:()=>'',widgetIds:k=>k==='plan'?'[101,102]':'[201,202]',check(){},discard(){},test(){window.probed=true}}
 },old);
 await p.goto(pathToFileURL(process.env.TEST_INDEX).href);
 // The new in-memory list starts empty and the original data on disk is unchanged.
 assert.deepEqual(await p.evaluate('copy(db)'),{instant:[],...before});
 await p.evaluate("go('settings');probe();widgetForm('days','w201');selectWidgetTab('type');selectWidgetTab('items');closeSheet()");
 assert.ok(await p.evaluate(`!!window.probed&&main.innerText.includes('5 秒')&&snap(db.timers[1]).time===335`));
 assert.deepEqual(await p.evaluate('JSON.parse(N.load())'),old);
 await p.evaluate("widgetForm('plan','w101');template(4);closeSheet();historyForm();window.simulateFailure=true;document.querySelector('.logFront').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft'}));document.querySelector('.logDelete').click();decide(true)");
 assert.ok(await p.evaluate(`!!failedWrite&&db.history.length===1&&JSON.parse(N.load()).history.length===1`));
 await p.evaluate('window.simulateFailure=false;retrySave()');
 await p.reload();
 assert.ok(await p.evaluate(`!rescue&&db.history.length===0&&pref().instances.w101.skin==='ticket'&&pref().instances.w201.layout===${JSON.stringify(before.prefs.instances.w201.layout)}&&pref().widgetNames.w201==='远行'&&pref().widgets.plan.omit[0]===db.tasks[2].id`));
 console.log('Previous version upgrade, paused countdown, custom styles, 5 s UI, failed history save rollback and retry passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
