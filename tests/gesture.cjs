
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,args:['--disable-background-networking','--disable-component-update']});
const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
p.on('pageerror',e=>console.log('ERROR',e));
p.setDefaultTimeout(4000);
await p.goto(pathToFileURL(process.env.TEST_INDEX||path.join(__dirname,'../app/src/main/assets/index.html')).href);
await p.locator('[aria-label=添加待办]').tap();await p.fill('#name','排程');await p.locator('.sheetfoot .primary').tap();
const drag=async(selector,x,y)=>{
 let box=await p.locator(selector).first().boundingBox();
 await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
 await p.mouse.move(x,y,{steps:12});await p.waitForTimeout(100);await p.mouse.up();await p.waitForTimeout(350);
};
const base=(await p.locator('.column').first().boundingBox()).y;
await drag('.grip',160,base+72);
assert.equal(await p.evaluate('db.tasks[0].start'),'08:00');
await drag('.resize',160,base+180);
assert.equal(await p.evaluate('db.tasks[0].finish'),'09:30');
await p.touchscreen.tap(180,base+216);
assert.equal(await p.evaluate(`val('start')`),'10:00');
await p.locator('.sheethead button').click();
await p.locator('nav button').last().tap();await p.getByText('我的计日',{exact:true}).tap();
const data=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
await p.setInputFiles('#file',{name:'test.png',mimeType:'image/png',buffer:data});
await p.waitForFunction('widget().photo && photoURL.length>0');
await p.getByText('移除图片').tap();assert.equal(await p.evaluate('widget().photo'),false);
await p.locator('.sheethead button').tap();
await p.evaluate(`for(let i=0;i<3;i++)visibilityChange(pageIds[i])`);await p.reload();
assert.equal(await p.evaluate('pg'),'settings');
console.log('Passed drag, resize, slot, picture set/remove and hidden pages');
await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})

