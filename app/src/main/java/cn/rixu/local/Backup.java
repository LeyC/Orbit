package cn.rixu.local;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.*;
import android.util.Base64;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import org.json.*;

final class Backup {
    static final String MAGIC="rixu-offline-2";
    static boolean legal(String key){
        return key!=null&&key.matches("plan|days|[pf][a-z0-9]{8,48}");
    }
    static File file(Context c,String key){
        if(AlarmPlan.custom(key))return ToneBank.file(c,key);
        if(!legal(key))throw new IllegalArgumentException();
        return new File(c.getFilesDir(),key+"-bg.jpg");
    }
    static byte[] read(InputStream in,int limit) throws IOException{
        try(InputStream src=in;ByteArrayOutputStream buf=new ByteArrayOutputStream()){
            if(in==null)throw new IOException();
            byte[] b=new byte[16384];int n;
            while((n=src.read(b))!=-1){
                if(buf.size()+n>limit)throw new IOException("size");
                buf.write(b,0,n);
            }
            return buf.toByteArray();
        }
    }
    static boolean font(String k){return k.startsWith("f");}
    static String payload(Context c,String key)throws IOException{
        byte[] data=read(new FileInputStream(file(c,key)),font(key)||AlarmPlan.custom(key)?16*1024*1024:3*1024*1024);
        return Base64.encodeToString(data,Base64.NO_WRAP);
    }
    static String url(Context c,String key){
        if(!legal(key))return "";
        try{return "data:"+(font(key)?"font/ttf":"image/jpeg")+";base64,"+payload(c,key);}
        catch(Exception e){return "";}
    }
    static void refs(Object data,Set<String> dst)throws JSONException{
        if(data instanceof JSONObject){
            JSONObject o=(JSONObject)data;Iterator<String> it=o.keys();
            while(it.hasNext()){
                String k=it.next();Object v=o.get(k);
                if(k.equals("tone")&&AlarmPlan.custom(o.optString(k)))dst.add(o.optString(k));
                else if((k.equals("pic")||k.equals("fontKey"))&&legal(o.optString(k)))dst.add(o.optString(k));
                else if(v instanceof JSONArray||v instanceof JSONObject)refs(v,dst);
            }
        }else if(data instanceof JSONArray){
            JSONArray a=(JSONArray)data;
            for(int i=0;i<a.length();i++)refs(a.get(i),dst);
        }
    }
    static void write(Context c,Uri uri,String kind,String data)throws Exception{
        Set<String> keys=new HashSet<>();
        JSONObject value=new JSONObject(data);refs(value,keys);
        if(data.length()>8*1024*1024)throw new IOException("data");
        if(value.optInt("version")==1)for(String key:new String[]{"plan","days"})if(file(c,key).exists())keys.add(key);
        try(JsonWriter w=new JsonWriter(new OutputStreamWriter(c.getContentResolver().openOutputStream(uri,"wt"),StandardCharsets.UTF_8))){
            w.beginObject().name("format").value(MAGIC).name("at").value(System.currentTimeMillis()).name("kind").value(kind).name("data").value(data).name("assets").beginObject();
            for(String k:keys)w.name(k).value(payload(c,k));
            w.endObject();
            JSONObject names=new JSONObject();
            for(String k:keys)if(AlarmPlan.custom(k))names.put(k,ToneBank.title(c,k));
            if(names.length()>0)w.name("toneNames").value(names.toString());
            w.endObject();
        }
    }
    static final class Staged {
        final HashMap<String,File> files=new HashMap<>();
        String meta="";
        JSONObject titles=new JSONObject();
        void clear(){for(File f:files.values())f.delete();files.clear();meta="";titles=new JSONObject();}
        void parse(Context c,Uri uri,String expected)throws Exception{
            clear();
            File folder=c.getCacheDir();
            try(JsonReader r=new JsonReader(new InputStreamReader(c.getContentResolver().openInputStream(uri),StandardCharsets.UTF_8))){
                String magic="",kind="",body="";long at=System.currentTimeMillis();
                r.beginObject();
                while(r.hasNext()){
                    switch(r.nextName()){
                        case "at":at=r.nextLong();break;
                        case "format":magic=r.nextString();break;
                        case "kind":kind=r.nextString();break;
                        case "data":body=r.nextString();if(body.length()>8*1024*1024)throw new IOException();break;
                        case "toneNames":
                            String titlesText=r.nextString();if(titlesText.length()>65536)throw new IOException();
                            titles=new JSONObject(titlesText);break;
                        case "assets":
                            r.beginObject();
                            while(r.hasNext()){
                                String k=r.nextName();
                                if((!legal(k)&&!AlarmPlan.custom(k))||files.containsKey(k)||files.size()>256)throw new IOException();
                                String b64=r.nextString();if(b64.length()>23*1024*1024)throw new IOException();
                                byte[] bytes=Base64.decode(b64,Base64.DEFAULT);
                                if(bytes.length>(font(k)||AlarmPlan.custom(k)?16:3)*1024*1024)throw new IOException();
                                if(!font(k)&&!AlarmPlan.custom(k)){
                                    BitmapFactory.Options opt=new BitmapFactory.Options();opt.inJustDecodeBounds=true;
                                    BitmapFactory.decodeByteArray(bytes,0,bytes.length,opt);
                                    if(opt.outHeight<=0||opt.outWidth<=0||opt.outWidth>1600||opt.outHeight>1600||!"image/jpeg".equals(opt.outMimeType))throw new IOException();
                                }
                                File temp=File.createTempFile("media-",null,folder);
                                files.put(k,temp);
                                try(FileOutputStream f=new FileOutputStream(temp)){f.write(bytes);}
                            }
                            r.endObject();break;
                        default:throw new IOException();
                    }
                }
                r.endObject();
                if(!kind.equals(expected)||!MAGIC.equals(magic)||body.isEmpty())throw new IOException();
                meta=new JSONObject().put("at",at).put("kind",kind).put("data",body).put("keys",new JSONArray(files.keySet())).toString();
            }catch(Exception e){clear();throw e;}
        }
        boolean apply(Context c,String mapping){
            try{
                JSONObject names=new JSONObject(mapping);
                for(String k:files.keySet()){
                    if(!names.has(k))continue;
                    String dest=names.getString(k);File target=file(c,dest);
                    if(target.exists()||font(k)!=font(dest)||AlarmPlan.custom(k)!=AlarmPlan.custom(dest))return false;
                    int duration=AlarmPlan.custom(k)?ToneBank.validate(files.get(k)):0;
                    if(font(k))Typeface.createFromFile(files.get(k));
                    if(!files.get(k).renameTo(target))return false;
                    if(duration>0)ToneBank.register(c,dest,titles.optString(k,""),duration);
                }
                clear();return true;
            }catch(Exception e){return false;}
        }
    }
    static void schedule(Context c){
        AlarmManager am=c.getSystemService(AlarmManager.class);
        PendingIntent pi=PendingIntent.getBroadcast(c,76,new Intent(c,Wake.class).setAction("cn.rixu.BACKUP"),
            PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if(!Store.prefs(c).contains("tree"))return;
        ZonedDateTime at=ZonedDateTime.now().withHour(21).withMinute(0).withSecond(0);
        if(at.isBefore(ZonedDateTime.now()))at=at.plusDays(1);
        am.setInexactRepeating(AlarmManager.RTC,at.toInstant().toEpochMilli(),AlarmManager.INTERVAL_DAY,pi);
    }
    static synchronized void automatic(Context c){
        if(Safety.blocked())return;
        SharedPreferences prefs=Store.prefs(c);
        String tree=prefs.getString("tree","");if(tree.isEmpty())return;
        try{
            String data=prefs.getString("data","");
            if(data.isEmpty())return;
            JSONObject db=new JSONObject(data);
            if(!db.has("prefs")||db.optJSONArray("tasks")==null||db.optJSONArray("dates")==null||db.optJSONArray("timers")==null)return;
            Uri root=Uri.parse(tree);
            Uri dir=DocumentsContract.buildDocumentUriUsingTree(root,DocumentsContract.getTreeDocumentId(root));
            String name=Lang.text(c,"星回","Orbit")+"-"+LocalDate.now()+"-"+System.currentTimeMillis()%1000000L+".json";
            Uri uri=DocumentsContract.createDocument(c.getContentResolver(),dir,"application/json",name);
            if(uri==null)throw new IOException();
            write(c,uri,"backup",data);
            prefs.edit().putString("autoLog","最近备份 · "+LocalDateTime.now().toString().substring(0,16).replace('T',' ')).apply();
        }catch(Exception e){prefs.edit().putString("autoLog","备份失败，请检查文件夹权限和可用空间").apply();}
    }
    static void off(Context c){
        SharedPreferences p=Store.prefs(c);
        if(p.contains("tree"))try{
            c.getContentResolver().releasePersistableUriPermission(Uri.parse(p.getString("tree","")),Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        }catch(Exception ignored){}
        p.edit().remove("tree").remove("autoLog").apply();schedule(c);
    }
}
