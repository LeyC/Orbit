package cn.rixu.local;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import java.time.*;
import org.json.*;

final class Store {
    private static final String FILE="rixu-v1";
    static SharedPreferences prefs(Context c){return c.getSharedPreferences(FILE,0);}
    static JSONObject data(Context c) throws JSONException {
        return new JSONObject(prefs(c).getString("data","{}"));
    }
    static boolean exact(Context c) {
        return Build.VERSION.SDK_INT<31||c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }
    static boolean allowed(Context c) {
        NotificationManager n=c.getSystemService(NotificationManager.class);
        return n.areNotificationsEnabled();
    }
    static Intent route(Context c,String page,String day,String id) {
        return new Intent(c,MainActivity.class).setData(new Uri.Builder().scheme("rixu").authority(page)
          .appendQueryParameter("day",day).appendQueryParameter("id",id).build())
          .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
    }
    static PendingIntent open(Context c,String page,String day,String id) {
        return PendingIntent.getActivity(c,0,route(c,page,day,id),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    // Keep a user-started countdown separate from calendar and maintenance alarms.
    // An alarm-clock wakeup is visible in Android and can fire inside idle mode.
    static boolean armTimer(Context c,PendingIntent wake,long at,String id){
        AlarmManager am=c.getSystemService(AlarmManager.class);
        if(at==Long.MAX_VALUE){am.cancel(wake);return false;}
        if(exact(c)){
            try{
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(at,open(c,"timer","",id)),wake);
                return true;
            }catch(RuntimeException ignored){}
            try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,wake);return true;}
            catch(RuntimeException ignored){}
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,wake);
        return false;
    }
    static void show(Context c,JSONObject a) {
        if(!allowed(c))return;
        String page=a.optString("page"), day=a.optString("date"), id=a.optString("id");
        String type=page.equals("timer")?Lang.text(c,"倒计时","Timer"):page.equals("plan")?Lang.text(c,"日程提醒","Event reminder"):Lang.text(c,"计日提醒","Date reminder");
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        NotificationChannel channel=new NotificationChannel(page,type,NotificationManager.IMPORTANCE_HIGH);
        channel.enableVibration(true);
        nm.createNotificationChannel(channel);
        Notification n=new Notification.Builder(c,page).setSmallIcon(R.drawable.notify)
          .setColor(0xff217159).setContentTitle(a.optString("name")).setContentText(Lang.detail(c,a.optString("body")))
          .setSubText(type).setAutoCancel(true).setContentIntent(open(c,page,day,id))
          .setCategory(page.equals("timer")?Notification.CATEGORY_ALARM:Notification.CATEGORY_REMINDER)
          .setVisibility(Notification.VISIBILITY_PRIVATE).build();
        nm.notify(id,1,n);
    }
    static synchronized boolean save(Context c,String json,int expected) {
        if(Safety.blocked())return false;
        return write(c,json,expected,false);
    }
    static synchronized boolean restore(Context c,String json,int expected) {
        return write(c,json,expected,true);
    }
    private static boolean write(Context c,String json,int expected,boolean restore) {
        try {
            JSONObject db=new JSONObject(json);
            if(db.getJSONArray("timers").length()>20 || db.optJSONArray("instant")!=null&&db.getJSONArray("instant").length()>20 || expected!=prefs(c).getInt("revision",0))return false;
            if(restore&&Safety.blocked()&&!Safety.quarantine(c,prefs(c).getString("data","")))return false;
            return update(c,db,true,!restore,restore);
        }catch(Exception e){Log.e("rixu","Save",e);return false;}
    }
    static synchronized void refresh(Context c,boolean deliver){
        if(Safety.blocked())return;
        try{update(c,data(c),false,deliver);}catch(Exception e){Log.e("rixu","Refresh",e);}
    }
    static JSONObject active(JSONObject db,String id,long started)throws JSONException{
        if(started<=0||Safety.blocked())return null;
        JSONArray list=Session.timers(db);if(list==null)return null;
        for(int i=0;i<list.length();i++){
            JSONObject x=list.getJSONObject(i);
            if(x.optString("id").equals(id)&&x.optLong("started")==started)return x;
        }
        return null;
    }
    static void control(Context c,String id,String op,long started){
        if("PAUSE".equals(op)||"RESUME".equals(op))changeTimer(c,id,started,op,0);
    }
    static synchronized boolean changeTimer(Context c,String id,long started,String op,int seconds){
        try{
            JSONObject d=data(c),x=active(d,id,started);
            if(x==null)return false;
            long now=System.currentTimeMillis(),mono=android.os.SystemClock.elapsedRealtime();
            int boot=Live.boot(c);
            Session s=new Session(x,now,mono,boot);
            if(s.done){update(c,d,false,true);return false;}
            boolean changed="EDIT".equals(op)?s.adjust(x,seconds):s.control(d,x,op,mono,boot);
            return changed&&update(c,d,true,true);
        }catch(Exception e){Log.e("rixu","Timer",e);return false;}
    }
    static synchronized void toggle(Context c,String id,String day){
        if(!LocalDate.now().toString().equals(day)){Widgets.refreshAll(c);return;}
        try{
            JSONObject db=data(c);
            JSONArray list=db.getJSONArray("tasks");
            for(int i=0;i<list.length();i++){
                JSONObject task=list.getJSONObject(i);
                if(!id.equals(task.optString("id"))||!CalendarRules.occurs(task,LocalDate.now(),false))continue;
                JSONArray done=task.optJSONArray("done");
                if(done==null){done=new JSONArray();task.put("done",done);}
                boolean found=false;
                for(int k=0;k<done.length();k++)if(day.equals(done.optString(k))){done.remove(k);found=true;break;}
                if(!found)done.put(day);
                update(c,db,true,true);break;
            }
        }catch(Exception e){Log.e("rixu","Widget",e);}
    }
    // Persist the old alarm queue separately so an app restart cannot lose a due reminder.
    private static boolean update(Context c,JSONObject db,boolean changed,boolean deliver) throws JSONException {
        return update(c,db,changed,deliver,false);
    }
    private static boolean update(Context c,JSONObject db,boolean changed,boolean deliver,boolean restore) throws JSONException {
        if(Safety.blocked()&&!restore)return false;
        SharedPreferences p=prefs(c);
        int rev=p.getInt("revision",0);
        long now=System.currentTimeMillis();
        JSONArray old;
        try{old=restore?new JSONArray():new JSONArray(p.getString("queue","[]"));}
        catch(JSONException malformed){old=new JSONArray();}
        ZoneId zone=ZoneId.systemDefault();
        JSONArray queue=CalendarRules.upcoming(db,now,zone);
        long mono=android.os.SystemClock.elapsedRealtime();int boot=Live.boot(c);
        JSONArray arrivals=new JSONArray();
        if(Session.schedule(db,queue,now,mono,boot,old,restore?null:arrivals))changed=true;
        SharedPreferences.Editor edit=p.edit().putString("queue",queue.toString());
        if(changed&&db.optJSONObject("prefs")!=null){
            JSONObject prefs=db.getJSONObject("prefs");
            edit.putBoolean("alarmMotion",prefs.optBoolean("motion",true))
                .putString("alarmLook",prefs.optString("arrival","{}"));
        }
        if(changed)edit.putString("data",db.toString()).putInt("revision",p.getInt("revision",0)+1);
        if(restore&&!Safety.blocked())edit.putLong("undoAt",now).putString("undo",p.getString("data",""));
        if(!Safety.commit(p,edit,"data","revision","queue","undoAt","undo","alarmMotion","alarmLook"))return false;
        if(changed&&(restore||Safety.trusted(rev)))Safety.checked(c,rev+1);
        // The write is already durable. Alarm or widget failures must not make
        // the editor retry the same insert.
        try {
        try{Live.render(c,db,now,mono,boot);}catch(Exception e){Log.w("rixu","Progress",e);}
        for(int i=0;i<arrivals.length();i++){
            try{TimerAlerts.post(c,arrivals.getJSONObject(i));}
            catch(Exception ex){Log.w("rixu","Timer alert",ex);}
        }
        if(deliver)for(int i=0;i<old.length();i++){
            JSONObject a=old.optJSONObject(i);
            if(a==null||"timer".equals(a.optString("page")))continue;
            long late=now-a.optLong("at");
            if(late>=0&&late<86400000L){
                try{
                    show(c,a);
                }catch(RuntimeException ex){Log.w("rixu","Notification",ex);}
            }
        }
        long next=Long.MAX_VALUE,timer=Long.MAX_VALUE;
        String timerId="";
        for(int i=0;i<queue.length();i++){
            JSONObject row=queue.getJSONObject(i);
            long at=row.optLong("at");
            if(!"timer".equals(row.optString("page")))next=Math.min(next,at);
            else if(at<timer){timer=at;timerId=row.optString("id");}
        }
        PendingIntent countdown=PendingIntent.getBroadcast(c,3,new Intent(c,Wake.class).setAction("cn.rixu.TIMER"),PendingIntent.FLAG_IMMUTABLE);
        try{armTimer(c,countdown,timer,timerId);}
        catch(RuntimeException e){Log.w("rixu","Timer scheduling",e);}
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent wake=PendingIntent.getBroadcast(c,1,new Intent(c,Wake.class).setAction("cn.rixu.TICK"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        if(next==Long.MAX_VALUE)am.cancel(wake);
        else {
            boolean set=false;
            if(exact(c))try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,wake);set=true;}catch(SecurityException ignored){}
            if(!set)am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,wake);
        }
        PendingIntent midnight=PendingIntent.getBroadcast(c,2,new Intent(c,Wake.class).setAction("cn.rixu.DAY"),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        if(Widgets.hasAny(c)){
            long midnightMs=LocalDate.now(zone).plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli();
            am.set(AlarmManager.RTC,midnightMs,midnight);
            Widgets.refreshAll(c);
        }else am.cancel(midnight);
        }catch(Exception post){Log.w("rixu","Reschedule",post);}
        return true;
    }
}
