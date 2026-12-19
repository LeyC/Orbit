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
    static PendingIntent open(Context c,String page,String day,String id) {
        Intent i=new Intent(c,MainActivity.class).setData(new Uri.Builder().scheme("rixu").authority(page)
          .appendQueryParameter("day",day).appendQueryParameter("id",id).build())
          .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void show(Context c,JSONObject a) {
        if(!allowed(c))return;
        String page=a.optString("page"), day=a.optString("date"), id=a.optString("id");
        String type=page.equals("timer")?"倒计时":page.equals("plan")?"日程提醒":"计日提醒";
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        NotificationChannel channel=new NotificationChannel(page,type,NotificationManager.IMPORTANCE_HIGH);
        channel.enableVibration(true);
        nm.createNotificationChannel(channel);
        Notification n=new Notification.Builder(c,page).setSmallIcon(R.drawable.notify)
          .setColor(0xff217159).setContentTitle(a.optString("name")).setContentText(a.optString("body"))
          .setSubText(type).setAutoCancel(true).setContentIntent(open(c,page,day,id))
          .setCategory(page.equals("timer")?Notification.CATEGORY_ALARM:Notification.CATEGORY_REMINDER)
          .setVisibility(Notification.VISIBILITY_PRIVATE).build();
        nm.notify(id,1,n);
    }
    static synchronized boolean save(Context c,String json,int expected) {
        try {
            JSONObject db=new JSONObject(json);
            if(db.getJSONArray("timers").length()>20 || expected!=prefs(c).getInt("revision",0))return false;
            return update(c,db,true,true);
        }catch(Exception e){Log.e("rixu","Save",e);return false;}
    }
    static synchronized void refresh(Context c,boolean deliver){
        try{update(c,data(c),false,deliver);}catch(Exception e){Log.e("rixu","Refresh",e);}
    }
    static synchronized void control(Context c,String id,String op){
        try{
            JSONObject d=data(c);JSONArray list=d.getJSONArray("timers");
            long now=System.currentTimeMillis(),mono=android.os.SystemClock.elapsedRealtime();
            int boot=Live.boot(c);
            for(int i=0;i<list.length();i++){
                JSONObject x=list.getJSONObject(i);
                if(x.optString("id").equals(id)){
                    if(new Session(x,now,mono,boot).control(d,x,op,mono,boot))update(c,d,true,true);
                    break;
                }
            }
        }catch(Exception e){Log.e("rixu","Timer",e);}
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
        SharedPreferences p=prefs(c);
        long now=System.currentTimeMillis();
        JSONArray old=new JSONArray(p.getString("queue","[]"));
        ZoneId zone=ZoneId.systemDefault();
        JSONArray queue=CalendarRules.upcoming(db,now,zone);
        long mono=android.os.SystemClock.elapsedRealtime();int boot=Live.boot(c);
        if(Session.schedule(db,queue,now,mono,boot))changed=true;
        SharedPreferences.Editor edit=p.edit().putString("queue",queue.toString());
        if(changed)edit.putString("data",db.toString()).putInt("revision",p.getInt("revision",0)+1);
        if(!edit.commit())return false;
        try{Live.render(c,db,now,mono,boot);}catch(Exception e){Log.w("rixu","Progress",e);}
        if(deliver)for(int i=0;i<old.length();i++){
            JSONObject a=old.optJSONObject(i);
            long late=now-a.optLong("at");
            if(late>=0&&late<86400000L){
                try{
                    // An idle device can deliver an alarm after several loop boundaries.
                    if("timer".equals(a.optString("page"))&&late>=1000){
                        JSONArray clocks=db.optJSONArray("timers");
                        if(clocks!=null)for(int k=0;k<clocks.length();k++){
                            JSONObject x=clocks.getJSONObject(k);
                            if(x.optString("id").equals(a.optString("id"))&&"loop".equals(x.optString("kind"))){
                                if(x.optBoolean("finished"))a.put("body","全部循环已完成");
                                else if(x.optLong("since")>0)a.put("body","当前 · "+new Session(x,now,mono,boot).label);
                            }
                        }
                    }
                    show(c,a);
                }catch(RuntimeException ex){Log.w("rixu","Notification",ex);}
            }
        }
        long next=Long.MAX_VALUE;
        for(int i=0;i<queue.length();i++)next=Math.min(next,queue.getJSONObject(i).optLong("at"));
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
        return true;
    }
}
