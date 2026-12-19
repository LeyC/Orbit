const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{
 for(const [file,width,height,mouse] of [[process.env.TEST_INDEX,390,844,false],[process.env.PREVIEW,1180,840,true]]){
  const p=await b.newPage({viewport:{width,height},locale:'zh-CN',hasTouch:!mouse,isMobile:!mouse,reducedMotion:'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
  const c=await p.context().newCDPSession(p);
  const run=s=>p.evaluate(s),ok=async s=>assert.ok(await run(s),s);
  const settle=()=>run(`(async()=>{await Promise.allSettled([...moving.values()].map(a=>a.finished));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})()`);
  const drag=async (query,dy,dx=0,cancel=false)=>{
   const pos=await p.locator(query).first().boundingBox();
   const x=pos.x+pos.width*.42,y=pos.y+pos.height/2;
   const touch=(type,tx,ty)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:tx==null?[]:[{x:tx,y:ty,id:7}]});
   if(mouse){await p.mouse.move(x,y);await p.mouse.down()}else await touch('touchStart',x,y);
   for(let i=1;i<=10;i++){
    if(mouse)await p.mouse.move(x+dx*i/10,y+dy*i/10);
    else await touch('touchMove',x+dx*i/10,y+dy*i/10)
   }
   const moved=await run(`(isShown($('choices'))?$('choices'):modal).firstElementChild.style.transform`);
   if(mouse)await p.mouse.up();else await touch(cancel?'touchCancel':'touchEnd');
   await settle();return moved
  };
  await p.goto(pathToFileURL(file).href);
  await run(`go('settings')`);await settle();
  const head='.sheethead h2';
  for(const open of ['homeForm()','arrivalStudio()','widgetMenu()','categoryManager()','navigationForm()','storageForm()','historyForm()','appearance()','trashForm()']){
   await run(open);await settle();
   await ok(`modalKind&&isShown(modal)`);
   const moved=await drag(head,156);
   assert.match(moved,/translate/,open);await ok(`!modalKind&&modal.hidden&&!isShown($('question'))`)
  }
  await run("homeForm()");await settle();
  await drag('.sheet>.handle',38);await ok(`modalKind==='home'&&!modal.firstElementChild.style.transform`);
  await drag(head,12,105);await ok(`modalKind==='home'`);
  if(!mouse){
   await drag(head,160,0,true);await ok(`modalKind==='home'`);
   await drag('#blocks .orderItem:nth-child(4) .editPart',-123);
   await ok(`modalKind==='home'&&$('inside').scrollTop>0`);
   await run(`$('inside').scrollTop=75`);
   await drag('#blocks .orderItem:nth-child(4) .editPart',195);
   await ok(`modalKind==='home'&&!isShown($('question'))`)
  }
  await run(`$('inside').scrollTop=113`);await drag(head,152);await ok(`modal.hidden`);
  await run("homeForm()");await settle();
  await drag('#inside .tip',157);await ok(`modal.hidden&&$('pullNotice').hidden`);
  await run(`arrivalStudio('quick');$('endVibrate').click();window.unchanged=JSON.stringify(pref().quickAlert)`);await settle();
  await run(`openChoices($('endTone'))`);await settle();
  await drag('.choiceHeading h2',151);await ok(`!choosing&&modalKind==='arrivalStyle'&&arrivalTab==='quick'`);
  await drag(head,157);await ok(`modal.hidden&&JSON.stringify(pref().quickAlert)===unchanged`);
  await run(`widgetMenu();widgetForm('plan')`);await settle();
  await drag('.sheet>.handle',139);await ok('modal.hidden');
  // Close interrupted by reopening must not jump back to the bottom.
  const samples=await p.evaluate(async()=>{
   const frame=()=>new Promise(r=>requestAnimationFrame(r));
   homeForm();const sheet=modal.firstElementChild;await moving.get(sheet).finished;await frame();
   closeSheet();const exit=moving.get(sheet);exit.pause();exit.currentTime=94;
   const y=sheet.getBoundingClientRect().top;
   homeForm();const again=sheet.getBoundingClientRect().top;
   await moving.get(sheet).finished;await frame();closeSheet();
   await moving.get(sheet).finished;
   return {jump:Math.abs(y-again),end:modal.hidden||getComputedStyle(sheet).opacity==='0'||sheet.getBoundingClientRect().top>=innerHeight-1}
  });
  assert.ok(samples.jump<1&&samples.end,JSON.stringify(samples));await settle();
  await p.emulateMedia({reducedMotion:'reduce'});
  await run(`homeForm()`);await drag(head,147);await ok('modal.hidden&&!moving.size');
  assert.deepEqual(errors,[]);console.log(mouse?'Desktop':'Touch','9 sheets, short pull, top scroll, nested choices, interrupted close and reduced motion passed');await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
