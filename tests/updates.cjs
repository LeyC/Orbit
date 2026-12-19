const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const apk=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.4.1-preview.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 const errors=[];let count=0,p;
 const fresh=async(url,locale='zh-CN',width=390)=>{
  p=await b.newPage({locale,viewport:{width,height:844},hasTouch:true,isMobile:width<500,reducedMotion:'reduce'});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(5000);
  await p.goto(url)
 };
 const run=s=>p.evaluate(s);
 async function ok(s){assert.ok(await run(s),s);count++}
 const click=s=>p.locator(s).first().click(),fill=(s,v)=>p.locator(s).first().fill(v);
 try{
 await fresh(apk);await ok(`!rescue&&!!db&&db.timers.length===4`);
 await run(`go('timer')`);
 await ok(`!document.querySelector('.tile .row:first-child button')&&document.querySelectorAll('.findBtn').length===1`);
 await p.locator('.tile h3').first().tap();await p.waitForFunction(()=>modalKind==='timer');
 await ok(`val('name')===db.timers[0].name&&!focusId`);
 await run(`goBack()`);await p.locator('.tile .digits').first().dblclick({delay:28});
 await ok(`focusId===db.timers[0].id&&!modalKind&&snap(db.timers[0]).running`);
 await run(`exitFocus();window.one=db.timers[0].id;window.anchor=db.timers[0].started;resumeApp('edit',''+anchor,one)`);
 await ok(`modalKind==='timer'&&!!document.querySelector('.remaining')`);
 await click('.remaining');await fill('#left0','0');await fill('#left1','2');await fill('#left2','30');await click('#yes');
 await ok(`!modalKind&&snap(db.timers[0]).time<=150&&snap(db.timers[0]).time>140&&db.timers[0].seconds===1500&&db.timers[0].started===anchor&&db.timers[0].bonus<0`);
 await run(`run(one);resumeApp('edit',''+anchor,one);changeRemaining(one);$('left1').value='45';decide(true)`);
 await ok(`snap(db.timers[0]).time===2730&&!snap(db.timers[0]).running&&db.timers[0].seconds===1500`);
 await run(`resumeApp('stop','0',one)`);await ok(`!isShown($('question'))&&!!db.timers[0].started`);
 await run(`resumeApp('stop',''+anchor,one);decide(true)`);await ok(`!db.timers[0].started&&db.timers[0].seconds===1500&&snap(db.timers[0]).time===1500`);
 await run(`db.history=[];const time=Date.now();for(let j=0;j<45;j++)db.history.push({name:j===44?'保留':'第一组',id:j===44?'b':'a',kind:'down',start:time-j*2000-1000,end:time-j*2000,ms:1000,focus:1000,done:true,round:1});save();historyForm()`);
 await ok(`$('logRows').children.length===40&&!$('logMore').hidden`);
 const rect=await p.locator('.logFront').first().boundingBox(),chan=await p.context().newCDPSession(p);
 const finger=(type,x)=>chan.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y:rect.y+20,id:1}]});
 await finger('Start',rect.x+248);for(const x of [217,198,158,115,75])await finger('Move',rect.x+x);await finger('End');
 await p.waitForFunction(()=>document.querySelector('.logFront').style.transform.includes('-82px'));
 await click('.logDelete');await click('#no');await ok(`db.history.length===45`);
 await click('.logDelete');await click('#yes');await ok(`db.history.length===44&&db.history.filter(x=>x.id==='b').length===1`);
 await p.selectOption('#logId','a');await click('#selectLog');await click('.logFront');
 await ok(`$('deleteLogs').innerText.includes('1')`);await click('#allLogs');await ok(`$('deleteLogs').innerText.includes('43')`);
 await click('#deleteLogs');await click('#yes');await ok(`db.history.length===1&&db.history[0].name==='保留'&&db.timers.length===4`);
 await p.reload();await ok(`!rescue&&db.history.length===1`);
 await run(`const testDay=add(today(),5);db.tasks.push({id:'reading',name:'借书',note:'到图书馆',date:testDay,group:'work',start:'',finish:'',lead:-1,skip:[],done:[testDay],color:1,repeat:'none'});db.dates.push({id:'event',name:'星际旅行',date:add(today(),35),mode:'down',color:0,repeat:'none'});save();go('plan');groupFilter='life'`);
 await click('.findBtn');await fill('#findText','图书馆');await ok(`$('matches').children.length===1`);
 await click('.hit');await ok(`selected===add(today(),5)&&showDone&&!groupFilter&&main.querySelector('.located').dataset.id==='reading'`);
 await ok(`findOccurrence({date:'2024-01-31',repeat:'monthly',skip:['2024-02-29']},'2024-02-01')==='2024-03-31'`);
 await ok(`findOccurrence({date:'2024-02-29',repeat:'yearly'},'2025-01-01')==='2025-02-28'`);
 await ok(`findOccurrence({date:'2024-08-01',repeat:'interval',every:21,until:'2024-11-03'},'2025-01-01')==='2024-10-24'`);
 for(let [k,q] of [['days','星际'],['timer','循环']]){
  await run(`go('${k}')`);await click('.findBtn');await fill('#findText','xxxxxxx');await ok(`!$('matches').children.length`);
  await fill('#findText',q);await click('.hit');await ok(`main.querySelector('.located').innerText.includes('${q}')`)
 }
 await run(`go('settings');widgetForm('plan')`);
 for(let k of ['plan','days']){
  await run(`widgetForm('${k}')`);
  await ok(`document.querySelectorAll('.designs button').length===8`);
  for(let i=0;i<8;i++){
   await click('.presets button:nth-child('+(i+1)+')');
   await ok(`document.querySelector('#sample .skin-'+templates[${i}][1].skin)&&pref().widgets[wKind].skin===draft.skin&&cleanDB(copy(db),Date.now()).prefs.widgets[wKind].skin===draft.skin&&!failedWrite`);
   await ok(`dimensions.every((d,j)=>widgetHTML(wKind,draft,j).includes('widgetCell'))`)
  }
 }
 await click('#tab-type');await click('#pick_fg');await ok(`document.querySelectorAll('#swatchGrid button').length===64`);
 await click('#showSpectrum');await click('#shade');await fill('#hexCode','badval');await ok(`$('yes').disabled`);
 await fill('#hexCode','#abcdef');await ok(`val('channelB')==='239'`);
 await fill('#channelB','240');await click('#yes');await ok(`draft.fg==='#abcdf0'&&pref().recentColors[0]==='#abcdf0'`);
 await click('#pick_fg');await click('[data-tone="#ffffff"]');await click('#no');await ok(`draft.fg==='#abcdf0'`);
 await run(`customForm()`);await click('#pick_primary');await click('[data-tone="#244ab2"]');await click('#yes');await click('.sheetfoot .primary');
 await p.reload();await ok(`!rescue&&pref().theme===8&&pref().primary==='#244ab2'&&pref().widgets.days.fg==='#abcdf0'`);
 await p.close();await fresh(preview,'en-US',1280);
 await run(`go('timer');run(db.timers[0].id)`);
 await ok(`english&&document.querySelectorAll('#demoAlerts .alertBtn').length===3`);
 await click('#demoAlerts [aria-label="Pause"]');await ok(`!snap(db.timers[0]).running`);
 await click('#demoAlerts [aria-label="Edit"]');await ok(`modalKind==='timer'`);
 await run(`goBack()`);await click('#demoAlerts [aria-label="Stop"]');await ok(`isShown($('question'))`);
 await run('decide(true)');await ok(`$('demoAlerts').hidden`);
 assert.deepEqual(errors,[]);console.log(count,'new 3.4.1 checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
