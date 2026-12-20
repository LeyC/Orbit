'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const main=path.join(__dirname,'../app/src/main');
const app=pathToFileURL(process.env.TEST_INDEX||path.join(main,'assets/index.html')).href;
const names={zh:'星回',en:'Orbit',fr:'Orbite',de:'Umlaufbahn',es:'Órbita',ja:'星巡り',ko:'별의 순환','zh-Hant':'星回'};
const errors=[];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{
  const page=async(locale,width)=>{
   const p=await b.newPage({locale,hasTouch:true,isMobile:true,viewport:{width,height:750},colorScheme:'dark',reducedMotion:'reduce',timezoneId:'Asia/Shanghai'});
   p.setDefaultTimeout(4500);
   p.on('pageerror',e=>errors.push(e.message));
   await p.clock.install({time:new Date('2026-12-19T09:30:00+08:00')});
   await p.goto(app);
   return p
  };
  const screenshot=async(p,key)=>{if(process.env.SHOTS_400)await p.screenshot({path:path.join(process.env.SHOTS_400,key+'.png')})};
  for(const [code,name] of Object.entries(names)){
   const resource=fs.readFileSync(path.join(main,'res/values-'+(code==='zh-Hant'?'b+zh+Hant':code)+'/strings.xml'),'utf8');
   for(const n of ['app_name','date_widget','today_widget'])assert.ok(resource.includes(`name="${n}">${name}`),code+' '+n);
   const p=await page(code,320);
   await p.evaluate(()=>{pref().pages.settings={scale:120};pref().autoTheme=true;go('settings')});
   assert.equal(await p.title(),name);
   assert.equal(await p.locator('main header p').first().innerText(),name+' · 4.0.1');
   assert.equal(await p.evaluate(()=>document.querySelector('main header').scrollWidth<=document.querySelector('main header').clientWidth+1),true,code);
   await screenshot(p,'brand-'+code);
   await p.close()
  }
  for(const width of [320,360,375,390,412]){
   const p=await page('fr',width);
   for(const mode of ['day','week','month']){
    await p.evaluate(mode=>{pref().pages.plan={scale:120};pref().autoTheme=true;go('plan');setView(mode)},mode);
    const plus=p.locator('.calhead button.solid'),r=await plus.boundingBox(),title=await p.locator('.calhead .datejump').boundingBox();
    assert.ok(r.x+r.width<=width-8&&Math.abs(r.y+r.height/2-title.y-title.height/2)<10,JSON.stringify({mode,width,r,title}));
    if(mode==='day')await screenshot(p,'fr-'+width);
    await plus.tap();assert.equal(await p.evaluate(()=>modalKind),'task');
    await p.evaluate(()=>closeSheet())
   }
   await p.close()
  }
  const p=await page('zh-CN',393);
  const tap=async s=>{await p.locator(s).first().tap();await p.waitForTimeout(85)};
  const days=()=>p.locator('[name=week]:checked').evaluateAll(c=>c.map(e=>1+Number(e.value)));
  await tap('nav button[aria-label="日历"]');await tap('.calhead .ib.solid');
  await p.locator('#name').fill('自习');await tap('[data-for=repeat]');await tap('[data-option="3"]');
  for(const i of [6,1,3,5])await tap('#weekly label:nth-child('+i+')');
  assert.deepEqual(await days(),[1,3,5]);
  await tap('#date');await tap('[data-date="2026-12-22"]');await tap('.pickOK');
  assert.deepEqual(await days(),[1,3,5]);
  await tap('#modal .sheetfoot .primary');await p.reload();
  assert.deepEqual(await p.evaluate(()=>range(7).map(i=>add('2026-12-22',i)).filter(s=>occurs(db.tasks[0],s))),['2026-12-23','2026-12-25','2026-12-28']);
  await p.evaluate(()=>{go('plan');taskForm('',false,'2026-12-19');setDateField('date','2026-12-22',true)});
  assert.deepEqual(await days(),[2]);
  await p.evaluate(()=>{$('repeat').value='weekly';repeatChange();document.querySelector('[name=week][value="4"]').click();parsedTask={name:'Study',date:'2026-12-23'};useSuggestion()});
  assert.deepEqual(await days(),[2,5]);
  await p.evaluate(()=>{closeSheet();taskForm('',false,'2026-12-19');parsedTask={name:'Study',repeat:'weekly',days:[0,3],date:'2026-12-21'};useSuggestion();setDateField('date','2026-12-22',true)});
  assert.deepEqual(await days(),[1,4]);
  await p.close();
  assert.deepEqual(errors,[]);
  console.log('4.0.1 regression passed: 8 localized app and widget names, 15 French calendar widths/views, manual and suggested weekly schedules, persistence.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
