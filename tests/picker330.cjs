const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const url=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.5.0-preview.html')).href;

async function suite(browser){
 let n=0,p;
 const errors=[];
 const fresh=async(file=url,width=385,height=805,locale='zh-CN')=>{
  p=await browser.newPage({locale,viewport:{width,height},isMobile:width<700,hasTouch:true,reducedMotion:'reduce'});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(5000);await p.goto(file)
 };
 const run=s=>p.evaluate(s),tap=sel=>p.locator(sel).first().tap(),click=sel=>p.locator(sel).first().click();
 const ok=async expr=>{assert.ok(await run(expr),expr);n++};
 const manual=async(sel,value)=>{
  await tap(sel);await tap('.pickMode');await p.fill('#pickerText',value);await tap('.pickOK')
 };
 await fresh();
 const c=await p.context().newCDPSession(p);
 const tx=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'||type==='Cancel'?[]:[{x,y,id:1}]});
 async function swipe(x,y,dx,dy,end='End'){
  await tx('Start',x,y);
  for(let i=1;i<=7;i++)await tx('Move',x+i*dx/7,y+i*dy/7);
  await tx(end)
 }
 for(const [page,line,from] of [['home','星回于天，数将几终。','《礼记·月令》'],['days','如月之恒，如日之升。','《诗经·小雅·天保》']]){
  await run(`go('${page}')`);await swipe(125,65,2,170);
  await ok(`$('pullNotice').dataset.state==='done'&&$('pullVerse').textContent==='${line}'&&$('pullSource').textContent==='${from}'`)
 }
 await p.waitForTimeout(145);
 await run(`go('plan');select('2024-01-31')`);
 await tap('.periodTitle');
 await ok(`isShown($('question'))&&document.querySelectorAll('.pickDay').length===42&&document.querySelector('[data-date="2024-01-31"]').getAttribute('aria-pressed')==='true'`);
 const rect=await p.locator('.pickArea').boundingBox();
 await swipe(rect.x+rect.width-38,rect.y+130,88-rect.width,3);
 await ok(`pg==='plan'&&selected==='2024-01-31'&&!!document.querySelector('[data-date="2024-02-29"]:not(.adjacent)')`);
 await tap('[data-date="2024-02-29"]');
 await ok(`selected==='2024-01-31'&&$('pickSummary').textContent.includes('2月29日')`);
 await tap('.pickCancel');await ok(`!isShown($('question'))&&selected==='2024-01-31'`);
 await tap('.datejump');await tap('.pickPeriod[data-mode=years]');await tap('[data-shift="-1"]');await tap('[data-period="2000"]');await tap('[data-period="2000-02"]');await tap('[data-date="2000-02-29"]');await tap('.pickOK');
 await ok(`selected==='2000-02-29'&&view==='day'&&pg==='plan'`);
 await tap('.periodTitle');await tap('.pickMode');
 for(const v of ['19000229','2024-04-31','2100-02-29','18990101','0000-00-00','2026-01-']){
  await p.fill('#pickerText',v);await ok(`$('yes').disabled&&selected==='2000-02-29'`)
 }
 await p.fill('#pickerText','20280229');await ok(`val('pickerText')==='2028-02-29'&&!$('yes').disabled`);
 await p.keyboard.press('Enter');await ok(`selected==='2028-02-29'&&!modalKind&&$('question').hidden`);
 await run(`taskForm('',false,'2028-02-28');$('name').value='保留草稿';$('note').value='标注';$('repeat').value='weekly';repeatChange()`);
 await tap('#date');await tap('[data-date="2028-02-29"]');await tap('.pickOK');
 await ok(`val('date')==='2028-02-29'&&val('name')==='保留草稿'&&val('note')==='标注'&&document.querySelector('[name=week]:checked').value==='1'`);
 await tap('#until');await ok(`document.querySelector('[data-date="2028-02-27"]').disabled`);
 await tap('.dateShortcuts .mini');await tap('.pickOK');await ok(`val('until')==='2028-03-07'`);
 await tap('#until');await tap('.pickClear');await ok(`val('until')===''&&modalKind==='task'`);
 await run(`$('repeat').value='none';saveTask('','2028-02-29')`);
 await ok(`db.tasks.length===1&&db.tasks[0].date==='2028-02-29'`);
 await run(`copyOrMove(db.tasks[0].id,'2028-02-29','move')`);
 await tap('#moveTo');await ok(`document.querySelector('[data-date="2028-02-29"]').disabled`);
 await tap('[data-date="2028-03-04"]');await tap('.pickOK');await tap('.sheetfoot .primary');
 await ok(`db.tasks[0].date==='2028-03-04'&&selected==='2028-03-04'`);
 await run(`rollForm(selected)`);await tap('#rollTo');await ok(`document.querySelector('[data-date="2028-03-04"]').disabled`);
 await tap('.dateShortcuts .mini:nth-child(2)');await tap('.pickOK');await tap('.sheetfoot .primary');
 await ok(`db.tasks[0].date==='2028-03-07'`);
 await run(`go('days');dayForm();$('name').value='纪念日';$('annual').click();$('alertOn').click()`);
 await manual('#date','20040229');
 await ok(`val('date')==='2004-02-29'&&val('alertDate')==='2004-02-29'&&$('alertDate').innerText.includes('2004-02-29')&&$('countHint').innerText.includes('下次')`);
 await manual('#alertDate','2028-02-29');await tap('#until');
 await ok(`document.querySelector('[data-date="2028-02-28"]').disabled`);
 await run('goBack()');await ok(`modalKind==='date'&&val('alertDate')==='2028-02-29'&&val('name')==='纪念日'`);
 await tap('.sheetfoot .primary');await ok(`db.dates[0].annual&&db.dates[0].date==='2004-02-29'&&db.dates[0].alertDate==='2028-02-29'`);
 await run(`dayForm();$('mode').value='up';modeChange()`);
 await tap('#date');await tap('.pickMode');await p.fill('#pickerText',await run('add(today(),1)'));await ok(`$('yes').disabled`);
 await run(`goBack();closeSheet();go('home')`);
 await ok(`main.querySelector('[data-quick-time]').textContent==='25:00'&&main.querySelectorAll('.quickStop').length===0`);
 const card='.quickClock:first-child ';
 await tap(card+'.quickToggle');
 await ok(`pg==='home'&&snap(db.timers[0]).running&&main.querySelector('.quickAct').textContent==='暂停'`);
 await p.waitForFunction(()=>document.querySelector('[data-quick-time]').textContent!=='25:00');
 await tap(card+'.quickToggle');
 await ok(`!db.timers[0].since&&db.timers[0].started&&main.querySelector('.quickStop')&&main.querySelector('.runningStop')&&main.querySelector('.quickRead small').innerText.includes('25:00')`);
 await tap(card+'.quickStop');await tap('#no');
 await ok(`db.timers[0].started&&!db.history.length&&!modalKind&&pg==='home'`);
 await tap(card+'.quickToggle');await ok(`snap(db.timers[0]).running&&!main.querySelector('.quickStop')`);
 await tap(card+'.quickToggle');await tap('.runningStop');await tap('#yes');
 await ok(`pg==='home'&&!db.timers[0].started&&db.history.length===1&&!main.querySelector('.quickStop')&&main.querySelector('[data-quick-time]').textContent==='25:00'`);
 await tap('#toast button');await ok(`db.timers[0].started&&!db.timers[0].since&&db.history.length===0&&!!main.querySelector('.quickStop')`);
 await tap(card+'.quickStop');await tap('#yes');
 await run(`let earlier=copy(db.history[0]);earlier.start=local('2023-12-29').getTime();earlier.end=earlier.start+1000;db.history.push(earlier);save();historyForm()`);
 await tap('#logDate');await tap('[data-shift="-1"]');
 await ok(`document.querySelector('[data-date="2023-12-28"]').disabled&&!document.querySelector('[data-date="2023-12-29"]').disabled`);
 await tap('[data-date="2023-12-29"]');await tap('.pickOK');await ok(`val('logDate')==='2023-12-29'&&document.querySelectorAll('.logWrap').length===1`);
 await tap('#logDate');await tap('.pickClear');await ok(`val('logDate')===''&&document.querySelectorAll('.logWrap').length===2`);
 await run(`closeSheet();db.timers[0].seconds=3671;pref().off=['running'];draw(true)`);
 await ok(`main.querySelector('[data-quick-time]').textContent==='01:01:11'&&main.querySelector('.quickClock:nth-child(3) .quickRead small').innerText.includes('轮')`);
 await run(`main.querySelector('.shortcuts').scrollLeft=999;window.pos=main.querySelector('.shortcuts').scrollLeft`);
 await tap('.quickClock:last-child .quickToggle');await tap('.quickClock:last-child .quickToggle');
 await ok(`window.pos>0&&Math.abs(main.querySelector('.shortcuts').scrollLeft-window.pos)<=1&&!!main.querySelector('.quickClock:last-child .quickStop')&&!main.querySelector('.runningBox')`);
 await tap('.quickClock:last-child .quickStop');await tap('#yes');
 await ok(`pg==='home'&&!db.timers[3].started`);
 await run(`pref().sizes.quick=3;pref().quickOff=[db.timers[1].id];draw(true)`);
 await ok(`document.querySelectorAll('.quickClock').length===3&&document.querySelector('.shortcuts').scrollWidth<=document.querySelector('.shortcuts').clientWidth+1`);
 await p.close();
 await fresh(url,320,590,'en-US');
 await run(`pref().theme=3;pref().sizes={quick:1,running:1};pref().modules=['running','quick','progress'];Object.assign(db.timers[0],{started:Date.now()-3000,seconds:359999,elapsed:3000});draw(true);document.documentElement.style.setProperty('--scale','1.2')`);
 await ok(`english&&main.scrollWidth===main.clientWidth&&main.querySelector('.quickStop').innerText==='Stop'&&main.querySelector('.quickStop').getBoundingClientRect().width>52`);
 await ok(`[...main.querySelectorAll('.quickClock.paused .quickAct,.quickClock.paused .quickStop')].every(b=>b.scrollWidth<=b.clientWidth&&b.getBoundingClientRect().width>=60)`);
 await run(`go('days');dayForm();$('alertOn').click();document.documentElement.style.setProperty('--scale','1.2')`);
 await tap('#alertDate');await ok(`document.querySelector('.dateDialog').scrollWidth<=document.querySelector('.dateDialog').clientWidth&&document.querySelector('.pickBody').scrollWidth<=document.querySelector('.pickBody').clientWidth&&$('pickerTitle').innerText==='First reminder date'`);
 await p.setViewportSize({width:680,height:330});await tap('.pickMode');await p.fill('#pickerText','20251224');await tap('.pickOK');
 await ok(`$('question').hidden&&val('alertDate')==='2025-12-24'`);
 await p.close();
 await fresh(preview,1260,845);
 await run(`go('home');main.scrollTop=10000`);
 const box=await p.locator('.shortcuts').boundingBox();
 await p.mouse.move(box.x+box.width-35,box.y+30);await p.mouse.down();await p.mouse.move(box.x+15,box.y+30,{steps:9});await p.mouse.up();await p.waitForTimeout(160);
 await ok(`pg==='home'&&main.querySelector('.shortcuts').scrollLeft>0&&!db.timers.some(x=>x.started)`);
 await run(`go('plan');select('2028-01-01')`);await click('.periodTitle');
 await ok(`document.querySelector('.pickArea')&&document.querySelector('.dateDialog').getBoundingClientRect().width<=shell.clientWidth`);
 await click('[data-shift="1"]');await click('[data-date="2028-02-29"]');await click('#yes');await ok(`selected==='2028-02-29'`);
 assert.deepEqual(errors,[]);console.log(n,'checks passed: quotations, touch dates, reminders, history filters, shortcut timers and desktop preview')
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{await suite(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
