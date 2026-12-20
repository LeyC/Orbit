package cn.rixu.local;
public class LanguagesTest {
    static int checks;
    static void equal(String expected,String actual){
        if(!expected.equals(actual))throw new AssertionError("Expected "+expected+", got "+actual);
        checks++;
    }
    static void check(boolean x){
        if(!x)throw new AssertionError("check "+checks);
        checks++;
    }
    public static void main(String[] args){
        String[] brands={"Orbit","Orbite","Umlaufbahn","Órbita","星巡り","별의 순환","星回"};
        int index=0;
        for(String language:new String[]{"en","fr","de","es","ja","ko","zh-Hant"}){
            equal(brands[index],Translations.get(language,"Orbit"));
            check(Translations.get(language,"Orbit · Timer alert").startsWith(brands[index++]));
        }
        String[] codes={"zh","en","fr","de","es","ja","ko","zh-Hant"};
        String[] today={"就是今天","Today","Aujourd’hui","Heute","Hoy","今日","오늘","今天"};
        String[] dates={"2/29","2/29","29/02","29.2.","29/02","2月29日","2월 29일","2月29日"};
        String[] pause={"暂停","Pause","Pause","Pause","Pausa","一時停止","일시 정지","暫停"};
        for(int i=0;i<codes.length;i++){
            String c=codes[i];
            equal(c,Translations.resolve("system",c));
            for(String other:codes)equal(c,Translations.resolve(c,other));
            equal(today[i],Translations.detail(c,"就是今天"));
            equal(dates[i],Translations.date(c,2,29));
            equal("Alex · 12/31",Translations.detail(c,"Alex · 12/31"));
            if(i==0){equal("倒计时已结束",Translations.detail(c,"倒计时已结束"));continue;}
            equal(pause[i],Translations.get(c,"Pause"));
            for(String s:new String[]{"还有 1 天","已过 2 天","已过去 1 天","第 4 天","倒计时已结束","全部循环已完成","开始下一轮","稍后提醒","休息结束，开始下一轮","专注完成，开始休息","当前 · 专注 3/8","正计时","休息 1/2","备份失败，请检查文件夹权限和可用空间","最近备份 · 2026-12-18 12:00","正在创建首次备份","已设置每日备份","08:00 – 09:00  ·  现在开始","2 月 29 日 08:00 – 08:30  ·  提前 15 分钟"}){
                String value=Translations.detail(c,s);
                boolean shared="zh-Hant".equals(c)&&"休息 1/2".equals(s);
                check(!value.isEmpty()&&(shared||!s.equals(value))&&!value.contains("{0}"));
                if(s.startsWith("2 月"))check(value.startsWith(dates[i])&&value.contains("08:30")&&value.contains("15"));
                else equal(s.replaceAll("[^0-9]",""),value.replaceAll("[^0-9]",""));
            }
            for(String fmt:new String[]{"Snooze {0} min","Snooze for {0} min","Subtract {0} min","Add {0} min","{0} min","Snoozed for {0} min"}){
                check(Translations.format(c,fmt,15).contains("15"));
            }
            check(Translations.detail(c,"当前 · 专注 3/8").endsWith("3/8"));
        }
        equal("en",Translations.resolve("system","it"));
        check(!Translations.supported("fr-CA")&&!Translations.supported("unknown")&&!Translations.supported(null));
        System.out.println("Passed "+checks+" native localization checks");
    }
}
