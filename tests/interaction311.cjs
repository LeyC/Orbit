const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const apk=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.4.0-preview.html')).href;

async function test(browser){
 const errors=[];
 let passed=0;
 const p=await browser.newPage({locale:'zh-CN',viewport:{width:375,height:775},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(4500);
 await p.goto(apk);
 const runJS=s=>p.evaluate(s);
 async function ok(s){assert.ok(await runJS(s),s);passed++}
 const channel=await p.context().newCDPSession(p);
 const ev=(type,x,y)=>channel.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'||type==='Cancel'?[]:[{x,y,id:1,radiusX:2,radiusY:2,force:.6}]});
 async function drag(x,y,dx,dy){
  await ev('Start',x,y);
  for(let j=1;j<=6;j++)await ev('Move',x+dx*j/6,y+dy*j/6)
 }
 // Test the full-size swatch, not just the inline color. None of the labels,
 // contrast text or numeric fields should intersect a color sample.
 await runJS(`pref().theme=6;pref().widgets.plan.bg='#194c40';save();go('settings');widgetForm('plan');selectWidgetTab('picture');openPalette('bg')`);
 const separated=`(()=>{
  const rect=el=>el.getBoundingClientRect(),swatch=$('paintTest'),box=rect(swatch);
  const panel=$('colorStudio'),cells=[...panel.querySelectorAll('[data-tone]')].filter(e=>e.offsetHeight);
  const labels=[...panel.querySelectorAll('.codes label')];
  return !swatch.textContent&&box.width>=80&&box.height>=45&&box.right<rect(panel.querySelector('.colorRatio')).left&&box.left>rect($('originColor')).right
    &&cells.length>=64&&labels.length===4&&labels.every(label=>{
     const top=rect(label.firstElementChild),input=rect(label.lastElementChild);
     return input.top>=top.bottom+5&&cells.every(c=>rect(c).bottom+8<top.top)&&input.right<=rect(panel).right+1&&input.left>=rect(panel).left-1
    })&&panel.scrollWidth<=panel.clientWidth+1
 })()`;
 await ok(separated);
 await ok(`getComputedStyle($('paintTest')).backgroundColor==='rgb(25, 76, 64)'&&val('hexCode')==='#194C40'`);
 await runJS(`document.querySelector('[data-tone="#ffffff"]').click()`);
 await ok(`getComputedStyle($('paintTest')).backgroundColor==='rgb(255, 255, 255)'&&val('channelB')==='255'`);
 await runJS(`$('originColor').click()`);
 await ok(`val('hexCode')==='#194C40'`);
 await runJS(`decide(false);closeSheet();pref().recentColors=colorRows.slice(0,8);languageMode='en';syncLanguage();customForm();openPalette('primary')`);
 await p.setViewportSize({width:320,height:590});
 await runJS(`document.documentElement.style.setProperty('--scale','1.2')`);
 await ok(separated);
 await ok(`document.querySelector('.promptBody').scrollHeight>document.querySelector('.promptBody').clientHeight&&$('yes').getBoundingClientRect().bottom<=innerHeight`);
 await p.setViewportSize({width:375,height:775});
 await runJS(`decide(false);closeSheet();languageMode='zh';syncLanguage();go('settings');db.history=Array.from({length:5},(_,i)=>({name:'任务'+i,id:'a',kind:'down',start:Date.now()-5000,end:Date.now(),ms:5000,focus:5000,done:true,round:1}));save();historyForm()`);
 const row=p.locator('.logFront').first(),closed=`(()=>{
  const node=document.querySelector('.logWrap'),front=node.querySelector('.logFront'),del=node.querySelector('.logDelete');
  return del.disabled&&getComputedStyle(front).opacity==='1'&&del.getBoundingClientRect().left>=node.getBoundingClientRect().right-.1&&!front.style.transform
 })()`;
 let r=await row.boundingBox(),x=r.x+r.width-41,y=r.y+30;
 await ev('Start',x,y);await p.waitForTimeout(560);await ok(closed);
 await ev('Move',x-5,y+2);await ok(closed);
 await ev('End');await p.waitForTimeout(120);await ok(closed);
 await row.tap();await ok(closed);
 await drag(x,y,-7,-65);await ev('End');await p.waitForTimeout(300);await ok(closed);
 await runJS(`$('inside').scrollTop=0`);
 r=await row.boundingBox();y=r.y+34;
 await drag(x,y,-22,1);await ev('End');await ok(closed);
 await drag(x,y,-90,0);await ev('Cancel');await ok(closed);
 await drag(x,y,-92,0);await ev('End');
 await ok(`!document.querySelector('.logDelete').disabled&&document.querySelector('.logFront').style.transform.includes('-82px')`);
 await ok(`(()=>{
  const rect=sel=>document.querySelector(sel).getBoundingClientRect(),name=rect('.logFront b');
  return Math.abs(name.left-rect('.logWrap').left)<1&&name.width>=100&&rect('.logFront>div').right+10<rect('.logDelete').left
 })()`);
 await drag(x-80,y,80,0);await ev('End');await ok(closed);
 await ok(`db.history.length===5&&$('pullNotice').hidden`);
 await runJS(`closeSheet();go('home');run(db.timers[0].id);window.initialStart=db.timers[0].started;selected=add(today(),12);view='week';window.prevDay=selected`);
 const pages={home:'月令',plan:'中庸',timer:'子罕',days:'天保',settings:'卫灵公'};
 for(const [page,source] of Object.entries(pages)){
  await runJS(`go('${page}');const other=copy(db);other.timers[1].name='新值${page}';localStorage.setItem(key,JSON.stringify(other))`);
  await drag(120,61,3,152);
  await ok(`$('pullNotice').dataset.state==='ready'&&$('pullText').textContent==='松开刷新'&&$('pullSource').textContent.includes('${source}')&&$('pullVerse').textContent.length>=9`);
  await ev('End');
  await ok(`$('pullNotice').dataset.state==='done'&&pg==='${page}'&&db.timers[1].name==='新值${page}'&&main.scrollTop===0&&!modalKind`);
  await ok(`snap(db.timers[0]).running&&db.timers[0].started===window.initialStart&&selected===window.prevDay&&view==='week'&&db.history.length===5`);
 }
 await p.waitForFunction(()=>document.getElementById('pullNotice').hidden);
 await ok(`getComputedStyle(main).transform==='none'`);
 await runJS(`window.lastDb=db;main.scrollTop=210`);await ok(`main.scrollTop>0`);
 await drag(110,250,3,165);await ev('End');
 await ok(`$('pullNotice').hidden&&db===window.lastDb&&pg==='settings'`);
 await p.waitForTimeout(400);await runJS('main.scrollTop=0');
 await drag(120,80,0,60);await ok(`$('pullNotice').dataset.state==='pull'`);await ev('End');
 await ok(`$('pullNotice').hidden&&db===window.lastDb`);
 await drag(120,80,0,146);await ev('Move',120,108);await ev('End');
 await ok(`$('pullNotice').hidden&&db===window.lastDb`);
 await drag(120,80,0,146);await ev('Cancel');await ok(`$('pullNotice').hidden&&db===window.lastDb`);
 await drag(100,76,166,12);await ev('End');
 await ok(`pg==='days'&&$('pullNotice').hidden&&db===window.lastDb`);
 // Never replace damaged local data with the empty initial state.
 await runJS(`localStorage.setItem(key,'{bad-json')`);
 await drag(100,70,0,152);await ev('End');
 await ok(`rescue&&localStorage.getItem(key)==='{bad-json'&&$('pullNotice').hidden`);
 await p.close();
 const desktop=await browser.newPage({locale:'en-US',viewport:{width:1240,height:850}});
 desktop.on('pageerror',e=>errors.push(e.message));
 await desktop.goto(preview);
 const box=await desktop.locator('main').boundingBox();
 await desktop.mouse.move(box.x+106,box.y+60);await desktop.mouse.down();
 await desktop.mouse.move(box.x+106,box.y+220,{steps:9});
 assert.equal(await desktop.locator('#pullText').textContent(),'Release to refresh');passed++;
 await desktop.mouse.up();
 assert.equal(await desktop.locator('#pullText').textContent(),'Refreshed');passed++;
 await desktop.waitForFunction(()=>document.getElementById('pullNotice').hidden,null,{timeout:4000});
 assert.equal(await desktop.locator('main').evaluate(e=>getComputedStyle(e).transform),'none');passed++;
 assert.deepEqual(errors,[]);console.log(passed,'palette, history, five local refresh gestures, recovery and desktop checks passed')
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{await test(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
