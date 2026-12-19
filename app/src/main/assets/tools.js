'use strict';
function searchButton(k){return btn('search',ui('搜索','Search')+' '+names[k],`searchSheet('${k}')`,'ib light findBtn',20)}
// Return the nearest actual occurrence on or beyond ref in the requested
// direction. Walk recurrence slots, not every empty date between events.
function directionalOccurrence(x,ref,dir){
 if(!validDate(ref))return '';
 const forward=dir>0;
 if(!x.repeat||x.repeat==='none'){
  return (forward?x.date>=ref:x.date<=ref)&&occurs(x,x.date)?x.date:''
 }
 const skips=(x.skip||[]).length;
 let date=forward&&ref<x.date?x.date:!forward&&x.until&&ref>x.until?x.until:ref;
 if(date<x.date||x.until&&date>x.until)return '';
 if(x.repeat==='monthly'||x.repeat==='yearly'){
  const stride=x.repeat==='yearly'?12:1;
  const months=(+date.slice(0,4)- +x.date.slice(0,4))*12+(+date.slice(5,7)- +x.date.slice(5,7));
  let n=Math.floor(months/stride)*stride;
  for(let i=0;i<skips+2&&n>=0;i++,n+=stride*dir){
   const d=monthShift(x.date,n);
   if(!validDate(d))break;
   if((forward?d>=date:d<=date)&&occurs(x,d))return d
  }
 }else{
  const step=x.repeat==='interval'?Math.max(1,x.every||1):1;
  const offset=delta(date,x.date)%step;
  if(offset)date=add(date,forward?step-offset:-offset);
  const span=x.repeat==='weekly'||x.repeat==='work'?7:1;
  for(let i=0;i<(skips+1)*span&&validDate(date)&&date>=x.date&&(!x.until||date<=x.until);i++,date=add(date,step*dir)){
   if(occurs(x,date))return date
  }
 }
 return ''
}
function findOccurrence(x,ref){
 return directionalOccurrence(x,ref,1)||directionalOccurrence(x,ref,-1)||x.date
}
function nearPlanDay(base,dir){
 const ref=add(base,dir);
 if(!validDate(ref))return '';
 let best='';
 for(const x of db.tasks){
  if(!inCurrentGroup(x))continue;
  const d=directionalOccurrence(x,ref,dir);
  if(d===ref)return d;
  if(d&&(!best||(dir>0?d<best:d>best)))best=d
 }
 return best
}
function searchSheet(k){
 cancelCardTap();
 const plan=k==='plan',timer=k==='timer';
 const hint=plan?ui('名称、备注、分类或日期','Name, note, category or date'):timer?ui('名称或计时方式','Name or timer mode'):ui('名称、日期或计日方式','Name, date or type');
 showSheet('lookup',ui('搜索','Search')+' '+names[k],`<div class="queryBox">${icon('search',19)}<input id="findText" type="search" autocomplete="off" placeholder="${hint}"></div><div class="queryInfo" aria-live="polite"></div><div id="matches"></div><button id="moreHits" class="link">${ui('更多结果','Show more')}</button>`);
 const input=$('findText'),list=$('matches'),more=$('moreHits');
 let hits=[],limit;
 function next(){
  for(const {x,day,sub} of hits.slice(limit,limit+40)){
   const row=document.createElement('button');
   row.className='line hit';row.innerHTML=`<i style="${ink(plan?taskColor(x):x.color)}" class="dot"></i><b>${esc(x.name)}<small>${esc(sub)}</small></b>${icon('right',17)}`;
   row.onclick=()=>{
    closeSheet();
    if(plan){selected=day;view='day';byTime=false;showDone=complete(x,day);groupFilter='';expanded=false}
    if(!plan&&!timer)sortDays=false;
    draw(true);
    const target=main.querySelector(`[data-id="${x.id}"]`);
    if(target){
     target.scrollIntoView({block:'center',behavior:canMove()?'smooth':'auto'});
     target.classList.add('located');setTimeout(()=>target.classList.remove('located'),2200)
    }else if(plan&&byID(db.tasks,x.id))taskForm(x.id,!!x.start,x.date)
   };
   list.appendChild(row)
  }
  limit+=40;more.hidden=limit>=hits.length
 }
 function find(){
  const norm=t=>String(t).normalize('NFKC').toLowerCase();
  const words=norm(input.value.trim()).split(/\s+/),specific=words.find(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&validDate(d));
  hits=[];limit=0;list.innerHTML='';$('inside').scrollTop=0;
  if(plan&&!norm(input.value).trim()){
   more.hidden=true;modal.querySelector('.queryInfo').textContent='';return
  }
  for(const x of (plan?db.tasks:timer?allTimers():db.dates)){
   let day='',sub='';
   if(plan){
    day=findOccurrence(x,specific||selected);
    sub=[day,x.start,(groupBy(x.group||'')||{}).name,x.note].filter(Boolean).join(' · ')
   }else if(timer)sub=modeNames[x.kind]+' · '+face(snap(x));
   else {day=targetOf(x);sub=(x.mode==='up'?ui('正计日','Days since'):ui('倒计日','Countdown'))+' · '+day+(x.annual?' · '+ui('每年','Annual'):'')}
   const full=norm([x.name,x.date||'',sub].join(' '));
   if(words.every(w=>full.includes(w)))hits.push({x,day,sub,rank:norm(x.name).startsWith(words[0])?0:1})
  }
  hits.sort((a,b)=>a.rank-b.rank||(plan?Math.abs(delta(a.day,selected))-Math.abs(delta(b.day,selected)):0));
  modal.querySelector('.queryInfo').textContent=hits.length?countLabel(hits.length,'项','result')+' · '+ui('点按定位','Tap to locate'):ui('没有找到匹配的内容','No matches');
  next()
 }
 input.oninput=find;input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&list.firstElementChild)list.firstElementChild.click()};
 more.onclick=next;find();input.focus()
}
const colorRows=[
 'FFFFFF F1F5F9 D7DEE9 94A3B8 64748B 475569 1E293B 000000',
 'FEE2E2 FFEDDC FFF6CA E1F6DE CCFAF1 DFEFFF EDE7FF FCE2F1',
 'FFC7C3 FFD3A3 FFF08B C0EEA3 99E8DA A8D2FF D3C1FF FFB6D7',
 'FF8783 FFAD62 FBD554 89D67F 4ECDB9 70ACFF AF94F6 F78DB3',
 'FA5358 F28135 EAB308 4DA75D 009EAA 3476E9 845FE0 E95591',
 'D33845 CE601F B78316 288048 0F827B 244AB2 6C42BD C12C70',
 'A52235 983D18 815311 216343 125F5E 1E3989 482888 952451',
 '691B27 542813 4A3218 163E2C 123F46 142948 2B2354 511D39'
].join(' ').split(' ').map(h=>'#'+h.toLowerCase());
function colorField(k,name,hex){
 return `<div class="field toneField"><span>${name}</span><input type="hidden" id="${k}" value="${esc(hex)}"><button id="pick_${k}" aria-label="${name}" onclick="openPalette('${k}')"><i style="background:${hex}"></i><b>${hex.toUpperCase()}</b>${icon('right',14)}</button></div>`
}
const rgbOf=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const hexOf=rgb=>'#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
function fromHSV(h,s,v){
 return hexOf([5,3,1].map(n=>{let k=(n+h/60)%6;return 255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))}))
}
function toHSV(hex,previous=0){
 const [r,g,b]=rgbOf(hex).map(n=>n/255);
 const v=Math.max(r,g,b),d=v-Math.min(r,g,b);
 const h=d?60*((6+(v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d))%6):previous;
 return [h,v?d/v:0,v]
}
function contrastPair(a,b){
 const light=c=>rgbOf(c).map(t=>t/255).map(t=>t<=.04045?t/12.92:Math.pow((t+.055)/1.055,2.4)).reduce((v,t,i)=>v+t*[.2126,.7152,.0722][i],.05);
 return Math.max(light(a)/light(b),light(b)/light(a))
}
function rememberColor(c){pref().recentColors=[c,...(pref().recentColors||[]).filter(x=>x!==c)].slice(0,8)}
function openPalette(k){
 const original=val(k).toLowerCase(),widget=modalKind==='widget',title=$('pick_'+k).getAttribute('aria-label');
 const studio=modalKind==='arrivalStyle';
 const text=['fg','accent','primary','fin_fg','fin_accent'].includes(k);
 const mate=studio?(text?arrivalDraft.bg:arrivalDraft.fg):widget?(text?draft.bg:draft.fg):val(text?'canvas':'primary');
 let cur=original,[h,s,v]=toHSV(cur);
 const swatch=c=>`<button type="button" aria-label="${c}" data-tone="${c}" style="background:${c}"></button>`;
 const recent=(pref().recentColors||[]).slice(0,8);
 askFirst(title,`<section id="colorStudio">
 <div class="palettePreview">
  <button id="originColor" aria-label="${ui('还原原色','Restore original color')}">${icon('reset',17)}<i style="background:${original}"></i></button>
  <div id="paintTest" role="img"></div>
  <div class="colorRatio"><small>${ui('对比度','Contrast')}</small><b id="contrastValue"></b></div>
 </div>
 <div class="segments wide"><button id="showGrid" class="chosen">${ui('色板','Swatches')}</button><button id="showSpectrum">${ui('色谱','Spectrum')}</button></div>
 <div id="swatchGrid" class="swatchGrid">${colorRows.map(swatch).join('')}</div>
 <div id="spectrum" hidden><div id="shade" tabindex="0" aria-label="${ui('饱和度和明度','Saturation and brightness')}"><i></i></div><input id="hueBar" aria-label="${ui('色相','Hue')}" type="range" min="0" max="359" step="1"></div>
 ${recent.length?`<div class="recentGroup"><small>${ui('最近使用','Recently used')}</small><div class="swatchGrid recent">${recent.map(swatch).join('')}</div></div>`:''}
 <div class="codes"><label><span>HEX</span><input type="text" id="hexCode" maxlength="7" spellcheck="false" autocomplete="off"></label>${['R','G','B'].map(n=>`<label><span>${n}</span><input id="channel${n}" type="number" min="0" max="255" inputmode="numeric"></label>`).join('')}</div>
 </section>`,ui('使用颜色','Use color'),()=>{
  if($('yes').disabled)return false;
  const button=$('pick_'+k);
  $(k).value=cur;button.querySelector('i').style.background=cur;button.querySelector('b').textContent=cur.toUpperCase();
  if(widget){
   rememberColor(cur);draft[k]=cur;sample();
   if(!commitWidget())return false
  }else if(studio)tweakFinish(k.slice(4),cur);else previewTheme();
 });
 const shade=$('shade'),code=$('hexCode'),rgb=['R','G','B'].map(n=>$('channel'+n)),panel=$('colorStudio');
 function invalid(el){$('yes').disabled=true;el.setAttribute('aria-invalid','true')}
 function paint(keep){
  $('yes').disabled=false;
  for(const el of [code,...rgb])el.removeAttribute('aria-invalid');
  if(keep!==code)code.value=cur.toUpperCase();
  rgbOf(cur).forEach((x,i)=>{if(keep!==rgb[i])rgb[i].value=x});
  shade.style.backgroundColor=`hsl(${h},100%,50%)`;
  shade.firstElementChild.style.cssText=`left:${s*100}%;top:${(1-v)*100}%;background:${cur}`;
  $('hueBar').value=Math.round(h);
  for(const btn of panel.querySelectorAll('[data-tone]'))btn.setAttribute('aria-pressed',btn.dataset.tone===cur);
  const preview=$('paintTest'),ratio=contrastPair(cur,mate);
  preview.style.background=cur;
  preview.setAttribute('aria-label',ui('已选颜色 ','Selected color ')+cur.toUpperCase());
  $('contrastValue').textContent=ratio.toFixed(1)+':1'
 }
 function set(hex,keep){cur=hex.toLowerCase();[h,s,v]=toHSV(cur,h);paint(keep)}
 $('originColor').onclick=()=>set(original);
 for(const btn of panel.querySelectorAll('[data-tone]'))btn.onclick=()=>set(btn.dataset.tone);
 function mode(grid){
  $('showGrid').classList.toggle('chosen',grid);$('showSpectrum').classList.toggle('chosen',!grid);
  $('spectrum').hidden=grid;$('swatchGrid').hidden=!grid
 }
 $('showGrid').onclick=()=>mode(true);$('showSpectrum').onclick=()=>mode(false);
 code.oninput=()=>{
  let hex=code.value.trim().replace(/^#/,'');
  if(/^[a-f0-9]{3}$/i.test(hex))hex=[...hex].map(t=>t+t).join('');
  if(!/^[a-f0-9]{6}$/i.test(hex))return invalid(code);
  set('#'+hex,code)
 };
 for(const el of rgb)el.oninput=()=>{
  const bad=rgb.find(e=>!/^\d{1,3}$/.test(e.value)||+e.value>255);
  if(bad)return invalid(bad);
  set(hexOf(rgb.map(e=>+e.value)),el)
 };
 for(const el of [code,...rgb])el.onfocus=()=>el.select();
 function hsv(){cur=fromHSV(h,s,v);paint()}
 $('hueBar').oninput=e=>{h=+e.target.value;hsv()};
 const clamp=x=>Math.min(1,Math.max(0,x));
 const point=e=>{
  const r=shade.getBoundingClientRect();
  s=clamp((e.clientX-r.left)/r.width);v=1-clamp((e.clientY-r.top)/r.height);hsv()
 };
 shade.onpointerdown=e=>{e.preventDefault();shade.setPointerCapture(e.pointerId);point(e)};
 shade.onpointermove=e=>{if(shade.hasPointerCapture(e.pointerId))point(e)};
 shade.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();s=clamp(s+({ArrowLeft:-.01,ArrowRight:.01}[e.key]||0));v=clamp(v+({ArrowDown:-.01,ArrowUp:.01}[e.key]||0));hsv()
 };
 paint()
}
function previewTheme(){
 const bg=val('canvas'),fg=val('primary'),box=$('customDemo');
 box.style.background=bg;box.style.color=fg;
 box.querySelector('i').style.background=fg;
 box.querySelector('i').style.color=lum(fg)>155?'#142c26':'#fff';
 const ratio=contrastPair(bg,fg);
 $('contrastHint').textContent=ui('文字与背景对比度 ','Text contrast ')+ratio.toFixed(1)+':1'+(ratio<4.5?ui(' · 建议加大明暗差异',' · Try more contrast'):'')
}
function saveCustom(){
 const p=pref();p.canvas=val('canvas');p.primary=val('primary');p.theme=8;
 rememberColor(p.canvas);rememberColor(p.primary);
 if(save()){closeSheet();draw()}
}
function customForm(){
 const p=pref();
 showSheet('custom',ui('自选配色','Custom colors'),`<div id="customDemo"><div><small>${ui('今天','Today')}</small><h2>${ui('我的日程','My schedule')}</h2></div><i>${icon('plus',22)}</i></div>
 <div class="two colors">${colorField('canvas',ui('背景色','Background'),p.canvas||'#f5f6f1')}${colorField('primary',ui('主题色','Accent'),p.primary||'#1d5947')}</div>
 <p id="contrastHint" class="tip"></p>`,`<button class="primary" onclick="saveCustom()">${ui('应用','Apply')}</button>`);
 previewTheme()
}
