package cn.rixu.local;

import android.app.KeyguardManager;
import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.hardware.display.DisplayManager;
import android.os.*;
import android.provider.Settings;
import android.util.Log;
import android.view.*;
import android.widget.*;
import java.util.*;

/** Shared branded completion view. No planner data, keyguard dismissal or input capture. */
final class AlarmPanel {
    private static AlarmPanel overlay;
    private final Map<String,String> alarms=new LinkedHashMap<>();
    private final Context c;
    final ScrollView view;
    private final TextView title,detail;
    private final Button done;
    private final Runnable close;
    private WindowManager manager;
    private static final Handler main=new Handler(Looper.getMainLooper());
    private final Runnable timeout=()->hideOverlay();
    private int dp(int n){return Math.round(n*c.getResources().getDisplayMetrics().density);}
    private TextView label(String text,int size,int color){
        TextView t=new TextView(c);
        t.setText(text);t.setTextSize(size);t.setTextColor(color);t.setGravity(Gravity.CENTER);
        t.setPadding(0,dp(6),0,dp(6));
        return t;
    }
    AlarmPanel(Context context,Runnable exit){
        c=context;close=exit;
        view=new ScrollView(c);
        view.setFillViewport(true);
        view.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xff0e2143,0xff183c73,0xff0e2143}));
        LinearLayout body=new LinearLayout(c);
        body.setOrientation(LinearLayout.VERTICAL);body.setGravity(Gravity.CENTER);
        body.setPadding(dp(26),dp(56),dp(26),dp(56));
        view.addView(body,new ScrollView.LayoutParams(-1,-2));
        ImageView mark=new ImageView(c);mark.setImageResource(R.drawable.mark);
        GradientDrawable disk=new GradientDrawable();disk.setShape(GradientDrawable.OVAL);
        disk.setColor(0xffdfefff);mark.setBackground(disk);body.addView(mark,dp(76),dp(76));
        TextView brand=label(Lang.text(c,"星回","Xinghui"),16,0xffc1dafd);
        brand.setPadding(0,dp(14),0,dp(40));body.addView(brand);
        title=label("",27,Color.WHITE);title.setTypeface(Typeface.DEFAULT_BOLD);body.addView(title);
        detail=label("",18,0xff9aece3);body.addView(detail);
        TextView clock=label("00:00:00",42,Color.WHITE);
        clock.setTypeface(Typeface.create("sans-serif-light",Typeface.NORMAL));
        clock.setPadding(0,dp(16),0,dp(50));body.addView(clock);
        done=new Button(c);done.setTextColor(0xff10274a);done.setAllCaps(false);done.setTextSize(18);
        GradientDrawable button=new GradientDrawable();button.setColor(0xffdcedff);button.setCornerRadius(dp(30));
        done.setBackground(button);done.setOnClickListener(v->acknowledge());
        body.addView(done,dp(235),dp(58));
    }
    void add(String tag,String name,String message){
        alarms.put(tag,name);
        detail.setText(message);
        render();
    }
    void remove(String tag){
        if(alarms.remove(tag)!=null)render();
    }
    void acknowledge(){
        for(String tag:new ArrayList<>(alarms.keySet()))TimerAlerts.dismiss(c,tag);
    }
    private void render(){
        if(alarms.isEmpty()){close.run();return;}
        title.setText(String.join("\n",alarms.values()));
        if(alarms.size()>1)detail.setText(Lang.text(c,"计时已结束","Timers finished"));
        done.setText(alarms.size()>1?Lang.text(c,"全部知道了","Dismiss all"):Lang.text(c,"知道了","Dismiss"));
    }
    static boolean unlocked(Context c){
        return c.getSystemService(PowerManager.class).isInteractive()
            &&!c.getSystemService(KeyguardManager.class).isKeyguardLocked();
    }
    static boolean allowed(Context c){
        try{return Settings.canDrawOverlays(c);}catch(RuntimeException e){return false;}
    }
    // Run only on the main looper, for a fresh full-screen timer while unlocked.
    static void present(Context app,AlarmPlan plan){
        if(!plan.full||AlarmScreen.appendIfVisible(plan)||!plan.useWindow(false,unlocked(app),allowed(app)))return;
        try{
            if(overlay==null){
                int type=WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;
                Context context=app;
                if(Build.VERSION.SDK_INT>=30){
                    Display d=app.getSystemService(DisplayManager.class).getDisplay(Display.DEFAULT_DISPLAY);
                    context=app.createDisplayContext(d).createWindowContext(type,null);
                }
                AlarmPanel panel=new AlarmPanel(context,AlarmPanel::hideOverlay);
                panel.manager=context.getSystemService(WindowManager.class);
                WindowManager.LayoutParams params=new WindowManager.LayoutParams(-1,-1,type,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
                    PixelFormat.OPAQUE);
                params.setTitle(Lang.text(app,"星回 · 计时结束","Xinghui · Timer finished"));
                panel.manager.addView(panel.view,params);
                overlay=panel;
            }
            overlay.add(plan.tag,plan.name,plan.detail);
            main.removeCallbacks(overlay.timeout);
            main.postDelayed(overlay.timeout,AlarmPlan.WINDOW_MS);
        }catch(RuntimeException ex){
            hideOverlay();
            Log.w("rixu","Timer overlay unavailable, keeping notification",ex);
        }
    }
    static void removeOverlayAlert(String tag){if(overlay!=null)overlay.remove(tag);}
    static void handOff(AlarmPanel panel){
        if(overlay==null)return;
        for(Map.Entry<String,String> item:overlay.alarms.entrySet())
            panel.add(item.getKey(),item.getValue(),overlay.detail.getText().toString());
        hideOverlay();
    }
    private static void hideOverlay(){
        if(overlay==null)return;
        AlarmPanel panel=overlay;overlay=null;
        main.removeCallbacks(panel.timeout);
        try{panel.manager.removeViewImmediate(panel.view);}catch(RuntimeException ignored){}
    }
}
