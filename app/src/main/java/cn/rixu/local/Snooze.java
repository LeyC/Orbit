package cn.rixu.local;
import android.app.*;
import android.content.*;
import android.util.Log;
import org.json.*;

/** Persist follow-ups separately: snoozing never restarts the original session. */
final class Snooze {
    private static final String KEY="snoozed";
    private static JSONArray read(Context c)throws JSONException{
        return new JSONArray(Store.prefs(c).getString(KEY,"[]"));
    }
    private static void arm(Context c,JSONArray queue)throws JSONException{
        long at=Long.MAX_VALUE;
        for(int i=0;i<queue.length();i++)at=Math.min(at,queue.getJSONObject(i).getLong("at"));
        PendingIntent pi=PendingIntent.getBroadcast(c,13,new Intent(c,Wake.class).setAction("cn.rixu.LATER"),PendingIntent.FLAG_IMMUTABLE);
        Store.armTimer(c,pi,at,"");
    }
    static void shortcut(Context c,Intent action){
        String tag=action.getStringExtra("tag");
        if(!AlarmPlan.valid(tag))return;
        try{
            JSONObject event=new JSONObject(action.getStringExtra("event"));
            if(!new AlarmPlan(event,"").tag.equals(tag))return;
            if(add(c,new JSONArray().put(event),5)){
                TimerAlerts.dismiss(c,tag);return;
            }
        }catch(Exception ignored){}
        android.widget.Toast.makeText(c,Lang.text(c,"未能设置，请重试","Could not snooze. Try again."),android.widget.Toast.LENGTH_SHORT).show();
    }
    static synchronized boolean add(Context c,JSONArray events,int minutes){
        try{
            JSONArray q=read(c);
            if(events.length()==0||q.length()+events.length()>256||minutes<1||minutes>60)return false;
            long now=System.currentTimeMillis();
            for(int i=0;i<events.length();i++)q.put(AlarmPlan.later(events.getJSONObject(i),now,minutes));
            SharedPreferences pref=Store.prefs(c);
            String old=pref.getString(KEY,"[]");
            if(!Safety.commit(pref,pref.edit().putString(KEY,q.toString()),KEY))return false;
            try{arm(c,q);}
            catch(RuntimeException ex){
                Safety.commit(pref,pref.edit().putString(KEY,old),KEY);
                throw ex;
            }
            return true;
        }catch(Exception e){Log.w("rixu","Could not schedule snooze",e);return false;}
    }
    static synchronized void refresh(Context c){
        if(!Store.prefs(c).contains(KEY))return;
        try{
            JSONArray q=read(c),left=new JSONArray(),due=new JSONArray();
            long now=System.currentTimeMillis();
            for(int i=0;i<q.length();i++){
                JSONObject item=q.getJSONObject(i);
                long late=now-item.getLong("at");
                if(late<0)left.put(item);
                else if(late<86400000L)due.put(item.put("stale",late>=300000L));
            }
            if(left.length()!=q.length()){
                SharedPreferences.Editor edit=Store.prefs(c).edit();
                if(left.length()>0)edit.putString(KEY,left.toString());else edit.remove(KEY);
                if(!Safety.commit(Store.prefs(c),edit,KEY))return;
            }
            for(int i=0;i<due.length();i++)try{TimerAlerts.post(c,due.getJSONObject(i));}
                catch(Exception error){Log.w("rixu","Follow-up reminder failed",error);}
            arm(c,left);
        }catch(Exception e){Log.w("rixu","Could not reschedule snooze",e);}
    }
}
