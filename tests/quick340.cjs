const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 let n=0;
 try{
 const errors=[],p=await b.newPage({locale:'zh-CN',viewport:{width:370,height:785},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const exec=s=>p.evaluate(s),check=async s=>{assert.ok(await exec(s),s);n++},tap=s=>p.locator(s).first().tap();
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.setDefaultTimeout(5000);
 await p.goto(pathToFileURL(process.env.TEST_INDEX).href);
 await exec(`go('timer');window.saved=JSON.stringify(db.timers)`);
 await check(`document.querySelectorAll('.instantOptions button').length===6&&db.instant.length===0`);
 await tap('[data-duration="300"]');await tap('[data-duration="300"]');
 await check(`db.instant.length===2&&db.instant.every(x=>snap(x).running&&x.alert.full)&&new Set(db.instant.map(x=>x.name)).size===2`);
 await tap('.instantRow .play');await check(`!db.instant[0].since&&db.instant[1].since>0`);
 await tap('.instantClock');await p.fill('#left1','03');await tap('#yes');
 await check(`snap(db.instant[0]).time>=180&&db.instant[0].seconds===300&&!db.instant[0].since`);
 await tap('#quickMulti');await tap('[data-duration="600"]');await tap('[data-duration="3600"]');
 await tap('#customQuick');await p.fill('#instant1','0');await p.fill('#instant2','0');await tap('#yes');
 await check(`isShown($('question'))&&db.instant.length===2`);
 await p.fill('#instant1','40');await tap('#yes');await tap('.startPicked');
 await check(`db.instant.length===5&&db.instant.slice(2).map(x=>x.seconds).join(',')==='600,3600,2400'&&new Set(db.instant.slice(2).map(x=>x.started)).size===1`);
 await check(`saved===JSON.stringify(db.timers)&&db.history.length===0&&cleanDB(db,Date.now()).instant.every(x=>!x.since&&x.started)`);
 await p.reload();await exec(`go('timer')`);await check(`db.instant.length===5&&!db.instant[0].since&&db.instant[1].since&&!failedWrite&&!rescue`);
 await tap('.instantRow .play');await check(`db.instant[0].since>0`);
 await exec(`for(const x of db.instant.slice(0,2)){x.since=Date.now()-1;x.elapsed=timerLimit(x);x.boot=-1}tick()`);
 await check(`pendingArrivals.size===2&&!!$('pinInstant')&&db.instant.length===3&&db.history.length===2`);
 await tap('#pinInstant');await check(`isShown($('question'))&&$('keep0').checked&&!$('keep1').checked`);
 await p.fill('#pinName0','泡茶');await tap('#yes');
 await check(`db.timers.length===5&&db.timers[4].name==='泡茶'&&db.timers[4].seconds===300&&!db.timers[4].started&&db.history.filter(x=>x.quick).length===1`);
 await exec(`historyForm()`);await tap('.historyPin');await p.fill('#pinName0','午休');await tap('#yes');
 await check(`db.timers.length===6&&db.timers[5].name==='午休'&&db.history.length===2&&!db.history.some(x=>x.quick)`);
 await exec(`closeSheet();go('settings');arrivalStudio()`);
 await check(`document.querySelectorAll('.finishThemes button').length===6&&modalKind==='arrivalStyle'`);
 for(let i=0;i<6;i++){
  await exec(`applyFinishPreset(${i});fullSample()`);
  await check(`$('arrivals').dataset.layout===finishStyles[${i}][2]&&$('arrivals').style.getPropertyValue('--finishAccent')===finishStyles[${i}][10]&&!$('pinInstant')&&$('arrivals').scrollWidth<=$('arrivals').clientWidth+1`);
  await tap('#dismissArrival')
 }
 await exec(`applyFinishPreset(3)`);await tap('#saveFinishLook');await p.fill('#finishName','晚间');await tap('#yes');
 await check(`pref().arrivalLooks.length===1&&pref().arrivalLooks[0].look.layout==='poster'`);
 await exec(`applyFinishPreset(0)`);await tap('.savedFinish');await check(`arrivalDraft.preset===3&&pref().arrivalLooks[0].name==='晚间'`);
 await tap('[data-tab=paint]');
 const example=await p.screenshot();
 const photoFile=p.waitForEvent('filechooser');await tap('#finishControls .line');
 await (await photoFile).setFiles({name:'sample.png',mimeType:'image/png',buffer:example});
 await p.waitForFunction(()=>arrivalDraft.pic);
 await check(`getPicture(arrivalDraft.pic).startsWith('data:image/jpeg')&&$('finishDemo').style.getPropertyValue('--finishPaint').includes('data:image/jpeg')`);
 await tap('[data-tab=style]');await tap('#saveFinishLook');await p.fill('#finishName','照片');await tap('#yes');
 await check(`cleanDB(db,Date.now()).prefs.arrivalLooks[1].look.pic===arrivalDraft.pic&&refs(db).has(arrivalDraft.pic)`);
 await exec(`forgetFinish(1)`);await tap('#yes');await check(`pref().arrivalLooks.length===1`);
 await exec(`applyFinishPreset(1)`);await tap('[data-tab="paint"]');await tap('#pick_fin_fg');await tap('[data-tone="#244ab2"]');await tap('#yes');
 await check(`arrivalDraft.fg.toLowerCase()==='#244ab2'&&$('finishDemo').style.getPropertyValue('--finishText')==='#244ab2'`);
 await tap('[data-tab="text"]');await p.fill('#fin_message','抬头看看窗外 <test>');await p.fill('#fin_dismiss','已完成');
 await tap('[data-tab="action"]');await exec(`$('fin_delay').value=12;$('fin_delay').dispatchEvent(new Event('input'))`);await tap('.finishSteps button:nth-child(2)');
 await tap('[data-tab="quick"]');await tap('#endVibrate + i');await tap('[data-for="endTone"]');await tap('[data-option="1"]');
 await check(`editedOptions().tone==='harp'&&!editedOptions().vibrate&&editedOptions().full`);
 await tap('#applyArrival');await check(`pref().arrival.delay===12&&pref().quickAlert.tone==='harp'&&!failedWrite`);
 await p.reload();await exec(`go('timer');arrivalStudio();applyFinishPreset(3);closeSheet()`);
 await check(`pref().arrival.preset===1&&pref().arrival.message.includes('<test>')&&pref().arrival.step===5`);
 await tap('#customQuick');await p.fill('#instant1','0');await p.fill('#instant2','1');await tap('#yes');
 await p.waitForSelector('#pinInstant');
 await check(`$('dismissArrival').textContent==='已完成'&&$('arrivals').innerText.includes('<test>')&&!document.querySelector('#arrivals test')&&delayMinutes===12&&$('arrivals').dataset.layout==='poster'`);
 await tap('#delayMore');await check(`delayMinutes===17`);await tap('#dismissArrival');
 await check(`db.timers.length===6&&db.history.length===3&&db.instant.length===3&&db.history[0].quick.alert.tone==='harp'`);
 await exec(`resumeApp('pin',String(db.history[0].start),db.history[0].id)`);await tap('#no');
 await check(`db.timers.length===6&&db.history[0].quick`);
 await exec(`go('timer');for(let i=db.timers.length;i<20;i++)db.timers.push({...db.timers[1],id:makeId()});launchInstant([7200])`);
 await check(`db.timers.length===20&&db.instant.length===4&&db.instant.at(-1).seconds===7200&&!failedWrite`);
 await exec(`pinPrompt([db.history[0]])`);await check(`!isShown($('question'))&&db.timers.length===20`);
 await exec(`window.old=JSON.stringify(db.instant[0]);finish(db.instant[0].id,true);`);await check(`db.instant.length===3&&db.timers.length===20`);
 await exec(`stopUndo()`);await check(`db.instant.some(t=>t.id===JSON.parse(old).id)&&db.timers.length===20&&!failedWrite`);
 await check(`(()=>{const raw=copy(db);raw.prefs.arrival.bg='bad';try{cleanDB(raw,Date.now());return false}catch(e){return true}})()`);
 await check(`(()=>{const raw=copy(db);raw.instant[0].id=raw.timers[0].id;try{cleanDB(raw,Date.now());return false}catch(e){return true}})()`);
 const m=await b.newPage({locale:'en-US',viewport:{width:320,height:590},isMobile:true,hasTouch:true});
 m.on('pageerror',e=>errors.push(e.message));
 await m.goto(pathToFileURL(process.env.PREVIEW).href);
 for(const tab of ['style','text','paint','quick','action']){
  assert.ok(await m.evaluate(`arrivalStudio('${tab}');$('inside').scrollWidth<=$('inside').clientWidth+1`),tab);n++
 }
 await m.evaluate(`closeSheet();go('timer');launchInstant([600]);`);assert.ok(await m.evaluate(`main.scrollWidth<=main.clientWidth+1`));n++;
 assert.deepEqual(errors,[]);console.log('Passed',n,'quick timer, simultaneous completion, pin, alert style and persistence tests')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
