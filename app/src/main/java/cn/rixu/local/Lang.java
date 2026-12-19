package cn.rixu.local;
import android.content.*;
import java.util.Locale;

/** Language belongs to this device and stays usable during emergency recovery. */
final class Lang {
    static String system(Context c){
        return c.getResources().getConfiguration().getLocales().get(0).getLanguage();
    }
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("display",0);}
    static String mode(Context c){return prefs(c).getString("language","system");}
    static boolean en(Context c){
        String m=mode(c);
        return "en".equals(m)||("system".equals(m)&&!"zh".equals(system(c)));
    }
    static boolean set(Context c,String m){
        if(!"system".equals(m)&&!"en".equals(m)&&!"zh".equals(m))return false;
        SharedPreferences p=prefs(c);
        if(!Safety.commit(p,p.edit().putString("language",m),"language"))return false;
        if(!Safety.blocked())Store.refresh(c,true);
        Snooze.refresh(c);
        return true;
    }
    static String text(Context c,String zh,String english){return en(c)?english:zh;}
    // Only format system-generated descriptions. User titles are never translated.
    static String detail(Context c,String s){
        if(!en(c))return s;
        if(s.startsWith("已过 ")||s.startsWith("已过去 "))return s.replaceFirst("^已过(去)? (\\d+) 天","$2 days ago").replaceAll("\\b1 days\\b","1 day");
        return s.replaceFirst("^(\\d+) 月 (\\d+) 日 ","$1/$2 ")
            .replace("还有 ","In ").replace("第 ","Day ").replace(" 天"," days")
            .replaceFirst("^Day (\\d+) days","Day $1").replaceAll("\\b1 days\\b","1 day")
            .replace("就是今天","Today").replace("现在开始","Starts now")
            .replace("提前 ","").replace(" 分钟"," min early")
            .replace("稍后提醒","Snoozed reminder").replace("倒计时已结束","Time is up").replace("全部循环已完成","All rounds complete")
            .replace("开始下一轮","Next round").replace("休息结束，","Break over · ")
            .replace("专注完成，开始休息","Focus complete · Take a break")
            .replace("当前 · ","Now · ").replace("正计时","Stopwatch")
            .replace("倒计时","Timer").replace("专注","Focus").replace("休息","Break")
            .replace("最近备份","Last backup").replace("备份失败，请检查文件夹权限和可用空间","Backup failed. Check folder access and free space.")
            .replace("正在创建首次备份","Creating the first backup").replace("已设置每日备份","Daily backup enabled");
    }
}
