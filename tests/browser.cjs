
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('path'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.5.1-preview.html')).href;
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
 const inputDate=async(selector,s)=>{await click(selector);await click('.pickMode');await fill('#pickerText',s);await click('.pickOK')};
 const e=s=>page.evaluate(s),click=s=>page.locator(s).first().click(),tap=s=>page.locator(s).first().tap(),fill=(s,v)=>page.fill(s,v),choose=(s,v)=>page.selectOption(s,v);
 async function check(s){assert.ok(await e(s),s);n++}
 await page.goto(url);await check(`pg==='home'&&db.version===3&&db.timers.length===4&&db.tasks.length===0`);
 await tap('nav button:nth-child(2)');await click('[aria-label="添加安排"]');await fill('#name','阅读 <img>');await click('#timed + i');
 await fill('#start','09:45');await fill('#finish','10:45');await choose('#repeat','daily');await choose('#lead','other');await fill('#customMinutes','11');await click('.sheetfoot .primary');
 await check(`db.tasks[0].lead===11&&db.tasks[0].repeat==='daily'&&document.querySelectorAll('.entry').length===1&&document.querySelector('.entryName').innerText.includes('<img>')`);
 await click('.entry .check');await check(`!document.querySelector('.entry')&&complete(db.tasks[0],today())`);
 await click('.finished');await check(`document.querySelector('.entry.done')`);
 await e(`select(add(today(),1))`);await check(`!complete(db.tasks[0],selected)`);
 await click('.entryName');await fill('#name','改单日');await click('.sheetfoot .primary');await check(`db.tasks.length===2&&onDay(selected).length===1&&onDay(selected)[0].name==='改单日'`);
 await click('.entryName');await click('.danger');await click('#removeAll');await check(`db.trash.length===1&&onDay(selected).length===0`);
 await e(`trashForm()`);await click('.log .mini');await check(`db.trash.length===0&&onDay(selected).length===1`);
 await e('closeSheet()');await click('.segments button:nth-child(2)');await check(`document.querySelectorAll('.weekGroup').length===7`);
 await click('.segments button:nth-child(3)');await check(`document.querySelectorAll('.cell').length>=28&&view==='month'`);
 await check(`!main.querySelector('[onclick*="openAxis"]')&&main.querySelector('.dayMeta .rollButton')`);
 await click('.segments button:first-child');await click('[onclick="openAxis(true)"]');await check(`!!$('timeline')&&view==='day'`);
 await click('.axisTitle button:last-child');await check(`!byTime`);
 await e(`go('timer')`);await click('[aria-label="每行一个"]');await check('pref().columns===1');await click('[aria-label="每行两个"]');await check('pref().columns===2');
 await click('header .solid');await fill('#name','短循环');await choose('#kind','loop');
 for(let [k,v] of Object.entries({n1:'0',n2:'1',rounds:'2',restM:'0',restS:'1'}))await fill('#'+k,v);
 await click('.sheetfoot .primary');await check(`db.timers[4].rest===1 &&db.timers[4].rounds===2`);
 await page.locator('.tile:nth-child(5) .digits').dblclick({delay:32});
 await check(`focusId===db.timers[4].id&&snap(db.timers[4]).running`);
 await page.waitForTimeout(1150);await check(`snap(db.timers[4]).rest`);
 await click('#focus [aria-label="退出全屏"]');await check(`!focusId&&db.timers[4].since>0`);
 await page.waitForFunction(()=>db.history.length>0,null,{timeout:5000});await check(`db.history.length===1&&db.history[0].ms===3000&&db.history[0].focus===2000&&db.history[0].done`);
 await click('.tile:nth-child(4) .play');await page.waitForTimeout(700);await click('.tile:nth-child(4) .play');await check(`db.timers[3].elapsed>500&&!db.timers[3].since`);
 await page.reload();await e(`go('timer')`);await click('.tile:nth-child(4) .play');await click('.tile:nth-child(4) [aria-label="停止并记录"]');await click('#yes');
 await check(`db.history.length===2&&db.history[0].kind==='up'`);
 await click('[aria-label="计时历史"]');await check(`document.querySelectorAll('.log').length===2`);
 await inputDate('#logDate',await e('today()'));await choose('#logId',await e('db.timers[4].id'));await check("document.querySelectorAll('.log').length===1&&document.querySelector('.historyBrief').textContent.includes('3 秒')");
 await e('closeSheet()');
 await e(`go('days')`);await click('header .solid');await fill('#name','生日');await inputDate('#date','2024-02-29');
 await click('#annual + i');await click('#alertOn + i');await click('.sheetfoot .primary');await check(`db.dates[0].annual&&db.dates[0].repeat==='yearly'&&targetOf(db.dates[0],'2026-02-23')==='2026-02-28'`);
 await click('header .solid');await fill('#name','习惯');await choose('#mode','up');await inputDate('#date','2024-04-05');await click('#inclusive + i');await click('.sheetfoot .primary');
 await check(`dayText(db.dates[1],'2024-04-05')[1]===1&&spanText(db.dates[1],'2024-05-04')==='0 年 1 个月 0 天'`);
 await e(`go('settings');appearance()`);await click('.themes button:nth-child(4)');await check(`dark`);await click('.themes button:first-child');
 await e('navigationForm()');await click('#pageList .line [aria-label="下移"]');await check(`active()[0]==='plan'`);
 await click('#pageList .line [aria-label="美化日历"]');await click('#pickPage button:nth-child(3)');await click('.iconSet button:nth-child(3)');await click('.sheetfoot .primary');await check(`pref().pages.plan.theme===1&&pref().nav.plan==='leaf'`);
 await e(`homeForm()`);await click('#blocks .line [aria-label="下移"]');await click('#sec0 + i');await check(`pref().off.includes('focus')&&pref().modules[0]==='focus'`);
 await e(`widgetForm('plan')`);await choose('#instance','w101');await click('.presets button:nth-child(4)');await choose('#layout','grid');
 await click('.sampleHead .segments button:nth-child(2)');await choose('#fill','gradient');
 const fc=page.waitForEvent('filechooser');await click('.chooseImage button');
 await (await fc).setFiles({name:'x.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')});
 await page.waitForFunction(()=>!!draft.pic);
 await click('.sampleHead .segments button:nth-child(3)');await choose('#font','monospace');
 await click('.sampleHead .segments button:nth-child(4)');await click('#hideDone + i');
 await check(`pref().instances.w101.hideDone&&pref().instances.w101.pic&&pref().instances.w101.layout==='grid'&&pref().instances.w101.font==='monospace'&&pref().instances.w101.fill==='gradient'`);
 await choose('#instance','w102');await check(`!draft.hideDone&&!draft.pic&&draft.layout==='list'`);
 await e(`closeSheet();storageForm()`);
 const download=page.waitForEvent('download');await page.getByText('导出完整备份',{exact:true}).click();let file=await download;
 const raw=fs.readFileSync(await file.path(),'utf8'),obj=JSON.parse(raw);
 assert.equal(Object.keys(obj.assets).length,1);n++;
 await e(`db.dates=[];db.tasks=[];save();draw()`);
 await page.evaluate(o=>reviewImport(o),obj);
 await check(`modalKind==='restore'&&db.dates.length===0`);
 await click('.sheetfoot .primary');
 await check(`db.dates.length===2&&db.tasks.length===2&&getPicture(pref().instances.w101.pic).startsWith('data:image/jpeg')&&db.history.length===2&&pg==='plan'`);
 await check('previousBackup().at>0');await e('undoImport()');await click('.sheetfoot .primary');await check('db.dates.length===0&&db.tasks.length===0');
 await e('undoImport()');await click('.sheetfoot .primary');await check('db.tasks.length===2&&!!getPicture(pref().instances.w101.pic)');
 let dirty=JSON.parse(raw),parsed=JSON.parse(dirty.data);parsed.tasks[0].id='"><test>';dirty.data=JSON.stringify(parsed);
 await page.evaluate(o=>reviewImport(o),dirty);await check(`!modalKind&&db.tasks[0].id!=='"><test>'`);
 await e(`go('timer');for(let i=db.timers.length;i<20;i++){timerForm();$('name').value='计时'+i;saveTimer('')}timerForm()`);
 await check(`db.timers.length===20&&!modalKind`);
 console.log('Basic UI, sessions, trash, widgets and restore passed',n);
 page=await newPage();
 await page.addInitScript(()=>{
   const legacy={version:1,timers:[{id:'old1',name:'旧计时',seconds:300,end:Date.now()+60000},{id:'old2',name:'暂停',seconds:120,left:51}],
    tasks:[{id:'old3',name:'旧任务',color:1,start:'',finish:'',lead:-1,date:'2020-12-16',repeat:'daily'}],
    dates:[{id:'old4',name:'纪念',date:'2023-01-02',color:1,mode:'up',repeat:'none'}],
    prefs:{theme:2,view:'week',order:['timer','plan','days'],hidden:['days'],pages:{},widgets:{plan:{photo:true},days:{photo:false}}}};
   legacy.timers.forEach(x=>x.color=0);
   window.Rixu={revision:()=>+(localStorage.rev||0),load:()=>localStorage.d||JSON.stringify(legacy),
    save:(raw,r)=>{if(+(localStorage.rev||0)!==r)return false;localStorage.rev=r+1;localStorage.d=raw;return true},
    mono:()=>performance.now(),boot:()=>10,night:()=>false,theme(){},focusMode(){},photo(){return ''},allowed:()=>true,exact:()=>true,report:()=>'',autoInfo:()=>'',widgetIds:()=>'[]',check(){},discard(){}};
 });
 await page.goto(url);
 await check(`pg==='timer'&&active().join()==='timer,plan,home'&&pref().theme===2&&db.version===3&&db.timers.length===2`);
 await check(`snap(db.timers[0]).time<=60&&snap(db.timers[1]).time===51&&pref().widgets.plan.pic==='plan'&&db.dates[0].name==='纪念'`);
 await page.reload();await check(`pref().order.length===4&&db.tasks[0].name==='旧任务'&&view==='week'`);
 await e(`go('plan');setView('day');openAxis(true)`);await check('byTime&&!!document.querySelector(".grip")');
 // Measure the draggable minute grid after the page slide has settled.
 await page.evaluate(()=>Promise.allSettled(document.getAnimations().map(a=>a.finished)));
 const drag=async(selector,y)=>{
  let b=await page.locator(selector).first().boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(180,y,{steps:13});await page.waitForTimeout(80);await page.mouse.up();await page.waitForTimeout(340);
 };
 let y=(await page.locator('.column').boundingBox()).y;
 await drag('.grip',y+72);
 await check(`onDay(today())[0].start==='08:00'`);
 y=(await page.locator('.column').boundingBox()).y;
 await drag('.resize',y+162);
 await check(`onDay(today())[0].finish==='09:15'`);
 console.log('v1 migration + drag passed');
 page=await newPage();await page.goto(preview);
 for(let w of [320,360,390,412,740,1080]){
  await page.setViewportSize({width:w,height:w===740?390:815});
  for(let p of ['plan','days','timer','settings','home']){
   await e(`go('${p}')`);await check(`main.scrollWidth<=main.clientWidth+1 && $('nav').scrollWidth<=$('nav').clientWidth+1`);
  }
 }
 await click('#deskplan .pageTurn');await check("pageTurns.plan===1");await click('#desk .deskGroup button');await check('modalKind==="widget"');await e(`closeSheet()`);
 await click('#wideBtn');await check(`document.body.classList.contains('wideDemo')`);
 assert.deepEqual(logs,[]);console.log('All',n,'checks passed');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
