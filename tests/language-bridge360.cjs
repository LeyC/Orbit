const {chromium}=require("playwright"),{pathToFileURL}=require("node:url"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true});
 try{
  const errors=[],p=await browser.newPage({locale:'zh-CN',viewport:{width:375,height:800},reducedMotion:'reduce'});
  p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
  const s=localStorage;
  window.Rixu={
   load:()=>s.raw||'',revision:()=>+(s.rev||0),
   save:(d,r)=>{if(window.full||window.locked||+r!==+(s.rev||0))return false;s.raw=d;s.rev=r+1;return true},
   checked:r=>{if(window.stale||window.locked||r!==+s.rev)return false;s.good=JSON.stringify({at:Date.now(),data:s.raw});return true},
   hasCheckpoint:()=>!!s.good,checkpoint:()=>s.good||'',isolate:()=>{window.locked=true},
   restore:(d,r)=>{if(window.full||r!==+s.rev)return false;if(window.locked)s.archive=s.raw;window.locked=false;return window.Rixu.save(d,r)},
   exportDoc:(kind,data)=>window.output={kind,data},undoAt:()=>0,discard(){},acceptFiles:()=>true,pendingImport:()=>window.pending,
   language:()=>s.lang||'system',setLanguage:m=>{if(window.full)return false;s.lang=m;return true},systemLanguage:()=>window.os||navigator.language,
   mono:()=>performance.now(),boot:()=>1,night:()=>false,theme(){},focusMode(){},photo:()=>'',allowed:()=>true,exact:()=>true,report:()=>'',autoInfo:()=>'',widgetIds:()=>'[]',check(){}
  };
  });
  await p.goto(pathToFileURL(process.env.TEST_INDEX||require('node:path').join(__dirname,'../app/src/main/assets/index.html')).href);
  const codes=['fr','de','es','ja','ko','zh-Hant','zh','en'];
  for(let i=0;i<codes.length;i++){
   const result=await p.evaluate(([curr,next])=>{
    if(!readyUI||rescue||failedWrite||!N)return ['bad UI'];
    go('settings');
    const old=localStorage.raw;
    window.os=curr;chooseLanguage('system');window.dispatchEvent(new Event('languagechange'));
    if(locale!==curr||main.querySelector('header h1').innerText!==names.settings)return ['bad sync'];
    languageSheet();window.full=true;chooseLanguage(next);window.full=false;
    if(locale!==curr||languageMode!=='system'||!modalKind||N.language()!=='system')return ['failed commit lost earlier choice'];
    chooseLanguage(curr);window.os=next;window.dispatchEvent(new Event('languagechange'));
    if(locale!==curr||N.language()!==curr||localStorage.raw!==old)return ['changed manual setting or rewrote data'];
    for(let q=0;q<3;q++){
     chooseLanguage(next);go('timer');go('days');go('plan');go('home');go('settings');chooseLanguage(curr)
    }
    return [locale,N.language(),localStorage.raw===old]
   },[codes[i],codes[(i+1)%codes.length]]);
   assert.deepEqual(result,[codes[i],codes[i],true]);await p.reload();
   assert.equal(await p.evaluate(()=>readyUI&&!rescue&&!failedWrite&&locale),codes[i]);
   console.log(codes[i],'OS change, blocked write, manual change, rapid redraw, reload OK')
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
