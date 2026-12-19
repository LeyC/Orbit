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
import java.util.concurrent.*;
import org.json.*;

public class MainActivity extends Activity {
    private WebView web;
    private FrameLayout frame;
    private String picking="";
    private volatile boolean ready,resumed,top=true;
    private static volatile java.lang.ref.WeakReference<MainActivity> current=new java.lang.ref.WeakReference<>(null);
    private android.media.MediaPlayer listening;
    private volatile boolean measuring;
    // WebView blocks JS until a bridge method returns. Only enqueue reads here.
    private final ExecutorService editorReads=Executors.newSingleThreadExecutor(r->new Thread(r,"editor-reads"));
    private void readForEditor(Runnable task){
        try{editorReads.execute(task);}
        catch(RejectedExecutionException ignored){} // Activity closed during a JS call
    }
    private final Handler soundHandler=new Handler(Looper.getMainLooper());
    static boolean arrived(JSONObject event){
        MainActivity a=current.get();
        if(a==null||!a.ready||!a.resumed||!a.top||!AlarmPanel.unlocked(a))return false;
        final String json=JSONObject.quote(event.toString());
        return a.web.post(()->{
            if(a.ready&&!a.isDestroyed())a.web.evaluateJavascript("window.showArrival && showArrival(JSON.parse("+json+"))",null);
        });
    }
    static void acknowledged(String tag){
        MainActivity a=current.get();
        if(a!=null)a.web.post(()->{
            if(a.ready&&!a.isDestroyed())a.web.evaluateJavascript("window.clearArrival && clearArrival("+JSONObject.quote(tag)+")",null);
        });
    }
    private void silenceSample(){
        soundHandler.removeCallbacksAndMessages(null);
        try{if(listening!=null)listening.release();}catch(Exception ignored){}
        listening=null;
    }
    private void playSample(String tone,boolean media){
        silenceSample();
        if(tone==null||tone.isEmpty()||!resumed||isFinishing()||isDestroyed())return;
        try{
            android.media.MediaPlayer mp=new android.media.MediaPlayer();listening=mp;
            mp.setAudioAttributes(ToneBank.audio(this,media));
            mp.setOnCompletionListener(p->{if(p==listening)sampleDone(false);});
            mp.setOnErrorListener((p,a,b)->{if(p==listening)sampleDone(true);return true;});
            mp.setOnPreparedListener(p->{
                if(p!=listening)return;
                try{
                    int length=p.getDuration();
                    notifyWeb("window.sampleLoaded && sampleLoaded("+JSONObject.quote(tone)+","+length+")");
                    p.start();
                    soundHandler.postDelayed(()->{if(p==listening)sampleDone(false);},Math.min(60000,length>0?length+500L:8000));
                }catch(RuntimeException e){sampleDone(true);}
            });
            ToneBank.source(this,mp,tone);
            mp.prepareAsync();
        }catch(Exception ex){sampleDone(true);}
    }
    private void sampleDone(boolean error){
        silenceSample();
        notifyWeb("window.sampleEnded && sampleEnded("+error+")");
    }

    private String fileKind="",fileData="";
    private final Backup.Staged pending=new Backup.Staged();
    private Uri destination;
    private String home="file:///android_asset/index.html";

    // The system can leave the provider disabled (or remove it during an update).
    // Never load the data bridge, interpret startup as corruption, or write defaults in that case.
    private WebView openRenderer(){
        try{
            android.content.pm.PackageInfo provider=WebView.getCurrentWebViewPackage();
            if(provider==null)return null;
            String version=provider.versionName;
            if(version!=null&&version.matches("[0-9]+[.].*")&&Integer.parseInt(version.split("[.]")[0])<69)return null;
            return new WebView(this);
        }catch(RuntimeException|LinkageError e){
            android.util.Log.w("rixu","System WebView unavailable",e);
            return null;
        }
    }
    private void showRendererHelp(){
        android.content.res.Configuration config=new android.content.res.Configuration(getResources().getConfiguration());
        config.setLocale(java.util.Locale.forLanguageTag(Lang.code(this)));
        Context local=createConfigurationContext(config);
        int unit=Math.round(8*getResources().getDisplayMetrics().density);
        ScrollView scroll=new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout stack=new LinearLayout(this);
        stack.setOrientation(LinearLayout.VERTICAL);
        stack.setGravity(Gravity.CENTER_VERTICAL);
        stack.setPadding(unit*3,unit*4,unit*3,unit*4);
        TextView brand=new TextView(this);
        brand.setText(local.getString(R.string.app_name));brand.setTextSize(18);brand.setTextColor(0xff244ab2);
        stack.addView(brand);
        TextView title=new TextView(this);
        title.setText(local.getString(R.string.web_title));title.setTextSize(23);
        title.setTypeface(Typeface.DEFAULT_BOLD);title.setTextColor(0xff183342);title.setPadding(0,unit*2,0,unit);
        stack.addView(title);
        TextView body=new TextView(this);
        body.setText(local.getString(R.string.web_message));body.setTextSize(16);body.setTextColor(0xff455866);
        body.setLineSpacing(0,1.22f);body.setPadding(0,0,0,unit*3);stack.addView(body);
        Button manage=new Button(this);manage.setAllCaps(false);manage.setText(local.getString(R.string.web_settings));
        manage.setOnClickListener(v->systemScreen(new Intent(Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS)));
        stack.addView(manage);
        Button again=new Button(this);again.setAllCaps(false);again.setText(local.getString(R.string.web_retry));
        again.setOnClickListener(v->recreate());stack.addView(again);
        scroll.addView(stack);
        frame.addView(scroll,new FrameLayout.LayoutParams(-1,-1));
        getWindow().getDecorView().setSystemUiVisibility(getWindow().getDecorView().getSystemUiVisibility()
            |View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }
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
        frame.setOnApplyWindowInsetsListener((v,in)->{
            if(Build.VERSION.SDK_INT>=30){
                Insets b=in.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
            }else v.setPadding(in.getSystemWindowInsetLeft(),in.getSystemWindowInsetTop(),in.getSystemWindowInsetRight(),in.getSystemWindowInsetBottom());
            return in.consumeSystemWindowInsets();
        });
        setContentView(frame);
        web=openRenderer();
        if(web==null){showRendererHelp();return;}
        web.setBackgroundColor(0xfff6f7f2);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setBlockNetworkLoads(true);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);
        if(Build.VERSION.SDK_INT>=33)s.setAlgorithmicDarkeningAllowed(false);
        web.addJavascriptInterface(new Bridge(),"Rixu");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
            @Override public void onPageFinished(WebView w,String url){if(url.equals(home)){ready=true;sync();Snooze.refresh(MainActivity.this);}}
        });
        web.setWebChromeClient(new WebChromeClient());
        destination=getIntent().getData();
        web.loadUrl(home);
    }
    @Override protected void onSaveInstanceState(Bundle b){b.putString("picking",picking);super.onSaveInstanceState(b);}
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);destination=intent.getData();sync();}
    @Override public void onTopResumedActivityChanged(boolean onTop){
        super.onTopResumedActivityChanged(onTop);top=onTop;
    }
    @Override protected void onResume(){super.onResume();if(web==null)return;current=new java.lang.ref.WeakReference<>(this);resumed=true;web.onResume();if(ready){Store.refresh(this,true);Snooze.refresh(this);}sync();}
    @Override protected void onPause(){resumed=false;silenceSample();if(web!=null)web.onPause();super.onPause();}
    @Override protected void onDestroy(){if(current.get()==this)current.clear();ready=false;editorReads.shutdownNow();pending.clear();frame.removeAllViews();if(web!=null)web.destroy();super.onDestroy();}
    @Override public void onBackPressed(){
        if(ready)web.evaluateJavascript("window.goBack && goBack()",v->{if(!"true".equals(v))moveTaskToBack(true);});
        else super.onBackPressed();
    }
    private void sync(){
        if(!ready)return;
        String page="",day="",id="";
        if(destination!=null&&"rixu".equals(destination.getScheme())&&destination.isHierarchical()){
            String host=destination.getHost();
            if("plan".equals(host)||"timer".equals(host)||"days".equals(host)||"pin".equals(host)||"stop".equals(host)||"edit".equals(host))page=host;
            String d=destination.getQueryParameter("day"),k=destination.getQueryParameter("id");
            if(d!=null&&d.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))day=d;
            if(("pin".equals(page)||"stop".equals(page)||"edit".equals(page))&&d!=null&&d.matches("[0-9]{1,15}"))day=d;
            if(k!=null&&(k.matches("[a-z0-9]+")||"pin".equals(page)&&k.matches("[a-z0-9]{1,48}([.][a-z0-9]{1,48}){1,19}")))id=k;
        }
        destination=null;
        web.evaluateJavascript("window.resumeApp && resumeApp('"+page+"','"+day+"','"+id+"')",null);
    }
    private void info(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    private void systemScreen(Intent i){
        try{startActivity(i);}catch(Exception e){info(Lang.text(MainActivity.this,"请在系统设置中找到星回，手动开启权限","Enable permissions for Orbit in system settings."));}
    }
    private void notifications(){
        if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED
          &&(!Store.prefs(this).getBoolean("asked",false)||shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))){
            Store.prefs(this).edit().putBoolean("asked",true).apply();
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},12);
        }else systemScreen(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){super.onRequestPermissionsResult(code,permissions,results);if(code==12&&Store.allowed(this)){Store.refresh(this,true);Snooze.refresh(this);}sync();}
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
        @JavascriptInterface public boolean restore(String json,int rev){return Store.restore(ctx,json,rev);}
        @JavascriptInterface public void isolate(){synchronized(Store.class){Safety.isolate();}}
        @JavascriptInterface public boolean hasCheckpoint(){synchronized(Store.class){return Safety.exists(ctx);}}
        @JavascriptInterface public String checkpoint(){synchronized(Store.class){return Safety.last(ctx);}}
        @JavascriptInterface public boolean checked(int rev){
            synchronized(Store.class){return Safety.checked(ctx,rev);}
        }
        @JavascriptInterface public String language(){return Lang.mode(ctx);}
        @JavascriptInterface public String systemLanguage(){return Lang.system(ctx);}
        @JavascriptInterface public boolean setLanguage(String lang){return Lang.set(ctx,lang);}
        @JavascriptInterface public long undoAt(){
            SharedPreferences p=Store.prefs(ctx);long t=p.getLong("undoAt",0);
            if(t!=0&&t<System.currentTimeMillis()-604800000L){p.edit().remove("undoAt").remove("undo").apply();return 0;}
            return t;
        }
        @JavascriptInterface public String previous(){return undoAt()>0?Store.prefs(ctx).getString("undo",""):"";}
        @JavascriptInterface public boolean exact(){return Store.exact(ctx);}
        @JavascriptInterface public boolean allowed(){return Store.allowed(ctx);}
        @JavascriptInterface public void check(){Store.refresh(ctx,true);}
        @JavascriptInterface public boolean fullAllowed(){return TimerAlerts.fullAllowed(ctx);}
        @JavascriptInterface public boolean overlayAllowed(){return AlarmPanel.allowed(ctx);}
        @JavascriptInterface public boolean timerChannelHigh(){return TimerAlerts.important(ctx);}
        @JavascriptInterface public boolean alarmMuted(){return TimerAlerts.muted(ctx);}
        @JavascriptInterface public boolean hasMotor(){
            Vibrator v=Build.VERSION.SDK_INT>=31?ctx.getSystemService(VibratorManager.class).getDefaultVibrator():ctx.getSystemService(Vibrator.class);
            return v!=null&&v.hasVibrator();
        }
        @JavascriptInterface public int timerTest(String tone,boolean ring,boolean vibrate,boolean full,boolean media){
            if(!ready||!resumed)return -1;
            try{return Live.timerTest(ctx,tone,ring,vibrate,full,media)?1:0;}
            catch(RuntimeException ex){return -1;}
        }
        @JavascriptInterface public void previewTone(String tone,boolean media){runOnUiThread(()->playSample(tone,media));}
        @JavascriptInterface public String tones(){return ToneBank.library(ctx);}
        @JavascriptInterface public boolean usingMedia(boolean enabled){return ToneBank.stream(ctx,enabled)==android.media.AudioManager.STREAM_MUSIC;}
        @JavascriptInterface public boolean quietMode(){return ToneBank.silent(ctx);}
        @JavascriptInterface public void requestAlertInfo(int id,boolean settings){
            readForEditor(()->{
                JSONObject data=new JSONObject();
                try{
                    data.put("allowed",allowed()).put("exact",exact()).put("fullAllowed",fullAllowed())
                        .put("overlayAllowed",overlayAllowed()).put("timerChannelHigh",timerChannelHigh())
                        .put("alarmMuted",alarmMuted());
                    if(settings)data.put("report",report());
                    else data.put("hasMotor",hasMotor()).put("usingMedia",usingMedia(true)).put("quietMode",quietMode());
                }catch(JSONException|RuntimeException ignored){} // A vendor service can be unavailable.
                notifyWeb("window.receiveAlertInfo && receiveAlertInfo("+id+","+data+")");
            });
        }
        @JavascriptInterface public void requestToneLibrary(int id){
            readForEditor(()->{
                String result=ToneBank.library(ctx);
                notifyWeb("window.receiveToneLibrary && receiveToneLibrary("+id+","+JSONObject.quote(result)+")");
            });
        }
        @JavascriptInterface public void measureTones(){
            if(measuring)return;
            measuring=true;
            new Thread(()->{
                try{
                    ToneBank.measureDefaults(ctx);
                    notifyWeb("window.receiveToneLengths && receiveToneLengths("+ToneBank.alarmMs+","+ToneBank.noticeMs+")");
                }
                finally{measuring=false;}
            },"tone-lengths").start();
        }
        @JavascriptInterface public void chooseAudio(){
            runOnUiThread(()->{
                if(!resumed)return;
                silenceSample();
                openFile(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("audio/*").addCategory(Intent.CATEGORY_OPENABLE),26);
            });
        }
        @JavascriptInterface public boolean snooze(String events,int minutes){
            try{return Snooze.add(ctx,new JSONArray(events),minutes);}
            catch(Exception e){return false;}
        }
        @JavascriptInterface public void dismissAlert(String tag){TimerAlerts.dismiss(ctx,tag);}
        @JavascriptInterface public void authorize(String kind){
            runOnUiThread(()->{
                if(kind.equals("notify"))notifications();
                else if(kind.equals("overlay")){
                    systemScreen(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));
                }
                else if(kind.equals("volume"))systemScreen(new Intent(Settings.ACTION_SOUND_SETTINGS));
                else if(kind.equals("progressChannel"))systemScreen(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID,Live.channel(MainActivity.this)));
                else if(kind.equals("timerChannel"))systemScreen(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID,TimerAlerts.CHANNEL));
                else if(kind.equals("full")){
                    if(Build.VERSION.SDK_INT>=34)systemScreen(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,Uri.parse("package:"+getPackageName())));
                }
                else if(kind.equals("exact")&&Build.VERSION.SDK_INT>=31)systemScreen(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));
            });
        }
        @JavascriptInterface public void theme(String color,boolean dark){if(color.matches("#[a-fA-F0-9]{6}"))runOnUiThread(()->bars(color,dark));}
        @JavascriptInterface public void pin(String kind){
            runOnUiThread(()->{
                AppWidgetManager m=AppWidgetManager.getInstance(ctx);
                try{
                    if(m.isRequestPinAppWidgetSupported()&&m.requestPinAppWidget(Widgets.provider(ctx,"plan".equals(kind)),null,null))return;
                }catch(Exception ignored){}
                info(Lang.text(MainActivity.this,"请长按桌面空白处，在小组件中选择星回","Long-press the home screen and choose Orbit under Widgets."));
            });
        }

        @JavascriptInterface public long mono(){return SystemClock.elapsedRealtime();}
        @JavascriptInterface public int boot(){return Live.boot(ctx);}
        @JavascriptInterface public boolean night(){
            return (getResources().getConfiguration().uiMode&android.content.res.Configuration.UI_MODE_NIGHT_MASK)==android.content.res.Configuration.UI_MODE_NIGHT_YES;
        }
        @JavascriptInterface public String widgetIds(String kind){
            JSONArray a=new JSONArray();
            for(int id:Widgets.ids(ctx,"plan".equals(kind)))a.put(id);
            return a.toString();
        }
        @JavascriptInterface public void focusMode(boolean on){
            runOnUiThread(()->{
                if(on)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                if(Build.VERSION.SDK_INT>=30){
                    WindowInsetsController ic=getWindow().getInsetsController();
                    if(ic==null)return;
                    ic.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    if(on)ic.hide(WindowInsets.Type.systemBars());else ic.show(WindowInsets.Type.systemBars());
                }else{
                    View v=getWindow().getDecorView();
                    int f=View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION;
                    v.setSystemUiVisibility(on?v.getSystemUiVisibility()|f:v.getSystemUiVisibility()&~f);
                }
            });
        }
        @JavascriptInterface public void test(){Live.test(ctx);}
        @JavascriptInterface public String report(){return Live.report(ctx);}
        @JavascriptInterface public String autoInfo(){
            SharedPreferences p=Store.prefs(ctx);
            return p.contains("tree")?Lang.detail(ctx,p.getString("autoLog","已设置每日备份")):"";
        }
        @JavascriptInterface public void stopAuto(){Backup.off(ctx);}
        @JavascriptInterface public void choose(String key){
            if(!Backup.legal(key)||Backup.file(ctx,key).exists())return;
            runOnUiThread(()->{
                picking=key;
                openFile(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType(Backup.font(key)?"*/*":"image/*").addCategory(Intent.CATEGORY_OPENABLE),22);
            });
        }
        @JavascriptInterface public String photo(String key){return Backup.url(ctx,key);}
        @JavascriptInterface public void exportDoc(String kind,String body){
            if(!"look".equals(kind)&&!"backup".equals(kind)&&!"original".equals(kind))return;
            runOnUiThread(()->{
                fileKind=kind;fileData=body;
                openFile(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").addCategory(Intent.CATEGORY_OPENABLE)
                    .putExtra(Intent.EXTRA_TITLE,Lang.text(ctx,"星回","Orbit")+"-"+kind+"-"+java.time.LocalDate.now()+".json"),23);
            });
        }
        @JavascriptInterface public void importDoc(String kind){
            if(!"look".equals(kind)&&!"backup".equals(kind))return;
            runOnUiThread(()->{
                fileKind=kind;
                openFile(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),24);
            });
        }
        @JavascriptInterface public void autoDir(){
            runOnUiThread(()->openFile(new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION),25));
        }
        @JavascriptInterface public String pendingImport(){return pending.meta;}
        @JavascriptInterface public boolean acceptFiles(String map){return pending.apply(ctx,map);}
        @JavascriptInterface public void discard(){pending.clear();}
    }
    private void openFile(Intent intent,int code){
        try{startActivityForResult(intent.putExtra(Intent.EXTRA_LOCAL_ONLY,true),code);}
        catch(Exception e){info(Lang.text(MainActivity.this,"请先启用系统文件选择器","Enable the system file picker first."));}
    }
    private void notifyWeb(String function){
        runOnUiThread(()->{if(ready)web.evaluateJavascript(function,null);});
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(result!=RESULT_OK||data==null||data.getData()==null)return;
        Uri uri=data.getData();
        if(code==26){
            new Thread(()->{
                try{
                    String key=ToneBank.add(getApplicationContext(),uri);
                    notifyWeb("window.refreshTones && refreshTones("+JSONObject.quote(key)+")");
                }catch(Exception fail){
                    runOnUiThread(()->info(Lang.text(this,"导入失败，请选择不超过 16 MB 且手机可播放的音频","Choose a playable audio file up to 16 MB.")));
                }
            },"tone-import").start();
            return;
        }
        if(code==23||code==24||code==25){
            String kind=fileKind,body=fileData;fileData="";
            new Thread(()->{
                try{
                    if(code==23){
                        if("original".equals(kind)){
                            if(body.isEmpty())throw new IOException();
                            try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){out.write(body.getBytes("UTF-8"));}
                        }else Backup.write(this,uri,kind,body);
                        runOnUiThread(()->info(Lang.text(MainActivity.this,"已导出到所选位置","Exported to the selected folder.")));
                    }else if(code==24){
                        pending.parse(this,uri,kind);
                        notifyWeb("reviewImport()");
                    }else{
                        int flags=data.getFlags()&(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                        getContentResolver().takePersistableUriPermission(uri,flags);
                        Store.prefs(this).edit().putString("tree",uri.toString()).putString("autoLog","正在创建首次备份").commit();
                        Backup.schedule(this);Backup.automatic(this);notifyWeb("refreshStorage()");
                    }
                }catch(Exception | OutOfMemoryError ex){runOnUiThread(()->info(code==24?Lang.text(MainActivity.this,"读取失败，请检查备份类型和文件大小","Cannot read file. Check the type and size."):Lang.text(MainActivity.this,"写入失败，请检查目录权限和可用空间","Cannot write file. Check storage and folder access.")));}
            }).start();return;
        }
        if(code!=22||!Backup.legal(picking))return;
        String key=picking;picking="";
        if(Backup.font(key)){
            new Thread(()->{
                try{
                    byte[] b=Backup.read(getContentResolver().openInputStream(uri),16*1024*1024);
                    File temp=File.createTempFile("font-",null,getCacheDir());
                    try(FileOutputStream out=new FileOutputStream(temp)){out.write(b);}
                    Typeface.createFromFile(temp);
                    if(!temp.renameTo(Backup.file(this,key)))throw new IOException();
                    notifyWeb("photoReady('"+key+"')");
                }catch(Exception e){runOnUiThread(()->info(Lang.text(MainActivity.this,"请选择 16 MB 内有效的 TTF 或 OTF 字体","Choose a valid TTF or OTF font up to 16 MB.")));}
            }).start();return;
        }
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
                if(!temp.renameTo(Backup.file(this,key)))throw new IOException();
                runOnUiThread(()->{if(ready)web.evaluateJavascript("window.photoReady && photoReady('"+key+"')",null);});
            }catch(Exception | OutOfMemoryError e){runOnUiThread(()->info(Lang.text(MainActivity.this,"图片读取失败，请换一张本地照片","Choose another local photo.")));}
        }).start();
    }
}
