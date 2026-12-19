package cn.rixu.local;

import android.app.*;
import android.content.*;
import android.media.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import org.json.*;

/** Sound and vibration belong to the timer. Android notifications are visual only. */
final class TimerAlerts {
    static final int END=3, STEP=4;
    private static final int FLAGS=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
    static final AudioAttributes AUDIO=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    static boolean fullAllowed(Context c){
        return Build.VERSION.SDK_INT<34||c.getSystemService(NotificationManager.class).canUseFullScreenIntent();
    }
    static Uri sound(Context c,String key){
        switch(AlarmPlan.soundKey(key)){
            case "system":return Settings.System.DEFAULT_ALARM_ALERT_URI;
            case "notice":return Settings.System.DEFAULT_NOTIFICATION_URI;
            // Use a stable resource name, never a build-specific numeric resource ID.
            default:return Uri.parse("android.resource://"+c.getPackageName()+"/raw/"+AlarmPlan.soundKey(key));
        }
    }
    static final String CHANNEL="timer.completion";
    private static void visualChannel(Context c,NotificationManager nm){
        NotificationChannel ch=new NotificationChannel(CHANNEL,Lang.text(c,"计时结束与换段","Timer completion and intervals"),
            NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(null,null);
        ch.enableVibration(false);
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
    }
    static boolean important(Context c){
        NotificationChannel ch=c.getSystemService(NotificationManager.class).getNotificationChannel(CHANNEL);
        return ch==null||ch.getImportance()>=NotificationManager.IMPORTANCE_HIGH;
    }
    static boolean muted(Context c){
        AudioManager audio=c.getSystemService(AudioManager.class);
        return audio.getStreamVolume(AudioManager.STREAM_ALARM)==0||audio.isStreamMute(AudioManager.STREAM_ALARM);
    }
    private static PendingIntent launchIntent(Context c,Intent screen){
        if(Build.VERSION.SDK_INT<35)return PendingIntent.getActivity(c,0,screen,FLAGS);
        // Only the immutable token for our private, alarm-only activity gets this grant.
        ActivityOptions options=ActivityOptions.makeBasic();
        options.setPendingIntentCreatorBackgroundActivityStartMode(Build.VERSION.SDK_INT>=36
            ?ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOW_ALWAYS:ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED);
        return PendingIntent.getActivity(c,0,screen,FLAGS,options.toBundle());
    }
    static void checkLocked(Context c,Intent screen,String tag){
        Context app=c.getApplicationContext();
        // Some builds accept the notification but leave the display asleep.
        // Retry once, only with both user grants and a still-undismissed alert.
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(()->{
            try{
                if(AlarmPanel.unlocked(app)||!AlarmPanel.allowed(app)||!fullAllowed(app)||!important(app)
                    ||!Store.allowed(app)||AlarmScreen.showing(app))return;
                NotificationManager nm=app.getSystemService(NotificationManager.class);
                int filter=nm.getCurrentInterruptionFilter();
                if(filter==NotificationManager.INTERRUPTION_FILTER_NONE)return;
                if(filter==NotificationManager.INTERRUPTION_FILTER_PRIORITY){
                    if(!nm.isNotificationPolicyAccessGranted()||(nm.getNotificationPolicy().priorityCategories&
                            NotificationManager.Policy.PRIORITY_CATEGORY_ALARMS)==0)return;
                }
                for(android.service.notification.StatusBarNotification n:nm.getActiveNotifications()){
                    if(n.getId()==END&&tag.equals(n.getTag())&&n.getNotification().extras.getBoolean("xinghuiFull")){
                        app.startActivity(screen);break;
                    }
                }
            }catch(RuntimeException blocked){android.util.Log.w("rixu","Lock-screen activity unavailable",blocked);}
        },1350);
    }
    static void post(Context c,JSONObject event) throws JSONException {
        AlarmPlan p=new AlarmPlan(event,Lang.detail(c,event.optString("body")));
        event.put("tag",p.tag).put("detail",p.detail);
        boolean inApp=false;
        if(p.end&&!p.stale)try{inApp=MainActivity.arrived(event);}
        catch(RuntimeException ex){android.util.Log.w("rixu","Timer app display unavailable",ex);}
        // Start signal delivery first. A blocked/disabled notification channel
        // must not suppress a timer explicitly started by the user.
        if(!p.stale)try{AlertService.deliver(c,p,inApp);}
        catch(RuntimeException ex){android.util.Log.w("rixu","Alarm signal unavailable",ex);}
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(p.end)nm.cancel(p.id,STEP);
        if(!Store.allowed(c))return;
        visualChannel(c,nm);
        PendingIntent ack=PendingIntent.getBroadcast(c,0,new Intent(c,Wake.class).setAction("cn.rixu.ACK")
            .setData(Uri.fromParts("rixu",p.tag,null)).putExtra("tag",p.tag),FLAGS);
        Notification.Builder b=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.notify)
            .setColor(0xff244ab2).setCategory(Notification.CATEGORY_ALARM)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentTitle(p.name).setContentText(p.detail).setWhen(event.optLong("at"))
            .setSubText(Lang.text(c,"计时提醒","Timer alert")).setAutoCancel(true)
            .setContentIntent(Store.open(c,"timer","",p.id))
            .setDeleteIntent(ack).addAction(new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(c,R.drawable.notify),
                Lang.text(c,"知道了","Dismiss"),ack).build());
        if(p.end&&!p.stale){
            int minutes=5;
            try{minutes=Math.max(1,Math.min(60,new JSONObject(Store.prefs(c).getString("alarmLook","{}")).optInt("delay",5)));}
            catch(JSONException ignored){}
            Intent later=new Intent(c,Wake.class).setAction("cn.rixu.SNOOZE")
                .setData(Uri.fromParts("rixu",p.tag,null)).putExtra("tag",p.tag).putExtra("event",p.event).putExtra("minutes",minutes);
            PendingIntent delay=PendingIntent.getBroadcast(c,5,later,FLAGS|PendingIntent.FLAG_ONE_SHOT);
            b.addAction(new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(c,R.drawable.notify),
                Lang.format(c,minutes+" 分钟后提醒","Snooze {0} min",minutes),delay).build());
            if(event.has("quickId"))b.addAction(new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(c,R.drawable.notify),
                Lang.text(c,"命名并固定","Name & save"),
                TimerAction.pin(c,event.getString("quickId"),event.getLong("quickStart"),p.tag)).build());
        }
        Intent verifyScreen=null;
        if(p.full&&!inApp){
            Intent screen=new Intent(c,AlarmScreen.class).setData(Uri.fromParts("rixu",p.tag,null))
                .putExtra("tag",p.tag)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
            // An unfinished progress card or a previous alert must not turn
            // a fresh alarm into a silent child of an automatic summary.
            b.setGroup("orbit.timer.finish").setGroupAlertBehavior(Notification.GROUP_ALERT_ALL);
            boolean lock=!p.useWindow(inApp,AlarmPanel.unlocked(c),AlarmPanel.allowed(c))&&p.useLockScreen(inApp,fullAllowed(c));
            PendingIntent open=lock?launchIntent(c,screen):PendingIntent.getActivity(c,0,screen,FLAGS);
            b.setContentIntent(open).setAutoCancel(false);
            b.getExtras().putBoolean("xinghuiFull",true);
            b.getExtras().putString("timerEvent",p.event);
            if(lock){
                b.setFullScreenIntent(open,true);
                if(!AlarmPanel.unlocked(c))verifyScreen=screen;
            }
        }
        nm.notify(p.end?p.tag:p.id,p.end?END:STEP,b.build());
        if(verifyScreen!=null)checkLocked(c,verifyScreen,p.tag);
    }
    static java.util.Set<String> postedEnds(Context c){
        java.util.Set<String> keys=new java.util.HashSet<>();
        try{
            for(android.service.notification.StatusBarNotification n:c.getSystemService(NotificationManager.class).getActiveNotifications())
                if(n.getId()==END&&AlarmPlan.valid(n.getTag()))keys.add(n.getTag());
            return keys;
        }catch(RuntimeException ex){
            android.util.Log.w("rixu","Current notifications unavailable",ex);
            return null;
        }
    }
    static void dismiss(Context c,String tag){
        if(!AlarmPlan.valid(tag))return;
        AlertService.acknowledge(tag);
        boolean end=tag.startsWith("end.");
        if(end)MainActivity.acknowledged(tag);
        c.getSystemService(NotificationManager.class).cancel(end?tag:tag.split("[.]")[1],end?END:STEP);
    }
}
