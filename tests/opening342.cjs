const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME});
 try{
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.addInitScript(()=>{
   window.calls=[];window.requests=[];window.libraries=[];
   window.flags={allowed:true,exact:true,fullAllowed:true,overlayAllowed:true,timerChannelHigh:true,alarmMuted:false,usingMedia:true,quietMode:true,hasMotor:true,report:'检查完成'};
   window.library=JSON.stringify({items:Array.from({length:80},(_,i)=>({key:'alongtone'+i,ms:5300+i,name:'铃声 '+i}))});
   let raw='',revision=0;
   const api={load:()=>raw,save:v=>{raw=v;revision++;return true},revision:()=>revision,hasCheckpoint:()=>false,checked:()=>true,mono:()=>performance.now(),boot:()=>4,
    theme(){},night:()=>false,check(){},focusMode(){},widgetIds:()=>'[]',autoInfo:()=>'',
    requestAlertInfo(id,settings){requests.push([id,settings])},
    requestToneLibrary(id){libraries.push(id)},
    tones:()=>library,measureTones(){},photo:()=>window.pic
   };
   for(const [k,v] of Object.entries(flags))api[k]=()=>v;
   for(const key of [...Object.keys(flags),'tones','measureTones','photo']){
    const f=api[key];api[key]=(...args)=>{calls.push(key);return f(...args)}
   }
   window.Rixu=api
  });
  const run=script=>p.evaluate(script);
  const check=async expr=>assert.ok(await run(expr),expr);
  const settled=()=>run('waitMotion()');
  await p.goto(pathToFileURL(process.env.TEST_INDEX).href);
  await p.evaluate(()=>{
   window.waitMotion=async()=>{
    await Promise.allSettled(document.getAnimations().map(a=>a.finished));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   };
   const canvas=document.createElement('canvas');canvas.width=canvas.height=1320;
   const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(1320,1320);
   for(let i=0;i<pixels.data.length;i+=4){pixels.data[i]=(i*61)%256;pixels.data[i+1]=(i>>5)%256;pixels.data[i+2]=(i>>9)%256;pixels.data[i+3]=255}
   ctx.putImageData(pixels,0,0);window.pic=canvas.toDataURL('image/jpeg',.89);
   pref().quickAlert={tone:'alongtone3',ring:true,vibrate:false,full:true,silentMedia:true};
   pref().arrival={...finishPreset(0),pic:'ptestphoto'};
   save();calls.length=0;go('settings')
  });
  await settled();
  await check('!calls.length&&requests.length===1&&requests[0][1]');
  await run(`receiveAlertInfo(requests[0][0],flags);window.before=JSON.stringify(pref().quickAlert);requests.length=0`);
  await check(`$('report').textContent===flags.report&&!$('permissions').innerText.includes('…')`);
  const stats=await p.evaluate(async()=>{
   main.querySelector('[onclick="arrivalStudio()"]').click();
   const sheet=modal.firstElementChild,first=$('finishDemo').firstElementChild,heights=[],tops=[];
   const props=[...new Set(sheet.getAnimations({subtree:true}).flatMap(a=>a.effect.getKeyframes().flatMap(f=>Object.keys(f))))].filter(k=>!['offset','computedOffset','easing','composite'].includes(k));
   const result={props,initialCalls:[...calls],nodes:modal.querySelectorAll('*').length,initialTab:arrivalTab};
   // Match Blink's 1/64 CSS-pixel layout precision despite fractional transforms.
   const sample=()=>{const r=sheet.getBoundingClientRect();heights.push(Math.round(r.height*64)/64);tops.push(r.top)};
   sample();
   while(moving.has(sheet)){await new Promise(requestAnimationFrame);sample()}
   await waitMotion();
   return {...result,heights:[...new Set(heights)],monotonic:tops.every((v,i)=>i===0||v<=tops[i-1]+1),retained:first===$('finishDemo').firstElementChild}
  });
  assert.deepEqual(stats.initialCalls,[]);assert.deepEqual(stats.props,['transform']);
  assert.equal(stats.initialTab,'style');assert.ok(stats.monotonic&&stats.retained&&stats.heights.length===1);
  await check(`calls.join()==='photo'&&!$('alertFields')&&!requests.length&&!libraries.length&&$('finishDemo').style.getPropertyValue('--finishPaint').includes('data:image/jpeg')`);
  await run(`window.demo=$('finishDemo').firstElementChild;calls.length=0;for(const t of ['paint','text','action','style'])finishTab(t)`);
  await check(`demo===$('finishDemo').firstElementChild&&!calls.length&&!requests.length&&!libraries.length`);
  await run(`applyFinishPreset(1);saveArrival()`);await settled();
  await check(`JSON.stringify(pref().quickAlert)===before&&!failedWrite`);
  // No work from a cancelled sheet should reach the next editor.
  await run(`requests.length=0;arrivalStudio('quick');closeSheet();arrivalStudio()`);await settled();
  await check(`!requests.length&&!libraries.length&&!$('endTone')`);
  await run(`finishTab('quick');window.oldRequest=requests[0][0];window.oldLib=libraries[0]`);
  await check(`requests.length===1&&libraries.length===1&&val('endTone')==='alongtone3'`);
  await run(`$('endVibrate').click();finishTab('style');finishTab('quick');saveArrival()`);await settled();
  await check(`pref().quickAlert.vibrate&&pref().quickAlert.tone==='alongtone3'`);
  await run(`arrivalStudio('quick')`);await settled();
  await run(`receiveAlertInfo(oldRequest,{...flags,allowed:false});receiveToneLibrary(oldLib,library)`);
  await check(`!$('arrivalAccess').childElementCount&&$('endTone').options.length===12`);
  await run(`const field=$('endTone');field.value='harp';field.dispatchEvent(new Event('change'));openChoices(field);
    receiveAlertInfo(requests.at(-1)[0],{...flags,overlayAllowed:false});receiveToneLibrary(libraries.at(-1),library);receiveToneLengths(64000,3100)`);
  await check(`val('endTone')==='harp'&&$('endTone').options.length===91&&$('choices').querySelectorAll('[data-option]').length===91&&$('arrivalAccess').querySelector('[data-access=overlay]')&&$('soundRoute').innerText.includes('媒体音量')`);
  await run(`closeChoices();$('endFull').click();finishTab('text');finishTab('quick')`);await settled();
  await check(`!$('endFull').checked&&val('endTone')==='harp'&&calls.join()==='measureTones'`);
  await run(`closeSheet();calls.length=0;requests.length=0;libraries.length=0;go('timer');timerForm(db.timers.find(t=>t.kind==='up').id)`);await settled();
  await check(`!requests.length&&!libraries.length&&!calls.length&&$('alertFields').hidden`);
  await run(`$('kind').value='down';switchTimer();window.prevReq=requests.at(-1)[0];resumeApp();receiveAlertInfo(requests.at(-1)[0],flags);receiveAlertInfo(prevReq,{...flags,exact:false})`);
  await check(`requests.length===2&&libraries.length===1&&!$('arrivalAccess').childElementCount&&!calls.length`);
  await run(`closeSheet();go('settings');navigationForm()`);await settled();
  await run(`pref().pages.settings={pic:'ppagephoto'};pageStyle('settings')`);
  await check(`!calls.length&&!modal.getAnimations({subtree:true}).some(a=>a.effect.getKeyframes().some(f=>'height' in f))`);
  await settled();
  await check(`calls.join()==='photo'&&$('styleSample').firstElementChild.style.background.includes('data:image/jpeg')`);
  await run(`closeSheet();calls.length=0;pref().widgets.plan.pic='pwidgetpic';widgetMenu();window.card=document.querySelector('.widgetCard .widgetBox');widgetForm('plan')`);
  await check(`!calls.length`);await settled();
  await check(`calls.join()==='photo'&&card===$('sample').firstElementChild&&card.querySelector('.wallPhoto').style.backgroundImage.includes('data:image/jpeg')`);
  await run(`closeSheet()`);await settled();
  await p.emulateMedia({reducedMotion:'reduce'});
  await run(`arrivalStudio()`);
  await check(`!modal.getAnimations({subtree:true}).length&&!!$('finishDemo')&&!$('endTone')`);
  assert.deepEqual(errors,[]);
  console.log('CPU x4 opening, media, permissions, 80 imported tones, drafts, rapid reopen, widget transfer and reduced motion passed',JSON.stringify(stats))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
