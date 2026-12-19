package cn.rixu.local;

import org.json.*;
import java.time.*;
public class CalendarTest {
    static int checks;
    static ZoneId zone=ZoneId.of("Asia/Hong_Kong");
    static long at(String s){return LocalDateTime.parse(s).atZone(zone).toInstant().toEpochMilli();}
    static void eq(Object a,Object b){checks++;if(!java.util.Objects.equals(a,b))throw new AssertionError("Got "+a+", expected "+b);}
    static JSONObject task(String date,String rule)throws Exception{
        return new JSONObject().put("date",date).put("name","test").put("id","b").put("start","09:15")
           .put("finish","10:00").put("lead",15).put("repeat",rule);
    }
    static void next(JSONObject item,String now,String expected)throws Exception{
        JSONObject a=CalendarRules.next(item,false,at(now),zone);
        if(expected==null)eq(a,null);else eq(a.getLong("at"),at(expected));
    }
    public static void main(String[] args)throws Exception{
        JSONObject t=task("2026-12-16","none");
        next(t,"2026-12-16T08:00","2026-12-16T09:00");
        next(t,"2026-12-16T09:00",null);
        next(t.put("lead",-1),"2026-12-16T08:00",null);
        next(task("2026-12-16","daily").put("lead",1440),"2026-12-16T09:20","2026-12-17T09:15");
        next(task("2026-12-16","work"),"2026-12-18T09:01","2026-12-21T09:00");
        next(task("2026-12-16","weekly").put("days",new JSONArray("[0,4]")).put("skip",new JSONArray().put("2026-12-18")),"2026-12-16T08:00","2026-12-21T09:00");
        next(task("2026-12-16","weekly").put("days",new JSONArray("[2]")).put("done",new JSONArray().put("2026-12-16")),"2026-12-16T08:00","2026-12-23T09:00");
        next(task("2026-12-16","weekly").put("until","2026-12-18"),"2026-12-16T09:01",null);
        next(task("2026-01-31","monthly"),"2026-02-01T09:01","2026-02-28T09:00");
        next(task("2026-01-31","monthly"),"2026-02-28T09:01","2026-03-31T09:00");
        next(task("2024-02-29","yearly"),"2026-12-16T09:01","2027-02-28T09:00");
        next(task("2026-12-01","interval").put("every",7),"2026-12-16T09:01","2026-12-22T09:00");
        next(task("2026-12-17","daily").put("start","00:15").put("lead",30),"2026-12-16T09:01","2026-12-16T23:45");
        JSONObject day=task("2024-02-29","yearly").put("mode","up").put("alertDate","2025-01-01").put("alert","07:45");
        eq(CalendarRules.next(day,true,at("2026-12-16T09:01"),zone).getLong("at"),at("2027-01-01T07:45"));
        eq(CalendarRules.counterText(day,LocalDate.parse("2024-02-29")),"就是今天");
        eq(CalendarRules.counterText(day,LocalDate.parse("2024-03-01")),"已过 1 天");
        eq(CalendarRules.counterText(day,LocalDate.parse("2024-02-01")),"还有 28 天");
        JSONArray timers=new JSONArray();
        long now=at("2026-12-16T09:01");
        for(int i=0;i<20;i++)timers.put(new JSONObject().put("id","t"+i).put("end",now+10000*(i+1)));
        JSONObject db=new JSONObject().put("timers",timers).put("tasks",new JSONArray().put(task("2026-12-17","none"))).put("dates",new JSONArray().put(day));
        eq(CalendarRules.upcoming(db,now,zone).length(),22);
        eq(CalendarRules.upcoming(db,now+10000,zone).length(),21);
        eq(CalendarRules.upcoming(db,now+200000,zone).length(),2);
        System.out.println("Passed "+checks+" native checks");
    }
}
