package cn.rixu.local;

import android.app.NotificationManager;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.database.Cursor;
import android.media.*;
import android.net.Uri;
import android.provider.OpenableColumns;
import java.io.*;
import java.util.*;
import org.json.*;

/** Own local copies of explicitly picked files. No URI or path from a backup is used. */
final class ToneBank {
    static final int LIMIT=16*1024*1024;
    private static final String KEY="tone:";
    static File file(Context c,String key){
        if(!AlarmPlan.custom(key))throw new IllegalArgumentException("audio key");
        return new File(c.getFilesDir(),"tone-"+key+".audio");
    }
    private static int volume(AudioManager a,int stream){
        return a.isStreamMute(stream)?0:a.getStreamVolume(stream);
    }
    static boolean silent(Context c){return c.getSystemService(AudioManager.class).getRingerMode()!=AudioManager.RINGER_MODE_NORMAL;}
    static int stream(Context c,boolean enabled){
        AudioManager a=c.getSystemService(AudioManager.class);
        boolean normal=c.getSystemService(NotificationManager.class).getCurrentInterruptionFilter()==NotificationManager.INTERRUPTION_FILTER_ALL;
        return AlarmPlan.media(enabled,silent(c),volume(a,AudioManager.STREAM_MUSIC)>0,normal)?AudioManager.STREAM_MUSIC:AudioManager.STREAM_ALARM;
    }
    static AudioAttributes audio(Context c,boolean enabled){
        return new AudioAttributes.Builder().setLegacyStreamType(stream(c,enabled)).build();
    }
    static void source(Context c,MediaPlayer mp,String key)throws IOException{
        String k=AlarmPlan.soundKey(key);
        if(AlarmPlan.custom(k)){
            try(FileInputStream f=new FileInputStream(file(c,k))){mp.setDataSource(f.getFD());}
        }else if(k.equals("notice")||k.equals("system")){
            mp.setDataSource(c,TimerAlerts.sound(c,k));
        }else{
            int id=c.getResources().getIdentifier(k,"raw",c.getPackageName());
            try(AssetFileDescriptor fd=c.getResources().openRawResourceFd(id)){
                mp.setDataSource(fd.getFileDescriptor(),fd.getStartOffset(),fd.getLength());
            }
        }
    }
    static int validate(File f)throws Exception{
        MediaPlayer test=new MediaPlayer();
        try(FileInputStream data=new FileInputStream(f)){
            test.setDataSource(data.getFD());test.prepare();
            boolean audio=false;
            for(MediaPlayer.TrackInfo track:test.getTrackInfo()){
                if(track.getTrackType()==MediaPlayer.TrackInfo.MEDIA_TRACK_TYPE_VIDEO)throw new IOException("video");
                if(track.getTrackType()==MediaPlayer.TrackInfo.MEDIA_TRACK_TYPE_AUDIO)audio=true;
            }
            int ms=test.getDuration();
            if(!audio||ms<=0)throw new IOException("duration");
            return ms;
        }finally{test.release();}
    }
    static String title(Context c,String k){
        try{return new JSONObject(Store.prefs(c).getString(KEY+k,"{}")).optString("name","");}
        catch(Exception ignored){return "";}
    }
    static void register(Context c,String k,String title,int ms)throws Exception{
        String plain=title.replaceAll("[\\p{Cntrl}]"," ").trim();
        if(plain.isEmpty())plain=Lang.text(c,"本地铃声","Local tone");
        JSONObject meta=new JSONObject().put("key",k).put("name",plain.substring(0,Math.min(96,plain.length()))).put("ms",ms);
        if(!Store.prefs(c).edit().putString(KEY+k,meta.toString()).commit())throw new IOException("save");
    }
    static String add(Context c,Uri uri)throws Exception{
        if(!ContentResolver.SCHEME_CONTENT.equals(uri.getScheme()))throw new IOException("source");
        String name="";
        ContentResolver resolver=c.getContentResolver();
        try(Cursor cursor=resolver.query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
            if(cursor!=null&&cursor.moveToFirst())name=cursor.getString(0);
        }catch(Exception ignored){}
        String k="a"+UUID.randomUUID().toString().replace("-","");
        File tmp=File.createTempFile("tone-",null,c.getCacheDir()),target=file(c,k);
        try{
            try(InputStream input=resolver.openInputStream(uri);FileOutputStream out=new FileOutputStream(tmp)){
                if(input==null)throw new IOException();
                byte[] bytes=new byte[32768];int n,total=0;
                while((n=input.read(bytes))!=-1){
                    total+=n;if(total>LIMIT)throw new IOException("size");
                    out.write(bytes,0,n);
                }
                out.getFD().sync();
            }
            int duration=validate(tmp);
            if(!tmp.renameTo(target))throw new IOException("move");
            try{register(c,k,name==null?"":name,duration);}
            catch(Exception e){target.delete();throw e;}
            return k;
        }finally{tmp.delete();}
    }
    static volatile int alarmMs,noticeMs;
    static void measureDefaults(Context c){
        alarmMs=measure(c,"system");noticeMs=measure(c,"notice");
    }
    private static int measure(Context c,String key){
        MediaPlayer probe=new MediaPlayer();
        try{source(c,probe,key);probe.prepare();return Math.max(0,probe.getDuration());}
        catch(Exception ignored){return 0;}finally{probe.release();}
    }
    static String library(Context c){
        JSONObject result=new JSONObject();JSONArray list=new JSONArray();
        try{
            result.put("system",alarmMs).put("notice",noticeMs).put("items",list);
            for(Map.Entry<String,?> entry:Store.prefs(c).getAll().entrySet()){
                if(!entry.getKey().startsWith(KEY))continue;
                String k=entry.getKey().substring(KEY.length());
                if(!AlarmPlan.custom(k)||!file(c,k).isFile())continue;
                try{list.put(new JSONObject(String.valueOf(entry.getValue())).put("key",k));}
                catch(JSONException ignored){}
            }
        }catch(Exception ignored){}
        return result.toString();
    }
}
