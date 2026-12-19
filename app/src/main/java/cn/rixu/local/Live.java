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
    static PendingIntent control(Context c,String op,String id){
        Intent i=new Intent(c,Wake.class).setAction("cn.rixu.CONTROL").setData(Uri.parse("rixu://time/"+op+"/"+id)).putExtra("op",op).putExtra("id",id);
        return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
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
            NotificationChannel ch=new NotificationChannel("live","计时进度",NotificationManager.IMPORTANCE_LOW);
            ch.setSound(null,null);ch.enableVibration(false);nm.createNotificationChannel(ch);
            for(int i=0;i<list.length();i++){
                JSONObject x=list.getJSONObject(i);
                if(x.optLong("started")==0)continue;
                Session s=new Session(x,now,mono,boot);
                if(s.done)continue;
                String id=x.getString("id"),title=x.optString("name");
                long anchor=s.up?now-s.used:s.next();
                String description=s.running?s.label:"已暂停 · "+s.display();
                Notification prior=onScreen.get(id);
                if(prior!=null&&prior.extras.getLong("rixuRun",-1)==x.optLong("started")&&title.equals(prior.extras.getString(Notification.EXTRA_TITLE))
                        &&description.equals(prior.extras.getString(Notification.EXTRA_TEXT))
                        &&(!s.running||Math.abs(prior.when-anchor)<250)){
                    keep.add(id);continue;
                }
                Notification.Builder b=new Notification.Builder(c,"live").setSmallIcon(R.drawable.notify)
                    .setOngoing(true).setOnlyAlertOnce(true).setColor(0xff217159).setContentTitle(title)
                    .setVisibility(Notification.VISIBILITY_PRIVATE).setCategory(Notification.CATEGORY_STOPWATCH)
                    .setContentIntent(Store.open(c,"timer","",id)).setContentText(description)
                    .setShowWhen(s.running).setWhen(anchor).setUsesChronometer(s.running).setChronometerCountDown(!s.up)
                    .addAction(R.drawable.notify,s.running?"暂停":"继续",control(c,s.running?"PAUSE":"RESUME",id));
                if(!s.up&&!s.loop)b.addAction(R.drawable.notify,"加 1 分钟",control(c,"ADD",id));
                b.addAction(R.drawable.notify,"结束…",Store.open(c,"stop",Long.toString(x.optLong("started")),id));
                b.getExtras().putLong("rixuRun",x.optLong("started"));nm.notify(id,2,b.build());keep.add(id);
            }
        }
        shown.removeAll(keep);for(String tag:shown)nm.cancel(tag,2);
        Store.prefs(c).edit().putStringSet("live",keep).apply();
    }
    static PendingIntent testIntent(Context c){
        return PendingIntent.getBroadcast(c,10,new Intent(c,Wake.class).setAction("cn.rixu.PROBE"),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static void test(Context c){
        long at=System.currentTimeMillis()+10000;
        Store.prefs(c).edit().putLong("testAt",at).putLong("testSent",0).apply();
        AlarmManager am=c.getSystemService(AlarmManager.class);
        if(Store.exact(c))try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,testIntent(c));return;}catch(SecurityException ignored){}
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,testIntent(c));
    }
    static void probe(Context c){
        try{
            String id="probe";
            if(!Store.allowed(c))return;
            Store.show(c,new JSONObject().put("id",id).put("page","plan").put("name","日序 · 提醒测试").put("body","测试提醒已触发，点按返回日历。"));
            Store.prefs(c).edit().putLong("testSent",System.currentTimeMillis()).apply();
        }catch(Exception ignored){}
    }
    static String report(Context c){
        long at=Store.prefs(c).getLong("testAt",0),sent=Store.prefs(c).getLong("testSent",0);
        ArrayList<String> muted=new ArrayList<>();
        for(String id:new String[]{"live","timer","plan","days"}){
            NotificationChannel ch=c.getSystemService(NotificationManager.class).getNotificationChannel(id);
            if(ch!=null&&ch.getImportance()==NotificationManager.IMPORTANCE_NONE)muted.add(ch.getName().toString());
        }
        return (muted.isEmpty()?"":"已关闭渠道 · "+String.join("、",muted)+"。")+
            (at==0?"可锁屏检查横幅、声音和振动。":sent>0?"上次已向系统发送通知，偏差 "+Math.round((sent-at)/1000.0)+" 秒。请核对是否收到。":
             System.currentTimeMillis()>at+2000?"尚未发送，请检查权限和省电设置。":"等待测试提醒…");
    }
}
