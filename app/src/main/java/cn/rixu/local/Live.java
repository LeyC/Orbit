package cn.rixu.local;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.SystemClock;
import android.provider.Settings;
import org.json.*;
import java.util.*;

final class Live {
    static int boot(Context c){return Settings.Global.getInt(c.getContentResolver(),Settings.Global.BOOT_COUNT,-1);}
    static PendingIntent control(Context c,String op,String id,long started){
        Intent i=new Intent(c,Wake.class).setAction("cn.rixu.CONTROL").setData(Uri.parse("rixu://time/"+op+"/"+id+"/"+started)).putExtra("started",started).putExtra("op",op).putExtra("id",id);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static android.widget.RemoteViews face(Context c, boolean big, String title, String id,
            Session s, long started, long base) {
        android.widget.RemoteViews v=new android.widget.RemoteViews(c.getPackageName(),big?R.layout.timer_big:R.layout.timer_small);
        String pause=s.running?Lang.text(c,"暂停","Pause"):Lang.text(c,"继续","Resume");
        String edit=Lang.text(c,"修改","Edit"),stop=Lang.text(c,"结束","Stop");
        String state=s.running?Lang.detail(c,s.label):Lang.text(c,"已暂停","Paused");
        v.setTextViewText(R.id.liveName,(!s.running?state+" · ":"")+title+(s.running&&(big||s.loop)?" · "+state:""));
        v.setViewVisibility(R.id.liveTime,s.running?0:8);
        v.setViewVisibility(R.id.liveHold,s.running?8:0);
        v.setChronometerCountDown(R.id.liveTime,!s.up);
        v.setChronometer(R.id.liveTime,base,null,s.running);
        v.setTextViewText(R.id.liveHold,s.display());
        v.setImageViewResource(R.id.liveToggleIcon,s.running?R.drawable.notif_pause:R.drawable.notif_play);
        int[] ids={R.id.liveToggle,R.id.liveEdit,R.id.liveEnd};
        String[] labels={pause,edit,stop};
        for(int i=0;i<ids.length;i++)v.setContentDescription(ids[i],labels[i]);
        if(big){
            v.setTextViewText(R.id.liveToggleText,pause);
            v.setTextViewText(R.id.liveEditText,edit);
            v.setTextViewText(R.id.liveEndText,stop);
        }
        v.setOnClickPendingIntent(R.id.liveFace,Store.open(c,"timer","",id));
        v.setOnClickPendingIntent(R.id.liveToggle,control(c,s.running?"PAUSE":"RESUME",id,started));
        v.setOnClickPendingIntent(R.id.liveEdit,Store.open(c,"edit",Long.toString(started),id));
        v.setOnClickPendingIntent(R.id.liveEnd,Store.open(c,"stop",Long.toString(started),id));
        return v;
    }
    static void render(Context c,JSONObject data,long now,long mono,int boot) throws JSONException{
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        Set<String> shown=new HashSet<>(Store.prefs(c).getStringSet("live",Collections.emptySet()));
        Set<String> keep=new HashSet<>();
        Map<String,Notification> onScreen=new HashMap<>();
        for(android.service.notification.StatusBarNotification n:nm.getActiveNotifications()){
            if(n.getId()==2&&n.getTag()!=null){onScreen.put(n.getTag(),n.getNotification());shown.add(n.getTag());}
        }
        JSONArray list=data.optJSONArray("timers");
        if(list!=null&&Store.allowed(c)){
            NotificationChannel ch=new NotificationChannel("live",Lang.text(c,"计时进度","Active timers"),NotificationManager.IMPORTANCE_LOW);
            ch.setSound(null,null);ch.enableVibration(false);nm.createNotificationChannel(ch);
            for(int i=0;i<list.length();i++){
                JSONObject x=list.getJSONObject(i);
                if(x.optLong("started")==0)continue;
                Session s=new Session(x,now,mono,boot);
                if(s.done)continue;
                String id=x.getString("id"),title=x.optString("name");
                long anchor=s.up?now-s.used:s.next();
                String description=s.running?Lang.detail(c,s.label):Lang.text(c,"已暂停 · ","Paused · ")+s.display();
                Notification prior=onScreen.get(id);
                if(prior!=null&&prior.extras.getInt("layoutVer")==310&&prior.extras.getBoolean("english")==Lang.en(c)&&prior.extras.getLong("rixuRun",-1)==x.optLong("started")&&title.equals(prior.extras.getString(Notification.EXTRA_TITLE))
                        &&description.equals(prior.extras.getString(Notification.EXTRA_TEXT))
                        &&(!s.running||Math.abs(prior.when-anchor)<250)){
                    keep.add(id);continue;
                }
                Notification.Builder b=new Notification.Builder(c,"live").setSmallIcon(R.drawable.notify)
                    .setOngoing(true).setOnlyAlertOnce(true).setColor(0xff217159).setContentTitle(title)
                    .setVisibility(Notification.VISIBILITY_PRIVATE).setCategory(Notification.CATEGORY_STOPWATCH)
                    .setContentIntent(Store.open(c,"timer","",id)).setContentText(description)
                    .setShowWhen(false).setWhen(anchor)
                    .setStyle(new Notification.DecoratedCustomViewStyle())
                    .setCustomContentView(face(c,false,title,id,s,x.optLong("started"),mono+anchor-now))
                    .setCustomBigContentView(face(c,true,title,id,s,x.optLong("started"),mono+anchor-now));
                b.getExtras().putInt("layoutVer",310);
                b.getExtras().putBoolean("english",Lang.en(c));
                b.getExtras().putLong("rixuRun",x.optLong("started"));nm.notify(id,2,b.build());keep.add(id);
            }
        }
        shown.removeAll(keep);for(String tag:shown)nm.cancel(tag,2);
        Store.prefs(c).edit().putStringSet("live",keep).apply();
    }
    static boolean timerTest(Context c,String tone,boolean ring,boolean vibrate,boolean full,boolean silentMedia){
        long now=System.currentTimeMillis();
        Intent i=new Intent(c,Wake.class).setAction("cn.rixu.TIMER_TEST")
            .putExtra("tone",AlarmPlan.soundKey(tone)).putExtra("ring",ring)
            .putExtra("vibrate",vibrate).putExtra("full",full).putExtra("silentMedia",silentMedia).putExtra("session",now);
        PendingIntent pi=PendingIntent.getBroadcast(c,11,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        return Store.armTimer(c,pi,now+5000,"");
    }
    static void sendTimerTest(Context c,Intent i){
        long session=i.getLongExtra("session",0),at=session+5000;
        if(session<=0||System.currentTimeMillis()-at>=300000)return;
        try{
            TimerAlerts.post(c,new JSONObject().put("id","test").put("session",session)
                .put("at",at).put("final",true).put("name",Lang.text(c,"星回 · 计时测试","Xinghui · Timer test"))
                .put("body","倒计时已结束").put("tone",i.getStringExtra("tone"))
                .put("ring",i.getBooleanExtra("ring",false)).put("vibrate",i.getBooleanExtra("vibrate",false))
                .put("full",i.getBooleanExtra("full",false)).put("silentMedia",i.getBooleanExtra("silentMedia",true)));
        }catch(Exception e){android.util.Log.w("rixu","Timer test unavailable",e);}
    }
    static PendingIntent testIntent(Context c){
        return PendingIntent.getBroadcast(c,10,new Intent(c,Wake.class).setAction("cn.rixu.PROBE"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static void test(Context c){
        long at=System.currentTimeMillis()+5000;
        Store.prefs(c).edit().putLong("testAt",at).putLong("testSent",0).apply();
        AlarmManager am=c.getSystemService(AlarmManager.class);
        if(Store.exact(c))try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,testIntent(c));return;}catch(SecurityException ignored){}
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,testIntent(c));
    }
    static void probe(Context c){
        try{
            String id="probe";
            if(!Store.allowed(c))return;
            Store.show(c,new JSONObject().put("id",id).put("page","plan").put("name",Lang.text(c,"星回 · 提醒测试","Xinghui · Test reminder")).put("body",Lang.text(c,"测试提醒已触发，点按返回日历。","Test sent. Tap to open Calendar.")));
            Store.prefs(c).edit().putLong("testSent",System.currentTimeMillis()).apply();
        }catch(Exception ignored){}
    }
    static String report(Context c){
        long at=Store.prefs(c).getLong("testAt",0),sent=Store.prefs(c).getLong("testSent",0);
        ArrayList<String> muted=new ArrayList<>();
        for(String id:new String[]{"live",TimerAlerts.CHANNEL,"plan","days"}){
            NotificationChannel ch=c.getSystemService(NotificationManager.class).getNotificationChannel(id);
            if(ch!=null&&ch.getImportance()==NotificationManager.IMPORTANCE_NONE)muted.add(ch.getName().toString());
        }
        return (muted.isEmpty()?"":Lang.text(c,"已关闭渠道 · ","Muted channels · ")+String.join(Lang.text(c,"、",", "),muted)+Lang.text(c,"。",". "))+
            (at==0?Lang.text(c,"可锁屏检查横幅、声音和振动。","Lock the screen and check the banner, sound and vibration."):sent>0?Lang.text(c,"上次已向系统发送通知，偏差 ","Last test sent to Android. Offset: ")+Math.round((sent-at)/1000.0)+Lang.text(c," 秒。请核对是否收到。"," s. Check if it arrived."):
             System.currentTimeMillis()>at+2000?Lang.text(c,"尚未发送，请检查权限和省电设置。","Not sent yet. Check permissions and battery settings."):Lang.text(c,"等待测试提醒…","Waiting for test…"));
    }
}
