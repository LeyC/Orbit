package cn.rixu.local;

import android.Manifest;
import android.app.*;
import android.appwidget.AppWidgetManager;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.*;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import org.json.*;

public class MainActivity extends Activity {
    private WebView web;
    private FrameLayout frame;
    private String picking="";
    private boolean ready;
    private Uri destination;
    private String home="file:///android_asset/index.html";

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        if(state!=null)picking=state.getString("picking","");
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
        else {
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
        frame=new FrameLayout(this);
        frame.setBackgroundColor(0xfff6f7f2);
        web=new WebView(this);web.setBackgroundColor(0xfff6f7f2);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        frame.setOnApplyWindowInsetsListener((v,in)->{
            if(Build.VERSION.SDK_INT>=30){
                Insets b=in.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
            }else v.setPadding(in.getSystemWindowInsetLeft(),in.getSystemWindowInsetTop(),in.getSystemWindowInsetRight(),in.getSystemWindowInsetBottom());
            return in.consumeSystemWindowInsets();
        });
        setContentView(frame);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);
        if(Build.VERSION.SDK_INT>=33)s.setAlgorithmicDarkeningAllowed(false);
        web.addJavascriptInterface(new Bridge(),"Rixu");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            @Override public void onPageFinished(WebView w,String url){if(url.equals(home)){ready=true;sync();}}
        });
        web.setWebChromeClient(new WebChromeClient());
        destination=getIntent().getData();
        web.loadUrl(home);
    }
    @Override protected void onSaveInstanceState(Bundle b){b.putString("picking",picking);super.onSaveInstanceState(b);}
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);destination=intent.getData();sync();}
    @Override protected void onResume(){super.onResume();web.onResume();Store.refresh(this,true);sync();}
    @Override protected void onPause(){web.onPause();super.onPause();}
    @Override protected void onDestroy(){ready=false;frame.removeAllViews();web.destroy();super.onDestroy();}
    @Override public void onBackPressed(){
        if(ready)web.evaluateJavascript("window.goBack && goBack()",v->{if(!"true".equals(v))moveTaskToBack(true);});
        else super.onBackPressed();
    }
    private void sync(){
        if(!ready)return;
        String page="",day="",id="";
        if(destination!=null&&"rixu".equals(destination.getScheme())&&destination.isHierarchical()){
            String host=destination.getHost();
            if("plan".equals(host)||"timer".equals(host)||"days".equals(host))page=host;
            String d=destination.getQueryParameter("day"),k=destination.getQueryParameter("id");
            if(d!=null&&d.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))day=d;
            if(k!=null&&k.matches("[a-z0-9]+"))id=k;
        }
        destination=null;
        web.evaluateJavascript("window.resumeApp && resumeApp('"+page+"','"+day+"','"+id+"')",null);
    }
    private void info(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    private void systemScreen(Intent i){
        try{startActivity(i);}catch(Exception e){info("请在系统设置中找到日序，手动开启权限");}
    }
    private void notifications(){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED
          &&(!Store.prefs(this).getBoolean("asked",false)||shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))){
            Store.prefs(this).edit().putBoolean("asked",true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},12);
        }else systemScreen(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){super.onRequestPermissionsResult(code,permissions,results);sync();}
    private void bars(String color,boolean dark){
        int tone=Color.parseColor(color);frame.setBackgroundColor(tone);web.setBackgroundColor(tone);
        if(Build.VERSION.SDK_INT>=30){
            int flag=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            WindowInsetsController controller=getWindow().getInsetsController();
            if(controller!=null)controller.setSystemBarsAppearance(dark?0:flag,flag);
        }else{
            View decor=getWindow().getDecorView();
            int flag=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            decor.setSystemUiVisibility(dark?decor.getSystemUiVisibility()&~flag:decor.getSystemUiVisibility()|flag);
        }
    }
    final class Bridge {
        private final Context ctx=getApplicationContext();
        @JavascriptInterface public String load(){return Store.prefs(ctx).getString("data","");}
        @JavascriptInterface public int revision(){return Store.prefs(ctx).getInt("revision",0);}
        @JavascriptInterface public boolean save(String json,int rev){return Store.save(ctx,json,rev);}
        @JavascriptInterface public boolean exact(){return Store.exact(ctx);}
        @JavascriptInterface public boolean allowed(){return Store.allowed(ctx);}
        @JavascriptInterface public void check(){Store.refresh(ctx,true);}
        @JavascriptInterface public void authorize(String kind){
            runOnUiThread(()->{
                if(kind.equals("notify"))notifications();
                else if(Build.VERSION.SDK_INT>=31)systemScreen(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));
            });
        }
        @JavascriptInterface public void theme(String color,boolean dark){if(color.matches("#[a-fA-F0-9]{6}"))runOnUiThread(()->bars(color,dark));}
        @JavascriptInterface public void pin(String kind){
            runOnUiThread(()->{
                AppWidgetManager m=AppWidgetManager.getInstance(ctx);
                try{
                    if(m.isRequestPinAppWidgetSupported()&&m.requestPinAppWidget(Widgets.provider(ctx,"plan".equals(kind)),null,null))return;
                }catch(Exception ignored){}
                info("请长按桌面空白处，在小组件中选择日序");
            });
        }
        @JavascriptInterface public void choose(String kind){
            if(!"plan".equals(kind)&&!"days".equals(kind))return;
            runOnUiThread(()->{
                picking=kind;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_LOCAL_ONLY,true),22);}
                catch(Exception e){info("此设备没有可用的图片选择器");}
            });
        }
        @JavascriptInterface public String photo(String kind){
            if(!"plan".equals(kind)&&!"days".equals(kind))return "";
            try(FileInputStream f=new FileInputStream(Widgets.picture(ctx,kind))){
                ByteArrayOutputStream stream=new ByteArrayOutputStream();
                byte[] b=new byte[8192];int n;
                while((n=f.read(b))!=-1)stream.write(b,0,n);
                return "data:image/jpeg;base64,"+Base64.encodeToString(stream.toByteArray(),Base64.NO_WRAP);
            }catch(IOException e){return "";}
        }
        @JavascriptInterface public void removePhoto(String kind){
            if("plan".equals(kind)||"days".equals(kind))Widgets.picture(ctx,kind).delete();
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code!=22||result!=RESULT_OK||data==null||data.getData()==null||picking.isEmpty())return;
        String key=picking;picking="";
        Uri uri=data.getData();
        new Thread(()->{
            try{
                ContentResolver resolver=getContentResolver();
                BitmapFactory.Options opts=new BitmapFactory.Options();opts.inJustDecodeBounds=true;
                try(InputStream in=resolver.openInputStream(uri)){BitmapFactory.decodeStream(in,null,opts);}
                int max=Math.max(opts.outWidth,opts.outHeight);
                if(max<=0)throw new IOException();
                opts.inSampleSize=1;while(max/opts.inSampleSize>1440)opts.inSampleSize*=2;
                opts.inJustDecodeBounds=false;
                Bitmap src;
                try(InputStream in=resolver.openInputStream(uri)){src=BitmapFactory.decodeStream(in,null,opts);}
                if(src==null)throw new IOException();
                Matrix mat=new Matrix();
                try(InputStream in=resolver.openInputStream(uri)){
                    ExifInterface ex=new ExifInterface(in);
                    int o=ex.getAttributeInt(ExifInterface.TAG_ORIENTATION,1);
                    if(o==6)mat.postRotate(90);else if(o==3)mat.postRotate(180);else if(o==8)mat.postRotate(270);
                }catch(Exception ignored){}
                float scale=Math.min(1f,960f/Math.max(src.getWidth(),src.getHeight()));
                mat.postScale(scale,scale);
                Bitmap resultBmp=Bitmap.createBitmap(src,0,0,src.getWidth(),src.getHeight(),mat,true);
                File temp=new File(getCacheDir(),key+".jpg");
                try(FileOutputStream f=new FileOutputStream(temp)){if(!resultBmp.compress(Bitmap.CompressFormat.JPEG,86,f))throw new IOException();}
                if(!temp.renameTo(Widgets.picture(this,key)))throw new IOException();
                runOnUiThread(()->{if(ready)web.evaluateJavascript("window.photoReady && photoReady('"+key+"')",null);});
            }catch(Exception e){runOnUiThread(()->info("图片读取失败，请换一张本地照片"));}
        }).start();
    }
}
