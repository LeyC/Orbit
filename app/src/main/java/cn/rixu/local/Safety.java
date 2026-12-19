package cn.rixu.local;

import android.content.*;
import android.util.AtomicFile;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.json.JSONObject;

/** Independent of the primary preferences. Call under the Store lock. */
final class Safety {
    private static int trusted = -1;
    private static volatile boolean blocked;
    private static boolean current;
    static boolean blocked(){return blocked;}
    static void isolate(){blocked=true;trusted=-1;current=false;}
    static boolean trusted(int revision){return trusted>=0 && trusted==revision;}
    private static AtomicFile checkpoint(Context c){
        return new AtomicFile(new File(c.getFilesDir(),"last-valid.json"));
    }
    static String last(Context c){
        try{return new String(checkpoint(c).readFully(),StandardCharsets.UTF_8);}
        catch(Exception ex){return "";}
    }
    static boolean exists(Context c){
        File f=checkpoint(c).getBaseFile();
        return f.exists()||new File(f.getPath()+".bak").exists();
    }
    static boolean checked(Context c,int rev){
        SharedPreferences p=Store.prefs(c);
        if(p.getInt("revision",0)!=rev)return false;
        if(trusted(rev)&&current)return true;
        trusted=rev;
        blocked=false;
        current=false;
        AtomicFile target=checkpoint(c);
        FileOutputStream out=null;
        try{
            String raw=p.getString("data","");
            if(raw.isEmpty())return false;
            byte[] bytes=new JSONObject().put("at",System.currentTimeMillis()).put("data",raw).toString().getBytes(StandardCharsets.UTF_8);
            out=target.startWrite();
            out.write(bytes);
            out.getFD().sync();
            target.finishWrite(out);out=null;
            current=true;
        }catch(Exception ex){if(out!=null)target.failWrite(out);}
        return current;
    }
    /** A failed archive must leave both the primary and the last good copy untouched. */
    static boolean quarantine(Context c,String raw){
        if(raw.isEmpty())return true;
        try{
            File file=File.createTempFile("original-",".json",c.getFilesDir());
            try(FileOutputStream out=new FileOutputStream(file)){
                out.write(raw.getBytes(StandardCharsets.UTF_8));out.getFD().sync();
            }
            return true;
        }catch(Exception ex){return false;}
    }
    // SharedPreferences updates its memory cache even when the disk write fails.
    // Revert just our keys, preserving unrelated concurrent preferences.
    static boolean commit(SharedPreferences p,SharedPreferences.Editor change,String... keys){
        Map<String,?> prior=p.getAll();
        try{if(change.commit())return true;}catch(RuntimeException ignored){}
        SharedPreferences.Editor back=p.edit();
        for(String k:keys){
            Object v=prior.get(k);
            if(v instanceof Boolean)back.putBoolean(k,(Boolean)v);
            else if(v instanceof Integer)back.putInt(k,(Integer)v);
            else if(v instanceof String)back.putString(k,(String)v);
            else if(v instanceof Long)back.putLong(k,(Long)v);
            else back.remove(k);
        }
        try{back.commit();}catch(RuntimeException ignored){}
        return false;
    }
}
