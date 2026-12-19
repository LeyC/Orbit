const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME});
 try{
  for(const [file,locale,width,height,touch] of [
   [process.env.TEST_INDEX,'zh-CN',375,810,true],
   [process.env.TEST_INDEX,'en-US',320,620,true],
   [process.env.PREVIEW,'zh-CN',1200,905,false]
  ]){
   const p=await browser.newPage({locale,viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5500);
   const click=async selector=>touch?p.tap(selector):p.click(selector);
   await p.goto(pathToFileURL(file).href);
   const timer='nav button:nth-child(3)',button='.instantHeader .quickAlertSettings';
   const openQuick=async()=>{
    await click(button);
    await p.waitForSelector('.sheet[data-kind="arrivalStyle"] #quickConfig:visible');
    assert.equal(await p.locator('#finishTabs .chosen').getAttribute('data-tab'),'quick');
    assert.ok(await p.isVisible('#endVibrate + i'));
   };
   await click(timer);
   assert.equal(await p.innerText(button),locale==='zh-CN'?'提醒':'Alerts');
   assert.ok(await p.evaluate(`!document.querySelector('.instantHeader').matches(':empty')&&main.scrollWidth<=main.clientWidth+1`));
   await click('.instantOptions [data-duration="300"]');
   await click('#quickMulti');await click('[data-duration="600"]');
   const first=await p.evaluate('copy(db.instant[0])');
   // Go through the rendered button. A direct arrivalStudio() call would miss broken inline handlers.
   await openQuick();
   await click('#endVibrate + i');await click('#applyArrival');
   await p.waitForSelector('#modal',{state:'hidden'});
   assert.deepEqual(await p.evaluate('copy(db.instant[0])'),first);
   assert.ok(await p.evaluate(`!pref().quickAlert.vibrate&&quickSelection.has(600)&&pg==='timer'`));
   await openQuick();assert.equal(await p.isChecked('#endVibrate'),false);
   await click('#endVibrate + i');await click('#modal .sheethead button');
   await click('.startPicked');
   assert.ok(await p.evaluate('db.instant.length===2&&!db.instant[1].alert.vibrate&&db.instant[0].alert.vibrate'));
   await p.reload();await click(timer);await openQuick();
   assert.equal(await p.isChecked('#endVibrate'),false);
   await click('#modal .sheethead button');await click('nav button:last-child');
   await click('main [onclick="arrivalStudio()"]');await click('#finishTabs [data-tab=quick]');
   assert.equal(await p.isChecked('#endVibrate'),false);
   assert.deepEqual(errors,[]);
   console.log('Quick alert shortcut passed',locale,width,touch?'touch':'mouse');
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
