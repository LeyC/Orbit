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
    private final TextView title,detail,amount;
    private final Button done,later,less,more;
    private final Map<String,String> events=new LinkedHashMap<>();
    private int delay=5;
    private boolean closing;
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
    private View pulse(){
        FrameLayout box=new FrameLayout(c);
        View[] rings={new View(c),new View(c)};
        for(View ring:rings){
            GradientDrawable halo=new GradientDrawable();halo.setShape(GradientDrawable.OVAL);
            halo.setStroke(dp(2),0xff91dbea);halo.setColor(0x207ddcf4);ring.setBackground(halo);ring.setAlpha(0f);
            box.addView(ring,new FrameLayout.LayoutParams(dp(76),dp(76),Gravity.CENTER));
        }
        ImageView mark=new ImageView(c);mark.setImageResource(R.drawable.mark);
        GradientDrawable disk=new GradientDrawable();disk.setShape(GradientDrawable.OVAL);
        disk.setColor(0xffdfefff);mark.setBackground(disk);
        box.addView(mark,new FrameLayout.LayoutParams(dp(76),dp(76),Gravity.CENTER));
        if(android.animation.ValueAnimator.areAnimatorsEnabled()&&Store.prefs(c).getBoolean("alarmMotion",true)){
            android.animation.ValueAnimator a=android.animation.ValueAnimator.ofFloat(0f,1f);
            a.setDuration(2400);a.setRepeatCount(android.animation.ValueAnimator.INFINITE);
            a.setInterpolator(new android.view.animation.LinearInterpolator());
            a.addUpdateListener(v->{
                float phase=(float)v.getAnimatedValue();
                for(int i=0;i<rings.length;i++){
                    float t=(phase+.5f*i)%1f;
                    rings[i].setScaleX(1+.82f*t);rings[i].setScaleY(1+.82f*t);
                    rings[i].setAlpha(.65f*(1-t));
                }
                mark.setRotation((float)(6*Math.sin(phase*2*Math.PI)));
            });
            box.addOnAttachStateChangeListener(new View.OnAttachStateChangeListener(){
                public void onViewAttachedToWindow(View v){a.start();}
                public void onViewDetachedFromWindow(View v){a.cancel();}
            });
        }
        return box;
    }
    private Button control(String value,String description){
        Button b=new Button(c);b.setText(value);b.setContentDescription(description);b.setTextColor(0xffdcf4ff);
        b.setAllCaps(false);b.setTextSize(16);b.setMinWidth(0);b.setMinimumWidth(0);b.setPadding(0,0,0,0);
        b.setBackgroundColor(Color.TRANSPARENT);
        return b;
    }
    private void minutes(int n){
        delay=Math.max(1,Math.min(n,60));
        amount.setText(Lang.text(c,delay+" 分钟",delay+" min"));
        later.setText(Lang.text(c,delay+" 分钟后提醒我","Snooze for "+delay+" min"));
        later.setContentDescription(later.getText());
        less.setEnabled(delay>1);more.setEnabled(delay<60);
        less.setAlpha(delay>1?1f:.32f);more.setAlpha(delay<60?1f:.32f);
    }
    private void snooze(){
        if(closing)return;
        org.json.JSONArray batch=new org.json.JSONArray();
        try{for(String s:events.values())batch.put(new org.json.JSONObject(s));}
        catch(Exception e){batch=new org.json.JSONArray();}
        if(batch.length()==alarms.size()&&Snooze.add(c,batch,delay)){
            Toast.makeText(c,Lang.text(c,delay+" 分钟后再提醒","Snoozed for "+delay+" min"),Toast.LENGTH_SHORT).show();
            acknowledge();
        }else Toast.makeText(c,Lang.text(c,"未能设置，请重试","Could not snooze. Try again."),Toast.LENGTH_SHORT).show();
    }
    AlarmPanel(Context context,Runnable exit){
        c=context;close=exit;
        view=new ScrollView(c);
        view.setFillViewport(true);
        view.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xff0e2143,0xff183c73,0xff0e2143}));
        LinearLayout body=new LinearLayout(c);
        body.setOrientation(LinearLayout.VERTICAL);body.setGravity(Gravity.CENTER);
        body.setPadding(dp(20),dp(28),dp(20),dp(32));
        view.addView(body,new ScrollView.LayoutParams(-1,-2));
        body.addView(pulse(),dp(144),dp(144));
        TextView brand=label(Lang.text(c,"星回","Xinghui"),16,0xffc1dafd);
        brand.setPadding(0,0,0,dp(22));body.addView(brand);
        title=label("",27,Color.WHITE);title.setTypeface(Typeface.DEFAULT_BOLD);body.addView(title);
        detail=label("",18,0xff9aece3);body.addView(detail);
        TextView clock=label("00:00:00",42,Color.WHITE);
        clock.setTypeface(Typeface.create("sans-serif-light",Typeface.NORMAL));
        clock.setPadding(0,dp(10),0,dp(26));body.addView(clock);
        done=new Button(c);done.setTextColor(0xffeef7ff);done.setAllCaps(false);done.setTextSize(17);
        GradientDrawable button=new GradientDrawable();button.setColor(0x12dcedff);button.setStroke(dp(1),0x77dcedff);button.setCornerRadius(dp(30));
        done.setBackground(button);done.setOnClickListener(v->acknowledge());
        LinearLayout bar=new LinearLayout(c);bar.setGravity(Gravity.CENTER);
        GradientDrawable shade=new GradientDrawable();shade.setColor(0x2ccee6ff);shade.setCornerRadius(dp(28));
        bar.setBackground(shade);
        less=control("−",Lang.text(c,"减少一分钟","One minute less"));
        more=control("+",Lang.text(c,"增加一分钟","One minute more"));
        less.setTextSize(24);more.setTextSize(24);
        less.setOnClickListener(v->minutes(delay-1));more.setOnClickListener(v->minutes(delay+1));
        amount=label("",17,0xffeef9ff);
        amount.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        bar.addView(less,dp(52),dp(52));
        bar.addView(amount,new LinearLayout.LayoutParams(0,-2,1));
        bar.addView(more,dp(52),dp(52));
        int width=Math.min(dp(288),c.getResources().getDisplayMetrics().widthPixels-dp(44));
        body.addView(bar,new LinearLayout.LayoutParams(width,-2));
        later=control("","");later.setTextSize(17);later.setTextColor(0xff0c3151);
        later.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable fill=new GradientDrawable();fill.setColor(0xffa8f0e7);fill.setCornerRadius(dp(30));
        later.setBackground(fill);later.setOnClickListener(v->snooze());
        minutes(5);
        for(Button b:new Button[]{later,done}){
            b.setMinHeight(dp(54));b.setMinimumHeight(dp(54));b.setPadding(dp(8),dp(10),dp(8),dp(10));
            LinearLayout.LayoutParams row=new LinearLayout.LayoutParams(width,-2);
            row.topMargin=dp(b==later?14:12);body.addView(b,row);
        }
    }
    void add(String tag,String name,String message,String event){
        if(!alarms.containsKey(tag))closing=false;
        if(event!=null)events.put(tag,event);
        alarms.put(tag,name);
        detail.setText(message);
        render();
    }
    void remove(String tag){
        events.remove(tag);
        if(alarms.remove(tag)!=null)render();
    }
    void acknowledge(){
        if(closing)return;
        closing=true;
        for(String tag:new ArrayList<>(alarms.keySet()))TimerAlerts.dismiss(c,tag);
    }
    private void render(){
        if(alarms.isEmpty()){close.run();return;}
        later.setEnabled(events.size()==alarms.size());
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
            overlay.add(plan.tag,plan.name,plan.detail,plan.event);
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
            panel.add(item.getKey(),item.getValue(),overlay.detail.getText().toString(),overlay.events.get(item.getKey()));
        hideOverlay();
    }
    private static void hideOverlay(){
        if(overlay==null)return;
        AlarmPanel panel=overlay;overlay=null;
        main.removeCallbacks(panel.timeout);
        try{panel.manager.removeViewImmediate(panel.view);}catch(RuntimeException ignored){}
    }
}
