package cn.rixu.local;
import android.content.*;

/** Language belongs to this device and stays usable during emergency recovery. */
final class Lang {
    static String system(Context c){
        java.util.Locale locale=c.getResources().getConfiguration().getLocales().get(0);
        if("zh".equals(locale.getLanguage())){
            String script=locale.getScript();
            if("Hant".equals(script)||(script.isEmpty()&&java.util.Arrays.asList("TW","HK","MO").contains(locale.getCountry())))return "zh-Hant";
        }
        return locale.getLanguage();
    }
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("display",0);}
    static String mode(Context c){return prefs(c).getString("language","system");}
    static String code(Context c){return Translations.resolve(mode(c),system(c));}
    static boolean set(Context c,String m){
        if(!"system".equals(m)&&!Translations.supported(m))return false;
        SharedPreferences p=prefs(c);
        if(!Safety.commit(p,p.edit().putString("language",m),"language"))return false;
        if(!Safety.blocked())Store.refresh(c,true);
        Snooze.refresh(c);
        return true;
    }
    static String text(Context c,String zh,String english){
        String lang=code(c);
        return "zh".equals(lang)?zh:Translations.get(lang,english);
    }
    static String format(Context c,String zh,String template,int n){
        String lang=code(c);
        return "zh".equals(lang)?zh:Translations.format(lang,template,n);
    }
    static String detail(Context c,String s){return Translations.detail(code(c),s);}
}
