'use strict';
// The select/time control still owns its value, options and change hooks.
// Only the front control is interactive, so WebView cannot open its native list too.
const choiceLayer=$('choices'),choiceSelector='select,input[type="time"]';
let choosing=null;
function choiceName(el){
 if(el.id==='endTone')return ui('铃声','Tone');
 if(el.id==='instance')return ui('桌面小组件','Home widget');
 if(el.id==='dim')return ui('预览尺寸','Preview size');
 const field=el.closest('.field'),label=field&&field.firstElementChild;
 return el.getAttribute('aria-label')||label&&label.textContent.trim()||ui('请选择','Choose an option')
}
function updateChoiceName(el){
 const button=el.parentElement&&el.parentElement.querySelector('.choiceTap');
 if(button)button.setAttribute('aria-label',choiceName(el)+' · '+(el.selectedOptions&&el.selectedOptions[0]&&el.selectedOptions[0].textContent||el.value))
}
function enhanceChoice(el){
 if(el.closest('.choiceShell'))return;
 const shell=document.createElement('span');
 shell.className='choiceShell';
 const button=document.createElement('button');
 button.type='button';button.className='choiceTap';
 button.dataset.for=el.id;button.setAttribute('aria-haspopup','dialog');
 button.innerHTML=icon(el.type==='time'?'clock':'down',17);
 el.tabIndex=-1;el.setAttribute('aria-hidden','true');
 el.replaceWith(shell);shell.append(el,button);
 updateChoiceName(el);
 el.addEventListener('change',()=>updateChoiceName(el));
 button.onclick=e=>{e.preventDefault();openChoices(el)};
 el.addEventListener('mousedown',e=>e.preventDefault());
 el.addEventListener('click',e=>{e.preventDefault();openChoices(el)})
}
const choiceWatcher=new MutationObserver(records=>{
 for(const r of records){
  if(r.target.tagName==='SELECT')updateChoiceName(r.target);
  for(const node of r.addedNodes){
   if(node.nodeType!==1||node.closest('#choices,.choiceShell'))continue;
   if(node.matches(choiceSelector))enhanceChoice(node);
   else if(node.childElementCount)node.querySelectorAll(choiceSelector).forEach(enhanceChoice)
  }
 }
 if(choosing&&!choosing.isConnected)closeChoices()
});
for(const id of ['main','modal','question'])choiceWatcher.observe($(id),{subtree:true,childList:true});
function closeChoices(){
 const el=choosing;choosing=null;
 if(el&&el.id==='endTone')stopSample();
 closeLayer(choiceLayer);
 const trigger=el&&el.isConnected&&el.parentElement.querySelector('.choiceTap');
 if(trigger)trigger.focus({preventScroll:true})
}
function applyChoice(value){
 const el=choosing;if(!el)return;
 closeChoices();
 if(!el.isConnected||el.disabled||el.value===value)return;
 el.value=value;
 el.dispatchEvent(new Event('input',{bubbles:true}));
 el.dispatchEvent(new Event('change',{bubbles:true}))
}
function openChoices(el){
 if(!el.isConnected||el.disabled||choosing||failedWrite||rescue)return;
 stopSample();cancelCardTap();stopPull();
 if(document.activeElement)document.activeElement.blur();
 choosing=el;
 const time=el.type==='time',tone=el.id==='endTone',filter=!time&&!tone&&el.options.length>9;
 choiceLayer.innerHTML=`<section class="choicePanel" role="dialog" aria-modal="true" aria-labelledby="choiceHeading">
 <div class="handle"></div><div class="choiceHeading"><h2 id="choiceHeading">${esc(choiceName(el))}</h2>${btn('close',ui('关闭','Close'),'closeChoices()','ib light',18)}</div>
 ${filter?`<label class="choiceFilter">${icon('search',18)}<input id="filterChoices" type="search" autocomplete="off" placeholder="${ui('搜索选项','Find an option')}"></label>`:''}
 <div class="choiceBody"></div>
 ${time?`<button type="button" class="primary choiceFoot" id="clockCommit">${ui('确定','Done')}</button>`:tone?`<button type="button" class="secondary choiceFoot" id="audioPick" onclick="pickAudio()">${icon('plus',18)}${ui('导入本地音频','Import audio')}</button>`:''}
 </section>`;
 const list=choiceLayer.querySelector('.choiceBody');
 if(!time)list.innerHTML=renderChoices(el);
 if(tone)requestToneLengths(el);
 openLayer(choiceLayer);
 if(time)startWheels(list,el);
 else{
  const on=list.querySelector('.choiceRow[aria-checked=true]');
  if(on){list.scrollTop=Math.max(0,on.offsetTop-list.clientHeight*.38);on.focus({preventScroll:true})}
  if(filter)$('filterChoices').oninput=()=>{
   const key=val('filterChoices').toLocaleLowerCase();let count=0;
   for(const row of list.querySelectorAll('.choiceRow')){
    row.hidden=!row.textContent.toLocaleLowerCase().includes(key);if(!row.hidden)count++
   }
   list.querySelector('.nothingFound').hidden=count!==0
  }
 }
}
function renderChoices(el){
 const tone=el.id==='endTone',mode=el.id==='kind';
 let section='',html='';
 for(const [i,o] of [...el.options].entries()){
  const key=o.value;
  const group=tone?isAudioKey(key)?ui('我的音频','My audio'):systemTone(key)?ui('手机系统','System'):ui('星回铃声','Orbit tones'):'';
  if(group!==section){section=group;html+=`<h3 class="choiceGroup">${group}</h3>`}
  const layout=el.id==='fin_layout'?finishLayouts.find(row=>row[0]===key):null;
  const graphic=el.id==='fin_mark'?key:layout?'view'+key[0].toUpperCase()+key.slice(1):mode?({up:'clock',down:'timer',loop:'reset'})[key]:el.id==='category'?(groupBy(key)||{}).icon:'';
  const hint=layout?ui(layout[3],layout[4]):mode?({down:ui('设定时长，到点提醒','Alert at the end'),up:ui('从零开始累计时间','Count up from zero'),loop:ui('按轮次交替专注和休息','Alternate focus and breaks')})[key]:'';
  const note=tone?`<small data-length="${esc(key)}">${esc(toneLength(key))}</small>`:hint?`<small>${esc(hint)}</small>`:'';
  html+=`<div class="choiceItem${o.selected?' pickedChoice':''}">
   ${tone?`<button type="button" class="tonePlay" data-listen="${esc(key)}" aria-label="${ui('试听','Play')} ${esc(o.textContent)}" ${!N&&systemTone(key)?'disabled':''}>${icon('play',17)}</button>`:''}
   <button class="choiceRow" type="button" data-option="${i}" role="radio" aria-checked="${o.selected}" ${o.disabled?'disabled':''}>
   ${el.id==='fin_effect'?`<i class="effectChoice ${canMove()?'demoMotion':''}" data-effect="${key}"><b class="arrivalOrb">${icon(arrivalDraft.mark==='none'?'star':arrivalDraft.mark,15)}</b></i>`:graphic?`<i>${icon(graphic,21)}</i>`:''}<span>${esc(o.textContent)}${note}</span>
   <i class="choiceMark">${o.selected?icon('check',16):''}</i></button></div>`
 }
 return html+`<p class="nothingFound tip" hidden>${ui('未找到匹配项','No matches')}</p>`
}
choiceLayer.onclick=e=>{
 if(e.target===choiceLayer){closeChoices();return}
 if(!choosing)return;
 const play=e.target.closest('[data-listen]');
 if(play){playSample(play.dataset.listen);return}
 const el=e.target.closest('[data-option]');
 if(el&&!el.disabled)applyChoice(choosing.options[+el.dataset.option].value)
};
choiceLayer.onkeydown=e=>{
 const tabs=[...choiceLayer.querySelectorAll('button:enabled,input')].filter(b=>b.getClientRects().length);
 if(e.key==='Tab'){
  const next=tabs.indexOf(e.target)+(e.shiftKey?-1:1);
  if(next>=tabs.length||next<0){e.preventDefault();const target=tabs[next<0?tabs.length-1:0];if(target)target.focus()}
 }else if(e.target.matches('.choiceRow')&&['ArrowDown','ArrowUp'].includes(e.key)){
  const items=tabs.filter(b=>b.matches('.choiceRow'));
  e.preventDefault();items[(items.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()
 }
};
function startWheels(list,el){
 const parts=(el.value||'00:00').split(':').map(Number);
 const labels=[ui('小时','Hours'),ui('分钟','Minutes')];
 list.innerHTML=`<div class="wheelLabels"><span>${labels[0]}</span><span>${labels[1]}</span></div>
 <div class="clockWheels">${[24,60].map((n,k)=>`<div class="wheel" aria-label="${labels[k]}">${range(n).map(i=>`<button type="button" aria-label="${i} ${labels[k]}">${pad(i)}</button>`).join('')}</div>`).join('<b>:</b>')}</div>`;
 const wheels=[...list.querySelectorAll('.wheel')];
 function active(w){return Math.max(0,Math.min(w.childElementCount-1,Math.round(w.scrollTop/w.firstChild.offsetHeight)))}
 for(const [i,w] of wheels.entries()){
  const go=n=>{w.scrollTop=n*w.firstChild.offsetHeight};
  w.onscroll=()=>{const n=active(w);for(let j=0;j<w.children.length;j++)w.children[j].setAttribute('aria-pressed',String(j===n))};
  w.onclick=e=>{if(e.target.tagName==='BUTTON')go(+e.target.textContent)};
  go(parts[i]);w.onscroll()
 }
 $('clockCommit').onclick=()=>applyChoice(wheels.map(w=>pad(active(w))).join(':'))
}
