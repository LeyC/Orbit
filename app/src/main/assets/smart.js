
'use strict';
// Offline multilingual date/time recognizer. It returns suggestions; the editor owns confirmation.
function chineseNumber(s) {
 if(/^\d+$/.test(s))return +s;
 const digits='零一二三四五六七八九';
 s=s.replaceAll? s.replaceAll('两','二').replaceAll('〇','零') : s.replace(/两/g,'二').replace(/〇/g,'零');
 if(s.includes('十')){
  let [a,b]=s.split('十');return (a?digits.indexOf(a):1)*10+(b?digits.indexOf(b):0)
 }
 return Number(Array.from(s,ch=>digits.indexOf(ch)).join(''))
}
const numberPattern='[0-9一二两三四五六七八九十零〇]+';
const parseDuration=str=>{
 if(str==='半小时'||str==='半个小时')return 30;
 let n=0;
 const regex=new RegExp(`(${numberPattern})\\s*(个小时|小时|钟头|分钟|分|刻钟|天)`,'g');let m;while((m=regex.exec(str))){
  n+=chineseNumber(m[1])*({'小时':60,'个小时':60,'钟头':60,'分钟':1,'分':1,'刻钟':15,'天':1440})[m[2]];
 }
 if(/小时半/.test(str))n+=30;
 return n;
};
// Normalize only scheduling phrases, then use the same validation and
// conflict rules as Chinese input. Do not translate the title or category.
function englishSchedule(s){
 const days=['mon','tue','wed','thu','fri','sat','sun'];
 return s.replace(/\b(?:remind me\s+)?(\d+)\s*(min(?:ute)?s?|hours?|hrs?|days?)\s+(?:before|early)\b/gi,
  (_,n,u)=>'提前'+n+({m:'分钟',h:'小时',d:'天'})[u[0].toLowerCase()])
 .replace(/\bfor\s+(\d+)\s*(min(?:ute)?s?|hours?|hrs?)\b/gi,(_,n,u)=>'持续'+n+(/^h/i.test(u)?'小时':'分钟'))
 .replace(/\b(?:(every|next|this|on)\s+)?(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi,(_,a,b)=>({every:'每',next:'下',this:'这',on:''}[(a||'').toLowerCase()]||'')+'周'+dayNames[days.indexOf(b.slice(0,3).toLowerCase())])
 .replace(/\b(day after tomorrow|tomorrow|today|yesterday|daily|every day|weekdays|every weekday|weekends)\b/gi,
  m=>({'day after tomorrow':'后天',tomorrow:'明天',today:'今天',yesterday:'昨天',daily:'每天','every day':'每天',weekdays:'工作日','every weekday':'工作日',weekends:'每周末'})[m.toLowerCase()])
 .replace(/\b(?:at\s+|from\s+|to\s+)?(\d{1,2})(?::(\d\d))?\s*([ap])m\b/gi,(all,h,m,a)=>{
   if(+h<1||+h>12)return '25:00';
   const hr=+h%12+(/p/i.test(a)?12:0);
   return (/^to /i.test(all)?'到':'')+pad(hr)+':'+(m||'00');
 })
 .replace(/\b(at|from|to)\s+(?=\d{1,2}:\d\d\b)/gi,(_,p)=>p.toLowerCase()==='to'?'到':'');
}
// Parse local calendar phrases before the shared range and conflict checks.
// Replace only matched tokens. The remaining text is the user's event title.
function localSchedule(s){
 const at=(_,h,m)=>pad(+h)+':'+(m||'00');
 const lead=(_,n)=>'提前'+n+'分钟';
 const european={
  fr:['après-demain','demain','aujourd’hui','hier','tous les jours','en semaine','lundi mardi mercredi jeudi vendredi samedi dimanche','chaque'],
  de:['übermorgen','morgen','heute','gestern','täglich','wochentags','Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag','jeden'],
  es:['pasado mañana','mañana','hoy','ayer','a diario','entre semana','lunes martes miércoles jueves viernes sábado domingo','cada']
 }[locale];
 if(european){
  const [after,next,now,last,daily,work,week,prefix]=european;
  const phrase=(key,value)=>{s=s.replace(new RegExp('(^|[^a-zÀ-ž])'+key+'(?=$|[^a-zÀ-ž])','gi'),(_,start)=>start+value)};
  if(locale==='fr')s=s.replace(/\baujourd'hui\b/gi,'今天').replace(/\b(\d+)\s*min(?:utes?)?\.?\s*avant\b/gi,lead).replace(/(?:à\s*)?\b(\d{1,2})\s*(?:h|:)\s*(\d\d)?\b/gi,at).replace(/à\s*(\d{1,2})\b/g,(_,h)=>at(_,h));
  if(locale==='de')s=s.replace(/\b(\d+)\s*min(?:uten)?\.?\s*(?:vorher|früher|zuvor)\b/gi,lead).replace(/\b(?:um\s+)?(\d{1,2})(?::(\d\d))?\s*Uhr\b/gi,at).replace(/\bum\s+(\d{1,2})(?::(\d\d))?\b/gi,at);
  if(locale==='es')s=s.replace(/\b(\d+)\s*min(?:utos?)?\.?\s*antes\b/gi,lead).replace(/\ba la[s]?\s+(\d{1,2})(?::(\d\d))?\b/gi,at).replace(/\btodos los días\b/gi,'每天');
  for(const [key,repl] of [[after,'后天'],[next,'明天'],[now,'今天'],[last,'昨天'],[daily,'每天'],[work,'工作日']])phrase(key,repl);
  week.split(' ').forEach((word,i)=>{phrase(prefix+' '+word,'每周'+dayNames[i]);phrase(word,'周'+dayNames[i])});
  s=s.replace(/\b(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}))?(?![./]\d|\d)/g,(match,day,month,year,index)=>{
   if(index>0&&/[\d./]/.test(s[index-1]))return match;
   return (year?year+'年':'')+month+'月'+day+'日'
  })
 }else if(locale==='ja'){
  s=s.replace(/明後日/g,'后天').replace(/昨日/g,'昨天').replace(/毎日/g,'每天').replace(/平日/g,'工作日')
   .replace(/(毎週|来週|今週)?([月火水木金土日])曜(?:日)?/g,(_,p,d)=>({毎週:'每',来週:'下',今週:'这'}[p]||'')+'周'+dayNames['月火水木金土日'.indexOf(d)])
   .replace(/(\d+)\s*分前(?:に通知)?/g,lead).replace(/午前/g,'上午').replace(/午後/g,'下午').replace(/(\d{1,2})時(?:(\d\d?)分)?(?:に)?/g,(_,h,m)=>at(_,h,m&&pad(+m)))
 }else if(locale==='ko'){
  s=s.replace(/모레/g,'后天').replace(/내일/g,'明天').replace(/오늘/g,'今天').replace(/어제/g,'昨天').replace(/매일/g,'每天').replace(/평일/g,'工作日')
   .replace(/(매주|다음 주|이번 주)?\s*([월화수목금토일])요일/g,(_,p,d)=>({매주:'每','다음 주':'下','이번 주':'这'}[p]||'')+'周'+dayNames['월화수목금토일'.indexOf(d)])
   .replace(/(\d+)\s*분\s*전(?:\s*알림)?/g,lead).replace(/오전\s*/g,'上午').replace(/오후\s*/g,'下午').replace(/(\d{1,2})시(?:\s*(\d\d?)분)?(?:에)?/g,(_,h,m)=>at(_,h,m&&pad(+m)))
 }
 return s
}
function interpret(text,base=today(),reference=today(),groups=[]){
 let str=text.trim().replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/：/g,':').replace(/，/g,',');
 if(!str)return null;
 let r={date:base},hit=false;
 // Keep the unmodified title alongside the one-to-one time-token view.
 let original=null;
 const take=m=>{
  const omit=s=>s.slice(0,m.index)+' '+s.slice(m.index+m[0].length);
  str=omit(str);if(original!==null)original=omit(original);hit=true
 };
 const fail=error=>({error});
 const valid=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1900-01-01'&&iso(local(s))===s;
 let m;
 for(const g of [...groups].sort((a,b)=>b.name.length-a.name.length)){
  if(str.includes('#'+g.name)){str=str.replace('#'+g.name,' ');r.group=g.id;hit=true;break}
 }
 if(locale==='zh-Hant'){
  original=str;
  const tokens={兩:'两',個:'个',點:'点',時:'时',鐘:'钟',頭:'头',後:'后',週:'周',間:'间',禮:'礼',號:'号',這:'这',無:'无',開:'开',準:'准',續:'续',長:'长',請:'请',裡:'里',於:'于'};
  str=str.replace(/[兩個點時鐘頭後週間禮號這無開準續長請裡於]/g,c=>tokens[c]);
 }else{
  if(localized())str=localSchedule(str);
  if(english)str=englishSchedule(str);
 }
 const durationExp=`(?:半个?小时|${numberPattern}\\s*(?:个?小时|钟头)(?:半|${numberPattern}\\s*分(?:钟)?)?|${numberPattern}\\s*(?:分钟|分|刻钟|天))`;
 m=str.match(new RegExp(`(?:提醒我?\\s*)?提前\\s*(${durationExp})\\s*(?:提醒我?|通知我?)?`));
 if(m){
  r.lead=parseDuration(m[1]);if(r.lead>43200||r.lead<0)return fail(ui('提前提醒请设在 30 天以内',"Choose a reminder within 30 days"));
  take(m)
 }else if((m=str.match(/不要提醒|不提醒|无需提醒|开始时提醒|准时提醒/))){r.lead=m[0].startsWith('开始')||m[0].startsWith('准时')?0:-1;take(m)}
 const span=str.match(/每个?(?:周|星期|礼拜)([一二三四五六日天1-7])\s*(?:至|到|[-~～—])\s*(?:周|星期|礼拜)?([一二三四五六日天1-7])/);
 let w=str.match(/每个?(?:周|星期|礼拜)\s*([一二三四五六日天1-7](?:\s*(?:、|,|和|及|周|星期)\s*(?:周|星期|礼拜)?[一二三四五六日天1-7])*)/)||
   str.match(/(?:周|星期|礼拜)([一二三四五六日天1-7](?:\s*(?:、|,|和|及)\s*(?:周|星期|礼拜)[一二三四五六日天1-7])+)/);
 const weekday=n=>/[1-7]/.test(n)?+n-1:dayNames.indexOf(n==='天'?'日':n);
 if(span){
  const from=weekday(span[1]),to=weekday(span[2]);
  r.days=range((to-from+7)%7+1).map(i=>(i+from)%7);
  r.repeat=from===0&&to===4?'work':'weekly';take(span);
 }else if(w){
  r.days=[...new Set(w[1].match(/[一二三四五六日天1-7]/g).map(weekday))].sort();
  r.repeat='weekly';take(w);
 }else if((m=str.match(/每个?工作日|每星期一到星期五|每周末|每天|每日|每晚|每早/))){
  if(m[0]==='每周末'){r.repeat='weekly';r.days=[5,6]}
  else r.repeat=m[0].includes('工作')||m[0].includes('到')?'work':'daily';
  if(m[0]==='每晚')r.evening=true;
  take(m)
 }else if((m=str.match(new RegExp(`每隔?(${numberPattern})天`)))){
  r.every=chineseNumber(m[1]);if(!r.every||r.every>999)return fail(ui('重复间隔请设在 1–999 天',"Choose an interval of 1–999 days"));
  r.repeat='interval';take(m)
 }
 let explicit=false;
 const dates={今天:0,今日:0,明天:1,明早:1,明晚:1,明日:1,后天:2,大后天:3,今晚:0,今早:0,昨天:-1};
 if((m=str.match(/大后天|后天|今天|今日|明天|明早|明晚|明日|今早|今晚|昨天/))){
  r.date=add(reference,dates[m[0]]);r.evening=m[0].endsWith('晚')||r.evening;explicit=true;take(m)
 }else if((m=str.match(/(下下|下|这|本)?(?:个)?(?:周|星期|礼拜)([一二三四五六日天1-7])/))){
  let offset=m[1]==='下下'?14:m[1]==='下'?7:0;
  r.date=add(monday(reference),offset+weekday(m[2]));
  if(!m[1]&&r.date<reference)r.date=add(r.date,7);
  explicit=true;take(m)
 }else if((m=str.match(/(?:(\d{4})[年\/.-])?(\d{1,2})月(\d{1,2})[日号]?|(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)|(?:^|\s)(\d{1,2})\/(\d{1,2})(?!\d)/))){
  let [y,mo,d]=[m[1]||m[4],+(m[2]||m[5]||m[7]),+(m[3]||m[6]||m[8])];
  r.date=(y||reference.slice(0,4))+'-'+pad(mo)+'-'+pad(d);
  if(!y&&r.date<reference)r.date=String(+reference.slice(0,4)+1)+r.date.slice(4);
  if(!valid(r.date))return fail(ui('这个日期不存在，请手动选择',"This date does not exist. Pick another day."));
  explicit=true;take(m)
 }else if((m=str.match(new RegExp(`(${numberPattern})天后`)))){
  const n=chineseNumber(m[1]);if(n>3660)return fail(ui('请手动选择日期',"Pick a date manually"));
  r.date=add(reference,n);take(m);explicit=true;
 }
 if(!explicit&&r.repeat){
  const start=base<reference?reference:base;
  r.date=range(7).map(i=>add(start,i)).find(v=>occurs({...r,date:start},v))||start;
 }
 let period=/上午|早晨|早上|清晨|凌晨|中午|下午|傍晚|晚上|晚间|夜里/;
 const timeExp=`(${period.source})?\\s*(${numberPattern})(?:(?:点|时)(?:钟)?(?:(半|一刻|三刻)|(${numberPattern})分?(?!钟))?|:(\\d{1,2})(?!\\d))`;
 let time=str.match(new RegExp(timeExp));
 if(time){
  const toMinute=(t,pre)=>{
   let h=chineseNumber(t[2]),mi=t[3]?({'半':30,'一刻':15,'三刻':45})[t[3]]:chineseNumber(t[4]||t[5]||'0');
   if(!Number.isInteger(h)||h>23||h<0||!Number.isInteger(mi)||mi<0||mi>59)return -1;
   const p=t[1]||pre||'';
   if(/下午|傍晚|晚上|晚间|夜里/.test(p)&&h>0&&h<12)h+=12;
   if(p==='中午'&&h>=1&&h<=6)h+=12;
   if((p==='凌晨'||p==='上午')&&h===12)h=0;
   return h*60+mi;
  };
  const ampm=time[1]||(r.evening?'晚上':'');
  let start=toMinute(time,ampm);if(start<0||start>=1439)return fail(ui('请检查开始时间',"Check the start time"));
  let after=str.slice(time.index+time[0].length);
  const end=after.match(new RegExp(`^\\s*(?:到|至|[-—~～–])\\s*${timeExp}`));
  if(end)time[0]+=end[0];
  take(time);
  let finish=end?toMinute(end,ampm):Math.min(1439,start+60);
  if(!end&&(m=str.match(new RegExp(`(?:持续|时长|用时)?\\s*(${durationExp})(?!后)`)))){
   const dur=parseDuration(m[1]);finish=start+dur;take(m)
  }
  if(finish<=start||finish>1439)return fail(ui('请检查结束时间，跨天安排需分开填写',"Check the end time. Split overnight events across days."));
  if((m=str.match(/(?:请)?提醒我/))){if(r.lead==null)r.lead=0;take(m)}
  r.start=hm(start);r.finish=hm(finish);
 }else if(r.lead>=0)return fail(ui('提前提醒还需要一个开始时间',"Add a start time for this reminder"));
 if(!hit)return null;
 let title=(original===null?str:original).replace(/^[\s,、。;；：:]+|[\s,、。;；：:]+$/g,'').replace(/\s+/g,' ');
 if(!title)return fail(ui('识别到时间，请再写一个事项名称',"Add a title for this event"));
 if(!valid(r.date))return fail(ui('请检查日期',"Check the date"));
 r.name=title;return r;
}
// Return the first common date. An isolated edit ignores only its own original occurrence.
function sharedDate(a,b,exclude=''){
 const start=a.date>b.date?a.date:b.date;
 const single=!a.repeat||a.repeat==='none',other=!b.repeat||b.repeat==='none';
 if(single||other){
  const d=single?a.date:b.date;
  return d!==exclude&&occurs(a,d)&&occurs(b,d)?d:null;
 }
 // Disjoint weekday sets cannot collide, regardless of skips and end dates.
 const weekdays=x=>x.repeat==='work'?[0,1,2,3,4]:x.repeat==='weekly'?(x.days&&x.days.length?x.days:[weekDay(x.date)]):null;
 const aWeek=weekdays(a),bWeek=weekdays(b);
 if(aWeek&&bWeek&&!aWeek.some(n=>bWeek.includes(n)))return null;
 let end=[a.until||'9999-12-31',b.until||'9999-12-31'].sort()[0];
 if(start>end)return null;
 const limit=Math.min(1826,delta(end,start));
 for(let i=0;i<=limit;i++){
  let d=add(start,i);
  if(d!==exclude&&occurs(a,d)&&occurs(b,d))return d;
 }
 return null;
}
function conflicts(candidates,existing,ignore=new Map()){
 const list=[];
 for(const [i,a] of candidates.entries()){
  if(!a.start)continue;
  for(const b of [...existing,...candidates.slice(0,i)]){
   if(!b.start||a.finish<=b.start||b.finish<=a.start||ignore.get(b.id)==='*')continue;
   const when=sharedDate(a,b,ignore.get(b.id));
   if(when)list.push({a,b,when})
  }
 }
 return list.sort((a,b)=>a.when.localeCompare(b.when));
}
