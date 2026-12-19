
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('path'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Rixu-3.0.1-preview.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-component-update']});
 let n=0,logs=[];
 const newPage=async()=>{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
  p.on('pageerror',e=>{logs.push(e.message);console.log('error',e)});
  p.on('console',m=>{if(m.type()==='error')logs.push(m.text())});
  p.setDefaultTimeout(4500);return p;
 };
 let page=await newPage();
 const e=s=>page.evaluate(s),click=s=>page.locator(s).first().click(),tap=s=>page.locator(s).first().tap(),fill=(s,v)=>page.fill(s,v),choose=(s,v)=>page.selectOption(s,v);
 async function ok(s){assert.ok(await e(s),s);n++}

 const text=t=>page.getByText(t,{exact:true}).first().click();


 await page.goto(preview);await e("go('plan')");
 const wait=t=>page.waitForTimeout(t);await wait(300);
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,x=0,y=0)=>cdp.send("Input.dispatchTouchEvent",{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1,radiusX:2,radiusY:2,force:.6}]});
 async function drag(x1,y1,x2,y2,d=0){
  await touch('Start',x1,y1);await wait(d);
  for(let i=1;i<=9;i++){await touch('Move',x1+(x2-x1)*i/9,y1+(y2-y1)*i/9);await wait(18)}
  await wait(70);await touch('End');await wait(380);
 }
 await drag(235,344,75,347);await ok(`!modalKind&&selected===add(today(),1)`);
 await drag(65,378,335,381);await ok(`!modalKind&&selected===today()`);
 await touch('Start',175,343);await wait(660);await touch('End');await wait(340);
 await ok(`modalKind==='taskActions'`);
 await e(`go('timer');window.first=db.timers[0].id`);await wait(350);
 await drag(105,173,280,402,510);
 await ok(`db.timers[3].id===first&&!focusId&&!modalKind`);
 await e(`go('home');homeForm()`);await wait(320);
 await drag(36,246,74,364);
 await ok(`pref().modules[2]==='progress'`);
 assert.deepEqual(logs,[]);console.log('Passed',n,'new checks');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
