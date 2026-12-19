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
    // The monotonic finish can be earlier than the scheduled wall timestamp.
    JSONObject settings=new JSONObject().put("tone","harp").put("vibrate",false).put("ring",true).put("full",true);
    JSONObject down=create("down").put("alert",settings);
    JSONObject second=create("down").put("id","b");
    JSONArray out=new JSONArray(),old=new JSONArray();
    db=new JSONObject().put("timers",new JSONArray().put(down).put(second).put(create("up").put("id","c")));
    check(!Session.schedule(db,old,109990,11990,7,null,out)&&out.length()==0&&old.length()==2);
    check(Session.schedule(db,new JSONArray(),109999,12000,7,old,out));
    check(out.length()==2&&db.getJSONArray("history").length()==2);
    JSONObject event=out.getJSONObject(0);
    check(event.getBoolean("full")&&event.getBoolean("ring")&&!event.getBoolean("vibrate"));
    check(event.getString("tone").equals("harp")&&event.getLong("session")==100000);
    check(out.getJSONObject(1).getBoolean("ring")&&out.getJSONObject(1).getBoolean("vibrate")&&!out.getJSONObject(1).getBoolean("full"));
    check(!Session.schedule(db,new JSONArray(),110700,12700,7,old,out)&&out.length()==2);
    x=create("loop").put("alert",new JSONObject().put("full",true).put("vibrate",true).put("ring",false));
    db=new JSONObject().put("timers",new JSONArray().put(x));out=new JSONArray();old=new JSONArray();
    Session.schedule(db,old,100000,2000,7,null,out);
    queue=new JSONArray();
    Session.schedule(db,queue,110000,12000,7,old,out);
    check(out.length()==1&&!out.getJSONObject(0).getBoolean("final")&&!out.getJSONObject(0).getBoolean("full"));
    check(out.getJSONObject(0).getBoolean("vibrate")&&!out.getJSONObject(0).getBoolean("ring"));
    Session.schedule(db,new JSONArray(),110700,12700,7,queue,out);
    check(out.length()==1);
    Session.schedule(db,new JSONArray(),140000,42000,7,queue,out);
    check(out.length()==2&&out.getJSONObject(1).getBoolean("full")&&out.getJSONObject(1).getBoolean("final"));
    out=new JSONArray();
    db=new JSONObject().put("timers",new JSONArray().put(create("down").put("alert",settings)));
    Session.schedule(db,new JSONArray(),510000,412000,7,null,out);
    check(out.length()==1&&out.getJSONObject(0).getBoolean("stale"));
    db=new JSONObject().put("timers",new JSONArray().put(create("down").put("since",0)));
    Session.schedule(db,new JSONArray(),510000,412000,7,null,out);
    check(out.length()==1);
    db=new JSONObject().put("timers",new JSONArray().put(create("down")));
    Session.schedule(db,new JSONArray(),100000000,100000000,7,null,out);
    check(out.length()==1);
    x=create("down");
    check(!state(x,4000).adjust(x,0)&&!state(x,4000).adjust(x,360000));
    check(state(x,4000).adjust(x,90)&&x.getLong("seconds")==10);
    check(state(x,4000).display().equals("00:01:30")&&state(x,94000).done);
    check(!state(x,94000).adjust(x,1));
    x=create("loop");check(!state(x,2000).adjust(x,30));
    x=create("up");check(!state(x,2000).adjust(x,30));
    x=create("down").put("since",0).put("elapsed",3000);
    check(state(x,5000).adjust(x,27)&&!state(x,7500).running&&state(x,7500).display().equals("00:00:27"));
    JSONObject a=create("down").put("quick",true).put("color",3).put("id","qa").put("alert",settings);
    JSONObject b=create("down").put("quick",true).put("color",4).put("id","qb").put("alert",settings);
    db=new JSONObject().put("timers",new JSONArray().put(create("up")))
        .put("instant",new JSONArray().put(a).put(b));
    check(Session.timers(db).length()==3);
    queue=new JSONArray();out=new JSONArray();
    check(!Session.schedule(db,queue,104000,6000,7,null,out)&&queue.length()==2);
    check(state(a,4000).control(db,a,"PAUSE",6000,7));
    check(Session.schedule(db,new JSONArray(),110000,12000,7,queue,out));
    check(db.getJSONArray("timers").length()==1&&db.getJSONArray("instant").length()==1&&out.length()==1);
    check(db.getJSONArray("history").getJSONObject(0).getJSONObject("quick").getInt("seconds")==10);
    check(out.getJSONObject(0).getString("quickId").equals("qb")&&out.getJSONObject(0).getLong("quickStart")==100000);
    JSONObject snooze=AlarmPlan.later(out.getJSONObject(0),110000,13);
    check(snooze.getString("quickId").equals("qb")&&snooze.getLong("quickStart")==100000);
    check(state(a,15000).control(db,a,"RESUME",17000,7));
    check(Session.schedule(db,new JSONArray(),121000,23000,7,null,out));
    check(db.getJSONArray("instant").length()==0&&out.length()==2&&db.getJSONArray("history").length()==2);
    check(!Session.schedule(db,new JSONArray(),122000,24000,7,null,out)&&out.length()==2);
    System.out.println("Passed "+checks+" session and anniversary checks");
 }
}
