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
        if(p.full&&!inApp){
            Intent screen=new Intent(c,AlarmScreen.class).setData(Uri.fromParts("rixu",p.tag,null))
                .putExtra("tag",p.tag).putExtra("name",p.name).putExtra("detail",p.detail)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent open=PendingIntent.getActivity(c,0,screen,FLAGS);
            b.setContentIntent(open).setAutoCancel(false);
            b.getExtras().putBoolean("xinghuiFull",true);
            // Use the system lock-screen surface even when the overlay grant is absent.
            if(!p.useWindow(inApp,AlarmPanel.unlocked(c),AlarmPanel.allowed(c))&&p.useLockScreen(inApp,fullAllowed(c)))
                b.setFullScreenIntent(open,true);
        }
        nm.notify(p.end?p.tag:p.id,p.end?END:STEP,b.build());
    }
    static void dismiss(Context c,String tag){
        if(!AlarmPlan.valid(tag))return;
        AlertService.acknowledge(tag);
        boolean end=tag.startsWith("end.");
        if(end)MainActivity.acknowledged(tag);
        c.getSystemService(NotificationManager.class).cancel(end?tag:tag.split("[.]")[1],end?END:STEP);
    }
}
