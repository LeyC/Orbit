package cn.rixu.local;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.provider.Settings;
import org.json.*;
import java.util.*;

final class Live {
    static int boot(Context c){return Settings.Global.getInt(c.getContentResolver(),Settings.Global.BOOT_COUNT,-1);}
    // Notification identity is (tag,id). Ordinary saves must never sweep follow-ups.
    private static final int TIMER=2,LATER=5,VERSION=400;
    static String channel(Context c){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        NotificationChannel old=nm.getNotificationChannel("live");
        if(old!=null&&(old.getImportance()==NotificationManager.IMPORTANCE_NONE||
                old.getLockscreenVisibility()==Notification.VISIBILITY_SECRET))return "live";
        String id="timer.progress";
        NotificationChannel ch=new NotificationChannel(id,Lang.text(c,"计时进度与锁屏显示","Timer progress & lock screen"),
            NotificationManager.IMPORTANCE_DEFAULT);
        ch.setSound(null,null);ch.enableVibration(false);ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
        return id;
    }
    private static final class Card {
        final String id,name,label,hold;
        final boolean running,up,compactLabel,later;
        final long token,anchor;
        Card(JSONObject x,Session s){
            id=x.optString("id");name=x.optString("name");token=x.optLong("started");
            later=false;running=s.running;up=s.up;compactLabel=s.loop;
            label=s.label;hold=s.display();anchor=up?s.now-s.used:s.next();
        }
        Card(JSONObject x,FollowUps q){
            id=x.optString("id");name=x.optString("name");token=FollowUps.token(x);
            later=true;running=!FollowUps.paused(x);up=false;compactLabel=true;
            label="稍后提醒";hold=Session.format((q.remaining(x)+999)/1000);anchor=x.optLong("at");
        }
        PendingIntent toggle(Context c){
            String op=running?"PAUSE":"RESUME";
            Intent i=new Intent(c,Wake.class).setAction(later?"cn.rixu.LATER_CONTROL":"cn.rixu.CONTROL")
                .setData(new Uri.Builder().scheme("rixu").authority("time").appendPath(op)
                    .appendPath(id).appendPath(Long.toString(token)).build())
                .putExtra("started",token).putExtra("op",op).putExtra("id",id);
            return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        }
        PendingIntent action(Context c,String op){
            return TimerAction.open(c,later,id,token,op);
        }
    }
    private static android.widget.RemoteViews face(Context c,boolean big,Card s,long base,PendingIntent[] actions){
        android.widget.RemoteViews v=new android.widget.RemoteViews(c.getPackageName(),big?R.layout.timer_big:R.layout.timer_small);
        String pause=s.running?Lang.text(c,"暂停","Pause"):Lang.text(c,"继续","Resume");
        String edit=Lang.text(c,"修改","Edit"),stop=s.later?Lang.text(c,"取消","Cancel"):Lang.text(c,"结束","Stop");
        String state=s.running?Lang.detail(c,s.label):Lang.text(c,"已暂停","Paused");
        String name=s.later?Lang.text(c,"稍后提醒 · ","Snoozed · ")+s.name:s.name;
        v.setTextViewText(R.id.liveName,(!s.running?state+" · ":"")+name+(s.running&&!s.later&&(big||s.compactLabel)?" · "+state:""));
        v.setViewVisibility(R.id.liveTime,s.running?0:8);
        v.setViewVisibility(R.id.liveHold,s.running?8:0);
        v.setChronometerCountDown(R.id.liveTime,!s.up);
        v.setChronometer(R.id.liveTime,base,null,s.running);
        v.setTextViewText(R.id.liveHold,s.hold);
        v.setImageViewResource(R.id.liveToggleIcon,s.running?R.drawable.notif_pause:R.drawable.notif_play);
        int[] ids={R.id.liveFace,R.id.liveToggle,R.id.liveEdit,R.id.liveEnd};
        String[] labels={name,pause,edit,stop};
        for(int i=0;i<ids.length;i++){
            if(i>0)v.setContentDescription(ids[i],labels[i]);
            v.setOnClickPendingIntent(ids[i],actions[i]);
        }
        if(big){
            v.setTextViewText(R.id.liveToggleText,pause);
            v.setTextViewText(R.id.liveEditText,edit);
            v.setTextViewText(R.id.liveEndText,stop);
        }
        return v;
    }
    private static void sync(Context c,List<Card> cards,int kind,String key,long now,long mono){
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        Set<String> shown=new HashSet<>(Store.prefs(c).getStringSet(key,Collections.emptySet()));
        Set<String> keep=new HashSet<>();
        Map<String,Notification> onScreen=new HashMap<>();
        for(android.service.notification.StatusBarNotification n:nm.getActiveNotifications()){
            if(n.getId()==kind&&n.getTag()!=null){onScreen.put(n.getTag(),n.getNotification());shown.add(n.getTag());}
        }
        if(!cards.isEmpty()&&Store.allowed(c)){
            String channel=channel(c);
            String lang=Lang.code(c);
            for(Card s:cards){
                String description=s.running?Lang.detail(c,s.label):Lang.text(c,"已暂停 · ","Paused · ")+s.hold;
                Notification prior=onScreen.get(s.id);
                keep.add(s.id);
                if(prior!=null&&channel.equals(prior.getChannelId())&&prior.extras.getInt("layoutVer")==VERSION
                        &&lang.equals(prior.extras.getString("language"))&&prior.extras.getLong("rixuRun",-1)==s.token
                        &&s.name.equals(prior.extras.getString(Notification.EXTRA_TITLE))
                        &&description.equals(prior.extras.getString(Notification.EXTRA_TEXT))
                        &&(!s.running||Math.abs(prior.when-s.anchor)<250))continue;
                PendingIntent[] actions={s.action(c,"view"),s.toggle(c),s.action(c,"edit"),s.action(c,"stop")};
                long base=mono+(s.anchor-now);
                Notification.Builder b=new Notification.Builder(c,channel).setSmallIcon(R.drawable.notify)
                    .setGroup("orbit.timer.running").setGroupAlertBehavior(Notification.GROUP_ALERT_ALL)
                    .setOngoing(true).setAutoCancel(false).setOnlyAlertOnce(true).setColor(0xff244ab2).setContentTitle(s.name)
                    .setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_STOPWATCH)
                    .setContentIntent(actions[0]).setContentText(description)
                    .setShowWhen(false).setWhen(s.anchor)
                    .setStyle(new Notification.DecoratedCustomViewStyle())
                    .setCustomContentView(face(c,false,s,base,actions))
                    .setCustomBigContentView(face(c,true,s,base,actions));
                b.getExtras().putInt("layoutVer",VERSION);
                b.getExtras().putString("language",lang);
                b.getExtras().putLong("rixuRun",s.token);
                nm.notify(s.id,kind,b.build());
            }
        }
        shown.removeAll(keep);for(String tag:shown)nm.cancel(tag,kind);
        Store.prefs(c).edit().putStringSet(key,keep).apply();
    }
    static void render(Context c,JSONObject data,long now,long mono,int boot)throws JSONException{
        JSONArray list=Session.timers(data);
        List<Card> cards=new ArrayList<>();
        if(list!=null)for(int i=0;i<list.length();i++){
            JSONObject x=list.getJSONObject(i);
            if(x.optLong("started")==0)continue;
            Session s=new Session(x,now,mono,boot);
            if(!s.done)cards.add(new Card(x,s));
        }
        sync(c,cards,TIMER,"live",now,mono);
    }
    static void followUps(Context c,FollowUps q)throws JSONException{
        List<Card> cards=new ArrayList<>();
        for(int i=0;i<q.rows.length();i++){
            JSONObject x=q.rows.getJSONObject(i);
            if(q.remaining(x)>0)cards.add(new Card(x,q));
        }
        sync(c,cards,LATER,"liveLater",q.now,q.mono);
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
                .put("at",at).put("final",true).put("name",Lang.text(c,"星回 · 计时测试","Orbit · Timer test"))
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
            Store.show(c,new JSONObject().put("id",id).put("page","plan").put("name",Lang.text(c,"星回 · 提醒测试","Orbit · Test reminder")).put("body",Lang.text(c,"测试提醒已触发，点按返回日历。","Test sent. Tap to open Calendar.")));
            Store.prefs(c).edit().putLong("testSent",System.currentTimeMillis()).apply();
        }catch(Exception ignored){}
    }
    static String report(Context c){
        long at=Store.prefs(c).getLong("testAt",0),sent=Store.prefs(c).getLong("testSent",0);
        ArrayList<String> muted=new ArrayList<>();
        for(String id:new String[]{channel(c),TimerAlerts.CHANNEL,"plan","days"}){
            NotificationChannel ch=c.getSystemService(NotificationManager.class).getNotificationChannel(id);
            if(ch!=null&&ch.getImportance()==NotificationManager.IMPORTANCE_NONE)muted.add(ch.getName().toString());
        }
        return (muted.isEmpty()?"":Lang.text(c,"已关闭渠道 · ","Muted channels · ")+String.join(Lang.text(c,"、",", "),muted)+Lang.text(c,"。",". "))+
            (at==0?Lang.text(c,"可锁屏检查横幅、声音和振动。","Lock the screen and check the banner, sound and vibration."):sent>0?Lang.text(c,"上次已向系统发送通知，偏差 ","Last test sent to Android. Offset: ")+Math.round((sent-at)/1000.0)+Lang.text(c," 秒。请核对是否收到。"," s. Check if it arrived."):
             System.currentTimeMillis()>at+2000?Lang.text(c,"尚未发送，请检查权限和省电设置。","Not sent yet. Check permissions and battery settings."):Lang.text(c,"等待测试提醒…","Waiting for test…"));
    }
}
