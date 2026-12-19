package cn.rixu.local;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.text.*;
import android.view.*;
import android.widget.*;
import org.json.JSONObject;
import java.util.Locale;

/** A private, timer-only destination. No WebView, keyguard dismissal or screen wake. */
public final class TimerAction extends Activity {
    private boolean later,running,up,loop;
    private String id;
    private long token,millis;
    private LinearLayout content;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable expire=()->finishAndRemoveTask();

    static PendingIntent open(Context c,boolean later,String id,long token,String op){
        Uri data=new Uri.Builder().scheme("rixu").authority(later?"later":"running")
            .appendPath(id).appendPath(Long.toString(token)).appendPath(op).build();
        Intent i=new Intent(c,TimerAction.class).setData(data).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            .putExtra("later",later).putExtra("id",id).putExtra("token",token).putExtra("op",op);
        return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static PendingIntent pin(Context c,String id,long start,String tag){
        Intent i=new Intent(c,TimerAction.class).setData(Uri.fromParts("pin",tag,null))
            .putExtra("id",id).putExtra("op","pin").putExtra("token",start).putExtra("tag",tag);
        return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
    }
    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        if(Build.VERSION.SDK_INT>=27)setShowWhenLocked(true);
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED);
        receive(getIntent());
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);receive(i);}
    @Override protected void onDestroy(){handler.removeCallbacks(expire);super.onDestroy();}
    private void receive(Intent i){
        id=i.getStringExtra("id");token=i.getLongExtra("token",-1);
        later=i.getBooleanExtra("later",false);
        String op=i.getStringExtra("op");
        if(id==null||token<=0||op==null){finish();return;}
        if("pin".equals(op)){
            TimerAlerts.dismiss(this,i.getStringExtra("tag"));openApp(op);return;
        }
        if(!later&&!getSystemService(KeyguardManager.class).isKeyguardLocked()){openApp(op);return;}
        show(op);
    }
    private void openApp(String op){
        boolean view="view".equals(op);
        startActivity(Store.route(this,view?"timer":op,view?"":Long.toString(token),id)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finishAndRemoveTask();
    }
    private String t(String zh,String en){return Lang.text(this,zh,en);}
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private void message(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
    private GradientDrawable fill(int color){
        GradientDrawable f=new GradientDrawable();f.setColor(color);f.setCornerRadius(dp(26));return f;
    }
    private TextView text(String value,int size,int color){
        TextView v=new TextView(this);v.setText(value);v.setTextSize(size);v.setGravity(Gravity.CENTER);
        v.setTextColor(color);v.setPadding(0,dp(5),0,dp(5));content.addView(v,-1,-2);return v;
    }
    private void action(String title,int bg,int fg,Runnable press){
        Button b=new Button(this);b.setAllCaps(false);b.setText(title);b.setTextColor(fg);b.setTextSize(17);
        b.setBackground(fill(bg));b.setMinimumHeight(dp(52));b.setPadding(dp(12),dp(10),dp(12),dp(10));
        LinearLayout.LayoutParams params=new LinearLayout.LayoutParams(-1,-2);params.topMargin=dp(12);
        content.addView(b,params);b.setOnClickListener(v->press.run());
    }
    private void show(String op){
        handler.removeCallbacks(expire);
        try{
            JSONObject x=later?Snooze.find(this,id,token):Store.active(Store.data(this),id,token);
            if(x==null){outdated();return;}
            long now=System.currentTimeMillis(),mono=SystemClock.elapsedRealtime();
            String type;
            if(later){
                up=false;loop=false;running=!FollowUps.paused(x);
                millis=running?x.optLong("at")-now:x.optLong("held");
                type=t("稍后提醒","Snoozed reminder");
            }else{
                Session s=new Session(x,now,mono,Live.boot(this));
                if(s.done){outdated();return;}
                up=s.up;loop=s.loop;running=s.running;millis=up?s.used:s.phaseEnd-s.used;
                type=Lang.detail(this,s.label);
            }
            if(!up&&millis<=0){outdated();return;}
            if(!up&&running)handler.postDelayed(expire,millis);
            ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);
            LinearLayout outer=new LinearLayout(this);outer.setGravity(Gravity.CENTER);
            outer.setPadding(dp(18),dp(54),dp(18),dp(54));scroll.addView(outer,-1,-2);
            content=new LinearLayout(this);content.setOrientation(LinearLayout.VERTICAL);
            outer.addView(content,Math.min(dp(338),getResources().getDisplayMetrics().widthPixels-dp(42)),-2);
            text(t("星回","Xinghui")+"  ·  "+type,15,0xffa8f0e7);
            TextView title=text(x.optString("name"),25,Color.WHITE);title.setTypeface(Typeface.DEFAULT_BOLD);
            if(running){
                Chronometer time=new Chronometer(this);time.setTextSize(39);time.setTextColor(Color.WHITE);
                time.setGravity(Gravity.CENTER);time.setCountDown(!up);time.setBase(up?mono-millis:mono+millis);
                content.addView(time,-1,-2);time.start();
            }else text(t("已暂停","Paused")+"  "+Session.format(up?millis/1000:(millis+999)/1000),23,Color.WHITE);
            if("stop".equals(op)){
                text(later?t("取消后将不再提醒。","This reminder will be canceled."):
                    t("结束后会记录本次时间并复位。","This logs your time and resets the timer."),15,0xffc1dafd);
                action(later?t("取消这次提醒","Cancel reminder"):t("确认结束","End session"),0xffffd9df,0xff92213b,()->apply("STOP",0));
                back(t("保留","Keep"));
            }else if("edit".equals(op)){
                if(loop||up){
                    text(t("解锁后可修改计时器预设。","Unlock to edit your preset."),16,0xffc1dafd);
                    action(t("打开编辑页","Open editor"),0xffa8f0e7,0xff0c3151,()->openApp("edit"));
                }else editor();
                back(t("取消","Cancel"));
            }else{
                action(running?t("暂停","Pause"):t("继续","Resume"),0xffa8f0e7,0xff0c3151,
                    ()->apply(running?"PAUSE":"RESUME",0));
                action(t("修改","Edit"),0xffdcedff,0xff153860,()->show("edit"));
                action(later?t("取消提醒","Cancel reminder"):t("结束","Stop"),0xffffd9df,0xff92213b,()->show("stop"));
                back(t("关闭","Close"));
            }
            setContentView(scroll);
        }catch(Exception e){outdated();}
    }
    private void back(String label){action(label,0x20dcedff,0xffe7f3ff,this::finishAndRemoveTask);}
    private void editor(){
        text(later?t("修改剩余时间，最长 60 分钟","Time left · up to 60 min"):
            t("修改本次剩余时间，保留预设","Time left · keeps your preset"),15,0xffc1dafd);
        LinearLayout row=new LinearLayout(this);content.addView(row,-1,-2);
        int total=(int)((millis+999)/1000);
        int[] values={total/3600,total/60%60,total%60};
        String[] units={t("时","hr"),t("分","min"),t("秒","sec")};
        if(later){values[1]=Math.min(60,total/60);values[0]=0;}
        EditText[] inputs=new EditText[3];
        for(int i=later?1:0;i<3;i++){
            EditText box=inputs[i]=new EditText(this);
            box.setInputType(InputType.TYPE_CLASS_NUMBER);box.setSelectAllOnFocus(true);
            box.setFilters(new InputFilter[]{new InputFilter.LengthFilter(2)});
            box.setText(String.format(Locale.ROOT,"%02d",values[i]));box.setContentDescription(units[i]);
            box.setTextColor(Color.WHITE);box.setTextSize(23);box.setGravity(Gravity.CENTER);
            box.setBackground(fill(0x28dcedff));box.setMinHeight(dp(54));
            row.addView(box,new LinearLayout.LayoutParams(0,-2,1));
            TextView unit=new TextView(this);unit.setText(" "+units[i]+" ");unit.setTextColor(0xffc1dafd);
            row.addView(unit,-2,-2);
        }
        action(t("确认修改","Apply"),0xffa8f0e7,0xff0c3151,()->{
            try{
                for(int i=later?1:0;i<3;i++)values[i]=Integer.parseInt(inputs[i].getText().toString());
                int sec=values[0]*3600+values[1]*60+values[2];
                if(sec>0&&values[2]<60&&values[1]<=(later?60:59)&&(!later||sec<=3600)){apply("EDIT",sec);return;}
            }catch(NumberFormatException ignored){}
            message(later?t("请输入 1 秒到 60 分钟","Enter 1 sec to 60 min"):t("请输入 1 秒到 99 时 59 分 59 秒","Enter 1 sec to 99:59:59"));
        });
    }
    private void apply(String op,int seconds){
        boolean ok=later?Snooze.control(this,id,token,op,seconds):Store.changeTimer(this,id,token,op,seconds);
        if(!ok)message(t("计时状态已变化或保存失败，请重新查看","Timer changed or could not be saved. Check again."));
        finishAndRemoveTask();
    }
    private void outdated(){message(t("本次计时已结束或已变更","Timer ended or changed"));finishAndRemoveTask();}
}
