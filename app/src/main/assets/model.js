'use strict';
let english=false,locale='zh';
const localeCodes=['fr','de','es','ja','ko','zh-Hant'];
const localized=()=>locale!=='zh'&&locale!=='en';
function ui(zh,en){
 if(!english)return zh;
 if(locale==='en'||typeof en!=='string')return en;
 const row=catalog[en];
 return row&&row[localeCodes.indexOf(locale)]||en
}
function msg(zh,en,...values){return ui(zh,en).replace(/\{(\d+)\}/g,(_,i)=>String(values[i]))}
function dayUnit(n,w=''){return !english?'天':w===ui('第','Day')?'':ui('天',n===1?'day':'days')}
// The label may follow the number (e.g. 7日目) or require a case ending.
// Return separate pieces so the large figure stays styled in cards and widgets.
function dayParts(w,n){
 if(!n)return [w,''];
 if(!localized())return [w,dayUnit(n,w)];
 const one=n===1;
 const template=w===ui('第','Day')?'Day {0}':w===ui('还有','In')?(one?'In {0} day':'In {0} days'):
  w===ui('已过','Elapsed')?(one?'{0} day elapsed':'{0} days elapsed'):(one?'{0} day ago':'{0} days ago');
 return ui('',template).split('{0}')
}
function dayPhrase(w,n,strong=false){
 if(!n)return w;
 const [before,after]=dayParts(w,n);
 const value=strong?`<b>${n}</b>`:String(n);
 return localized()?before+value+after:[w,value,after].filter(Boolean).join(' ')
}
function largeDays(w,n){
 const [before,after]=dayParts(w,n);
 const parts=after.trim().split(' '),unit=parts.shift();
 return `<span>${before.trim()||parts.join(' ')}</span>${n?`<strong>${n}</strong>${unit}`:''}`
}
function countLabel(n,zh,en){
 if(!localized())return n+' '+ui(zh,en+(n===1?'':'s'));
 const label=ui('',en+(n===1?'':'s'));
 return n+(locale==='zh-Hant'||locale==='ja'||locale==='ko'?'':' ')+label
}
const pad = n => String(n).padStart(2,'0');
const iso = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const local = s => new Date(s+'T12:00:00');
const today = () => iso(new Date());
const add = (s,n) => {const d=local(s); d.setDate(d.getDate()+n);return iso(d)};
const delta = (a,b)=>Math.round((local(a)-local(b))/86400000);
const lastDay = (y,m)=>new Date(y,m+1,0).getDate();
function monthShift(s,n) {
  const d=local(s), day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);
  d.setDate(Math.min(day,lastDay(d.getFullYear(),d.getMonth())));return iso(d);
}
const weekDay = s=>(local(s).getDay()+6)%7;
const monday = s=>add(s,-weekDay(s));
const minutes = s=>Number(s.slice(0,2))*60+Number(s.slice(3));
const hm = n=>pad(Math.floor(n/60))+':'+pad(n%60);
const clock = n=>pad(Math.floor(n/3600))+':'+pad(Math.floor(n%3600/60))+':'+pad(n%60);
const makeId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
const range = n=>Array.from({length:n},(_,i)=>i);
const dayNames = '一二三四五六日';
function occurs(x,s) {
  if (s<x.date || (x.until && s>x.until) || (x.skip&&x.skip.includes(s))) return false;
  const d=local(s), a=local(x.date);
  switch(x.repeat) {
    case 'daily':return true;
    case 'work':return weekDay(s)<5;
    case 'weekly':return (x.days&&x.days.length?x.days:[weekDay(x.date)]).includes(weekDay(s));
    case 'interval':return delta(s,x.date)%Math.max(1,x.every||1)===0;
    case 'yearly':if(d.getMonth()!==a.getMonth())return false;
    case 'monthly':return d.getDate()===Math.min(a.getDate(),lastDay(d.getFullYear(),d.getMonth()));
    default:return x.date===s;
  }
}
const complete=(x,s)=>(x.done&&x.done.includes(s))||false;
function itemsOn(arr,s) {
  return arr.filter(x=>occurs(x,s)).sort((a,b)=>(a.start||'25:00').localeCompare(b.start||'25:00'));
}

const sections=['progress','running','next','agenda','counter','quick','focus','featured'];
const groupDefaults=()=>[['work',ui('工作',"Work"),'briefcase',1],['learn',ui('学习',"Study"),'book',2],['life',ui('生活',"Personal"),'leaf',0],['sport',ui('运动',"Exercise"),'fitness',4]].map(([id,name,icon,color])=>({id,name,icon,color}));
const pageIds=['home','plan','timer','days'];
function targetOf(x,s=today()) {
 if(!x.annual||x.mode==='up'||s<=x.date)return x.date;
 let y=+s.slice(0,4),m=+x.date.slice(5,7);
 const on=yr=>`${yr}-${pad(m)}-${pad(Math.min(+x.date.slice(8),lastDay(yr,m-1)))}`;
 return on(y)>=s?on(y):on(y+1);
}
function dayText(x,s=today()) {
 const n=delta(targetOf(x,s),s);
 if(n===0 && !(x.mode==='up'&&x.inclusive))return [ui('就是今天',"Today"),0];
 return [n>0?ui('还有',"In"):x.mode==='up'?(x.inclusive?ui('第',"Day"):ui('已过',"Elapsed")):ui('已过去',"Past"),Math.abs(n)+(x.inclusive?1:0)];
}
// Subtract whole calendar months, clamping the anchor to shorter months.
function spanText(x,s=today()){
 let a=targetOf(x,s),b=s;
 if(a>b)[a,b]=[b,a];
 if(x.inclusive&&!(a===b&&x.mode!=='up'))b=add(b,1);
 let da=local(a),db=local(b),n=(db.getFullYear()-da.getFullYear())*12+db.getMonth()-da.getMonth();
 if(monthShift(a,n)>b)n--;
 if(localized())return [[Math.floor(n/12),'year'],[n%12,'month'],[delta(b,monthShift(a,n)),'day']].map(([v,u])=>countLabel(v,'',u)).join(' ');
 return `${Math.floor(n/12)} ${ui("年","yr")} ${n%12} ${ui("个月","mo")} ${countLabel(delta(b,monthShift(a,n)),"天","day")}`;
}
function styleDefault(){return {bg:'#194c40',fg:'#ffffff',accent:'#d9f392',opacity:92,font:'sans',size:15,bold:false,radius:20,photo:false,hideDone:false,
 layout:'list',align:'left',fill:'solid',second:'#428776',stroke:'#ffffff',border:0,tracking:0,zoom:100,panX:50,panY:50,light:100,blur:0,showTitle:true,filter:'all',order:[],omit:[]}}
function startStyle(k){
 return k==='plan'?{skin:'timeline',fill:'gradient',bg:'#f4f9ff',second:'#deedff',fg:'#192f57',accent:'#2856b6',opacity:100,radius:22,size:15}
 :{skin:'hill',bg:'#e1f2e6',second:'#ffefd0',fill:'gradient',fg:'#153d37',accent:'#115649',layout:'single',align:'center',size:17,opacity:100,radius:24,bold:true};
}
function initial(){
 return {version:3,tasks:[],dates:[],history:[],trash:[],instant:[],timers:[[ui('专注',"Focus"),1500,'down'],[ui('短休息',"Short break"),300,'down'],[ui('循环专注',"Focus cycles"),1500,'loop'],[ui('自由计时',"Free timer"),0,'up']].map(([name,seconds,kind],color)=>({name,seconds,kind,color,id:makeId(),rounds:4,rest:300})),
 prefs:{theme:0,order:[...pageIds],hidden:[],view:'day',pages:{},columns:2,modules:['progress','focus','featured','running','next','agenda','quick','counter'],off:['counter'],sizes:{focus:1,featured:1},profiles:[],partNames:{},layoutName:ui('日常',"Daily"),groups:groupDefaults(),widgetNames:{},instances:{},looks:[],motion:true,
 widgets:{plan:{...styleDefault(),...startStyle('plan')},days:{...styleDefault(),...startStyle('days')}}}};
}
const timerLimit=x=>x.kind==='up'?Infinity:x.kind==='loop'?(x.seconds*x.rounds+x.rest*(x.rounds-1))*1000:(x.seconds+(x.bonus||0))*1000;
function timerSnapshot(x,now=Date.now(),mono=-1,boot=-1){
 let used=x.elapsed||0;
 if(x.since)used+=Math.max(0,(boot>=0&&boot===x.boot&&mono>=x.mono)?mono-x.mono:now-x.since);
 const total=timerLimit(x),done=used>=total||!!x.finished,running=!!x.since&&!done,up=x.kind==='up',loop=x.kind==='loop';
 if(done)used=total;
 const cycle=loop?(x.seconds+x.rest)*1000:total;
 const round=loop?Math.min(x.rounds,1+Math.floor(used/cycle)):1;
 const intra=used-(round-1)*cycle;
 const rest=loop&&round<x.rounds&&intra>=x.seconds*1000;
 const phaseEnd=up?Infinity:(round-1)*cycle+(rest?cycle:(x.seconds+(x.bonus||0))*1000);
 const next=now+phaseEnd-used;
 const phase=up?ui('正计时',"Stopwatch"):loop?`${rest?ui('休息',"Break"):ui('专注',"Focus")} ${round}/${x.rounds}`:ui('倒计时',"Countdown");
 const time=up?Math.floor(used/1000):Math.max(0,Math.ceil((phaseEnd-used)/1000));
 const value=up?(time%60)/60:done?1:(rest?intra-x.seconds*1000:intra)/((rest?x.rest:x.seconds+(x.bonus||0))*1000);
 const focus=loop?(round-1)*x.seconds*1000+Math.min(intra,x.seconds*1000):used;
 return {running,used,done,up,rest,round,phase,time,next,value,focus,total};
}
function freeze(x,elapsed=0){x.since=0;x.elapsed=elapsed;x.mono=0;x.boot=-1}
function endSession(state,x,done,now=Date.now(),mono=-1,boot=-1){
 const s=timerSnapshot(x,now,mono,boot);
 if(x.started && (s.used>=500||done)){
  const over=done&&x.since?Math.max(0,(x.boot===boot&&boot>=0?mono-x.mono:now-x.since)+(x.elapsed||0)-s.total):0;
  state.history.unshift({id:x.id,name:x.name,kind:x.kind,start:x.started,end:now-over,ms:s.used,focus:s.focus,done:!!done,round:s.round,...(x.quick?{quick:{seconds:x.seconds,color:x.color,alert:x.alert}}:{})});
 }
 if(x.quick)state.instant=state.instant.filter(t=>t.id!==x.id);
 freeze(x);x.started=0;x.bonus=0;x.finished=!!done;
}
function migrate(d,now=Date.now()){
 const defaults=initial(),p=d.prefs;
 if(d.version===1) {
   if(!p.order.includes('home'))p.order.push('home');
   for(const x of d.timers){
    x.kind='down';
    if(x.end>now||x.left){
      const t=x.end?x.end-now:1000*x.left;
      x.elapsed=Math.max(0,x.seconds*1000-t);x.started=now-x.elapsed;x.since=x.end?now:0;
    }else if(x.end)x.finished=true;
    delete x.left;delete x.end;
   }
   d.version=2;
 }
 if(d.version===2){
   p.modules=p.modules||sections.slice(0,6);p.off=p.off||[];p.layoutName=ui('自定义',"Custom");
   for(const k of ['focus','featured'])if(!p.modules.includes(k)){p.modules.push(k);p.off.push(k)}
 }
 d.version=3;
 d.history=d.history||[];d.instant=d.instant||[];
 d.trash=(d.trash||[]).filter(t=>t.at>now-30*86400000);
 d.prefs={...defaults.prefs,...p};
 for(let k of ['days','plan']){
   const a=p.widgets[k];p.widgets[k]={...styleDefault(),...a,pic:a.pic||(a.photo?k:'')};
 }
 return d;
}
if(typeof module!=='undefined')module.exports={initial,migrate,dayText,targetOf,spanText,timerSnapshot,endSession,occurs,delta,itemsOn,add,monthShift,freeze};
