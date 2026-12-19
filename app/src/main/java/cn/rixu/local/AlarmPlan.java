package cn.rixu.local;

import org.json.JSONObject;

/** A single immutable delivery decision shared by the receiver, service and UI. */
final class AlarmPlan {
    static final int FINAL_MS=8000, STEP_MS=4000, WINDOW_MS=60000;
    final String id,tag,tone,name,detail;
    final boolean end,stale,ring,buzz,full;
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
        duration=end?FINAL_MS:STEP_MS;
    }
    static boolean valid(String tag){
        return tag!=null&&tag.matches("(end[.][a-z0-9]{1,48}[.][0-9]{1,16}|step[.][a-z0-9]{1,48}[.][0-9]{1,16}[.][0-9]{1,16})");
    }
    static String soundKey(String key){
        if("harp".equals(key)||"pulse".equals(key)||"system".equals(key)||"notice".equals(key))return key;
        return "bell";
    }
    boolean useWindow(boolean inApp,boolean unlocked,boolean granted){
        return full&&!inApp&&unlocked&&granted;
    }
    boolean useLockScreen(boolean inApp,boolean granted){
        return full&&!inApp&&granted;
    }
}
