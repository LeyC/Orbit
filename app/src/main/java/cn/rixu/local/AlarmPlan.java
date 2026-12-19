package cn.rixu.local;

import org.json.JSONObject;

/** A single immutable delivery decision shared by the receiver, service and UI. */
final class AlarmPlan {
    static final int FINAL_MS=8000, STEP_MS=4000, WINDOW_MS=60000;
    final String id,tag,tone,name,detail;
    final boolean end,stale,ring,buzz,full,silentMedia;
    final String event;
    final int duration;
    AlarmPlan(JSONObject e,String description){
        id=e.optString("id");
        end=e.optBoolean("final");
        stale=e.optBoolean("stale");
        name=e.optString("name");
        detail=description;
        tone=soundKey(e.optString("tone"));
        tag=(end?"end.":"step.")+id+"."+e.optLong("session")+(end?"":"."+e.optLong("at"));
        ring=!stale&&e.optBoolean("ring",true);
        buzz=!stale&&e.optBoolean("vibrate",true);
        full=end&&!stale&&e.optBoolean("full");
        silentMedia=e.optBoolean("silentMedia",true);
        event=e.toString();
        duration=end?FINAL_MS:STEP_MS;
    }
    static JSONObject later(JSONObject src,long now,int minutes)throws org.json.JSONException{
        if(minutes<1||minutes>60)throw new IllegalArgumentException();
        String id="s"+java.util.UUID.randomUUID().toString().replace("-","");
        long at=now+minutes*60000L;
        JSONObject later=new JSONObject().put("id",id).put("session",now).put("at",at)
            .put("name",src.getString("name")).put("body","稍后提醒").put("final",true)
            .put("tone",soundKey(src.optString("tone"))).put("vibrate",src.optBoolean("vibrate",true))
            .put("silentMedia",src.optBoolean("silentMedia",true)).put("ring",src.optBoolean("ring",true))
            .put("full",src.optBoolean("full",true));
        if(src.has("quickId"))later.put("quickId",src.optString("quickId")).put("quickStart",src.optLong("quickStart"));
        return later;
    }
    /** Only the payload of a still-posted full-screen notification can rebuild that alert. */
    static AlarmPlan posted(String tag,String raw,String description){
        if(!valid(tag)||raw==null||!tag.startsWith("end."))return null;
        try{
            AlarmPlan p=new AlarmPlan(new JSONObject(raw),description);
            return p.full&&tag.equals(p.tag)?p:null;
        }catch(Exception ex){return null;}
    }
    static boolean valid(String tag){
        return tag!=null&&tag.matches("(end[.][a-z0-9]{1,48}[.][0-9]{1,16}|step[.][a-z0-9]{1,48}[.][0-9]{1,16}[.][0-9]{1,16})");
    }
    static String soundKey(String key){
        if("harp".equals(key)||"pulse".equals(key)||"system".equals(key)||"notice".equals(key))return key;
        if(custom(key)||"bamboo".equals(key)||"dew".equals(key)||"dawn".equals(key)
            ||"orbit".equals(key)||"echo".equals(key)||"beacon".equals(key))return key;
        return "bell";
    }
    static boolean custom(String s){return s!=null&&s.matches("a[a-z0-9]{8,48}");}
    static boolean media(boolean enabled,boolean silent,boolean audible,boolean unrestricted){
        return enabled&&silent&&audible&&unrestricted;
    }
    boolean useWindow(boolean inApp,boolean unlocked,boolean granted){
        return full&&!inApp&&unlocked&&granted;
    }
    boolean useLockScreen(boolean inApp,boolean granted){
        return full&&!inApp&&granted;
    }
}
