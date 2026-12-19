package cn.rixu.local;
import android.app.*;
import android.content.*;
import android.util.Log;
import org.json.*;

/** Persist follow-ups separately: snoozing never restarts the original session. */
final class Snooze {
    private static final String KEY="snoozed";
    private static FollowUps read(Context c)throws JSONException{
        return new FollowUps(Store.prefs(c).getString(KEY,"[]"),System.currentTimeMillis(),
            android.os.SystemClock.elapsedRealtime(),Live.boot(c));
    }
    private static void arm(Context c,FollowUps q)throws JSONException{
        PendingIntent pi=PendingIntent.getBroadcast(c,13,new Intent(c,Wake.class).setAction("cn.rixu.LATER"),PendingIntent.FLAG_IMMUTABLE);
        Store.armTimer(c,pi,q.next(),"");
    }
    private static boolean save(Context c,FollowUps q){
        SharedPreferences pref=Store.prefs(c);
        SharedPreferences.Editor edit=pref.edit();
        if(q.rows.length()>0)edit.putString(KEY,q.rows.toString());else edit.remove(KEY);
        return Safety.commit(pref,edit,KEY);
    }
    private static void render(Context c,FollowUps q){
        try{Live.followUps(c,q);}catch(Exception e){Log.w("rixu","Follow-up progress unavailable",e);}
    }
    private static boolean apply(Context c,FollowUps q)throws JSONException{
        FollowUps old=read(c);
        if(!save(c,q))return false;
        try{arm(c,q);}
        catch(RuntimeException ex){
            if(save(c,old))arm(c,old);
            throw ex;
        }
        render(c,q);
        return true;
    }
    static void shortcut(Context c,Intent action){
        String tag=action.getStringExtra("tag");
        if(!AlarmPlan.valid(tag))return;
        java.util.Set<String> posted=TimerAlerts.postedEnds(c);
        if(posted==null||!posted.contains(tag))return;
        try{
            JSONObject event=new JSONObject(action.getStringExtra("event"));
            if(!new AlarmPlan(event,"").tag.equals(tag))return;
            if(add(c,new JSONArray().put(event),action.getIntExtra("minutes",5))){
                TimerAlerts.dismiss(c,tag);return;
            }
        }catch(Exception ignored){}
        android.widget.Toast.makeText(c,Lang.text(c,"未能设置，请重试","Could not snooze. Try again."),android.widget.Toast.LENGTH_SHORT).show();
    }
    static synchronized boolean add(Context c,JSONArray events,int minutes){
        try{
            FollowUps q=read(c);
            return q.add(events,minutes)&&apply(c,q);
        }catch(Exception e){Log.w("rixu","Could not schedule snooze",e);return false;}
    }
    static synchronized JSONObject find(Context c,String id,long token)throws JSONException{
        FollowUps q=read(c);
        int pos=q.index(id,token);
        return pos<0?null:q.rows.getJSONObject(pos);
    }
    static synchronized boolean control(Context c,String id,long token,String op,int seconds){
        try{
            FollowUps q=read(c);
            if(q.change(id,token,op,seconds))return apply(c,q);
            refresh(c);
        }catch(Exception e){Log.w("rixu","Could not change snooze",e);}
        return false;
    }
    static synchronized void refresh(Context c){
        if(!Store.prefs(c).contains(KEY)&&Store.prefs(c).getStringSet("liveLater",java.util.Collections.emptySet()).isEmpty())return;
        try{
            FollowUps q=read(c);
            int count=q.rows.length();
            JSONArray due=q.takeDue();
            if((q.rows.length()!=count||q.rebased)&&!save(c,q))return;
            render(c,q);
            for(int i=0;i<due.length();i++)try{TimerAlerts.post(c,due.getJSONObject(i));}
                catch(Exception error){Log.w("rixu","Follow-up reminder failed",error);}
            arm(c,q);
        }catch(Exception e){Log.w("rixu","Could not reschedule snooze",e);}
    }
}
