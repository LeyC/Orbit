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
        t.setGravity(align());
        t.setPadding(0,dp(6),0,dp(6));
        return t;
    }
    private void badge(LinearLayout parent,int diameter,int area){
        if(!"none".equals(look.mark))parent.addView(new AlarmBadge(c,look,diameter),dp(area),dp(area));
    }
    private View rule(){
        View v=new View(c);v.setBackgroundColor(look.accent);return v;
    }
    private View ticketEdge(){
        return new View(c){
            final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas canvas){
                float y=getHeight()*.5f;
                ink.setColor(look.accent);ink.setAlpha(190);ink.setStrokeWidth(dp(2));
                for(int x=dp(5);x<getWidth()-dp(8);x+=dp(9))canvas.drawLine(x,y,x+dp(5),y,ink);
                canvas.drawCircle(dp(4),y,dp(4),ink);
                canvas.drawCircle(getWidth()-dp(4),y,dp(4),ink);
            }
        };
    }
    private LinearLayout dial(){
        LinearLayout dial=new LinearLayout(c){
            final Paint ring=new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas canvas){
                float x=getWidth()*.5f,y=getHeight()*.5f,r=Math.min(x,y)-dp(6);
                ring.setStyle(Paint.Style.STROKE);ring.setStrokeWidth(dp(1));ring.setColor(look.fg);
                ring.setAlpha(72);canvas.drawCircle(x,y,r*.90f,ring);
                ring.setColor(look.accent);canvas.drawCircle(x,y,r,ring);
                canvas.save();canvas.translate(x,y-r);canvas.rotate(45);
                ring.setStyle(Paint.Style.FILL);canvas.drawRect(-dp(4),-dp(4),dp(4),dp(4),ring);
                canvas.restore();
            }
        };
        dial.setWillNotDraw(false);dial.setOrientation(LinearLayout.VERTICAL);
        dial.setGravity(Gravity.CENTER);
        return dial;
    }
    private void heading(LinearLayout body,int width,TextView clock){
        TextView brand=label(Lang.text(c,"星回","Orbit"),16,look.fg);
        brand.setAlpha(.82f);brand.setVisibility(look.brand?View.VISIBLE:View.GONE);
        boolean visible=!"off".equals(look.digits),symbol=!"none".equals(look.mark);
        switch(look.layout){
            case "dial":{
                if(visible||symbol||look.brand){
                    int edge=Math.min(dp(258),width);
                    LinearLayout face=dial();
                    int margin=Math.round(edge*.108f);
                    face.setPadding(margin,0,margin,0);
                    badge(face,edge<dp(226)?44:56,edge<dp(226)?70:88);
                    face.addView(brand,-1,-2);
                    if(visible){
                        clock.setPadding(0,0,0,0);
                        clock.setAutoSizeTextTypeUniformWithConfiguration(12,Math.round(30*look.size),1,android.util.TypedValue.COMPLEX_UNIT_SP);
                        face.addView(clock,-1,-2);
                    }
                    body.addView(face,edge,edge);
                    body.addView(new View(c),1,dp(12));
                }
                body.addView(title,-1,-2);body.addView(detail,-1,-2);break;
            }
            case "duet":{
                LinearLayout row=new LinearLayout(c);row.setGravity(Gravity.CENTER_VERTICAL);
                badge(row,62,96);
                LinearLayout caption=new LinearLayout(c);caption.setOrientation(LinearLayout.VERTICAL);
                caption.addView(brand,-1,-2);caption.addView(title,-1,-2);caption.addView(detail,-1,-2);
                row.addView(caption,new LinearLayout.LayoutParams(0,-2,1));body.addView(row,-1,-2);
                body.addView(new View(c),1,dp(14));body.addView(rule(),-1,dp(1));
                if(visible)body.addView(clock,-1,-2);
                break;
            }
            case "ticket":{
                body.addView(rule(),-1,dp(4));
                LinearLayout head=new LinearLayout(c);head.setGravity(Gravity.CENTER_VERTICAL);
                brand.setGravity(Gravity.START);head.addView(brand,new LinearLayout.LayoutParams(0,-2,1));
                if(!look.brand)head.addView(new View(c),new LinearLayout.LayoutParams(0,1,1));
                badge(head,42,68);body.addView(head,-1,-2);
                if(visible)body.addView(clock,-1,-2);
                body.addView(title,-1,-2);body.addView(detail,-1,-2);
                body.addView(ticketEdge(),-1,dp(32));break;
            }
            case "horizon":{
                body.addView(brand,-1,-2);
                if(visible)body.addView(clock,-1,-2);
                LinearLayout line=new LinearLayout(c);line.setGravity(Gravity.CENTER_VERTICAL);
                line.addView(rule(),new LinearLayout.LayoutParams(0,dp(1),1));
                badge(line,56,90);
                line.addView(rule(),new LinearLayout.LayoutParams(0,dp(1),4));
                body.addView(line,-1,-2);body.addView(title,-1,-2);body.addView(detail,-1,-2);
                break;
            }
            default:
                badge(body,look.poster?54:76,look.poster?104:144);
                brand.setPadding(0,0,0,dp(20));body.addView(brand,-1,-2);
                if(look.poster&&visible)body.addView(clock,-1,-2);
                body.addView(title,-1,-2);body.addView(detail,-1,-2);
                if(!look.poster&&visible)body.addView(clock,-1,-2);
        }
    }
    private int align(){
        if("horizon".equals(look.layout))return Gravity.END;
        return look.poster||"duet".equals(look.layout)?Gravity.START:Gravity.CENTER;
    }
    private Button control(String value,String description){
        Button b=new Button(c);b.setText(value);b.setContentDescription(description);b.setTextColor(look.fg);b.setTypeface(look.font);
        b.setAllCaps(false);b.setTextSize(16);b.setMinWidth(0);b.setMinimumWidth(0);b.setPadding(0,0,0,0);
        b.setBackgroundColor(Color.TRANSPARENT);
        return b;
    }
    private void minutes(int n){
        delay=Math.max(1,Math.min(n,60));
        amount.setText(Lang.format(c,delay+" 分钟","{0} min",delay));
        later.setText(Lang.format(c,delay+" 分钟后提醒我","Snooze for {0} min",delay));
        later.setContentDescription(later.getText());
        less.setEnabled(delay>1);more.setEnabled(delay<60);
        less.setAlpha(delay>1?1f:.32f);more.setAlpha(delay<60?1f:.32f);
    }
    void retain(Set<String> posted){
        events.keySet().retainAll(posted);
        alarms.keySet().retainAll(posted);
        render();
    }
    // Overlay-only alerts still work if notifications are disabled. The lock
    // screen, however, must also respect dismissals made while we were away.
    boolean verifyPosted(){
        if(c instanceof AlarmScreen){
            Set<String> posted=TimerAlerts.postedEnds(c);
            if(posted==null)return false;
            if(!posted.containsAll(alarms.keySet()))retain(posted);
        }
        return !alarms.isEmpty();
    }
    private void snooze(){
        if(closing||!verifyPosted())return;
        org.json.JSONArray batch=new org.json.JSONArray();
        try{for(String s:events.values())batch.put(new org.json.JSONObject(s));}
        catch(Exception e){batch=new org.json.JSONArray();}
        if(batch.length()==alarms.size()&&Snooze.add(c,batch,delay)){
            Toast.makeText(c,Lang.format(c,delay+" 分钟后再提醒","Snoozed for {0} min",delay),Toast.LENGTH_SHORT).show();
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
        if(closing||!verifyPosted())return;
        List<String> ids=pinnable();if(ids.isEmpty())return;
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
        boolean ticket="ticket".equals(look.layout),card=look.card||ticket;
        int preferred=look.poster?310:"duet".equals(look.layout)||"horizon".equals(look.layout)?320:288;
        int width=Math.max(dp(120),Math.min(dp(preferred),available-(card?dp(32):0)));
        LinearLayout body=new LinearLayout(c);body.setOrientation(LinearLayout.VERTICAL);
        body.setGravity(align());
        if(card){
            body.setPadding(dp(16),dp(20),dp(16),dp(22));
            GradientDrawable panel=new GradientDrawable();panel.setCornerRadius(dp(ticket?18:28));panel.setColor(look.bg);
            body.setBackground(panel);
        }
        outer.addView(body,width+(card?dp(32):0),-2);
        title=label("",Math.round(27*look.size),look.fg);title.setTypeface(look.font,Typeface.BOLD);
        detail=label("",17,look.fg);detail.setAlpha(.86f);
        TextView clock;
        if("now".equals(look.digits)){
            TextClock current=new TextClock(c);current.setFormat12Hour("HH:mm");current.setFormat24Hour("HH:mm");clock=current;
        }else clock=label("00:00:00",42,look.fg);
        clock.setTextColor(look.fg);clock.setTypeface(look.font,look.poster||ticket||"dial".equals(look.layout)||"duet".equals(look.layout)||"horizon".equals(look.layout)?Typeface.BOLD:Typeface.NORMAL);
        clock.setGravity(align());clock.setSingleLine(true);
        clock.setAutoSizeTextTypeUniformWithConfiguration(18,Math.round(42*look.size),1,android.util.TypedValue.COMPLEX_UNIT_SP);
        clock.setPadding(0,dp(8),0,dp(14));
        heading(body,width,clock);
        body.addView(new View(c),1,dp(16));
        pin=control(Lang.text(c,"＋ 命名并固定","＋ Name & save"),Lang.text(c,"命名并固定","Name & save"));
        pin.setBackground(outline());pin.setOnClickListener(v->pinTimers());
        LinearLayout.LayoutParams pinRow=new LinearLayout.LayoutParams(width,-2);
        pinRow.bottomMargin=dp(12);body.addView(pin,pinRow);
        done=new Button(c);done.setTextColor(look.fg);done.setTypeface(look.font);done.setAllCaps(false);done.setTextSize(17);
        done.setBackground(outline());done.setOnClickListener(v->acknowledge());
        LinearLayout bar=new LinearLayout(c);bar.setGravity(Gravity.CENTER);bar.setBackground(outline());
        less=control("−",Lang.format(c,"减少 "+look.step+" 分钟","Subtract {0} min",look.step));
        more=control("+",Lang.format(c,"增加 "+look.step+" 分钟","Add {0} min",look.step));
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
                params.setTitle(Lang.text(app,"星回 · 计时结束","Orbit · Timer finished"));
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
