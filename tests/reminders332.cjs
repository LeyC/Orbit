const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const source=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const wav=fs.readFileSync(path.join(__dirname,'../app/src/main/res/raw/dawn.wav'));
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME});
 try{
  let n=0,p;const errors=[];
  const fresh=async(locale='zh-CN',width=380,reduce=true)=>{
   p=await browser.newPage({locale,viewport:{width,height:790},hasTouch:true,isMobile:width<650,reducedMotion:reduce?'reduce':'no-preference'});
   p.setDefaultTimeout(7600);p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  };
  const js=s=>p.evaluate(s),tap=s=>p.locator(s).first().tap();
  async function check(s){assert.ok(await js(s),s);n++}
  const choose=id=>tap('[data-for="'+id+'"]'),row=i=>tap('#choices [data-option="'+i+'"]');
  const wrapped=()=>check(`[...document.querySelectorAll('#modal select,#modal input[type=time]')].every(o=>o.parentElement.classList.contains('choiceShell')&&o.nextElementSibling.dataset.for===o.id&&getComputedStyle(o).pointerEvents==='none')`);
  await fresh();await p.goto(source);
  await js(`go('timer');timerForm(db.timers[0].id);window.original=JSON.stringify(db)`);
  await wrapped();await choose('kind');
  await check(`choosing===$('kind')&&document.querySelectorAll('#choices .choiceRow').length===3`);
  await row(1);await check(`val('kind')==='up'&&$('alertFields').hidden&&JSON.stringify(db)===original`);
  await choose('kind');await row(2);
  await check(`val('kind')==='loop'&&!$('loopFields').hidden&&!$('alertFields').hidden`);
  await choose('kind');await row(0);await choose('endTone');
  await check(`document.querySelectorAll('[data-listen]').length===11&&document.querySelector('[data-length=dew]').textContent.includes('3.93')`);
  await tap('[data-listen=dawn]');await check(`playingSample&&sampleKey==='dawn'&&val('endTone')==='bell'`);
  await tap('[data-listen=orbit]');await check(`sampleKey==='orbit'&&sampleNode.buffer.duration>4`);
  await row(6);await check(`!choosing&&!playingSample&&val('endTone')==='orbit'&&$('toneInfo').textContent.includes('4.09')`);
  await choose('endTone');await p.keyboard.press('Escape');await check(`!choosing&&modalKind==='timer'&&val('endTone')==='orbit'`);
  const file=p.waitForEvent('filechooser');await tap('#importTone');
  await (await file).setFiles({name:'试听 <night> & dawn.wav',mimeType:'audio/wav',buffer:wav});
  await p.waitForFunction(()=>document.getElementById('endTone').value.startsWith('a'));
  await check(`isAudioKey(val('endTone'))&&$('toneInfo').textContent.includes('4.4')&&$('endTone').selectedOptions[0].textContent.includes('<night>')&&!document.querySelector('night')`);
  await js(`window.pick=val('endTone');$('quietMedia').click();$('endFull').click();saveTimer(db.timers[0].id)`);
  await check(`db.timers[0].alert.tone===pick&&!db.timers[0].alert.silentMedia&&refs(db).has(pick)&&cleanDB(copy(db),Date.now()).timers[0].alert.tone===pick`);
  await js(`timerForm(db.timers[0].id)`);await tap('#listenTone');
  await check(`sampleKey===pick&&playingSample&&!$('quietMedia').checked`);
  await tap('#listenTone');await check(`!playingSample`);await js(`testArrival()`);await check(`$('arrivals').classList.contains('arrivalFull')&&!$('arrivals').classList.contains('alarmMotion')&&delayMinutes===5`);
  await tap('#delayLess');await check(`delayMinutes===4`);await js(`adjustDelay(-60)`);await check(`delayMinutes===1&&$('delayLess').disabled`);
  await js(`adjustDelay(100)`);await check(`delayMinutes===60&&$('delayMore').disabled`);await tap('#snoozeArrival');
  await check(`$('arrivals').hidden&&modalKind==='timer'`);
  await js(`closeSheet();go('plan');taskForm('',true,selected);$('times').hidden=false;$('finish').value='06:45'`);
  await wrapped();await choose('start');
  await tap('.wheel:first-child button[aria-label^="7 "]');await tap('.wheel:last-child button[aria-label^="35 "]');await tap('#clockCommit');
  await check(`val('start')==='07:35'&&val('finish')==='08:35'`);
  await choose('category');await row(1);await check(`val('category')!==''`);
  await choose('repeat');await row(1);await check(`val('repeat')!=='none'`);
  await js(`closeSheet();go('days');dayForm()`);await wrapped();await choose('mode');await row(1);await check(`val('mode')==='up'`);
  await js(`closeSheet();go('settings');widgetForm('plan')`);await wrapped();
  await choose('dim');await row(0);await check(`!choosing&&$('dim').selectedIndex===0`);
  await p.close();
  await fresh('en-US',320,false);
  await p.addInitScript(()=>{
   window.sent=[];window.accept=false;
   window.Rixu={load:()=>localStorage.data||'',revision:()=>+(localStorage.rev||0),
    save:(d,r)=>{localStorage.data=d;localStorage.rev=r+1;return true},
    mono:()=>performance.now(),boot:()=>4,theme(){},night:()=>false,focusMode(){},widgetIds:()=>'[]',
    allowed:()=>true,exact:()=>true,fullAllowed:()=>true,overlayAllowed:()=>true,timerChannelHigh:()=>true,
    alarmMuted:()=>true,quietMode:()=>true,usingMedia:x=>x,check(){},report:()=>'',autoInfo:()=>'',photo:()=>'',
    previewTone:(...a)=>sent.push(a),tones:()=>JSON.stringify({system:64500,notice:3300,items:[{key:'amyfile12345',ms:65810,name:'Cloud'}]}),
    timerTest:(...args)=>{sent.push(args);return 1},snooze:(s,m)=>{sent.push([JSON.parse(s),m]);return accept},
    dismissAlert:k=>sent.push(k),authorize(){}};
  });
  await p.goto(source);await js(`go('timer');timerForm(db.timers[0].id);$('endFull').click();refreshTones('amyfile12345')`);
  await check(`$('soundRoute').textContent.includes('media volume')&&!$('arrivalAccess').children.length&&$('toneInfo').textContent.includes('1:05')`);
  await tap('#tryTimerAlert');await check(`sent.at(-1).join(',')==='amyfile12345,true,true,true,true'`);
  await js(`$('quietMedia').click()`);await check(`!!document.querySelector('#arrivalAccess [data-access=volume]')`);
  await choose('endTone');await check(`document.querySelector('[data-length=system]').textContent==='1:04'&&$('choices').scrollWidth<=$('choices').clientWidth+1`);
  await row(5);await js(`window.original=JSON.stringify(db);showArrival({...editedOptions(),tag:'end.a.1',name:'Alarm',detail:'Test'});showArrival({...editedOptions(),tag:'end.b.2',name:'Other',detail:'Test'})`);
  await p.waitForTimeout(400);await check(`getComputedStyle($('arrivals')).opacity==='1'&&$('arrivals').getAnimations({subtree:true}).length>0&&$('arrivals').scrollWidth<=$('arrivals').clientWidth+1`);
  await tap('#delayMore');await tap('#snoozeArrival');
  await check(`!$('arrivals').hidden&&$('delayError').textContent&&sent.at(-1)[0].length===2&&sent.at(-1)[1]===6`);
  await js('window.accept=true');await tap('#snoozeArrival');
  await check(`$('arrivals').hidden&&sent.includes('end.a.1')&&sent.includes('end.b.2')&&JSON.stringify(db)===original`);
  assert.deepEqual(errors,[]);console.log('Passed',n,'choice, audio import, alarm animation, media routing and snooze checks')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
