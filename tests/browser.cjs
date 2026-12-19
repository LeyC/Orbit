
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-component-update']});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 let errs=[],count=0;
 page.on('pageerror',e=>{errs.push(String(e));console.log(e)});
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 page.setDefaultTimeout(4000);
 const click=async s=>page.locator(s).first().click(),fill=async(s,v)=>page.locator(s).fill(v),ev=s=>page.evaluate(s);
 const check=async s=>{assert.ok(await ev(s),s);count++};
 await page.addInitScript(()=>{
  window.Rixu={
   revision(){return +localStorage.getItem('version')||0},
   load(){return localStorage.getItem('state')||''},
   save(json,n){if(n!==this.revision())return false;localStorage.setItem('version',n+1);localStorage.setItem('state',json);return true},
   allowed:()=>false,exact:()=>false,theme(){},check(){},photo:()=>'',removePhoto(){},pin(){},authorize(){}
  };
 });
 await page.goto(pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href);
 await check('pg==="plan" && db.tasks.length===0 && db.timers.length===3');
 await click('.mini.action');await fill('#name','a <b> & "test"');await fill('#start','09:15');await fill('#finish','10:15');await page.selectOption('#repeat','daily');
 await page.selectOption('#lead','other');await fill('#customMinutes','17');await click('.sheetfoot .primary');
 await check('db.tasks[0].lead===17 && db.tasks[0].repeat==="daily" && modalKind==="access"');
 await click('.sheetfoot .primary');await check('document.querySelector(".taskname").innerText.includes("<b>")');
 await click('.event .check');await check('!modalKind && complete(db.tasks[0],today())');
 await click('button[aria-label="下一天"]');await check('!complete(db.tasks[0],selected) && selected===add(today(),1)');
 await click('.taskname');await fill('#name','只改一次');await click('.sheetfoot .primary');
 await check('db.tasks.length===2 && onDay(selected).length===1 && onDay(selected)[0].name==="只改一次" && onDay(today()).length===1');
 await click('.todayBtn');await click('.taskname');await click('.danger');await click('#skipOnly');
 await check('onDay(today()).length===0 && onDay(add(today(),2)).length===1');
 await click('[aria-label="添加待办"]');await fill('#name','未排时间');await click('.sheetfoot .primary');
 await check('onDay(selected)[0].start===""');
 await click('[aria-label="安排时间"]');await fill('#start','08:00');await fill('#finish','09:00');await click('.sheetfoot .primary');
 await check('onDay(selected)[0].start==="08:00"');
 await click('.segments button:nth-child(2)');await check('view==="week" && document.querySelectorAll(".column").length===7 && collapsed');
 await click('.segments button:nth-child(3)');await check('view==="month" && document.querySelectorAll(".cell").length>=28');
 await click('.cell:not(.outside)');await check('selected.endsWith("-01")');
 await click('nav button:nth-child(2)');await click('header .solid');await fill('#name','试钟');await fill('#n1','0');await fill('#n2','2');await click('.sheetfoot .primary');
 await check('db.timers.length===4 && db.timers[3].seconds===2');
 await click('.timer:nth-child(4) .play');await click('.timer:nth-child(1) .play');
 await check('db.timers[3].end>0 && db.timers[0].end>0');
 await click('.timer:nth-child(1) .play');await check('db.timers[0].left>0 && !db.timers[0].end');
 await page.reload();await click('nav button:nth-child(2)');await page.waitForTimeout(2300);
 await check('remaining(db.timers[3])===0 && db.timers[3].seconds===2 && db.timers[0].left>0');
 await click('.timer:nth-child(4) .play');await check('remaining(db.timers[3])>0');
 await ev(`for(let i=db.timers.length;i<20;i++){timerForm();$('name').value='test'+i;saveTimer('')}timerForm()`);
 await check('db.timers.length===20 && !modalKind');
 await click('nav button:nth-child(3)');await click('header .solid');await fill('#name','出发');await click('label.switchrow i');await page.selectOption('#repeat','yearly');await click('.sheetfoot .primary');
 await check('db.dates[0].alert==="09:00" && db.dates[0].repeat==="yearly"');
 await click('header .solid');await fill('#name','开始');await page.selectOption('#mode','up');await fill('#date','2020-02-29');await click('.sheetfoot .primary');
 await check('db.dates[1].mode==="up" && db.dates[1].date==="2020-02-29"');
 await click('header .mini');await click('.counter [aria-label="下移"]');await check('db.dates[0].name==="开始"');
 await click('nav button:last-child');await click('.themes button:nth-child(4)');await check('dark');
 await click('button[aria-label="美化日历"]');await click('#pickPage button:nth-child(3)');await click('.sheetfoot .primary');
 await check('pref().pages.plan.theme===1');
 await click('.line .switchrow i');await check('active().length===2 && !active().includes("plan")');
 await click('.line .switchrow i');await click('.line [aria-label="下移"]');await check('active()[0]==="timer"');
 await page.getByText('今日待办',{exact:true}).first().click();await page.selectOption('#font','serif');await click('#bold + i');await click('.sheethead button');
 await check('pref().widgets.plan.bold && pref().widgets.plan.font==="serif" && !pref().widgets.days.bold');
 await page.reload();await check('pg==="timer" && db.timers.length===20 && db.tasks.length===3 && db.dates.length===2');
 for(let w of [320,360,412,768,1100]){
  await page.setViewportSize({width:w,height:780});
  for(let p of ['plan','days','timer','settings']){
   await ev(`go('${p}')`);await check(`main.scrollWidth<=main.clientWidth+1 && $('nav').scrollWidth<=$('nav').clientWidth+1`);
  }
 }
 assert.deepEqual(errs,[]);
 console.log('Passed',count,'interaction, layout and persistence checks');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})

