package cn.rixu.local;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.net.Uri;
import android.os.Bundle;
import android.text.*;
import android.text.style.*;
import android.util.*;
import android.view.View;
import android.widget.RemoteViews;
import java.io.File;
import java.time.LocalDate;
import java.util.*;
import org.json.*;

abstract class Widgets extends AppWidgetProvider {
    final boolean plan;
    Widgets(boolean plan){this.plan=plan;}
    static ComponentName provider(Context c,boolean plan){return new ComponentName(c,plan?PlanWidget.class:DayWidget.class);}
    static int[] ids(Context c,boolean plan){return AppWidgetManager.getInstance(c).getAppWidgetIds(provider(c,plan));}
    static boolean hasAny(Context c){return ids(c,true).length+ids(c,false).length>0;}
    @Override public void onEnabled(Context c){Store.refresh(c,true);}
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){for(int id:ids)render(c,id,plan);}
    @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options){render(c,id,plan);}
    @Override public void onDeleted(Context c,int[] ids){for(int id:ids)Store.prefs(c).edit().remove("p"+id).apply();}
    static void refreshAll(Context c){
        for(boolean kind:new boolean[]{true,false})for(int id:ids(c,kind))render(c,id,kind);
    }
    static void turn(Context c,int id,boolean plan){
        SharedPreferences p=Store.prefs(c);
        p.edit().putInt("p"+id,p.getInt("p"+id,0)+1).apply();
        render(c,id,plan);
    }
    static File picture(Context c,String key){return new File(c.getFilesDir(),key+"-bg.jpg");}
    static Bitmap background(Context c,JSONObject style,String key,int width,int height){
        float scale=Math.min(1.75f,520f/Math.max(width,height));
        int w=Math.max(1,(int)(width*scale)),h=Math.max(1,(int)(height*scale));
        Bitmap bitmap=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(bitmap);
        float r=style.optInt("radius",20)*scale;
        Path path=new Path();path.addRoundRect(0,0,w,h,r,r,Path.Direction.CW);canvas.clipPath(path);
        File file=picture(c,key);
        if(style.optBoolean("photo")&&file.isFile()){
            Bitmap image=BitmapFactory.decodeFile(file.getPath());
            if(image!=null){
                float ratio=Math.max((float)w/image.getWidth(),(float)h/image.getHeight());
                float dx=(w-image.getWidth()*ratio)/2,dy=(h-image.getHeight()*ratio)/2;
                canvas.drawBitmap(image,null,new RectF(dx,dy,w-dx,h-dy),new Paint(Paint.FILTER_BITMAP_FLAG));
                image.recycle();
            }
        }
        int bg=Color.parseColor(style.optString("bg","#194c40"));
        canvas.drawColor((bg&0xffffff)|((style.optInt("opacity",88)*255/100)<<24));
        return bitmap;
    }
    static CharSequence label(String text,JSONObject style,boolean done) {
        SpannableString s=new SpannableString(text);
        String f=style.optString("font","sans");
        if(!f.equals("sans"))s.setSpan(new TypefaceSpan(f),0,s.length(),Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        if(style.optBoolean("bold"))s.setSpan(new StyleSpan(Typeface.BOLD),0,s.length(),Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        if(done)s.setSpan(new StrikethroughSpan(),0,s.length(),Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return s;
    }
    static PendingIntent action(Context c,String a,int id,String item,String day,boolean plan){
        Intent intent=new Intent(c,Wake.class).setAction("cn.rixu."+a)
            .setData(Uri.parse("rixu://widget/"+id+"/"+item+"/"+day))
            .putExtra("widget",id).putExtra("id",item).putExtra("day",day).putExtra("plan",plan);
        return PendingIntent.getBroadcast(c,0,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void render(Context c,int id,boolean plan){
        try{
            AppWidgetManager manager=AppWidgetManager.getInstance(c);
            Bundle opt=manager.getAppWidgetOptions(id);
            boolean portrait=c.getResources().getConfiguration().orientation!=Configuration.ORIENTATION_LANDSCAPE;
            int height=opt.getInt(portrait?AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT:AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,155);
            int width=opt.getInt(portrait?AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH:AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH,255);
            height=Math.max(height,86);width=Math.max(width,140);
            JSONObject db=Store.data(c);String page=plan?"plan":"days";
            JSONObject s=db.has("prefs")?db.getJSONObject("prefs").getJSONObject("widgets").getJSONObject(page):new JSONObject();
            int fg=Color.parseColor(s.optString("fg","#ffffff")),accent=Color.parseColor(s.optString("accent","#d9f392"));
            int size=s.optInt("size",15);
            LocalDate today=LocalDate.now();String day=today.toString();
            ArrayList<JSONObject> items=new ArrayList<>();
            JSONArray list=db.optJSONArray(plan?"tasks":"dates");int doneCount=0;
            if(list!=null)for(int i=0;i<list.length();i++){
                JSONObject x=list.getJSONObject(i);
                if(plan){
                    if(!CalendarRules.occurs(x,today,false))continue;
                    if(CalendarRules.contains(x.optJSONArray("done"),day)){
                        doneCount++;if(s.optBoolean("hideDone"))continue;
                    }
                }
                items.add(x);
            }
            if(plan)Collections.sort(items,(a,b)->(a.optString("start").isEmpty()?"99":a.optString("start")).compareTo(b.optString("start").isEmpty()?"99":b.optString("start")));
            int count=Math.max(1,(height-48)/Math.max(34,(int)(size*c.getResources().getConfiguration().fontScale*1.65f+3)));
            int pages=Math.max(1,(items.size()+count-1)/count),pos=Store.prefs(c).getInt("p"+id,0)%pages;
            RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.widget);
            v.setImageViewBitmap(R.id.backdrop,background(c,s,page,width,height));
            v.setTextColor(R.id.title,fg);v.setTextColor(R.id.page,accent);
            String caption=plan?"今日待办":"我的计日";
            if(width>=230)caption+="   "+today.getMonthValue()+" / "+today.getDayOfMonth();
            v.setTextViewText(R.id.title,caption);
            v.setTextViewText(R.id.page,pages>1?(pos+1)+"/"+pages+"  ›":"↗");
            PendingIntent open=Store.open(c,page,day,"");
            v.setOnClickPendingIntent(R.id.base,open);v.setOnClickPendingIntent(R.id.title,open);
            v.setOnClickPendingIntent(R.id.page,pages>1?action(c,"PAGE",id,"",day,plan):open);
            v.removeAllViews(R.id.rows);
            int start=pos*count;
            for(int i=start;i<Math.min(start+count,Math.max(items.size(),1));i++){
                JSONObject x=items.isEmpty()?null:items.get(i);
                boolean done=plan&&x!=null&&CalendarRules.contains(x.optJSONArray("done"),day);
                String name=x==null?(plan?(doneCount>0?"全部完成":"今天还没有待办"):"添加一个重要日子"):x.optString("name");
                String value=x==null?"":plan?x.optString("start"):CalendarRules.counterText(x,today);
                RemoteViews row=new RemoteViews(c.getPackageName(),R.layout.row);
                row.setTextViewText(R.id.left,label((plan&&x!=null?(done?"✓  ":"○  "):"")+name,s,done));
                row.setTextViewText(R.id.right,value.isEmpty()?"":label(value,s,false));
                row.setTextColor(R.id.left,done?(fg&0xffffff)|0x99000000:fg);row.setTextColor(R.id.right,accent);
                row.setTextViewTextSize(R.id.left,TypedValue.COMPLEX_UNIT_SP,size);
                row.setTextViewTextSize(R.id.right,TypedValue.COMPLEX_UNIT_SP,Math.max(11,size-(width<215?4:1)));
                row.setOnClickPendingIntent(R.id.line,plan&&x!=null?action(c,"CHECK",id,x.optString("id"),day,true):open);
                v.addView(R.id.rows,row);
            }
            manager.updateAppWidget(id,v);
        }catch(Exception e){Log.e("rixu","Widget update",e);}
    }
}
