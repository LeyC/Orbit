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
    private final ArrivalStyle look;
    private final Button pin;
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
        t.setText(text);t.setTextSize(size);t.setTextColor(color);t.setTypeface(look.font);
        t.setGravity(look.poster?Gravity.START:Gravity.CENTER);
        t.setPadding(0,dp(6),0,dp(6));
        return t;
    }
    private View pulse(){
        FrameLayout box=new FrameLayout(c);
        View[] rings={new View(c),new View(c)};
        for(View ring:rings){
            GradientDrawable halo=new GradientDrawable();halo.setShape(GradientDrawable.OVAL);
            halo.setStroke(dp(2),look.accent);halo.setColor(Color.TRANSPARENT);ring.setBackground(halo);ring.setAlpha(0f);
            box.addView(ring,new FrameLayout.LayoutParams(dp(76),dp(76),Gravity.CENTER));
        }
        ImageView mark=new ImageView(c);mark.setImageResource("star".equals(look.mark)?R.drawable.alarm_star:R.drawable.alarm_bell);
        mark.setColorFilter(look.onAccent);mark.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        GradientDrawable disk=new GradientDrawable();disk.setShape(GradientDrawable.OVAL);
        disk.setColor(look.accent);mark.setBackground(disk);
        box.addView(mark,new FrameLayout.LayoutParams(dp(76),dp(76),Gravity.CENTER));
        if(!"still".equals(look.effect)&&android.animation.ValueAnimator.areAnimatorsEnabled()&&Store.prefs(c).getBoolean("alarmMotion",true)){
            android.animation.ValueAnimator a=android.animation.ValueAnimator.ofFloat(0f,1f);
            a.setDuration(2400);a.setRepeatCount(android.animation.ValueAnimator.INFINITE);
            a.setInterpolator(new android.view.animation.LinearInterpolator());
            a.addUpdateListener(v->{
                float phase=(float)v.getAnimatedValue();
                if("breath".equals(look.effect)){
                    float z=(float)(1.06-.06*Math.cos(phase*2*Math.PI));
                    mark.setScaleX(z);mark.setScaleY(z);return;
                }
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
        Button b=new Button(c);b.setText(value);b.setContentDescription(description);b.setTextColor(look.fg);b.setTypeface(look.font);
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
    private GradientDrawable outline(){
        GradientDrawable d=new GradientDrawable();d.setColor(Color.TRANSPARENT);
        d.setStroke(dp(1),look.fg);d.setCornerRadius(dp(look.radius));return d;
    }
    private List<String> pinnable(){
        List<String> ids=new ArrayList<>();
        for(String raw:events.values())try{
            String id=new org.json.JSONObject(raw).optString("quickId");
            if(id.matches("[a-z0-9]{1,48}")&&!ids.contains(id))ids.add(id);
        }catch(Exception ignored){}
        return ids;
    }
    private void pinTimers(){
        List<String> ids=pinnable();if(ids.isEmpty()||closing)return;
        try{
            c.startActivity(Store.route(c,"pin","",String.join(".",ids)).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK));
            acknowledge();
        }catch(RuntimeException e){
            Toast.makeText(c,Lang.text(c,"请解锁后从计时历史固定","Unlock and save from Timer history"),Toast.LENGTH_LONG).show();
        }
    }
    AlarmPanel(Context context,Runnable exit){
        c=context;close=exit;look=new ArrivalStyle(c);
        view=new ScrollView(c);view.setFillViewport(true);view.setBackground(look.background(c));
        LinearLayout outer=new LinearLayout(c);outer.setGravity(Gravity.CENTER);
        outer.setPadding(dp(16),dp(42),dp(16),dp(38));
        view.addView(outer,new ScrollView.LayoutParams(-1,-2));
        int available=c.getResources().getDisplayMetrics().widthPixels-dp(32);
        int width=Math.max(dp(120),Math.min(dp(look.poster?310:288),available-(look.card?dp(32):0)));
        LinearLayout body=new LinearLayout(c);body.setOrientation(LinearLayout.VERTICAL);
        body.setGravity(look.poster?Gravity.START:Gravity.CENTER);
        if(look.card){
            body.setPadding(dp(16),dp(20),dp(16),dp(22));
            GradientDrawable panel=new GradientDrawable();panel.setCornerRadius(dp(28));panel.setColor(look.bg);
            body.setBackground(panel);
        }
        outer.addView(body,width+(look.card?dp(32):0),-2);
        if(!"none".equals(look.mark))body.addView(pulse(),dp(144),dp(144));
        if(look.brand){
            TextView brand=label(Lang.text(c,"星回","Xinghui"),16,look.fg);brand.setAlpha(.82f);
            brand.setPadding(0,0,0,dp(20));body.addView(brand,-1,-2);
        }
        title=label("",Math.round(27*look.size),look.fg);title.setTypeface(look.font,Typeface.BOLD);
        detail=label("",17,look.fg);detail.setAlpha(.86f);
        TextView clock;
        if("now".equals(look.digits)){
            TextClock current=new TextClock(c);current.setFormat12Hour("HH:mm");current.setFormat24Hour("HH:mm");clock=current;
        }else clock=label("00:00:00",42,look.fg);
        clock.setTextColor(look.fg);clock.setTypeface(look.font,look.poster?Typeface.BOLD:Typeface.NORMAL);
        clock.setGravity(look.poster?Gravity.START:Gravity.CENTER);clock.setSingleLine(true);
        clock.setAutoSizeTextTypeUniformWithConfiguration(18,Math.round(42*look.size),1,android.util.TypedValue.COMPLEX_UNIT_SP);
        clock.setPadding(0,dp(8),0,dp(14));boolean showClock=!"off".equals(look.digits);
        if(look.poster&&showClock)body.addView(clock,-1,-2);
        body.addView(title,-1,-2);body.addView(detail,-1,-2);
        if(!look.poster&&showClock)body.addView(clock,-1,-2);
        body.addView(new View(c),1,dp(16));
        pin=control(Lang.text(c,"＋ 命名并固定","＋ Name & save"),Lang.text(c,"命名并固定","Name & save"));
        pin.setBackground(outline());pin.setOnClickListener(v->pinTimers());
        LinearLayout.LayoutParams pinRow=new LinearLayout.LayoutParams(width,-2);
        pinRow.bottomMargin=dp(12);body.addView(pin,pinRow);
        done=new Button(c);done.setTextColor(look.fg);done.setTypeface(look.font);done.setAllCaps(false);done.setTextSize(17);
        done.setBackground(outline());done.setOnClickListener(v->acknowledge());
        LinearLayout bar=new LinearLayout(c);bar.setGravity(Gravity.CENTER);bar.setBackground(outline());
        less=control("−",Lang.text(c,"减少 "+look.step+" 分钟","Subtract "+look.step+" min"));
        more=control("+",Lang.text(c,"增加 "+look.step+" 分钟","Add "+look.step+" min"));
        less.setTextSize(24);more.setTextSize(24);
        less.setOnClickListener(v->minutes(delay-look.step));more.setOnClickListener(v->minutes(delay+look.step));
        amount=label("",17,look.fg);amount.setGravity(Gravity.CENTER);
        amount.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        bar.addView(less,dp(52),dp(52));
        bar.addView(amount,new LinearLayout.LayoutParams(0,-2,1));
        bar.addView(more,dp(52),dp(52));
        body.addView(bar,new LinearLayout.LayoutParams(width,-2));
        later=control("","");later.setTextSize(17);later.setTextColor(look.onAccent);
        later.setTypeface(look.font,Typeface.BOLD);
        GradientDrawable fill=new GradientDrawable();fill.setColor(look.accent);fill.setCornerRadius(dp(look.radius));
        later.setBackground(fill);later.setOnClickListener(v->snooze());
        minutes(look.delay);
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
        boolean canPin=!pinnable().isEmpty();
        pin.setVisibility(canPin?View.VISIBLE:View.GONE);
        if(!look.message.isEmpty())detail.setText(look.message);
        done.setText(!look.dismiss.isEmpty()?look.dismiss:canPin?Lang.text(c,"不固定","Don’t save"):alarms.size()>1?Lang.text(c,"全部知道了","Dismiss all"):Lang.text(c,"知道了","Dismiss"));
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
