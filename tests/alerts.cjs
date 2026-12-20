const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const apk=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-4.0.1-preview.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{
 const errors=[];
 let n=0,p;
 const fresh=async(locale='zh-CN',width=375)=>{
  p=await browser.newPage({locale,viewport:{width,height:780},hasTouch:true,isMobile:width<700,reducedMotion:'reduce'});
  p.setDefaultTimeout(5200);p.on('pageerror',e=>errors.push(e.message));
 };
 const run=s=>p.evaluate(s);
 async function ok(s){assert.ok(await run(s),s);n++}
 const click=s=>p.locator(s).first().click();
 await fresh();await p.goto(apk);
 await run(`go('timer');timerForm(db.timers[0].id)`);
 await ok(`$('endVibrate').checked&&$('endRing').checked&&!$('endFull').checked&&val('endTone')==='bell'`);
 await ok(`$('endTone').options.length>=11&&!$('ringOptions').hidden`);
 await click('#listenTone');await ok(`playingSample&&sampleNode&&sampleNode.buffer.duration>3`);await click('#listenTone');
 await ok(`!playingSample&&sampleNode===null`);
 await p.selectOption('#endTone','harp');await click('#listenTone');await ok(`playingSample`);
 await click('label:has(#endRing)');await ok(`!playingSample&&$('ringOptions').hidden`);
 await click('label:has(#endRing)');await click('label:has(#endFull)');await click('label:has(#endVibrate)');
 await run(`$('name').value='阅读 <1>';window.before=JSON.stringify(db)`);
 await click('.previewAlert');
 await ok(`$('arrivals').classList.contains('arrivalFull')&&document.querySelector('.arrivalCopy strong').textContent==='阅读 <1>'`);
 await click('#dismissArrival');
 await ok(`$('arrivals').hidden&&modalKind==='timer'&&window.before===JSON.stringify(db)&&val('endTone')==='harp'`);
 await run(`$('n1').value=0;$('n2').value=2;saveTimer(db.timers[0].id);timerForm(db.timers[1].id)`);
 await ok(`val('endTone')==='bell'&&!$('endFull').checked&&$('endVibrate').checked`);
 await run(`$('endRing').click();$('n1').value='0';$('n2').value='2';saveTimer(db.timers[1].id)`);
 await p.reload();
 await ok(`db.timers[0].alert.full&&!db.timers[0].alert.vibrate&&db.timers[0].alert.tone==='harp'&&!db.timers[1].alert.ring`);
 await ok(`cleanDB(copy(db),Date.now()).timers[0].alert.full&&cleanDB(copy(db),Date.now()).timers[0].alert.tone==='harp'`);
 await ok(`(()=>{const x=copy(db);x.timers[0].alert.tone='file:///x';try{cleanDB(x,Date.now());return false}catch(e){return true}})()`);
 await run(`go('timer');timerForm(db.timers[3].id)`);
 await ok(`$('alertFields').hidden`);await p.selectOption('#kind','loop');
 await ok(`!$('alertFields').hidden&&$('arrivalHint').textContent.includes('全部循环')`);
 await run(`closeSheet();run(db.timers[0].id);window.sessionStart=db.timers[0].started;timerForm(db.timers[0].id);$('endTone').value='pulse';saveTimer(db.timers[0].id);run(db.timers[1].id)`);
 await ok(`modalKind===''&&db.timers[0].started===window.sessionStart&&db.timers[0].alert.tone==='pulse'&&db.history.length===0`);
 await p.waitForFunction(()=>document.querySelectorAll('.arrivalCopy strong').length===2);
 await ok(`db.history.length===2&&db.timers[0].finished&&db.timers[1].finished&&pendingArrivals.size===2&&arrivalSounds.size===1`);
 await ok(`$('arrivals').classList.contains('arrivalFull')&&$('dismissArrival').innerText.includes('全部')`);
 await click('#dismissArrival');await run(`tick();tick()`);
 await ok(`db.history.length===2&&!pendingArrivals.size&&!arrivalSounds.size&&$('arrivals').hidden`);
 await run(`run(db.timers[1].id);run(db.timers[1].id);window.frozen=db.timers[1].elapsed;timerForm(db.timers[1].id);$('endVibrate').click();saveTimer(db.timers[1].id)`);
 await ok(`!db.timers[1].since&&db.timers[1].started&&db.timers[1].elapsed===window.frozen&&!db.timers[1].alert.vibrate&&!db.timers[1].alert.ring`);
 await run(`run(db.timers[1].id);go('plan')`);await p.waitForSelector('#dismissArrival');
 await ok(`$('arrivals').classList.contains('arrivalBanner')&&!arrivalSounds.size&&pg==='plan'&&db.history.length===3`);
 await run('goBack()');await ok(`pg==='plan'&&$('arrivals').hidden`);
 await run(`timerForm();$('name').value='测试';$('endFull').click();$('endTone').value='notice';saveTimer('')`);
 await ok(`db.timers.length===5&&db.timers[4].alert.full&&db.timers[4].alert.tone==='notice'`);
 await p.close();

 // Mock native permissions without requiring an Android account or a device.
 await fresh('en-US',320);
 await p.addInitScript(()=>{
  window.events=[];window.enabled=false;
  window.Rixu={load:()=>localStorage.data||'',revision:()=>+(localStorage.rev||0),
   save:(s,r)=>{localStorage.data=s;localStorage.rev=r+1;return true},
   mono:()=>performance.now(),boot:()=>10,theme(){},night:()=>false,focusMode(){},widgetIds:()=>'[]',
   allowed:()=>enabled,exact:()=>enabled,fullAllowed:()=>enabled,overlayAllowed:()=>enabled,timerChannelHigh:()=>window.high!==false,alarmMuted:()=>!enabled,hasMotor:()=>true,
   timerTest:(...args)=>{events.push('test:'+args.join(','));return enabled?1:0},check(){},report:()=>'',autoInfo:()=>'',photo:()=>'',
   previewTone:t=>events.push('tone:'+t),dismissAlert:t=>events.push('dismiss:'+t),authorize:k=>events.push(k)}
 });
 await p.goto(apk);
 await run(`go('timer');timerForm(db.timers[2].id);$('name').value='Draft';$('endFull').click();$('endTone').value='system';syncAlertForm()`);
 await ok(`document.querySelectorAll('#arrivalAccess button').length===5&&$('inside').scrollWidth<=$('inside').clientWidth+1`);
 for(const kind of ['notify','exact','full','overlay','volume']){
  await click(`#arrivalAccess [data-access="${kind}"]`);await ok(`window.events.includes('${kind}')`)
 }
 await ok(`$('arrivalHint').textContent.includes('Display over other apps')`);
 await run(`window.original=JSON.stringify(db);$('endVibrate').click()`);
 await click('#tryTimerAlert');
 await ok(`events.includes('test:system,true,false,true,true')&&JSON.stringify(db)===original`);
 await run(`$('endFull').click();$('endRing').click();$('endVibrate').click()`);
 await ok(`!document.querySelector('#arrivalAccess [data-access=overlay]')&&!document.querySelector('#arrivalAccess [data-access=volume]')`);
 await click('#tryTimerAlert');await ok(`events.includes('test:system,false,true,false,true')`);
 await run(`$('endFull').click();$('endRing').click();window.enabled=true;window.high=false;resumeApp()`);
 await ok(`!!document.querySelector('#arrivalAccess [data-access=timerChannel]')`);
 await click('#arrivalAccess [data-access=timerChannel]');await ok(`events.includes('timerChannel')`);
 await run('window.high=true;resumeApp()');
 await ok(`!$('arrivalAccess').children.length&&val('name')==='Draft'&&$('endFull').checked&&val('endTone')==='system'`);
 await click('#listenTone');await ok(`events.includes('tone:system')`);
 await run(`showArrival({name:'Alarm',detail:'Time is up',tag:'end.abc.107',full:true})`);
 await ok(`!playingSample&&events.includes('tone:')&&$('dismissArrival').textContent==='Dismiss'`);
 await click('#dismissArrival');await ok(`events.includes('dismiss:end.abc.107')&&modalKind==='timer'&&val('name')==='Draft'`);
 await run(`showArrival({name:'A',detail:'Done',tag:'end.abc.108',full:false});clearArrival('end.abc.107')`);
 await ok(`pendingArrivals.size===1`);await run(`clearArrival('end.abc.108')`);await ok(`$('arrivals').hidden`);
 await run(`closeSheet();window.enabled=false;go('settings')`);
 await ok(`!!document.querySelector('#permissions [data-access=overlay]')&&!!document.querySelector('#permissions [data-access=full]')&&!!document.querySelector('#permissions [data-access=volume]')`);
 await click('#permissions [data-access=overlay]');await ok(`events.at(-1)==='overlay'`);
 await run(`window.enabled=true;resumeApp()`);
 await ok(`document.querySelector('#permissions [data-access=overlay]').textContent.includes('Allowed')&&!document.querySelector('#permissions [data-access=volume]')`);
 await p.close();
 await fresh('zh-CN',1280);await p.goto(preview);
 await run(`go('timer');timerForm(db.timers[0].id);$('endFull').click();testArrival()`);
 await ok(`Math.abs($('arrivals').getBoundingClientRect().width-shell.getBoundingClientRect().width)<1&&$('dismissArrival').offsetHeight>=48`);
 await click('#dismissArrival');
 await run(`window.original=JSON.stringify(db);$('endRing').click()`);
 await click('#tryTimerAlert');
 await p.waitForSelector('.arrivalFull #dismissArrival',{timeout:8000});
 await ok(`JSON.stringify(db)===original&&$('arrivals').innerText.includes('计时测试')`);
 await click('#dismissArrival');await ok(`$('arrivals').hidden&&modalKind==='timer'`);
 assert.deepEqual(errors,[]);
 console.log(n,'timer alert, sound preview, simultaneous completion, permission and restore checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
