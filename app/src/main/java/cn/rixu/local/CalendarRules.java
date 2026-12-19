package cn.rixu.local;

import java.time.*;
import java.time.temporal.ChronoUnit;
import org.json.*;

/** All dates in the data file are local calendar days, never UTC midnights. */
final class CalendarRules {
    static boolean contains(JSONArray a, String s) {
        if (a!=null) for(int i=0;i<a.length();i++) if(s.equals(a.optString(i))) return true;
        return false;
    }
    static boolean occurs(JSONObject item, LocalDate date, boolean counter) {
        LocalDate first=LocalDate.parse(item.optString(counter?"alertDate":"date"));
        String key=date.toString(),until=item.optString("until");
        if(date.isBefore(first)||(!until.isEmpty()&&key.compareTo(until)>0)||contains(item.optJSONArray("skip"),key))return false;
        int day=date.getDayOfWeek().getValue()-1;
        switch (item.optString("repeat")) {
            case "daily": return true;
            case "work": return day<5;
            case "weekly":
                JSONArray a=item.optJSONArray("days");
                if(a==null||a.length()==0)return date.getDayOfWeek()==first.getDayOfWeek();
                for(int i=0;i<a.length();i++)if(a.optInt(i)==day)return true;
                return false;
            case "interval": return ChronoUnit.DAYS.between(first,date)%Math.max(1,item.optInt("every",1))==0;
            case "yearly": if(first.getMonth()!=date.getMonth())return false;
            case "monthly":return date.getDayOfMonth()==Math.min(first.getDayOfMonth(),date.lengthOfMonth());
            default:return first.equals(date);
        }
    }
    static String counterText(JSONObject item,LocalDate today) {
        LocalDate goal=LocalDate.parse(item.optString("date"));
        boolean up="up".equals(item.optString("mode"));
        if(!up&&item.optBoolean("annual")&&goal.isBefore(today)){
            LocalDate next=goal.withYear(today.getYear());
            goal=next.isBefore(today)?goal.withYear(today.getYear()+1):next;
        }
        long n=ChronoUnit.DAYS.between(today,goal);
        boolean inclusive=item.optBoolean("inclusive");
        if(n==0&&!(inclusive&&up))return "就是今天";
        return (n>0?"还有 ":up?(inclusive?"第 ":"已过 "):"已过去 ")+(Math.abs(n)+(inclusive?1:0))+" 天";
    }
    static JSONObject alarm(JSONObject item,String page,String date,long at,String body) throws JSONException {
        return new JSONObject().put("at",at).put("id",item.optString("id")).put("name",item.optString("name"))
            .put("page",page).put("date",date).put("body",body);
    }
    static JSONObject next(JSONObject item,boolean counter,long now,ZoneId zone) throws JSONException {
        int lead=counter?0:item.optInt("lead",-1);
        String time=item.optString(counter?"alert":"start");
        if(lead<0||time.isEmpty())return null;
        LocalDate first=LocalDate.parse(item.optString(counter?"alertDate":"date"));
        LocalDate d=Instant.ofEpochMilli(now).atZone(zone).plusMinutes(lead).toLocalDate();
        if(d.isBefore(first))d=first;
        String until=item.optString("until"),rule=item.optString("repeat","none");
        LocalTime t=LocalTime.parse(time);
        // Jump to the first possible interval, even for a start date many years ago.
        int step="interval".equals(rule)?Math.max(1,item.optInt("every",1)):1;
        long mod=ChronoUnit.DAYS.between(first,d)%step;
        if(mod!=0)d=d.plusDays(step-mod);
        int skipped=item.optJSONArray("skip")==null?0:item.optJSONArray("skip").length();
        int checked=item.optJSONArray("done")==null?0:item.optJSONArray("done").length();
        for(int i=0;i<skipped+checked+3;i++) {
            if(rule.equals("yearly")) {
                LocalDate on=first.withYear(d.getYear());
                d=on.isBefore(d)?first.withYear(d.getYear()+1):on;
            } else if(rule.equals("monthly")) {
                LocalDate on=d.withDayOfMonth(Math.min(first.getDayOfMonth(),d.lengthOfMonth()));
                if(on.isBefore(d)) {
                    YearMonth m=YearMonth.from(d).plusMonths(1);
                    on=m.atDay(Math.min(first.getDayOfMonth(),m.lengthOfMonth()));
                }
                d=on;
            } else if(rule.equals("weekly")||rule.equals("work")) {
                for(int offset=0;offset<7 && !occurs(item,d,counter);offset++)d=d.plusDays(1);
            }
            if(!until.isEmpty()&&d.toString().compareTo(until)>0)break;
            long at=d.atTime(t).atZone(zone).minusMinutes(lead).toInstant().toEpochMilli();
            if(at>now&&occurs(item,d,counter)&&!contains(item.optJSONArray("done"),d.toString())){
                String body;
                if(counter)body=counterText(item,d);
                else {
                    String day=d.equals(Instant.ofEpochMilli(at).atZone(zone).toLocalDate())?"":d.getMonthValue()+" 月 "+d.getDayOfMonth()+" 日 ";
                    body=day+time+" – "+item.optString("finish")+(lead==0?"  ·  现在开始":"  ·  提前 "+lead+" 分钟");
                }
                return alarm(item,counter?"days":"plan",d.toString(),at,body);
            }
            if(rule.equals("none"))break;
            d=d.plusDays(step);
        }
        return null;
    }
    static JSONArray upcoming(JSONObject state,long now,ZoneId zone) throws JSONException {
        JSONArray queue=new JSONArray();
        for(String key:new String[]{"timers","tasks","dates"}){
            JSONArray list=state.optJSONArray(key);
            if(list==null)continue;
            for(int i=0;i<list.length();i++) {
                JSONObject item=list.optJSONObject(i);
                if(item==null)continue;
                JSONObject entry=null;
                if(key.equals("timers")) {
                    long at=item.optLong("end");
                    if(at>now)entry=alarm(item,"timer","",at,"倒计时已结束");
                }else entry=next(item,key.equals("dates"),now,zone);
                if(entry!=null)queue.put(entry);
            }
        }
        return queue;
    }
}
