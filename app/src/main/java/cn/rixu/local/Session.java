package cn.rixu.local;
import org.json.*;
import java.util.Locale;

/** One session has a wall-clock start and an elapsed-realtime anchor for the current boot. */
final class Session {
    final boolean up,loop,rest,running,done;
    final int round;
    final long used,total,phaseEnd,focus,raw,now;
    final String label;
    Session(JSONObject x,long time,long mono,int boot){
        now=time;
        long since=x.optLong("since"),duration=x.optLong("seconds")*1000L,pause=x.optLong("rest")*1000L;
        int count=x.optInt("rounds",1);
        String kind=x.optString("kind","down");
        up="up".equals(kind);loop="loop".equals(kind);
        if("down".equals(kind))duration+=x.optLong("bonus")*1000L;
        total=up?Long.MAX_VALUE:loop?duration*count+pause*(count-1):duration;
        boolean same=boot>=0&&boot==x.optInt("boot",-1)&&mono>=x.optLong("mono");
        raw=x.optLong("elapsed")+(since==0?0:Math.max(0,same?mono-x.optLong("mono"):now-since));
        used=Math.min(raw,total);
        done=raw>=total;running=since!=0&&!done;
        long cycle=loop?Math.max(1,duration+pause):0;
        round=loop?Math.min(count,1+(int)(used/cycle)):1;
        long phase=used-(round-1)*cycle;
        rest=loop&&round<count&&phase>=duration;
        phaseEnd=up?Long.MAX_VALUE:(round-1)*cycle+(rest?cycle:duration);
        focus=loop?(round-1)*duration+Math.min(duration,phase):used;
        label=up?"正计时":loop?(rest?"休息 ":"专注 ")+round+"/"+count:"倒计时";
    }
    long next(){return up?Long.MAX_VALUE:now+phaseEnd-used;}
    String display(){
        long s=up?used/1000:(phaseEnd-used+999)/1000;
        return format(s);
    }
    static String format(long s){
        return String.format(Locale.ROOT,"%02d:%02d:%02d",s/3600,(s/60)%60,s%60);
    }
    boolean adjust(JSONObject x,int seconds)throws JSONException{
        if(up||loop||done||x.optLong("started")<=0||seconds<1||seconds>359999)return false;
        x.put("bonus",used/1000+seconds-x.getLong("seconds"));
        return true;
    }
    void finish(JSONObject data,JSONObject x) throws JSONException {
        if(x.optLong("started")>0&&(used>=500||done)){
            JSONArray records=data.optJSONArray("history");
            if(records==null){records=new JSONArray();data.put("history",records);}
            records.put(new JSONObject().put("id",x.optString("id")).put("name",x.optString("name"))
               .put("kind",x.optString("kind","down")).put("start",x.optLong("started")).put("end",now-(raw-used))
               .put("ms",used).put("focus",focus).put("done",done).put("round",round));
        }
        x.put("started",0).put("elapsed",0).put("since",0).put("boot",-1).put("mono",0).put("bonus",0).put("finished",done);
    }
    boolean control(JSONObject data,JSONObject x,String action,long mono,int boot) throws JSONException {
        if(x.optLong("started")==0)return false;
        if(done||"STOP".equals(action))finish(data,x);
        else if("PAUSE".equals(action)&&running)x.put("since",0).put("elapsed",used).put("boot",-1);
        else if("RESUME".equals(action)&&!running)x.put("since",now).put("mono",mono).put("boot",boot);
        else return false;
        return true;
    }
    static boolean schedule(JSONObject data,JSONArray queue,long now,long mono,int boot) throws JSONException {
        return schedule(data,queue,now,mono,boot,null,null);
    }
    // Detect the transition before finish() clears the running session. An old
    // wall-clock alarm can differ from the elapsed clock by a few milliseconds.
    static boolean schedule(JSONObject data,JSONArray queue,long now,long mono,int boot,
                            JSONArray previous,JSONArray events) throws JSONException {
        boolean changed=false;
        JSONArray list=data.optJSONArray("timers");
        if(list==null)return false;
        for(int i=0;i<list.length();i++){
            JSONObject x=list.getJSONObject(i);
            if(x.optLong("since")==0)continue;
            Session s=new Session(x,now,mono,boot);
            if(s.up)continue;
            String ended=s.loop?"全部循环已完成":"倒计时已结束";
            if(s.done){
                long late=s.raw-s.total;
                if(events!=null&&late<86400000L){
                    events.put(event(x,now-late,ended,true).put("stale",late>=300000L));
                }
                s.finish(data,x);changed=true;
                continue;
            }
            String msg=s.phaseEnd==s.total?ended:
              s.rest?"休息结束，开始下一轮":x.optInt("rest")==0?"开始下一轮":"专注完成，开始休息";
            queue.put(CalendarRules.alarm(x,"timer","",s.next(),msg)
                .put("session",x.optLong("started")).put("boundary",s.phaseEnd));
            if(!s.loop||previous==null||events==null)continue;
            for(int j=0;j<previous.length();j++){
                JSONObject a=previous.optJSONObject(j);
                if(a==null||!"timer".equals(a.optString("page"))||!x.optString("id").equals(a.optString("id")))continue;
                if(a.has("session")&&a.optLong("session")!=x.optLong("started"))continue;
                boolean crossed=a.has("boundary")?a.optLong("boundary")<=s.used:a.optLong("at")<=now;
                if(!crossed)continue;
                long late=a.has("boundary")?s.used-a.optLong("boundary"):now-a.optLong("at");
                events.put(event(x,now,late>=1000?"当前 · "+s.label:a.optString("body"),false)
                    .put("stale",late>=300000L));
                break;
            }
        }
        return changed;
    }
    private static JSONObject event(JSONObject x,long at,String body,boolean end) throws JSONException {
        JSONObject opts=x.optJSONObject("alert");
        if(opts==null)opts=new JSONObject();
        return CalendarRules.alarm(x,"timer","",at,body).put("final",end)
             .put("session",x.optLong("started")).put("ring",opts.optBoolean("ring",true))
             .put("tone",opts.optString("tone","bell")).put("vibrate",opts.optBoolean("vibrate",true))
             .put("silentMedia",opts.optBoolean("silentMedia",true))
             .put("full",end&&opts.optBoolean("full",false));
    }
}
