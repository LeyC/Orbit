package cn.rixu.local;

import android.app.*;
import android.content.Intent;
import android.os.*;
import android.service.notification.StatusBarNotification;
import android.view.WindowManager;
import java.lang.ref.WeakReference;

/** This private activity shows the timer only and never unlocks the device. */
public final class AlarmScreen extends Activity {
    private static WeakReference<AlarmScreen> current=new WeakReference<>(null);
    private AlarmPanel panel;
    private boolean visible;
    private final Handler main=new Handler(Looper.getMainLooper());
    private final Runnable releaseScreen=()->getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    static boolean showing(android.content.Context context){
        AlarmScreen a=current.get();
        return a!=null&&a.visible&&!a.isFinishing()&&!a.isDestroyed()
            &&context.getSystemService(PowerManager.class).isInteractive();
    }
    private void wakeDisplay(){
        if(Build.VERSION.SDK_INT>=27){setShowWhenLocked(true);setTurnScreenOn(true);}
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED|WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        main.removeCallbacks(releaseScreen);main.postDelayed(releaseScreen,30000);
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        wakeDisplay();
        current=new WeakReference<>(this);
        panel=new AlarmPanel(this,this::finishAndRemoveTask);
        setContentView(panel.view);
        receive(getIntent());
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);wakeDisplay();receive(i);}
    private void receive(Intent i){
        String tag=i.getStringExtra("tag");
        if(!AlarmPlan.valid(tag)||!tag.startsWith("end.")){finish();return;}
        String detail=i.getStringExtra("detail");
        panel.add(tag,i.getStringExtra("name"),detail,i.getStringExtra("event"));
        AlarmPanel.handOff(panel);
        try{
            for(StatusBarNotification s:getSystemService(NotificationManager.class).getActiveNotifications()){
                Bundle extras=s.getNotification().extras;
                if(s.getId()==TimerAlerts.END&&s.getTag()!=null&&extras.getBoolean("xinghuiFull")
                    &&System.currentTimeMillis()-s.getPostTime()<=AlarmPlan.WINDOW_MS)
                    panel.add(s.getTag(),extras.getString(Notification.EXTRA_TITLE,""),detail,extras.getString("timerEvent"));
            }
        }catch(RuntimeException ignored){}
    }
    static boolean appendIfVisible(AlarmPlan p){
        AlarmScreen a=current.get();
        if(a==null||!a.visible||a.isFinishing()||a.isDestroyed())return false;
        a.panel.add(p.tag,p.name,p.detail,p.event);
        return true;
    }
    static void removeAlert(String tag){
        AlarmScreen a=current.get();
        if(a!=null&&!a.isFinishing())a.panel.remove(tag);
    }
    @Override protected void onStart(){super.onStart();visible=true;}
    @Override protected void onStop(){visible=false;super.onStop();}
    @Override public void onBackPressed(){panel.acknowledge();}
    @Override protected void onDestroy(){main.removeCallbacks(releaseScreen);if(current.get()==this)current.clear();super.onDestroy();}
}
