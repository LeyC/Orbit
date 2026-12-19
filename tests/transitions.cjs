
// Run against the packaged screen and the independent offline desktop preview.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const app=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const demo=pathToFileURL(process.env.PREVIEW||path.resolve('Xinghui-3.4.3-preview.html')).href;
async function test(browser,file,isDemo){
 const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const e=s=>p.evaluate(s),tap=q=>p.locator(q).first().tap(),tab=k=>tap('.sampleHead [data-tab="'+k+'"]');
 const assertUI=async s=>assert.ok(await e(s),s);
 await p.goto(file);await e(`go('settings')`);
 await p.evaluate(()=>{
  const $one=q=>document.querySelector(q);
  window.trackFrames=async (fn,ms=360)=>{
   fn();
   const el=$one('#modal .sheet'),samples=[];
   const started=performance.now();
   do{
    const s=getComputedStyle(el),rect=el.getBoundingClientRect();
    samples.push([!el.isConnected,!!$one('#modal').hidden,s.opacity,s.transform,s.animationName,rect.top,rect.height]);
    await new Promise(done=>requestAnimationFrame(done));
   }while(performance.now()-started<ms||(el.getAnimations().length&&performance.now()-started<2400));
   const s=getComputedStyle(el),rect=el.getBoundingClientRect();
   samples.push([!el.isConnected,!!$one('#modal').hidden,s.opacity,s.transform,s.animationName,rect.top,rect.height]);
   return samples;
  };
  const selectors=['#modal .sheet','.sheethead','#inside','.sampleHead','.toolpicker','#sample','#sample .widgetBox','.sampleHead .segments','.sheetfoot','#widgetControls'];
  const geometry=()=>selectors.map(q=>{const r=$one(q).getBoundingClientRect();return [r.left,r.top,r.width,r.height]});
  window.mark=()=>{
   const nodes=selectors.map($one),rects=geometry(),changed=[];
   const records=new MutationObserver(items=>changed.push(...items));
   records.observe($one('#modal'),{attributes:true,attributeFilter:['hidden'],childList:true});
   records.observe($one('#sample'),{childList:true,subtree:true});
   window.checkMark=()=>{
    const valid=nodes.every((node,i)=>node===document.querySelector(selectors[i])&&node.isConnected)&&
     JSON.stringify(geometry())===JSON.stringify(rects)&&!changed.length&&!records.takeRecords().length;
    records.disconnect();return valid;
   };
  };
 });
 for(const name of ['首页布局','日程分类','计时结束界面','桌面小组件','主题与字体','页面外观与顺序','备份与恢复','回收站','计时历史']){
  const frames=await p.evaluate(t=>trackFrames(()=>[...document.querySelectorAll('main .line')].find(b=>b.querySelector('b')?.textContent===t).click()),name);
  // The sheet slides in once and stays opaque. No remount, reverse or height jump.
  const settled=frames[frames.length-1];
  for(const [i,x] of frames.entries()){
   assert.deepEqual(x.slice(0,3),[false,false,'1'],name);assert.ok(Math.abs(x[6]-settled[6])<.01,name);
   if(i)assert.ok(x[5]<=frames[i-1][5]+.5,name);
  }
  assert.ok(frames[0][5]>settled[5]+20,name);
  assert.equal(settled[3],'none',name);
  if(name==='首页布局'){
   await e(`window.panelRef=document.querySelector('.sheet')`);
   await tap('#blocks .widthChoice');await tap('#blocks [aria-label="下移"]');
   await assertUI(`panelRef===document.querySelector('.sheet')&&!modal.hidden`);
   await tap('#blocks .editPart');await assertUI(`getComputedStyle(document.querySelector('.prompt')).animationName==='none'`);
   await tap('#no');
  }
  await tap('.sheethead [aria-label="关闭"]');await p.locator('#modal').waitFor({state:'hidden'});
 }
 // Fill both lists to test panel scrolling in addition to short, empty tabs.
 await e(`for(let i=0;i<28;i++){
  db.tasks.push({id:makeId(),date:today(),name:'待办'+i,color:2,start:'',finish:'',skip:[],done:[],lead:-1,repeat:'none'});
  db.dates.push({id:makeId(),date:today(),name:'计日'+i,color:1,mode:'down',repeat:'none'});
 }save()`);
 const selectors={picture:'#fill',type:'#font',items:'#filter',skin:'#layout'};
 let count=0;
 for(const [kind,id] of [['plan','w101'],['days','w201']]){
  await e(`widgetForm('${kind}','${id}')`);
  await tab('picture');
  const upload=p.waitForEvent('filechooser');
  await tap('.chooseImage button');
  await (await upload).setFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')});
  await p.locator('#zoom').waitFor({state:'attached'});
  await p.selectOption('#fill','gradient');await tab('type');await p.selectOption('#font','monospace');
  await tab('items');await e(`$('widgetControls').scrollTop=395`);await assertUI(`$('widgetControls').scrollTop===395`);
  await tab('picture');await e(`$('widgetControls').scrollTop=45`);await tab('items');
  await assertUI(`$('widgetControls').scrollTop===395`);
  await tab('picture');await assertUI(`$('widgetControls').scrollTop===45&&val('fill')==='gradient'`);
  await tab('type');await assertUI(`val('font')==='monospace'&&!!draft.pic`);
  for(const [width,height] of [[390,844],[320,568],[360,640],[740,360],[412,915],[1030,800]]){
   await p.setViewportSize({width,height});
   await p.selectOption('#dim',width===320?'4':'3');
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await assertUI(`$('widgetControls').clientHeight>=100&&$('widgetControls').scrollWidth<=$('widgetControls').clientWidth+1&&$('inside').scrollHeight<=$('inside').clientHeight+1`);
   for(const next of ['skin','picture','type','items','skin','skin']){
    await e('mark()');await tab(next);
    await assertUI(`checkMark()&&modalKind==='widget'&&!modal.hidden&&wTab==='${next}'&&!!document.querySelector('#widgetControls ${selectors[next]}')&&document.querySelectorAll('.sampleHead .chosen').length===1`);
    count++;
   }
   await e(`mark();for(let i=0;i<40;i++)document.querySelectorAll('.sampleHead [role=tab]')[i%4].click()`);
   await assertUI(`checkMark()&&wTab==='items'&&$('widgetControls').scrollTop===395`);
  }
  await e(`window.baseSheet=modal.firstElementChild;window.head=modal.querySelector('.sampleHead');window.scrollYBefore=$('widgetControls').scrollTop;shiftWidget(8,-1)`);
  await assertUI(`modal.firstElementChild===baseSheet&&head===modal.querySelector('.sampleHead')&&$('widgetControls').scrollTop===scrollYBefore`);
  await tap('[aria-label="命名小组件"]');await p.fill('#newLabel','测试'+kind);await tap('#yes');
  await assertUI(`head===modal.querySelector('.sampleHead')&&wTab==='items'&&widgetName(wId)==='测试${kind}'`);
  await tab('skin');await tap('.presets button:nth-child(2)');
  await assertUI(`head===modal.querySelector('.sampleHead')&&draft.opacity===0&&draft.pic`);
  await tap('.sheetfoot .primary');await p.locator('#modal').waitFor({state:'hidden'});await assertUI(`modal.hidden&&pref().instances.${id}.opacity===0&&pref().instances.${id}.pic`);
  await p.setViewportSize({width:390,height:844});
 }
 await p.reload();await assertUI(`pref().instances.w101.pic&&pref().instances.w201.pic&&pref().widgetNames.w101==='测试plan'&&pref().widgetNames.w201==='测试days'`);
 assert.deepEqual(errors,[]);
 console.log(isDemo?'Preview':'APK UI','9 sheet openings,',count,'tab taps and 480 rapid changes passed');await p.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-component-update']});
 try{await test(browser,app,false);await test(browser,demo,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

