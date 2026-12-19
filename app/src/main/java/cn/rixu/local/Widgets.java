package cn.rixu.local;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.content.res.Configuration;
import android.graphics.*;
import android.net.Uri;
import android.os.Bundle;
import android.text.TextUtils;
import android.text.TextPaint;
import android.util.Log;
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
        for(boolean plan:new boolean[]{true,false})for(int id:ids(c,plan))render(c,id,plan);
    }
    static void turn(Context c,int id,boolean plan){
        SharedPreferences p=Store.prefs(c);
        p.edit().putInt("p"+id,p.getInt("p"+id,0)+1).apply();
        render(c,id,plan);
    }
    static PendingIntent action(Context c,String a,int id,String item,String day,boolean plan){
        Intent intent=new Intent(c,Wake.class).setAction("cn.rixu."+a)
            .setData(Uri.parse("rixu://widget/"+id+"/"+item+"/"+day))
            .putExtra("widget",id).putExtra("id",item).putExtra("day",day).putExtra("plan",plan);
        return PendingIntent.getBroadcast(c,0,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }

    static int color(JSONObject s,String k,String def){return Color.parseColor(s.optString(k,def));}
    static int alpha(int a,int percent){return (a&0xffffff)|((percent*255/100)<<24);}
    static void background(Context c,Canvas cv,JSONObject s,String key,int w,int h){
        String pic=s.optString("pic",s.optBoolean("photo")?key:"");
        if(Backup.legal(pic)&&!Backup.font(pic)){
            Bitmap image=BitmapFactory.decodeFile(Backup.file(c,pic).getPath());
            if(image!=null){
                // Downsample before filtered enlargement for a low-memory soft backdrop.
                int blur=s.optInt("blur");
                if(blur>0){
                    float fraction=Math.min(1f,Math.max(w,h)/(Math.max(image.getWidth(),image.getHeight())*blur*1.8f));
                    Bitmap small=Bitmap.createScaledBitmap(image,Math.max(2,(int)(image.getWidth()*fraction)),Math.max(2,(int)(image.getHeight()*fraction)),true);
                    if(small!=image)image.recycle();image=small;
                }
                float ratio=Math.max((float)w/image.getWidth(),(float)h/image.getHeight())*s.optInt("zoom",100)/100f;
                float iw=image.getWidth()*ratio,ih=image.getHeight()*ratio;
                float dx=(w-iw)*s.optInt("panX",50)/100,dy=(h-ih)*s.optInt("panY",50)/100;
                Paint picPaint=new Paint(Paint.FILTER_BITMAP_FLAG);
                float v=s.optInt("light",100)/100f;
                ColorMatrix mat=new ColorMatrix();mat.setScale(v,v,v,1);
                picPaint.setColorFilter(new ColorMatrixColorFilter(mat));
                cv.drawBitmap(image,null,new RectF(dx,dy,dx+iw,dy+ih),picPaint);image.recycle();
            }
        }
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        int opacity=s.optInt("opacity",92),a=alpha(color(s,"bg","#194c40"),opacity);
        if("gradient".equals(s.optString("fill")))p.setShader(new LinearGradient(0,0,w,h,a,alpha(color(s,"second","#428776"),opacity),Shader.TileMode.CLAMP));
        else p.setColor(a);
        cv.drawRect(0,0,w,h,p);
        int b=s.optInt("border");
        if(b>0){
            p.setStyle(Paint.Style.STROKE);p.setShader(null);p.setColor(color(s,"stroke","#ffffff"));p.setStrokeWidth(b);
            float r=Math.max(0,s.optInt("radius",20)-b/2f);
            cv.drawRoundRect(new RectF(b/2f,b/2f,w-b/2f,h-b/2f),r,r,p);
        }
    }
    static Typeface face(Context c,JSONObject s){
        String font=s.optString("font","sans"),key=s.optString("fontKey");
        int style=s.optBoolean("bold")?Typeface.BOLD:Typeface.NORMAL;
        if("custom".equals(font)&&Backup.legal(key)&&Backup.font(key))try{return Typeface.create(Typeface.createFromFile(Backup.file(c,key)),style);}catch(Exception ignored){}
        return Typeface.create(font,style);
    }
    static void line(Canvas cv,TextPaint p,String str,float x,float y,float max,int color,float size,String align){
        if(max<=1||str.isEmpty())return;
        p.setColor(color);p.setTextSize(size);p.setTextAlign("right".equals(align)?Paint.Align.RIGHT:"center".equals(align)?Paint.Align.CENTER:Paint.Align.LEFT);
        String t=TextUtils.ellipsize(str,p,max,TextUtils.TruncateAt.END).toString();
        cv.drawText(t,x+("center".equals(align)?max/2:"right".equals(align)?max:0),y-(p.ascent()+p.descent())/2,p);
    }
    static ArrayList<JSONObject> visible(JSONObject db,JSONObject s,boolean plan,LocalDate today)throws JSONException{
        ArrayList<JSONObject> items=new ArrayList<>();String filter=s.optString("filter","all");
        JSONArray list=db.optJSONArray(plan?"tasks":"dates"),order=s.optJSONArray("order");
        HashMap<String,Integer> ranks=new HashMap<>();
        if(order!=null)for(int i=0;i<order.length();i++)ranks.put(order.getString(i),i);
        if(list!=null)for(int i=0;i<list.length();i++){
            JSONObject x=list.getJSONObject(i);
            if(CalendarRules.contains(s.optJSONArray("omit"),x.optString("id")))continue;
            if(filter.startsWith("c")&&!filter.equals("c"+x.optInt("color")))continue;
            if(plan){
                if(!CalendarRules.occurs(x,today,false))continue;
                if(s.optBoolean("hideDone")&&CalendarRules.contains(x.optJSONArray("done"),today.toString()))continue;
                boolean timed=!x.optString("start").isEmpty();
                if(("timed".equals(filter)&&!timed)||("loose".equals(filter)&&timed))continue;
            }else if(("up".equals(filter)||"down".equals(filter))&&!filter.equals(x.optString("mode")))continue;
            items.add(x);
        }
        Collections.sort(items,(a,b)->{
            int r=Integer.compare(ranks.getOrDefault(a.optString("id"),Integer.MAX_VALUE),ranks.getOrDefault(b.optString("id"),Integer.MAX_VALUE));
            if(r!=0||!plan)return r;
            return (a.optString("start").isEmpty()?"99":a.optString("start")).compareTo(b.optString("start").isEmpty()?"99":b.optString("start"));
        });
        return items;
    }
    static void render(Context c,int id,boolean plan){
        try{
            AppWidgetManager manager=AppWidgetManager.getInstance(c);
            Bundle opt=manager.getAppWidgetOptions(id);
            boolean portrait=c.getResources().getConfiguration().orientation!=Configuration.ORIENTATION_LANDSCAPE;
            int h=opt.getInt(portrait?AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT:AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,158);
            int w=opt.getInt(portrait?AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH:AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH,268);
            if(android.os.Build.VERSION.SDK_INT>=31){
                ArrayList<android.util.SizeF> sizes=opt.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
                if(sizes!=null)for(android.util.SizeF dim:sizes)if(Math.abs(dim.getWidth()-w)+Math.abs(dim.getHeight()-h)<10){
                    w=Math.round(dim.getWidth());h=Math.round(dim.getHeight());break;
                }
            }
            h=Math.max(h,58);w=Math.max(w,58);
            JSONObject db=Store.data(c);String page=plan?"plan":"days";
            JSONObject pref=db.optJSONObject("prefs"),s=null;
            if(pref!=null){
                JSONObject inst=pref.optJSONObject("instances");
                if(inst!=null)s=inst.optJSONObject("w"+id);
                if(s==null||!page.equals(s.optString("kind",page)))s=pref.getJSONObject("widgets").getJSONObject(page);
            }
            if(s==null)s=new JSONObject();
            float scale=Math.min(c.getResources().getDisplayMetrics().density,730f/Math.max(w,h));
            Bitmap bmp=Bitmap.createBitmap(Math.max(1,(int)(w*scale)),Math.max(1,(int)(h*scale)),Bitmap.Config.ARGB_8888);
            Canvas cv=new Canvas(bmp);cv.scale(scale,scale);
            float radius=s.optInt("radius",20);
            Path shape=new Path();shape.addRoundRect(0,0,w,h,radius,radius,Path.Direction.CW);cv.clipPath(shape);
            background(c,cv,s,page,w,h);
            int fg=color(s,"fg","#ffffff"),accent=color(s,"accent","#d9f392"),size=s.optInt("size",15);
            TextPaint paint=new TextPaint(Paint.ANTI_ALIAS_FLAG|Paint.SUBPIXEL_TEXT_FLAG);
            paint.setTypeface(face(c,s));paint.setLetterSpacing(s.optInt("tracking")/100f);
            String align=s.optString("align","left"),layout=s.optString("layout","list");
            LocalDate today=LocalDate.now();String day=today.toString();
            ArrayList<JSONObject> items=visible(db,s,plan,today);
            int header=s.optBoolean("showTitle",true)&&w>=160&&h>=100?36:0;
            boolean grid="grid".equals(layout),horiz="horizontal".equals(layout);
            int cols=(horiz||grid)?Math.max(1,Math.min(grid?2:4,w/95)):1;
            boolean tiles=grid||horiz||w<190||!"left".equals(align);
            int rows=horiz?1:Math.max(1,(h-header)/Math.max(tiles?52:35,tiles?size*2+18:size+14));
            int capacity=rows*cols,pages=Math.max(1,(items.size()+capacity-1)/capacity);
            int pos=Store.prefs(c).getInt("p"+id,0)%pages;
            String title=plan?Lang.text(c,"今日待办","Tasks"):Lang.text(c,"我的计日","My dates"),date=today.getMonthValue()+" / "+today.getDayOfMonth();
            JSONObject titles=pref==null?null:pref.optJSONObject("widgetNames");
            String custom=titles==null?"":titles.optString("w"+id,"");
            if(!custom.isEmpty())title=custom;
            String pageText=pages>1?(pos+1)+"/"+pages+" ›":"↗";
            RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.widget);
            PendingIntent open=Store.open(c,page,day,""),turn=pages>1?action(c,"PAGE",id,"",day,plan):open;
            v.setViewVisibility(R.id.top,header==0?View.GONE:View.VISIBLE);
            v.setViewVisibility(R.id.next,header==0&&pages>1?View.VISIBLE:View.GONE);
            v.setOnClickPendingIntent(R.id.base,open);v.setOnClickPendingIntent(R.id.title,open);
            v.setOnClickPendingIntent(R.id.page,turn);v.setOnClickPendingIntent(R.id.next,turn);
            v.setContentDescription(R.id.title,title);v.setContentDescription(R.id.page,Lang.text(c,"下一页","Next page"));v.setContentDescription(R.id.next,Lang.text(c,"下一页","Next page"));
            if(header>0){
                paint.setFakeBoldText(true);
                line(cv,paint,title+(w>220&&(custom.length()<6||w>320)?"   "+date:""),13,20,w-75,fg,14,"left");
                paint.setFakeBoldText(false);
                line(cv,paint,pageText,w-64,20,51,accent,13,"right");
            }else if(pages>1)line(cv,paint,"›",w-23,h/2f,20,accent,19,"center");
            v.removeAllViews(R.id.rows);
            if(items.isEmpty())line(cv,paint,plan?Lang.text(c,"暂无待办","No tasks"):Lang.text(c,"添加计日","Add a date"),4,(h+header)/2f,w-8,fg,Math.min(size,w/5f),"center");
            float cw=(float)w/cols,rh=(float)(h-header)/rows;
            for(int r=0;r<rows;r++){
                RemoteViews row=new RemoteViews(c.getPackageName(),R.layout.row);
                for(int col=0;col<cols;col++){
                    RemoteViews cell=new RemoteViews(c.getPackageName(),R.layout.cell);
                    int idx=pos*capacity+r*cols+col;
                    if(idx<items.size()){
                        JSONObject x=items.get(idx);
                        boolean done=plan&&CalendarRules.contains(x.optJSONArray("done"),day);
                        String name=(plan?(done?"✓  ":"○  "):"")+x.optString("name"),value=plan?x.optString("start"):Lang.detail(c,CalendarRules.counterText(x,today));
                        float pad=Math.min(cw*.08f,13),left=col*cw+pad,y=header+rh*(r+.5f);
                        float usable=cw-2*pad-(col==cols-1&&header==0&&pages>1?16:0);
                        int tint=done?alpha(fg,60):fg;
                        if(tiles){
                            float fontSize=Math.min(size,rh/2.5f);
                            paint.setStrikeThruText(done);
                            line(cv,paint,name,left,y-(value.isEmpty()?0:fontSize*.65f),usable,tint,fontSize,align);
                            paint.setStrikeThruText(false);
                            float sub=Math.min(fontSize,Math.max(8,usable/Math.max(1,value.length())*1.1f));
                            line(cv,paint,value,left,y+fontSize*.65f,usable,accent,sub,align);
                        }else{
                            paint.setTextSize(size-1);
                            float right=value.isEmpty()?0:Math.min(usable*.61f,paint.measureText(value)+3);
                            paint.setStrikeThruText(done);
                            line(cv,paint,name,left,y,usable-right-7,tint,size,"left");
                            paint.setStrikeThruText(false);
                            line(cv,paint,value,left+usable-right,y,right,accent,size-1,"right");
                        }
                        cell.setOnClickPendingIntent(R.id.tap,plan?action(c,"CHECK",id,x.optString("id"),day,true):open);
                        cell.setContentDescription(R.id.tap,name+" "+value);
                    }else cell.setOnClickPendingIntent(R.id.tap,open);
                    row.addView(R.id.line,cell);
                }
                v.addView(R.id.rows,row);
            }
            v.setImageViewBitmap(R.id.backdrop,bmp);manager.updateAppWidget(id,v);
        }catch(Exception e){Log.e("rixu","Widget update",e);}
    }
}
