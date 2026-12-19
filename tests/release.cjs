
const {chromium}=require('playwright'), {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const apk=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const preview=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.3.1-preview.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 const errors=[];let count=0,p;
 async function fresh(locale){
  p=await b.newPage({locale,viewport:{width:360,height:780},reducedMotion:'reduce'});
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  p.setDefaultTimeout(5000)
 }
 const run=s=>p.evaluate(s);
 async function check(s){assert.ok(await run(s),s);count++}
 const click=s=>p.locator(s).first().click();
 await fresh('zh-HK');
 await p.addInitScript(()=>{
  const s=localStorage;
  window.Rixu={
   load:()=>s.raw||'',revision:()=>+(s.rev||0),
   save:(d,r)=>{if(window.full||window.locked||+r!==+(s.rev||0))return false;s.raw=d;s.rev=r+1;return true},
   checked:r=>{if(window.stale||window.locked||r!==+s.rev)return false;s.good=JSON.stringify({at:Date.now(),data:s.raw});return true},
   hasCheckpoint:()=>!!s.good,checkpoint:()=>s.good||'',isolate:()=>{window.locked=true},
   restore:(d,r)=>{if(window.full||r!==+s.rev)return false;if(window.locked)s.archive=s.raw;window.locked=false;return window.Rixu.save(d,r)},
   exportDoc:(kind,data)=>window.output={kind,data},undoAt:()=>0,discard(){},acceptFiles:()=>true,pendingImport:()=>window.pending,
   language:()=>s.lang||'system',setLanguage:m=>{if(window.full)return false;s.lang=m;return true},systemLanguage:()=>navigator.language,
   mono:()=>performance.now(),boot:()=>1,night:()=>false,theme(){},focusMode(){},photo:()=>'',allowed:()=>true,exact:()=>true,report:()=>'',autoInfo:()=>'',widgetIds:()=>'[]',check(){}
  };
 });
 try{
 await p.goto(apk);
 await check(`readyUI&&!rescue&&!failedWrite&&!english&&languageMode==='system'&&JSON.parse(localStorage.good).data===localStorage.raw`);
 await run(`go('settings');window.before=localStorage.raw`);
 await check(`!!document.querySelector('main header #language')&&document.querySelectorAll('main [onclick="storageForm()"]').length===1`);
 await click('#language');await check(`document.querySelector('[data-lang="system"]').getAttribute('aria-pressed')==='true'`);
 await run('window.full=true');await click('[data-lang=en]');await check(`!english&&modalKind==='language'`);
 await run('window.full=false');await click('[data-lang=en]');
 await check(`english&&document.documentElement.lang==='en'&&localStorage.raw===before&&main.innerText.includes('Backup & restore')`);
 await p.reload();
 await check(`english&&languageMode==='en'&&!rescue`);
 await check(`(()=>{const r=interpret('Meeting tomorrow at 3pm, 15 min before');return r.name==='Meeting'&&r.date===add(today(),1)&&r.start==='15:00'&&r.lead===15})()`);
 await check(`(()=>{const r=interpret('Read every Friday at 08:30 for 45 minutes');return r.name==='Read'&&r.finish==='09:15'&&r.repeat==='weekly'&&r.days[0]===4})()`);
 await run(`go('settings');languageSheet();chooseLanguage('system');go('plan');taskForm();$('name').value='周末读书';$('note').value='Draft #1';window.full=true;window.oldRaw=localStorage.raw;saveTask('',today())`);
 await check(`!english&&failedWrite&&!$('saveIssue').hidden&&modalKind==='task'&&val('note')==='Draft #1'&&!db.tasks.length&&localStorage.raw===oldRaw`);
 await click('#retrySave');await check(`!!failedWrite&&localStorage.raw===oldRaw&&val('name')==='周末读书'&&goBack()`);
 await click('#backEdit');await check(`!failedWrite&&modalKind==='task'&&val('note')==='Draft #1'&&!db.tasks.length`);
 await run(`saveTask('',today());window.full=false`);await click('#retrySave');
 await check(`!failedWrite&&!modalKind&&db.tasks.length===1&&db.tasks[0].name==='周末读书'&&JSON.parse(localStorage.raw).tasks[0].note==='Draft #1'`);
 await run(`go('settings');editGroup();$('groupName').value='采购';window.full=true;decide(true)`);
 await check(`!!failedWrite&&val('groupName')==='采购'`);await click('#backEdit');
 await check(`isShown($('question'))&&val('groupName')==='采购'`);
 await run('window.full=false;decide(true)');await check(`pref().groups.filter(g=>g.name==='采购').length===1`);
 await run(`go('settings');widgetForm('plan');window.full=true;window.sizeBefore=draft.size;liveStyle('size',sizeBefore+1)`);
 await check(`!!failedWrite&&draft.size===sizeBefore+1&&pref().widgets.plan.size===sizeBefore`);
 await run('window.full=false;retrySave()');
 await check(`!failedWrite&&modalKind==='widget'&&pref().widgets.plan.size===sizeBefore+1&&draft.size===sizeBefore+1`);
 await run(`closeSheet();go('days');dayForm();$('name').value='纪念日';$('alertOn').checked=true;$('alertDate').value='2020-01-01';$('alert').value='08:00';window.full=true;saveDate('')`);
 await check(`!!failedWrite&&modalKind==='date'&&val('name')==='纪念日'&&!db.dates.length&&!$('toast').textContent.includes('时间已过')`);
 await run(`window.full=false;retrySave();db.trash.unshift({list:'timers',at:Date.now(),x:db.timers.pop()});save();trashForm();window.full=true;recover(0)`);
 await check(`!!failedWrite&&modalKind==='trash'&&db.trash.length===1&&db.timers.length===3&&$('toast').textContent!=='已恢复'`);
 await run(`window.full=false;retrySave()`);
 await check(`!failedWrite&&db.trash.length===0&&db.timers.length===4&&db.dates.length===1`);
 await run(`go('plan');taskForm();$('name').value='另一条';localStorage.rev=rev+1;const other=JSON.parse(localStorage.raw);other.tasks[0].name='同步修改';localStorage.raw=JSON.stringify(other);saveTask('',today())`);
 await check(`!!failedWrite&&!$('retrySave')&&JSON.parse(localStorage.raw).tasks[0].name==='同步修改'`);
 await click('#backEdit');await check(`val('name')==='另一条'&&db.tasks[0].name==='同步修改'&&db.tasks.length===1`);
 await run(`window.stale=true;saveTask('',today())`);await check(`copyStale&&!failedWrite&&JSON.parse(localStorage.raw).tasks.length===2`);
 await run(`storageForm()`);await check(`$('inside').innerText.includes('恢复副本未更新')`);
 await run(`window.stale=false;checkpoint();closeSheet();localStorage.raw='{"version":3,'`);await p.reload();
 await check(`rescue&&locked&&!$('rescue').hidden&&shell.hidden&&!!$('lastGood')&&!!$('salvage')&&!save()&&localStorage.raw==='{"version":3,'`);
 await click('#salvage');await check(`output.kind==='original'&&output.data===localStorage.raw`);
 await click('#language');await click('[data-lang=en]');
 await check(`rescue&&english&&$('rescue').innerText.includes('Emergency recovery')`);
 await click('#lastGood');await check(`modalKind==='restore'&&rescue&&staged.doc.tasks.length===2&&locked`);
 await run('closeSheet()');await check(`rescue&&locked&&!staged&&localStorage.raw==='{"version":3,'`);
 await run('useCheckpoint();window.full=true;commitImport()');
 await check(`rescue&&locked&&!!staged&&localStorage.raw==='{"version":3,'&&modalKind==='restore'`);
 await run('window.full=false;commitImport()');
 await check(`!locked&&!rescue&&!shell.hidden&&readyUI&&english&&db.tasks.length===2&&localStorage.archive==='{"version":3,'`);
 await p.reload();await check(`!rescue&&db.tasks[1].name==='另一条'&&db.tasks[0].note==='Draft #1'&&english`);
 await p.close();
 await fresh('en-US');await p.goto(preview);
 await check(`english&&languageMode==='system'&&!rescue&&!failedWrite`);
 await run(`go('settings');languageSheet();chooseLanguage('zh')`);await p.reload();
 await check(`!english&&languageMode==='zh'&&!rescue`);
 await run(`localStorage.setItem(key,'{"version":3}');localStorage.setItem(snapshotKey,'invalid')`);await p.reload();
 await check(`rescue&&!!$('rescueImport')&&!$('lastGood')&&localStorage.getItem(key)==='{"version":3}'`);
 async function upload(data){
  const [picker]=await Promise.all([p.waitForEvent('filechooser'),click('#rescueImport')]);
  await picker.setFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'rixu-offline-2',kind:'backup',at:Date.now(),data,assets:{}}))})
 }
 await upload('{}');await p.waitForFunction(()=>!$('toast').hidden);
 await check(`rescue&&!staged&&localStorage.getItem(key)==='{"version":3}'`);
 await upload(await run(`JSON.stringify(initial())`));await p.waitForFunction(()=>!!staged);
 await run('commitImport()');
 await check(`!rescue&&readyUI&&db.timers.length===4&&Object.keys(localStorage).some(k=>k.startsWith(key+'-damaged-')&&localStorage.getItem(k)==='{"version":3}')`);
 await p.reload();await check(`!rescue&&db.tasks.length===0&&!english&&JSON.parse(localStorage.getItem(snapshotKey)).data===localStorage.getItem(key)`);
 await run(`localStorage.removeItem(key)`);await p.reload();await check(`rescue&&!localStorage.getItem(key)&&!!$('lastGood')`);
 await run(`useCheckpoint();commitImport()`);await check(`!rescue&&readyUI&&db.timers.length===4`);
 assert.deepEqual(errors,[]);console.log(count,'release checks passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
