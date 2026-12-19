package cn.rixu.local;

import android.app.*;
import android.content.Intent;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.*;
import android.service.notification.StatusBarNotification;
import android.view.*;
import android.widget.*;
import java.lang.ref.WeakReference;
import java.util.*;

/** Only the alarm surface may cover the keyguard. No access to planner data. */
public final class AlarmScreen extends Activity {
    private static WeakReference<AlarmScreen> current=new WeakReference<>(null);
    private final Map<String,String> alarms=new LinkedHashMap<>();
    private TextView title,detail;
    private Button done;
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private TextView label(String text,int size,int color){
        TextView t=new TextView(this);
        t.setText(text);t.setTextSize(size);t.setTextColor(color);t.setGravity(Gravity.CENTER);
        t.setPadding(0,dp(6),0,dp(6));
        return t;
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        if(Build.VERSION.SDK_INT>=27){setShowWhenLocked(true);setTurnScreenOn(true);}
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED|WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        current=new WeakReference<>(this);
        ScrollView view=new ScrollView(this);
        view.setFillViewport(true);
        view.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xff0e2143,0xff183c73,0xff0e2143}));
        LinearLayout body=new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);body.setGravity(Gravity.CENTER);
        body.setPadding(dp(26),dp(56),dp(26),dp(56));
        view.addView(body,new ScrollView.LayoutParams(-1,-2));
        ImageView mark=new ImageView(this);mark.setImageResource(R.drawable.mark);
        GradientDrawable disk=new GradientDrawable();disk.setShape(GradientDrawable.OVAL);
        disk.setColor(0xffdfefff);mark.setBackground(disk);body.addView(mark,dp(76),dp(76));
        TextView brand=label(Lang.text(this,"星回","Xinghui"),16,0xffc1dafd);
        brand.setPadding(0,dp(14),0,dp(40));body.addView(brand);
        title=label("",27,Color.WHITE);title.setTypeface(Typeface.DEFAULT_BOLD);body.addView(title);
        detail=label("",18,0xff9aece3);body.addView(detail);
        TextView clock=label("00:00:00",42,Color.WHITE);
        clock.setTypeface(Typeface.create("sans-serif-light",Typeface.NORMAL));
        clock.setPadding(0,dp(16),0,dp(50));body.addView(clock);
        done=new Button(this);done.setTextColor(0xff10274a);done.setAllCaps(false);done.setTextSize(18);
        GradientDrawable button=new GradientDrawable();button.setColor(0xffdcedff);button.setCornerRadius(dp(30));
        done.setBackground(button);done.setOnClickListener(v->dismissAll());
        body.addView(done,dp(235),dp(58));
        setContentView(view);
        receive(getIntent());
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);receive(i);}
    private void receive(Intent i){
        String tag=i.getStringExtra("tag");
        if(tag==null||!tag.startsWith("end.")){finish();return;}
        alarms.put(tag,i.getStringExtra("name"));
        // System UI may coalesce simultaneous full-screen requests.
        try{
            for(StatusBarNotification s:getSystemService(NotificationManager.class).getActiveNotifications()){
                Bundle extras=s.getNotification().extras;
                if(s.getId()==TimerAlerts.END&&s.getTag()!=null&&extras.getBoolean("xinghuiFull")
                    &&System.currentTimeMillis()-s.getPostTime()<=60000)
                    alarms.put(s.getTag(),extras.getString(Notification.EXTRA_TITLE,""));
            }
        }catch(RuntimeException ignored){}
        detail.setText(i.getStringExtra("detail"));display();
    }
    private void display(){
        if(alarms.isEmpty()){finishAndRemoveTask();return;}
        title.setText(String.join("\n",alarms.values()));
        if(alarms.size()>1)detail.setText(Lang.text(this,"计时已结束","Timers finished"));
        done.setText(alarms.size()>1?Lang.text(this,"全部知道了","Dismiss all"):Lang.text(this,"知道了","Dismiss"));
    }
    private void dismissAll(){
        for(String key:new ArrayList<>(alarms.keySet()))TimerAlerts.dismiss(this,key);
        finishAndRemoveTask();
    }
    static void appendIfVisible(String tag,String name){
        AlarmScreen a=current.get();
        if(a!=null)a.runOnUiThread(()->{
            if(!a.isDestroyed()&&!a.isFinishing()){
                a.alarms.put(tag,name);
                a.display();
            }
        });
    }
    static void removeAlert(String tag){
        AlarmScreen a=current.get();
        if(a!=null)a.runOnUiThread(()->{if(!a.isFinishing()&&a.alarms.remove(tag)!=null)a.display();});
    }
    @Override public void onBackPressed(){dismissAll();}
    @Override protected void onDestroy(){if(current.get()==this)current.clear();super.onDestroy();}
}
