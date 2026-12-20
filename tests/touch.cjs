
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('path'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-4.0.1-preview.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-component-update']});
 let n=0,logs=[];
 const newPage=async()=>{
  const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
  p.on('pageerror',e=>{logs.push(e.message);console.log('error',e)});
  p.on('console',m=>{if(m.type()==='error')logs.push(m.text())});
  p.setDefaultTimeout(4500);return p;
 };
 let page=await newPage();
 const e=s=>page.evaluate(s),click=s=>page.locator(s).first().click(),tap=s=>page.locator(s).first().tap(),fill=(s,v)=>page.fill(s,v),choose=(s,v)=>page.selectOption(s,v);
 async function ok(s){assert.ok(await e(s),s);n++}

 const text=t=>page.getByText(t,{exact:true}).first().click();


 await page.goto(preview);await e("go('plan')");
 const settle=()=>page.waitForFunction(()=>!pageSlide&&moving.size===0,undefined,{timeout:4000});
 const wait=t=>page.waitForTimeout(t);await wait(300);await settle();
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,x=0,y=0)=>cdp.send("Input.dispatchTouchEvent",{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1,radiusX:2,radiusY:2,force:.6}]});
 async function drag(x1,y1,x2,y2,d=0){
  // Queue the first motion with the touch. A slow DevTools round trip
  // between events must not turn a swipe into an intentional hold.
  if(d){await touch('Start',x1,y1);await wait(d)}
  else await Promise.all([touch('Start',x1,y1),touch('Move',x1+(x2-x1)/9,y1+(y2-y1)/9)]);
  for(let i=d?1:2;i<=9;i++){await touch('Move',x1+(x2-x1)*i/9,y1+(y2-y1)*i/9);await wait(18)}
  await wait(70);await touch('End');await wait(380);await settle();
 }
 await drag(235,369,75,370);await ok(`!modalKind&&pg==='timer'&&selected===today()`);
 await drag(65,378,335,381);await ok(`!modalKind&&pg==='plan'&&selected===today()`);
 await touch('Start',175,371);await wait(660);await touch('End');await wait(340);
 await ok(`modalKind==='taskActions'`);
 await e(`go('timer');window.first=db.timers[0].id`);await wait(350);
 const firstTile=await page.locator('.timers .tile').first().boundingBox(),lastTile=await page.locator('.timers .tile').nth(3).boundingBox();
 await drag(Math.floor(firstTile.x+firstTile.width/2),Math.floor(firstTile.y+64),Math.floor(lastTile.x+lastTile.width/2),Math.floor(lastTile.y+90),510);
 await ok(`db.timers[3].id===first&&!focusId&&!modalKind`);
 await e(`go('home');homeForm()`);await wait(320);
 const grip=await page.locator('#blocks [data-reorder]').first().boundingBox(),dest=await page.locator('#blocks .orderItem').nth(2).boundingBox();
 await drag(grip.x+grip.width/2,grip.y+grip.height/2,dest.x+60,dest.y+dest.height/2);
 await ok(`pref().modules[2]==='progress'`);

 // A separate Android-size view exercises the exact HTML shipped in the APK.
 page=await newPage();await page.goto(url);await settle();
 const c=await page.context().newCDPSession(page);
 const tx=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:['End','Cancel'].includes(type)?[]:[{x,y,id:1,radiusX:2,radiusY:2,force:.5}]});
 const stroke=async (x,y,X,Y,stop='End')=>{
  await Promise.all([tx('Start',x,y),tx('Move',x+(X-x)/7,y+(Y-y)/7)]);
  for(let i=2;i<=7;i++){await tx('Move',x+(X-x)*i/7,y+(Y-y)*i/7);await wait(14)}
  await tx(stop);await wait(300);await settle()
 };
 const left=async(y=501)=>stroke(321,y,81,y+2);
 const right=async(y=504)=>stroke(61,y,315,y+3);
 await right();await ok(`pg==='home'&&!pageSlide`);
 const railY=await e("document.querySelector('.shortcuts').getBoundingClientRect().top+18");
 await left(railY);await ok("pg==='home'&&document.querySelector('.shortcuts').scrollLeft>0");
 await left(308);await ok(`pg==='plan'&&selected===today()`);
 await left(215);await ok(`pg==='timer'&&selected===today()`);
 await left();await ok(`pg==='days'`);
 await left(793);await ok(`pg==='settings'`);
 await left();await ok(`pg==='settings'&&!pageSlide`);
 await tap('main .rows .line');await wait(325);await right(301);
 await ok(`pg==='settings'&&modalKind==='home'`);
 await e('goBack()');await wait(230);await settle();await ok(`modal.hidden`);
 await right(795);await ok(`pg==='days'`);
 await e(`pref().hidden=['home'];pref().order=['days','plan','home','timer'];save();draw()`);
 await left();await ok(`pg==='plan'&&nav.children.length===4`);
 await e(`db.tasks.push({id:makeId(),name:'预约',date:'2024-02-22',done:[],skip:[],repeat:'none',color:0,lead:-1,start:'',finish:''});select('2024-02-28')`);await tap('[aria-label="下一天"]');await ok(`selected==='2024-02-29'`);
 await tap('[aria-label="下一天"]');await ok(`selected==='2024-03-01'`);
 await tap('[aria-label="上一天"]');await ok(`selected==='2024-02-29'`);
 await tap('.periodTitle');await wait(300);await tap('.dateShortcuts .mini:first-child');await wait(230);await ok(`selected==='2024-02-22'&&!modalKind`);
 await stroke(140,410,165,414);await ok(`pg==='plan'&&selected==='2024-02-22'&&!pageSlide`);
 await stroke(330,230,45,230,'Cancel');await ok(`pg==='plan'&&selected==='2024-02-22'&&!pageSlide&&main.style.transform===''`);
 await right(224);await ok(`pg==='days'&&selected==='2024-02-22'`);
 await left();await ok(`pg==='plan'&&selected==='2024-02-22'`);
 await e(`for(let i=0;i<40;i++)db.tasks.push({name:'测试'+i,id:makeId(),date:selected,start:'',finish:'',done:[],skip:[],repeat:'daily',color:0,lead:-1});draw()`);
 await stroke(200,685,207,250);
 await ok(`pg==='plan'&&main.scrollTop>120&&selected==='2024-02-22'&&!modalKind`);
 await e('main.scrollTop=470');await wait(120);
 await ok(`Math.abs(main.querySelector('.periodNav').getBoundingClientRect().top-main.getBoundingClientRect().top)<1`);
 await tap('.periodStep:last-child');await wait(240);await ok(`pg==='plan'&&selected==='2024-02-23'&&Math.abs(main.querySelector('.periodNav').getBoundingClientRect().top-main.getBoundingClientRect().top)<1`);
 await e(`main.scrollTop=0;setView('week')`);await wait(220);await left(210);await ok(`pg==='timer'&&selected==='2024-02-23'&&view==='week'`);
 await right();await e(`setView('month')`);await wait(240);await right(360);await ok(`pg==='days'&&selected==='2024-02-23'&&view==='month'`);
 await e(`go('settings');pref().motion=false;save();draw();homeForm()`);
 await ok(`!canMove()&&modalKind==='home'&&document.getAnimations().length===0`);
 await e(`closeSheet();go('plan')`);await ok(`modal.hidden&&!pageSlide&&pg==='plan'`);
 await left();await ok(`pg==='timer'&&!pageSlide`);
 await e(`pref().motion=true;save();draw()`);
 await page.emulateMedia({reducedMotion:'reduce'});await wait(100);
 await e(`go('plan');homeForm()`);await ok(`!canMove()&&!pageSlide&&document.getAnimations().length===0`);
 await e(`closeSheet()`);await page.emulateMedia({reducedMotion:'no-preference'});await wait(100);
 await e(`go('settings');homeForm();closeSheet();categoryManager();closeSheet();homeForm();editGroup();decide(false);editGroup()`);
 await wait(450);await ok(`!$('question').hidden&&!!$('groupName')&&modalKind==='home'&&!!$('blocks')`);
 await e(`decide(false);closeSheet();go('plan');go('timer');go('home');go('days');go('settings')`);await settle();
 await ok(`!pageSlide&&moving.size===0&&!modalKind&&modal.hidden&&$('question').hidden&&pg==='settings'&&document.querySelectorAll('.pageSlide').length===0`);
 assert.deepEqual(logs,[]);console.log('Passed',n,'new checks');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
