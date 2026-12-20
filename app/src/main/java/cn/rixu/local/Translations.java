package cn.rixu.local;
import java.util.Locale;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// No Android dependencies. Localize generated text only, never a user title or note.
final class Translations {
    private static final String[] CODES={"fr","de","es","ja","ko","zh-Hant"};
    static int index(String code){
        for(int i=0;i<CODES.length;i++)if(CODES[i].equals(code))return i;
        return -1;
    }
    static boolean supported(String mode){return "zh".equals(mode)||"en".equals(mode)||index(mode)>=0;}
    static String resolve(String mode,String system){
        String lang="system".equals(mode)?system:mode;
        return supported(lang)?lang:"en";
    }
    static String get(String code,String key){
        int col=index(code);
        if(col<0)return key;
        String[] row=NativeLabels.lookup(key);
        return row==null?key:row[col];
    }
    static String format(String code,String key,Object n){
        return get(code,key).replace("{0}",String.valueOf(n));
    }
    static String date(String code,int month,int day){
        String pattern;
        switch(code){
            case "de": pattern="d.M.";break;
            case "fr": case "es": pattern="dd/MM";break;
            case "zh-Hant": case "ja": pattern="M月d日";break;
            case "ko": pattern="M월 d일";break;
            default: return month+"/"+day;
        }
        return LocalDate.of(2000,month,day).format(DateTimeFormatter.ofPattern(pattern,Locale.ROOT));
    }
    private static final Pattern COUNTER=Pattern.compile("^(还有|已过|已过去|第) (\\d+) 天$");
    private static final Pattern MONTH_DAY=Pattern.compile("^(\\d+) 月 (\\d+) 日 ");
    private static final Pattern LEAD=Pattern.compile("提前 (\\d+) 分钟$");
    static String detail(String code,String s){
        if("zh".equals(code)||s==null||s.isEmpty())return s;
        Matcher m=COUNTER.matcher(s);
        if(m.matches()){
            String n=m.group(2);boolean one="1".equals(n);
            return format(code,"第".equals(m.group(1))?"Day {0}":"还有".equals(m.group(1))?
                (one?"In {0} day":"In {0} days"):
                "已过".equals(m.group(1))&&index(code)>=0?(one?"{0} day elapsed":"{0} days elapsed"):
                (one?"{0} day ago":"{0} days ago"),n);
        }
        switch(s){
            case "就是今天":return get(code,"Today");
            case "稍后提醒":return get(code,"Snoozed reminder");
            case "倒计时已结束":return get(code,"Time is up");
            case "全部循环已完成":return get(code,"All rounds complete");
            case "开始下一轮":return get(code,"Next round");
            case "休息结束，开始下一轮":return get(code,"Break over · Next round");
            case "专注完成，开始休息":return get(code,"Focus complete · Take a break");
            case "正计时":return get(code,"Stopwatch");
            case "倒计时":return get(code,"Timer");
            case "备份失败，请检查文件夹权限和可用空间":return get(code,"Backup failed. Check folder access and free space.");
            case "正在创建首次备份":return get(code,"Creating the first backup");
            case "已设置每日备份":return get(code,"Daily backup enabled");
        }
        if(s.startsWith("最近备份"))return get(code,"Last backup")+s.substring(4);
        if(s.startsWith("当前 · "))return get(code,"Now · ")+detail(code,s.substring(5));
        if(s.startsWith("专注 ")||s.startsWith("休息 "))return get(code,s.startsWith("专注 ")?"Focus":"Break")+s.substring(2);
        m=MONTH_DAY.matcher(s);
        if(m.find()){
            try{s=date(code,Integer.parseInt(m.group(1)),Integer.parseInt(m.group(2)))+" "+s.substring(m.end());}
            catch(RuntimeException invalid){return s;}
        }
        m=LEAD.matcher(s);
        if(m.find())return s.substring(0,m.start())+format(code,"{0} min early",m.group(1));
        if(s.endsWith("现在开始"))return s.substring(0,s.length()-4)+get(code,"Starts now");
        return s;
    }
}
