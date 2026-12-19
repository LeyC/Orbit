package cn.rixu.local;
import java.time.*;
import org.json.*;

public class SessionTest {
 static int checks=0;
 static void check(boolean b){if(!b)throw new AssertionError("Case "+(checks+1));checks++;}
 static JSONObject create(String kind)throws Exception{
    return new JSONObject().put("id","a").put("kind",kind).put("name","Test").put("started",100000).put("since",100000)
            .put("seconds",10).put("rounds",3).put("rest",4).put("mono",2000).put("boot",7);
 }
 static Session state(JSONObject x,long ms){return new Session(x,100000+ms,2000+ms,7);}
 public static void main(String[] args)throws Exception{
    JSONObject x=create("loop");
    check(state(x,0).next()==110000);
    check(!state(x,9999).rest);
    check(state(x,10000).rest);
    check(state(x,10000).next()==114000);
    check(state(x,14000).round==2);
    check(!state(x,14000).rest);
    check(state(x,24000).rest);
    check(state(x,37001).display().equals("00:00:01"));
    check(state(x,38000).done);
    check(state(x,40000).focus==30000);
    JSONObject db=new JSONObject().put("timers",new JSONArray().put(x));JSONArray queue=new JSONArray();
    check(!Session.schedule(db,queue,110000,12000,7));
    check(queue.getJSONObject(0).getLong("at")==114000);
    check(Session.schedule(db,queue,200000,102000,7));
    check(!Session.schedule(db,queue,200000,102000,7));
    check(db.getJSONArray("history").length()==1);
    check(db.getJSONArray("history").getJSONObject(0).getLong("end")==138000);
    x=create("down");
    check(new Session(x,888888,4300,7).used==2300);
    check(new Session(x,104000,1,8).used==4000);
    check(state(x,1550).control(db,x,"PAUSE",3550,7));
    check(state(x,8000).used==1550);
    check(!state(x,8000).running);
    check(state(x,8000).control(db,x,"RESUME",10000,7));
    check(state(x,8150).used==1700);
    check(!state(x,9000).control(db,x,"ADD",11000,7));
    // An in-progress edit may shorten or lengthen the current session.
    x.put("bonus",-2);
    check(state(x,9000).total==8000);
    check(state(x,9000).used==2550);
    check(state(x,9000).next()==114450);
    x.put("bonus",60);
    check(state(x,9500).total==70000);
    check(state(x,9500).control(db,x,"STOP",11500,7));
    check(x.optInt("bonus")==0&&x.optLong("started")==0);
    x=create("up");
    check(!state(x,9990000).done);
    check(state(x,123000).display().equals("00:02:03"));
    check(state(x,1000000).next()==Long.MAX_VALUE);
    x=create("loop").put("rest",0);
    check(state(x,10000).round==2&&!state(x,10000).rest);
    check(state(x,30000).done);
    JSONObject day=new JSONObject().put("mode","down").put("annual",true).put("date","2024-02-29");
    check(CalendarRules.counterText(day,LocalDate.parse("2025-02-28")).equals("就是今天"));
    check(CalendarRules.counterText(day,LocalDate.parse("2025-03-01")).equals("还有 364 天"));
    check(CalendarRules.counterText(day,LocalDate.parse("2028-02-28")).equals("还有 1 天"));
    day.put("mode","up").put("inclusive",true);
    check(CalendarRules.counterText(day,LocalDate.parse("2024-02-29")).equals("第 1 天"));
    check(CalendarRules.counterText(day,LocalDate.parse("2024-03-01")).equals("第 2 天"));
    System.out.println("Passed "+checks+" session and anniversary checks");
 }
}
