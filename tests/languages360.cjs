'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const app=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const desktop=pathToFileURL(process.env.PREVIEW||path.resolve("Xinghui-4.0.1-preview.html")).href;
const codes=['zh','en','fr','de','es','ja','ko','zh-Hant'];
const regions=['zh-CN','en-GB','fr-CA','de-AT','es-MX','ja-JP','ko-KR','zh-TW'];
const settings=['设置','Settings','Réglages','Einstellungen','Ajustes','設定','설정','設定'];
const sample=['开会','Meeting','Réunion','Besprechung','Reunión','会議','회의','開會'];
const nativeSrc=fs.readFileSync(path.join(__dirname,'../app/src/main/java/cn/rixu/local/NativeLabels.java'),'utf8');
const rows=Object.fromEntries([...nativeSrc.matchAll(/case ("[^"]+"): return new String\[\]\{(.+)\};/g)].map(m=>[JSON.parse(m[1]),JSON.parse('['+m[2]+']')]));
assert.ok(Object.keys(rows).length>=100);
const errors=[],pages=['home','plan','timer','days','settings'];
let count=0;
function ok(condition,message){assert.ok(condition,message);count++}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{
 for(const [i,code] of codes.entries()){
  const p=await b.newPage({locale:regions[i],viewport:{width:320,height:700},timezoneId:'Asia/Shanghai',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(code+' '+e.message));
  const run=s=>p.evaluate(s);
  async function check(expr){ok(await run(`!!(${expr})`),code+' '+expr)}
  await p.goto(app);
  await check(`readyUI&&!rescue&&!failedWrite&&languageMode==='system'&&locale==='${code}'&&document.documentElement.lang===(locale==='zh'?'zh-CN':locale)`);
  await check(`names.settings===${JSON.stringify(settings[i])}&&db.tasks.length===0`);
  if(i===0){
   const table=await run("catalog");
   for(const [k,v] of Object.entries(table)){
    assert.ok(v.length===6&&v.every(s=>s.trim().length>0),k);
    for(const s of v)assert.deepEqual((s.match(/\{\d+\}/g)||[]).sort(),(k.match(/\{\d+\}/g)||[]).sort(),k);
   }
   for(const [key,v] of Object.entries(rows))assert.deepEqual(v,table[key],key);
   console.log(Object.keys(table).length,'translated entries and',Object.keys(rows).length,'native rows verified');
  }
  if(code==='zh-Hant'){
   const task=await run("interpret('下週二下午兩點到三點，週報與時鐘校對，提前十分鐘提醒','2028-02-28','2028-02-28')");
   assert.equal(task.name,'週報與時鐘校對');assert.equal(task.lead,10);
   assert.equal(task.date,'2028-03-07');assert.equal(task.start,'14:00');assert.equal(task.finish,'15:00');
  }
  const parsed=await run(`interpret(ui('明天下午3点开会，提前15分钟提醒','Meeting tomorrow at 3pm, 15 min before'),'2028-02-28','2028-02-28')`);
  ok(parsed?.name===sample[i]&&parsed.date==='2028-02-29'&&parsed.start==='15:00'&&parsed.finish==='16:00'&&parsed.lead===15,code+' '+JSON.stringify(parsed));
  await check(`weekdays().length===7&&civilLabel('2028-02-29').includes('2028')&&monthShift('2028-02-29',12)==='2029-02-28'`);
  await run(`window.missing=[];window.u0=ui;ui=(z,e)=>{if(e&&typeof e==='string'&&!catalog[e])window.missing.push(e);return window.u0(z,e)};go('plan');setView('day');taskForm();$('name').value='Été · 星回 · 여행 · 休暇';$('note').value='Straße · café · España';saveTask('',selected)`);
  await check(`db.tasks.length===1&&db.tasks[0].name.startsWith('Été')&&db.tasks[0].date===today()`);
  await run(`toggle(db.tasks[0].id,today());setView('week');setView('month');jump()`);
  await check(`complete(db.tasks[0],today())&&document.querySelectorAll('.pickArea button').length>=28`);
  await run(`document.querySelector('.pickCancel').click();go('days');dayForm();$('name').value='記念日';setDateField('date',add(today(),8),true);$('annual').checked=true;saveDate('')`);
  await check(`db.dates.length===1&&db.dates[0].annual&&dayText(db.dates[0])[1]===8`);
  await check(`dayPhrase(...dayText(db.dates[0])).includes('8')&&!dayPhrase(...dayText(db.dates[0])).includes('{')`);
  await run(`go('timer');timerForm();closeSheet();run(db.timers[0].id)`);
  await check(`snap(db.timers[0]).running&&timerSnapshot(db.timers[0]).used>=0`);
  const over=await run(`(()=>{
    let issues=[];
    for(const page of ['home','plan','timer','days','settings']){
     go(page);
     for(const x of document.querySelectorAll('nav button,header,.calhead,#customQuick,.instantHeader,.periodTitle,.wrap,.sheethead')){
      if(x.clientWidth&&x.scrollWidth>x.clientWidth+2)issues.push([page,x.tagName,x.id||x.className,x.scrollWidth-x.clientWidth])
     }
    }
    return issues
  })()`);
  ok(!over.length,code+' overflow '+JSON.stringify(over));
  await check(`main.querySelector('header p').textContent===ui('星回','Orbit')+' · 4.0.1'`);
  const dialogs=await run(`(()=>{
   const list=[appearance,homeForm,navigationForm,categoryManager,widgetMenu,()=>widgetForm('plan'),()=>widgetForm('days'),arrivalStudio,()=>arrivalStudio('quick'),()=>arrivalStudio('text'),historyForm,storageForm,trashForm,groupMenu,timerOrderSheet];
   return list.map(f=>{f();const good=modalKind&&!!$('inside')&&!!modal.querySelector('h2').textContent&&!/undefined|NaN|\\{0\\}/.test(modal.innerText);closeSheet();return !!good})
  })()`);
  ok(dialogs.every(Boolean),code+' dialogs '+JSON.stringify(dialogs));
  await check(`!failedWrite&&!rescue&&refreshLocal()`);
  await p.locator('#language').click();
  await check(`document.querySelectorAll('.langRow').length===9&&document.querySelector('[data-lang=system]').getAttribute('aria-pressed')==='true'`);
  const other=(i+1)%codes.length;
  await p.locator('[data-lang='+codes[other]+']').click();
  await check(`locale==='${codes[other]}'&&names.settings==='${settings[other]}'&&snap(db.timers[0]).running`);
  await run(`run(db.timers[0].id);checkpoint()`);
  await check(`!snap(db.timers[0]).running&&db.tasks[0].name==='Été · 星回 · 여행 · 休暇'&&!window.missing.length`);
  await p.reload();
  await check(`readyUI&&locale==='${codes[other]}'&&db.tasks[0].note==='Straße · café · España'&&complete(db.tasks[0],today())&&db.dates[0].name==='記念日'&&!snap(db.timers[0]).running`);
  await run(`go('settings');languageSheet();chooseLanguage('system')`);
  await check(`locale==='${code}'&&languageMode==='system'&&refreshLocal()`);
  await check(`validated(JSON.stringify(db)).tasks[0].name===db.tasks[0].name&&cleanDB(db,Date.now()).dates.length===1`);
  const channel=await p.context().newCDPSession(p);
  const move=(type,y)=>channel.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x:78,y,id:1}]});
  for(const page of pages){
   await p.evaluate(id=>{stopPull();go(id);main.scrollTop=0},page);
   await move('Start',57);await move('Move',91);await move('Move',176);
   await check(`$('pullNotice').dataset.state==='ready'&&!$('pullVerse').hidden&&$('pullSource').innerText&&$('pullTranslation').hidden===(!english||locale==='zh-Hant')&&(!english||locale==='zh-Hant'||($('pullTranslation').lang===locale&&$('pullTranslation').innerText&&$('pullTranslation').scrollWidth<=$('pullTranslation').clientWidth+1))`);
   await move('End');
   await check(`$('pullNotice').dataset.state==='done'&&pg==='${page}'&&locale==='${code}'&&!rescue&&!failedWrite`);
  }
  await run(`stopPull();localStorage.setItem(key,'{bad json')`);
  await p.reload();
  await check(`rescue&&locale==='${code}'&&$('rescue').innerText.length>15&&!!$('rescue').querySelector('#language')`);
  await p.close();
  const demo=await b.newPage({locale:regions[i],viewport:{width:390,height:844},reducedMotion:'reduce'});
  demo.on('pageerror',e=>errors.push(code+' preview '+e.message));
  await demo.goto(desktop);
  ok(await demo.evaluate(code=>locale===code&&readyUI&&!rescue&&range(8).every(i=>itemsOn(db.tasks,add(today(),i)).length>0)&&!!document.getElementById('deskNote').textContent,code),code+' samples');
  ok(await demo.evaluate(()=>{const n=db.tasks.length;go('settings');for(const code of ['en','fr','de','es','ja','ko','zh-Hant','zh','system']){chooseLanguage(code);addWeekExamples();if(db.tasks.length!==n||rescue||failedWrite)return false}return true}),code+' no duplicated sample events');
  await demo.close();
  console.log(code,'passed');
 }
 const otherPage=await b.newPage({locale:'it-IT'});
 await otherPage.goto(app);ok(await otherPage.evaluate(()=>locale==='en'&&languageMode==='system'),'unsupported language');
 await otherPage.close();
 assert.deepEqual(errors,[]);
 console.log(count,'eight-language checks passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
