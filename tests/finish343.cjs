const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{
 for(const [file,width,height,locale] of [[process.env.TEST_INDEX,390,844,'zh-CN'],[process.env.PREVIEW,320,568,'en-US']]){
  const p=await browser.newPage({viewport:{width,height},locale,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  p.setDefaultTimeout(7700);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const run=s=>p.evaluate(s),ok=async s=>assert.ok(await run(s),s),tap=q=>p.locator(q).first().tap();
  await p.goto(pathToFileURL(file).href);
  await run(`go('settings');endMoves();arrivalStudio()`);
  await p.waitForFunction(()=>!moving.size);
  for(const [key,i] of [['layout',5],['mark',4],['effect',2]]){
   const id='fin_'+key;
   await ok(`$('${id}').options.length===7`);
   await run(`document.querySelector('[data-for="${id}"]').scrollIntoView({block:'center'})`);
   await tap(`[data-for="${id}"]`);
   await ok(`$('choices').querySelectorAll('.choiceRow').length===7`);
   if(key==='effect')await ok(`$('choices').querySelectorAll('.effectChoice').length===7`);
   await tap(`[data-option="${i}"]`);await p.waitForFunction(()=>!choosing&&!moving.size)
  }
  await ok(`arrivalDraft.layout==='ticket'&&arrivalDraft.mark==='planet'&&arrivalDraft.effect==='orbit'`);
  await tap('#applyArrival');await p.reload();await run("go('settings');endMoves();arrivalStudio();endMoves()");
  await ok(`val('fin_layout')==='ticket'&&val('fin_mark')==='planet'&&val('fin_effect')==='orbit'`);
  await run(`$('show_mark').click();$('show_effect').click();saveArrival();arrivalStudio();endMoves()`);
  await ok(`arrivalDraft.mark==='none'&&arrivalDraft.effect==='still'&&$('fin_mark').disabled&&$('fin_effect').disabled`);
  await run(`$('show_mark').click();$('show_effect').click()`);
  await ok(`!$('fin_mark').disabled&&!$('fin_effect').disabled&&arrivalDraft.mark==='bell'&&arrivalDraft.effect==='wave'`);
  const combos=await p.evaluate(()=>{
   const checks=[];
   for(const [layout] of finishLayouts)for(const [mark] of finishMarks)for(const [effect] of finishEffects){
    const a={...finishPreset(0),layout,mark,effect};
    const saved=safeArrival(JSON.parse(JSON.stringify(a)));
    if(saved.layout!==layout||saved.mark!==mark||saved.effect!==effect)throw Error('lost '+[layout,mark,effect]);
    checks.push([layout,mark,effect])
   }
   const test=copy(db);test.prefs.arrivalLooks=checks.slice(0,7).map(([layout,mark,effect],i)=>({name:'S'+i,look:{...finishPreset(0),layout,mark,effect}}));
   const clean=cleanDB(test,Date.now());
   if(clean.prefs.arrivalLooks.some(({look},i)=>look.effect!==checks[i][2]))throw Error('backup');
   return checks.length
  });
  assert.equal(combos,343);
  for(const [w,h] of [[width,height],[740,360]]){
   await p.setViewportSize({width:w,height:h});
   const issues=await p.evaluate(()=>{
    const mistakes=[],seen=new Set();
    for(let i=0;i<7;i++)for(const digits of ['zero','now','off']){
     const layout=finishLayouts[i][0],mark=finishMarks[i][0],effect=finishEffects[i][0];
     arrivalDraft={...finishPreset(0),layout,mark,effect,digits,size:130,message:'专注结束 / Time to rest and go for a walk.'};
     previewFinish();fullSample();
     const el=$('arrivals'),glyph=el.querySelector('.arrivalOrb'),clock=el.querySelector('.zeroFace'),demo=$('finishDemo');
     const active=glyph.getAnimations({subtree:true}).map(a=>a.animationName).sort().join(',');
     if(!active||el.dataset.layout!==layout||!glyph.querySelector('path')?.getAttribute('d')||!$('snoozeArrival')||!$('dismissArrival'))mistakes.push([layout,effect,'missing']);
     seen.add(active);
     if(el.scrollWidth>el.clientWidth+1||demo.scrollWidth>demo.clientWidth+1||$('inside').scrollWidth>$('inside').clientWidth+1)mistakes.push([layout,digits,'overflow']);
     if(clock&&clock.scrollWidth>clock.clientWidth+1)mistakes.push([layout,digits,'clock',clock.scrollWidth,clock.clientWidth]);
     const r=$('snoozeArrival').getBoundingClientRect(),q=$('dismissArrival').getBoundingClientRect();
     if(r.bottom>q.top+1)mistakes.push([layout,'overlap']);
     adjustDelay(1);if(delayMinutes!==6)mistakes.push([layout,'delay']);
     dismissArrivals()
    }
    if(seen.size!==7)mistakes.push(['effects',...seen]);
    return mistakes
   });
   assert.deepEqual(issues,[])
  }
  await p.emulateMedia({reducedMotion:'reduce'});
  await run("fullSample()");await ok(`!$('arrivals').getAnimations({subtree:true}).length`);
  await run(`snoozeArrivals()`);await ok(`$('arrivals').hidden`);
  assert.deepEqual(errors,[]);console.log(locale,'7 layouts, 7 icons and 7 animations, 343 settings combinations, large type, landscape, old hidden/static values and reload passed');await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
