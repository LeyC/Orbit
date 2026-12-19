'use strict';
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
const remaining = (x,now=Date.now())=>x.end?Math.max(0,Math.ceil((x.end-now)/1000)):(x.left==null?x.seconds:x.left);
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
function dayText(x,s=today()) {
  const n=delta(x.date,s);
  if(n===0)return ['就是今天',0];
  return [n>0?'还有':x.mode==='up'?'已过':'已过去',Math.abs(n)];
}
function packing(events){
  const out=[];let group=[],ends=[],limit=0;
  const flush=()=>{group.forEach(v=>v.cols=ends.length);group=[];ends=[]};
  for(const x of events){
    const start=minutes(x.start),end=Math.max(start+20,minutes(x.finish));
    if(start>=limit){flush();limit=0}
    let col=ends.findIndex(t=>t<=start);if(col<0)col=ends.length;
    ends[col]=end;limit=Math.max(limit,end);
    let v={x,col,start,end};group.push(v);out.push(v);
  }
  flush();return out;
}
function styleDefault(){return {bg:'#194c40',fg:'#ffffff',accent:'#d9f392',opacity:88,font:'sans',size:15,bold:false,radius:20,photo:false,hideDone:false}}
const pageIds=['plan','timer','days'];
function initial(){
  return {version:1,tasks:[],dates:[],timers:[['专注',1500],['短休息',300],['午睡',1200]].map(([name,seconds],color)=>({name,seconds,color,id:makeId()})),
    prefs:{theme:0,order:[...pageIds],hidden:[],view:'day',pages:{},widgets:{plan:styleDefault(),days:{...styleDefault(),bg:'#30394b',accent:'#ffdb9d'}}}};
}
if(typeof module!=='undefined')module.exports={occurs,add,delta,weekDay,monthShift,dayText,itemsOn,packing,remaining,hm,clock,monday,minutes,initial};
