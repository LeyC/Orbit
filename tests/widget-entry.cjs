
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const file=pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href;
const baseline=process.argv.includes('--baseline');
async function run(browser,width,height,placed,count,withImages,rate=1){
 const p=await browser.newPage({locale:'zh-CN',viewport:{width,height},isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(8500);
 const cdp=await p.context().newCDPSession(p);await cdp.send('Performance.enable');
 if(rate>1)await cdp.send('Emulation.setCPUThrottlingRate',{rate});
 const layouts=async()=> (await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='LayoutCount').value;
 await p.addInitScript(placed=>{
  let raw='',revision=0;
  window.reads={ids:0,photo:0,saves:0};
  window.Rixu={
   load:()=>raw,revision:()=>revision,save:(data,r)=>{if(r!==revision)return false;revision++;raw=data;reads.saves++;return true},
   mono:()=>performance.now(),boot:()=>7,night:()=>false,theme(){},allowed:()=>true,exact:()=>true,autoInfo:()=>'',report:()=>'',focusMode(){},check(){},
   widgetIds(k){reads.ids++;return JSON.stringify(placed?(k==='plan'?[101,102]:[201,202]):[])},
   photo(){reads.photo++;return window.testPhoto||''}
  };
 },placed);
 await p.goto(file);
 await p.evaluate(({count,withImages})=>{
  const s=today();
  for(let i=0;i<count;i++){
   db.tasks.push({id:'p'+i,name:'测试待办'+i,date:s,repeat:'none',skip:[],done:[],color:1,lead:-1,start:'',finish:''});
   db.dates.push({id:'d'+i,name:'测试计日'+i,date:add(s,i),mode:'down',color:2,annual:false,inclusive:false});
  }
  if(withImages){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=900;
   const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(900,900);
   for(let i=0;i<pixels.data.length;i+=4){pixels.data[i]=(i*61)%256;pixels.data[i+1]=(i>>5)%256;pixels.data[i+2]=(i>>9)%256;pixels.data[i+3]=255}
   ctx.putImageData(pixels,0,0);window.testPhoto=canvas.toDataURL('image/jpeg',.85);
   for(const k of ['plan','days']){
    const a=k==='plan'?db.tasks:db.dates;
    Object.assign(pref().widgets[k],{pic:k,opacity:50,blur:6,order:a.map(t=>t.id).reverse(),omit:a.slice(0,9).map(t=>t.id)});
   }
  }
  save();go('settings');
  window.waitFrames=async()=>{
   await Promise.allSettled(document.getAnimations().map(a=>a.finished));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  };
 },{count,withImages});
 await p.evaluate(()=>waitFrames());
 for(const [i,k] of ['plan','days'].entries()){
  await p.getByText('桌面小组件',{exact:true}).first().tap();
  await p.evaluate(()=>waitFrames());
  const card=p.locator('.widgetCard').nth(i);
  await card.scrollIntoViewIfNeeded();
  await card.evaluate(card=>{
   window.originalBox=card.querySelector('.widgetBox');
   window.originalText=originalBox.innerText;
   window.originalSheet=card.closest('.sheet');
   window.oldHeight=originalSheet.offsetHeight;
   window.originalTop=originalSheet.getBoundingClientRect().top;
   window.before={...reads};
   window.listCalls=0;
   const prev=window.oldWidgetList||(window.oldWidgetList=window.widgetList);window.widgetList=function(...args){listCalls++;return prev.apply(this,args)};
   window.clickStats=null;
   card.addEventListener('click',()=>{
    const start=performance.now(),heights=[],areas=[],tops=[],props=[];
    const measure=()=>{
     const sample=document.querySelector('#sample .widgetBox');
     if(!sample)return;
     heights.push(originalSheet.offsetHeight);areas.push(document.getElementById('widgetControls').offsetHeight);tops.push(originalSheet.getBoundingClientRect().top);
     if(heights.length===1){
      for(const a of originalSheet.getAnimations({subtree:true}))for(const f of a.effect.getKeyframes())for(const key of Object.keys(f))props.push(key);
     }
     if(performance.now()-start<370||originalSheet.getAnimations({subtree:true}).length)requestAnimationFrame(measure);
     else window.clickStats={heights:[...new Set(heights)],areas:[...new Set(areas)],tops,props:[...new Set(props)]}
    };
    requestAnimationFrame(measure);
   },{capture:true,once:true});
  });
  const n=await layouts();
  await card.locator('b').last().tap();
  await p.waitForFunction(()=>window.clickStats!==null);
  const changes=await layouts()-n;
  const stats=await p.evaluate(()=>({
   ...clickStats,ids:reads.ids-before.ids,photos:reads.photo-before.photo,saves:reads.saves-before.saves,lists:listCalls,
   retained:originalBox===document.querySelector('#sample .widgetBox'),same:originalText===document.querySelector('#sample .widgetBox').innerText,
   shell:originalSheet===document.querySelector('#modal .sheet'),kind:wKind,tab:wTab,oldHeight,originalTop,finalHeight:originalSheet.offsetHeight
  }));
  console.log(k,width+'x'+height,'rows='+count,'CPUx'+rate,JSON.stringify({from:stats.oldHeight,to:stats.finalHeight,distinctHeights:stats.heights.length,controlHeights:stats.areas.length,layouts:changes,bridge:stats.ids,photos:stats.photos,lists:stats.lists,reused:stats.retained,animated:stats.props.filter(x=>!['composite','offset','computedOffset','easing'].includes(x))}));
  assert.ok(stats.shell&&stats.same&&stats.kind===k&&stats.tab==='skin'&&!stats.saves);
  if(!baseline){
   assert.ok(stats.retained&&stats.ids===0&&stats.photos===0&&stats.lists===0,'do not fetch or re-render on entry');
   assert.equal(stats.heights.length,1);assert.equal(stats.areas.length,1);
   assert.ok(!stats.props.some(key=>['height','width','top','bottom','left','right','maxHeight'].includes(key)));
   assert.ok(stats.props.includes('transform'),'keep the transition');
   if(stats.oldHeight===stats.finalHeight)assert.ok(stats.tops.every(y=>Math.abs(y-stats.originalTop)<1),'keep the header steady');
   if(withImages&&count>9)assert.ok(await p.evaluate(n=>$('sample').innerText.includes(String(n)),count-1),'reverse sort before pagination');
   for(let j=1;j<stats.tops.length;j++)assert.ok(stats.tops[j]<=stats.tops[j-1]+1,'sheet reversed');
   if(placed){
    const instance=k==='plan'?'w101':'w201';
    await p.selectOption('#instance',instance);
    assert.equal(await p.evaluate(()=>wId),instance);
   }
   await p.locator('#tab-picture').tap();
   await p.selectOption('#fill','gradient');await p.locator('#tab-type').tap();await p.locator('#tab-items').tap();await p.locator('#tab-skin').tap();
   assert.equal(await p.evaluate(()=>draft.fill),'gradient');
  }
  await p.locator('#modal .sheethead .ib').tap();await p.locator('#modal').waitFor({state:'hidden'});
 }

 if(!baseline&&placed){
  // A named widget must use its own style, even after the default was cached.
  await p.emulateMedia({reducedMotion:'reduce'});
  for(const [k,key] of [['plan','w101'],['days','w201']]){
   await p.evaluate(({key,k})=>{pref().widgetNames[key]='桌面'+k;save();widgetMenu()},{k,key});
   await p.locator('.namedWidget button:first-child').filter({hasText:'桌面'+k}).tap();
   assert.ok(await p.evaluate(({key,k})=>wKind===k&&wId===key&&draft.fill==='gradient'&&$('sample').innerText.includes('桌面'+k)&&!modal.getAnimations({subtree:true}).length,{key,k}));
   await p.evaluate(()=>closeSheet());
  }
  // Returning from the launcher must refresh the list of widget ids.
  assert.ok(await p.evaluate(()=>{
   widgetMenu();
   Rixu.widgetIds=k=>k==='plan'?'[777]':'[]';
   resumeApp();
   document.querySelector('.widgetCard').click();
   const values=[...$('instance').options].map(o=>o.value);
   closeSheet();return String(values)===',w777';
  }));
  // Don't reuse a stale card after a change in the underlying data.
  assert.ok(await p.evaluate(()=>{
   widgetMenu();const old=document.querySelector('.widgetCard .widgetBox');
   db.tasks.forEach(t=>t.name='新的待办');save();
   document.querySelector('.widgetCard').click();
   const ok=old!==$('sample').querySelector('.widgetBox')&&$('sample').innerText.includes('新的待办');
   closeSheet();return ok;
  }));
  console.log('Named widgets, reduced motion, returning from launcher and refreshed preview passed');
 }
 assert.deepEqual(errors,[]);await p.close()
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-component-update']});
 try{
  await run(browser,390,844,false,0,false);
  await run(browser,390,844,false,300,true,4);
  await run(browser,360,720,true,12,false);
  if(!baseline)await run(browser,740,360,true,18,true);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

