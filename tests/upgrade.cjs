
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('path'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.3.0-preview.html')).href;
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


 const previous=pathToFileURL(process.env.PREVIOUS_PREVIEW||path.resolve('Rixu-2.0-preview.html')).href;
 await page.goto(previous);await ok('db.version===2&&db.dates.length===3&&db.tasks.length===10');
 await e(`go('home');movePart(0,1);closeSheet();pref().columns=1;pref().widgets.days.radius=8;pref().off=['quick'];db.timers[0].name='旧版计时';save()`);
 const old=await e('copy(db)');
 const download=page.waitForEvent('download');await e("exportDoc('backup')");
 const doc=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
 page=await newPage();await page.goto(url);
 await page.evaluate(d=>reviewImport(d),doc);
 await ok(`modalKind==='restore'&&db.tasks.length===0`);await click('.sheetfoot .primary');
 await page.reload();
 await ok(`db.version===3&&db.tasks.length===10&&db.dates.length===3&&db.timers[0].name==='旧版计时'&&pref().widgets.days.radius===8&&pref().columns===1`);
 await ok(`pref().off.join()==='quick,focus,featured'&&pref().groups.length===4`);
 const imported=await e('copy(db)');
 assert.deepEqual(imported.prefs.modules.slice(0,6),old.prefs.modules);n++;
 assert.deepEqual(imported.tasks.map(t=>[t.id,t.name,t.start,t.finish,t.lead,t.done]),old.tasks.map(t=>[t.id,t.name,t.start,t.finish,t.lead,t.done]));n++;
 page=await newPage();
 await page.addInitScript(old=>{
  let data=JSON.stringify(old),rev=1;
  window.Rixu={revision:()=>rev,load:()=>data,save:(raw,r)=>{if(rev!==r)return false;data=raw;rev++;return true},
   mono:()=>performance.now(),boot:()=>10,night:()=>false,theme(){},focusMode(){},photo(){return ''},allowed:()=>true,exact:()=>true,report:()=>'',autoInfo:()=>'',widgetIds:()=>'[]',check(){},discard(){}};
 },old);
 await page.goto(url);
 await ok(`db.version===3&&JSON.parse(Rixu.load()).version===3&&db.tasks.length===10&&db.timers[0].name==='旧版计时'&&pref().off.join()==='quick,focus,featured'`);
 const upgraded=await e('copy(db)');
 assert.deepEqual(upgraded.tasks,old.tasks);n++;
 assert.deepEqual(upgraded.dates,old.dates);n++;
 assert.deepEqual(upgraded.timers,old.timers);n++;
 assert.deepEqual(upgraded.prefs.modules.slice(0,6),old.prefs.modules);n++;
 assert.deepEqual(logs,[]);console.log('Passed',n,'new checks');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
