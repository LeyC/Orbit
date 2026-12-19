'use strict';
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.6.0-preview.html')).href;
const app=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const todayTime=day=>new Date(day+'T16:30:00+08:00');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 const errors=[];
 let n=0;
 async function page(url,w=390,h=810,lang='zh-CN',old=null){
  const p=await browser.newPage({locale:lang,viewport:{width:w,height:h},timezoneId:'Asia/Shanghai',hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(9000);
  await p.clock.setFixedTime(todayTime('2026-12-19'));
  if(old)await p.addInitScript(raw=>{
   if(!localStorage.getItem('rixu-demo-v3'))localStorage.setItem('rixu-demo-v3',raw)
  },old);
  await p.goto(url);return p
 }
 const ok=async(p,expr)=>{assert.equal(await p.evaluate(`!!(${expr})`),true,expr);n++};
 const counts=async p=>p.evaluate(()=>range(8).map(i=>onDay(add(today(),i)).length));
 const snap=async(p,name)=>{if(process.env.XINGHUI_CAPTURE)await p.screenshot({path:path.join(process.env.XINGHUI_CAPTURE,name+'.png')})};
 try{
  // A previous narrow preview saved Dec 14–18 only, and month view was active.
  const base=await page(app);
  await ok(base,'!window.example&&!window.checkWeekExamples&&!window.addWeekExamples&&!db.tasks.length');
  const fixture=await base.evaluate(()=>{
   const d=initial();d.prefs.view='month';
   d.tasks=[1,1,6,1,1].flatMap((size,i)=>range(size).map(j=>({
    id:makeId(),date:add(today(),i-5),name:'原有安排 '+i+'-'+j,start:'',finish:'',note:'保留内容',color:j%3,group:'',lead:-1,done:[],skip:[],repeat:'none'
   })));
   return JSON.stringify(d)
  });
  await base.close();
  const p=await page(preview,390,810,'zh-CN',fixture);
  assert.deepEqual(await counts(p),[7,3,3,3,3,3,3,3]);n++;
  assert.deepEqual(await p.evaluate(()=>db.tasks.slice(0,10)),JSON.parse(fixture).tasks);n++;
  await ok(p,`view==='month'&&pg==='home'&&main.scrollTop===0&&!$('addWeek').offsetWidth&&main.querySelector('.dayHero .meter')&&main.querySelector('.entry')`);
  await snap(p,'sampleHome');
  await p.evaluate(()=>go('plan'));
  await ok(p,`view==='month'&&document.querySelectorAll('.dayMeta').length===1&&document.querySelectorAll('.ledger .entry').length>=4`);
  await ok(p,`range(8).every(i=>document.querySelector('[data-day="'+add(today(),i)+'"] .dots i'))`);
  await snap(p,'sampleMonth');
  const rows=await p.evaluate(()=>copy(db.tasks));
  await p.reload();assert.deepEqual(await p.evaluate(()=>db.tasks),rows);n++;
  await p.evaluate(()=>{db.tasks=db.tasks.filter(x=>x.date!==today());save()});
  await p.reload();
  await ok(p,'!onDay(today()).length'); // leave user deletions alone
  await p.evaluate(()=>go('settings'));await ok(p,`$('addWeekCompact').offsetWidth>0`);
  await p.locator('#addWeekCompact').click();
  await ok(p,'onDay(today()).length===7');
  await p.evaluate(`chooseLanguage('en');addWeekExamples()`);
  await ok(p,'english&&db.tasks.length===38');
  await p.clock.setFixedTime(todayTime('2026-12-20'));
  await p.evaluate(()=>tick());
  await ok(p,`selected===today()&&range(8).every(i=>onDay(add(today(),i)).length>=3)&&onDay(add(today(),7)).length===3`);
  const after=await p.evaluate(()=>copy(db.tasks));
  await p.reload();assert.deepEqual(await p.evaluate(()=>db.tasks),after);n++;
  await p.close();
  const bad=await page(preview,380,700,'zh-CN','{bad');
  await ok(bad,`rescue&&localStorage.getItem(key)==='{bad'`);await bad.close();
  console.log('Narrow old preview, 8 populated dates, reload, manual refill, rollover and recovery passed');
  const verses=[
   ['home','星回于天，数将几终。','The stars return as the year draws to a close.','Book of Rites'],
   ['plan','凡事豫则立，不豫则废。','With foresight, things succeed. Without it, they fail.','Book of Rites'],
   ['timer','逝者如斯夫！不舍昼夜。','Time flows like this river, ceaseless day and night.','Analects'],
   ['days','如月之恒，如日之升。','Like the waxing moon, like the rising sun.','Book of Songs'],
   ['settings','工欲善其事，必先利其器。','To do fine work, first sharpen your tools.','Analects']
  ];
  for(const [url,width,height] of [[preview,390,810],[app,320,568],[app,740,360]]){
   const q=await page(url,width,height,'en-US');
   const channel=await q.context().newCDPSession(q);
   const move=(type,y)=>channel.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x:78,y,id:1}]});
   for(const [pageId,cn,en,source] of verses){
    await q.evaluate(id=>{stopPull();go(id);main.scrollTop=0},pageId);
    if(width===320)await q.evaluate(()=>document.documentElement.style.setProperty('--scale','1.28'));
    await move('Start',57);await move('Move',91);await move('Move',161);
    await ok(q,`$('pullNotice').dataset.state==='ready'&&$('pullVerse').innerText==='${cn}'&&$('pullTranslation').innerText==='${en}'&&$('pullSource').innerText==='${source}'`);
    await ok(q,`(()=>{
     const r=$('pullNotice').getBoundingClientRect(),m=main.getBoundingClientRect();
     return Math.abs(r.bottom-m.top)<1.1&&['pullVerse','pullTranslation','pullSource','pullState'].every(id=>{
      const b=$(id).getBoundingClientRect();
      return b.top>=r.top&&b.bottom<=r.bottom&&b.width>0&&b.height>0&&$(id).scrollWidth<=$(id).clientWidth+1
     })
    })()`);
    if(url===preview&&pageId==='home')await snap(q,'bilingual');
    await move('End');await ok(q,`$('pullNotice').dataset.state==='done'&&pg==='${pageId}'&&$('pullTranslation').textContent==='${en}'`);
   }
   await q.evaluate(`stopPull();chooseLanguage('zh');go('home')`);
   await move('Start',57);await move('Move',90);await move('Move',176);
   await ok(q,`$('pullTranslation').hidden&&$('pullSource').textContent==='《礼记·月令》'&&$('pullNotice').offsetHeight===90`);
   await move('End');await q.close()
  }
  assert.deepEqual(errors,[]);console.log(n,'preview and bilingual refresh checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
