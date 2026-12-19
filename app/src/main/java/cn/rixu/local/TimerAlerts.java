package cn.rixu.local;

import android.app.*;
import android.content.*;
import android.media.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import org.json.*;

/** One channel per sound/vibration pair. Android freezes these settings on creation. */
final class TimerAlerts {
    static final int END=3, STEP=4;
    private static final int FLAGS=PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT;
    static final AudioAttributes AUDIO=new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
    static boolean fullAllowed(Context c){
        return Build.VERSION.SDK_INT<34||c.getSystemService(NotificationManager.class).canUseFullScreenIntent();
    }
    static String tone(String key){
        switch(key){
            case "harp": case "pulse": case "system": case "notice": return key;
            default:return "bell";
        }
    }
    static Uri sound(Context c,String key){
        switch(tone(key)){
            case "system":return Settings.System.DEFAULT_ALARM_ALERT_URI;
            case "notice":return Settings.System.DEFAULT_NOTIFICATION_URI;
            // Use a stable resource name, never a build-specific numeric resource ID.
            default:return Uri.parse("android.resource://"+c.getPackageName()+"/raw/"+tone(key));
        }
    }
    private static String name(Context c,String sound){
        switch(sound){
            case "harp":return Lang.text(c,"星弦","Starlight");
            case "pulse":return Lang.text(c,"短笛","Pipes");
            case "system":return Lang.text(c,"系统闹钟","System alarm");
            case "notice":return Lang.text(c,"系统通知音","System notification");
            case "mute":return Lang.text(c,"无铃声","No sound");
            default:return Lang.text(c,"清钟","Chime");
        }
    }
    static String channelId(String key,boolean ring,boolean buzz){
        return "arrival."+(ring?tone(key):"mute")+(buzz?".v":".n");
    }
    private static String channel(Context c,NotificationManager nm,String key,boolean ring,boolean buzz){
        String id=channelId(key,ring,buzz);
        String label=Lang.text(c,"计时 · ","Timer · ")+name(c,ring?tone(key):"mute")+
            (buzz?Lang.text(c," · 振动"," · Vibrate"):Lang.text(c," · 不振动"," · No vibration"));
        NotificationChannel ch=new NotificationChannel(id,label,NotificationManager.IMPORTANCE_HIGH);
        ch.setSound(ring?sound(c,key):null,ring?AUDIO:null);
        if(buzz)ch.setVibrationPattern(new long[]{0,360,220,360,320,600});
        ch.enableVibration(buzz);
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
        return id;
    }
    static void post(Context c,JSONObject event) throws JSONException {
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        boolean end=event.optBoolean("final"),stale=event.optBoolean("stale");
        String id=event.optString("id"),tag="end."+id+"."+event.optLong("session");
        String name=event.optString("name"),detail=Lang.detail(c,event.optString("body"));
        boolean full=end&&!stale&&event.optBoolean("full");
        event.put("tag",tag).put("detail",detail);
        if(end)nm.cancel(id,STEP);
        // A foreground timer should still be visible with notifications turned off.
        boolean inApp=end&&!stale&&MainActivity.arrived(event);
        if(!Store.allowed(c))return;
        String ch=channel(c,nm,event.optString("tone"),!stale&&event.optBoolean("ring"),!stale&&event.optBoolean("vibrate"));
        Notification.Builder b=new Notification.Builder(c,ch).setSmallIcon(R.drawable.notify)
            .setColor(0xff244ab2).setCategory(Notification.CATEGORY_ALARM)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentTitle(name).setContentText(detail).setWhen(event.optLong("at"))
            .setSubText(Lang.text(c,"计时提醒","Timer alert")).setAutoCancel(true)
            .setContentIntent(Store.open(c,"timer","",id));
        if(end){
            Intent close=new Intent(c,Wake.class).setAction("cn.rixu.ACK")
                .setData(Uri.fromParts("rixu",tag,null)).putExtra("tag",tag);
            PendingIntent ack=PendingIntent.getBroadcast(c,0,close,FLAGS);
            b.setDeleteIntent(ack).addAction(new Notification.Action.Builder(
                android.graphics.drawable.Icon.createWithResource(c,R.drawable.notify),
                Lang.text(c,"知道了","Dismiss"),ack).build());
            if(full&&!inApp){
                Intent screen=new Intent(c,AlarmScreen.class).setData(Uri.fromParts("rixu",tag,null))
                    .putExtra("tag",tag).putExtra("name",name).putExtra("detail",detail)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
                PendingIntent open=PendingIntent.getActivity(c,0,screen,FLAGS);
                b.setContentIntent(open).setAutoCancel(false);
                b.getExtras().putBoolean("xinghuiFull",true);
                if(fullAllowed(c))b.setFullScreenIntent(open,true);
            }
        }
        nm.notify(end?tag:id,end?END:STEP,b.build());
        if(full&&!inApp)AlarmScreen.appendIfVisible(tag,name);
    }
    static void dismiss(Context c,String tag){
        if(tag==null||!tag.matches("end[.][a-z0-9]{1,48}[.][0-9]{1,16}"))return;
        c.getSystemService(NotificationManager.class).cancel(tag,END);
        MainActivity.acknowledged(tag);
        AlarmScreen.removeAlert(tag);
    }
}
