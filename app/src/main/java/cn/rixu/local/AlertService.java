package cn.rixu.local;

import android.app.*;
import android.content.*;
import android.media.*;
import android.os.*;
import android.util.Log;
import java.util.*;

/**
 * Only runs during the short audible/haptic part of an alarm. No service or wake
 * lock during a countdown. Acknowledgement and playback share one main queue.
 */
public final class AlertService extends Service {
    private static final Handler main=new Handler(Looper.getMainLooper());
    private static final Map<String,Signal> pending=new LinkedHashMap<>();
    private static AlertService service;
    private static AudioFocusRequest focus;
    private static final int FOREGROUND=761;
    private static final String CHANNEL="timer.delivery";

    static void deliver(Context context,AlarmPlan p,boolean inApp){
        Context app=context.getApplicationContext();
        // Acquire our bounded CPU lock before the alarm receiver releases its own.
        Runnable dispatch=()->{
            for(Signal prior:new ArrayList<>(pending.values()))
                if(!prior.plan.end&&prior.plan.id.equals(p.id))prior.stop();
            if(p.full&&!inApp)try{AlarmPanel.present(app,p);}
            catch(RuntimeException e){Log.w("rixu","Alarm screen unavailable",e);}
            if((!p.ring&&!p.buzz)||pending.containsKey(p.tag))return;
            Signal signal=new Signal(app,p);
            pending.put(p.tag,signal);
            signal.hold();
            Intent start=new Intent(app,AlertService.class).putExtra("tag",p.tag);
            try{
                if(app.startForegroundService(start)!=null){
                    // A slow service launch must not lose a time-sensitive alert.
                    main.postDelayed(signal.begin,1000);
                    return;
                }
            }catch(RuntimeException e){Log.w("rixu","Short alarm service unavailable",e);}
            signal.play();
        };
        if(Looper.myLooper()==Looper.getMainLooper())dispatch.run();
        else main.post(dispatch);
    }
    static void silenceAll(){
        main.post(()->{for(Signal s:new ArrayList<>(pending.values()))s.stop();});
    }
    static void acknowledge(String tag){
        main.post(()->{
            Signal s=pending.get(tag);
            if(s!=null)s.stop();
            AlarmPanel.removeOverlayAlert(tag);
            AlarmScreen.removeAlert(tag);
        });
    }
    private Notification ongoing(){
        NotificationManager nm=getSystemService(NotificationManager.class);
        NotificationChannel ch=new NotificationChannel(CHANNEL,Lang.text(this,"计时响铃状态","Timer playback"),
            NotificationManager.IMPORTANCE_LOW);
        ch.setSound(null,null);ch.enableVibration(false);ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
        Intent stop=new Intent(this,Wake.class).setAction("cn.rixu.SILENCE");
        PendingIntent mute=PendingIntent.getBroadcast(this,0,stop,PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=new Notification.Builder(this,CHANNEL).setSmallIcon(R.drawable.notify)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setOnlyAlertOnce(true).setOngoing(true)
            .setContentTitle(Lang.text(this,"星回 · 计时提醒","Xinghui · Timer alert"))
            .setContentText(Lang.text(this,"点按停止响铃和振动","Tap to silence sound and vibration"))
            .setContentIntent(mute);
        if(Build.VERSION.SDK_INT>=31)b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_DEFERRED);
        return b.build();
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        boolean started=false;
        try{
            startForeground(FOREGROUND,ongoing());
            started=true;service=this;
        }catch(RuntimeException ex){
            Log.w("rixu","Alarm service cannot enter foreground",ex);
            stopSelf(startId);
        }
        Signal s=intent==null?null:pending.get(intent.getStringExtra("tag"));
        if(s!=null)s.play();
        if(started&&pending.isEmpty())finishService();
        return START_NOT_STICKY;
    }
    private void finishService(){
        service=null;stopForeground(STOP_FOREGROUND_REMOVE);stopSelf();
    }
    @Override public IBinder onBind(Intent i){return null;}
    @Override public void onTimeout(int id){silenceAll();stopSelf();}
    @Override public void onTimeout(int id,int type){onTimeout(id);}
    @Override public void onDestroy(){if(service==this)service=null;super.onDestroy();}

    private static void requestFocus(Context c,AudioAttributes attrs){
        if(focus!=null)return;
        try{
            AudioFocusRequest f=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(attrs)
                .setOnAudioFocusChangeListener(change->{
                    if(change==AudioManager.AUDIOFOCUS_LOSS||change==AudioManager.AUDIOFOCUS_LOSS_TRANSIENT)
                        for(Signal s:pending.values())s.releasePlayer();
                },main).build();
            if(c.getSystemService(AudioManager.class).requestAudioFocus(f)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED)
                focus=f;
        }catch(RuntimeException ex){Log.w("rixu","Alarm audio focus unavailable",ex);}
    }
    private static void abandonFocus(Context c){
        if(focus==null)return;
        try{c.getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);}
        catch(RuntimeException ignored){}
        focus=null;
    }

    private static final class Signal {
        final Context app;
        final AlarmPlan plan;
        final Runnable begin=this::play,expire=this::stop;
        boolean playing;
        MediaPlayer player;
        AudioAttributes attributes;
        Vibrator motor;
        PowerManager.WakeLock lock;
        Signal(Context c,AlarmPlan p){app=c;plan=p;}
        void hold(){
            try{
                lock=app.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"xinghui:timer-end");
                lock.acquire(plan.duration+3000L);
            }catch(RuntimeException ex){Log.w("rixu","Alarm CPU lock unavailable",ex);}
        }
        void play(){
            if(playing||pending.get(plan.tag)!=this)return;
            playing=true;
            main.postDelayed(expire,plan.duration);
            if(plan.buzz)vibrate();
            if(plan.ring){
                try{attributes=ToneBank.audio(app,plan.silentMedia);}catch(RuntimeException ignored){attributes=TimerAlerts.AUDIO;}
                requestFocus(app,attributes);sound(plan.tone);
            }
        }
        void vibrate(){
            try{
                motor=Build.VERSION.SDK_INT>=31?app.getSystemService(VibratorManager.class).getDefaultVibrator()
                    :app.getSystemService(Vibrator.class);
                if(motor==null||!motor.hasVibrator())return;
                // Also bound the pattern in hardware should the main thread stall.
                long[] pattern=plan.end?new long[]{0,420,190,420,240,640,820,420,190,420,240,640,820,420,190,420,240,640}
                    :new long[]{0,420,190,420,240,640};
                VibrationEffect effect=VibrationEffect.createWaveform(pattern,-1);
                if(Build.VERSION.SDK_INT>=33)motor.vibrate(effect,new VibrationAttributes.Builder()
                    .setUsage(VibrationAttributes.USAGE_ALARM).build());
                else motor.vibrate(effect,TimerAlerts.AUDIO);
            }catch(RuntimeException ex){Log.w("rixu","Alarm vibration unavailable",ex);}
        }
        void sound(String key){
            try{
                MediaPlayer mp=new MediaPlayer();
                player=mp;
                mp.setAudioAttributes(attributes);
                mp.setOnErrorListener((m,what,extra)->{if(player==m)failure(key);return true;});
                mp.setOnPreparedListener(m->{
                    if(player!=m||pending.get(plan.tag)!=this)return;
                    try{m.setLooping(plan.end);m.start();}
                    catch(RuntimeException e){failure(key);}
                });
                ToneBank.source(app,mp,key);
                mp.prepareAsync();
            }catch(Exception e){failure(key);}
        }
        void failure(String key){
            releasePlayer();
            if(!"bell".equals(key)&&pending.get(plan.tag)==this)sound("bell");
            else Log.w("rixu","Unable to play bundled alarm");
        }
        void releasePlayer(){
            MediaPlayer mp=player;player=null;
            if(mp!=null)try{mp.release();}catch(RuntimeException ignored){}
        }
        void stop(){
            if(pending.get(plan.tag)!=this)return;
            pending.remove(plan.tag);
            main.removeCallbacks(begin);main.removeCallbacks(expire);
            releasePlayer();
            boolean stillRinging=false,stillBuzzing=false;
            for(Signal s:pending.values()){
                stillRinging|=s.plan.ring&&s.playing;
                stillBuzzing|=s.plan.buzz&&s.playing;
            }
            if(!stillRinging)abandonFocus(app);
            if(motor!=null&&!stillBuzzing)try{motor.cancel();}catch(RuntimeException ignored){}
            if(lock!=null&&lock.isHeld())try{lock.release();}catch(RuntimeException ignored){}
            if(pending.isEmpty()&&service!=null)service.finishService();
        }
    }
}
