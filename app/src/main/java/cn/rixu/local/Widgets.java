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

    // Draw on the same bitmap as the data. RemoteViews hit targets still
    // correspond to a cell, regardless of the artwork or density.
    static void decorate(Canvas cv,String skin,int w,int h,int header,int accent,int fg){
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        switch(skin){
            case "timeline":
                p.setStyle(Paint.Style.STROKE);p.setColor(alpha(accent,12));p.setStrokeWidth(1.4f);
                for(int i=0;i<2;i++)cv.drawCircle(w*.77f,-h*.24f,64+12*i,p);
                break;
            case "orbit":
                p.setColor(0x8cfdebbe);
                for(int j=0;j<Math.max(4,w*h/3000);j++)cv.drawCircle((17+j*103)%w,(j*37+9)%h,j%4==0?1.5f:.8f,p);
                p.setStyle(Paint.Style.STROKE);p.setColor(alpha(accent,26));cv.save();
                cv.rotate(-25,w*.84f,h*.25f);
                cv.drawOval(new RectF(w*.49f,-h*.36f,w*1.19f,h*.88f),p);cv.restore();break;
            case "paper":
                p.setColor(0x09845425);for(int x=0;x<w;x+=8)cv.drawLine(x,0,x,h,p);break;
            case "hill":
                p.setColor(0xc9ffb96d);cv.drawCircle(w*.86f,h*.38f,Math.min(16,w*.10f),p);
                p.setColor(0x6572b29e);cv.save();cv.rotate(7,w*.25f,h*1.11f);
                cv.drawOval(new RectF(-w*.25f,h*.75f,w*.75f,h*1.46f),p);cv.restore();
                p.setColor(0x66326f66);cv.save();cv.rotate(-11,w*.81f,h*1.09f);
                cv.drawOval(new RectF(w*.29f,h*.77f,w*1.35f,h*1.42f),p);cv.restore();break;
            case "ticket":
                if(header>0){
                    p.setColor(alpha(fg,45));
                    for(int i=14;i<w*.37f;i+=11){
                        cv.drawRect(i,h-18,i+1,h-9,p);
                        cv.drawRect(i+3,h-18,i+6,h-9,p);
                        cv.drawRect(i+8,h-18,i+10,h-9,p);
                    }
                }
                break;
            case "matrix":
                p.setColor(alpha(accent,10));cv.drawRect(0,0,w,header,p);break;
        }
    }
    static float fit(TextPaint p,String t,float max,float preferred){
        p.setTextSize(preferred);
        return Math.min(preferred,Math.max(8f,preferred*max/Math.max(1,p.measureText(t))));
    }
    static void item(Canvas cv,TextPaint p,String skin,String align,float w,float h,boolean tiles,boolean single,
            int n,String name,String value,boolean done,int fg,int accent,int size,boolean plan){
        final float y=h*.5f;
        int tint=done?alpha(fg,60):fg;
        boolean air=skin.equals("air"),orbit=skin.equals("orbit"),paper=skin.equals("paper"),
            ticket=skin.equals("ticket"),plum=skin.equals("capsule"),track=skin.equals("timeline"),matrix=skin.equals("matrix");
        Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);pen.setColor(alpha(accent,30));
        float left=Math.min(w*.08f,13f),right=w-left;
        if(air){
            p.setShadowLayer(3,0,1,0xb5102139);
            if(tiles)cv.drawLine(w-1,8,w-1,h-8,pen);
        }else if(orbit||plum){
            float inset=plum?7:4;
            RectF r=new RectF(inset,2,w-inset,h-2);
            pen.setColor(plum?0xbcffffff:0x10ffffff);cv.drawRoundRect(r,14,14,pen);
            if(orbit){pen.setStyle(Paint.Style.STROKE);pen.setColor(0x26ffffff);cv.drawRoundRect(r,14,14,pen);}
            left+=4;right-=4;
        }else if(paper||matrix){
            if(matrix)pen.setPathEffect(new DashPathEffect(new float[]{3,3},0));
            cv.drawLine(0,h-1,w,h-1,pen);
            if(!tiles&&paper){
                cv.drawLine(23,0,23,h,pen);pen.setColor(0x80b5a791);cv.drawCircle(12,y,4,pen);left=33;
            }else if(!tiles){
                line(cv,p,String.format(Locale.ROOT,"%02d",n+1),left,y,23,alpha(accent,70),11,"left");left+=25;
            }
        }else if(track&&!tiles){
            cv.drawLine(16,0,16,h,pen);pen.setColor(alpha(accent,done?40:100));cv.drawCircle(16,y,3.5f,pen);left=31;
        }
        float usable=right-left;
        if(single&&w>95){
            String number=value,before="",after="";
            if(!plan){
                java.util.regex.Matcher digits=java.util.regex.Pattern.compile("[0-9]+").matcher(value);
                if(digits.find()){
                    number=digits.group();
                    before=value.substring(0,digits.start()).trim();
                    after=value.substring(digits.end()).trim();
                }
            }
            boolean stub=ticket&&w>=200,hill=skin.equals("hill");
            float fs=Math.min(size,h*.32f);
            float fsBig=Math.min(h*.46f,fs*(stub?1.8f:2.2f)),base=y-(hill?h*.065f:0);
            float valueY=base+(hill?-1:1)*fs*.74f;
            float nameY=base+(hill?1:-1)*fsBig*.63f;
            if(stub){
                float split=w*.57f;
                pen.setColor(alpha(accent,37));pen.setStrokeWidth(2);
                for(int i=3;i<h-3;i+=9)cv.drawLine(split,i,split,i+4,pen);
                p.setStrikeThruText(done);line(cv,p,name,left,y,split-left-9,tint,fs,align);p.setStrikeThruText(false);
                left=split+5;right=w-5;usable=right-left;valueY=y;align="center";
            }else{
                p.setStrikeThruText(done);line(cv,p,name,left,nameY,usable,tint,fs,align);p.setStrikeThruText(false);
            }
            p.setTextSize(fsBig);float numWidth=p.measureText(number);
            float unitSz=Math.min(14,fs*.85f);
            p.setTextSize(unitSz);float pre=before.isEmpty()?0:4+p.measureText(before),post=after.isEmpty()?0:4+p.measureText(after);
            float factor=Math.min(1f,usable/Math.max(1f,pre+numWidth+post));
            float block=(pre+numWidth+post)*factor;
            float start="right".equals(align)?right-block:"center".equals(align)?left+(usable-block)/2:left;
            float subY=valueY+fsBig*factor*.13f;
            line(cv,p,before,start,subY,pre*factor,accent,unitSz*factor,"left");
            line(cv,p,number,start+pre*factor,valueY,numWidth*factor+1,accent,fsBig*factor,"left");
            line(cv,p,after,start+(pre+numWidth)*factor,subY,post*factor,accent,unitSz*factor,"right");
        }else if(tiles){
            float fs=Math.min(size,Math.min(h/2.55f,w<95?13:26));
            p.setStrikeThruText(done);
            line(cv,p,name,left,y-(value.isEmpty()?0:fs*.66f),usable,tint,fs,align);
            p.setStrikeThruText(false);
            line(cv,p,value,left,y+fs*.66f,usable,accent,fit(p,value,usable,fs),align);
        }else{
            p.setTextSize(size-1);
            float space=value.isEmpty()?0:Math.min(usable*.56f,p.measureText(value)+(track?15:4));
            if(track&&space>0){
                pen.setColor(alpha(accent,11));
                cv.drawRoundRect(new RectF(right-space,y-size*.75f,right,y+size*.75f),7,7,pen);
            }
            float extra=plum&&space>0?15:6;
            if(plum&&space>0){
                pen.setColor(alpha(accent,28));pen.setStrokeWidth(2);cv.drawLine(left+space+5,y-8,left+space+5,y+8,pen);
            }
            p.setStrikeThruText(done);
            line(cv,p,name,plum&&space>0?left+space+extra:left,y,usable-space-extra,tint,size,"left");
            p.setStrikeThruText(false);
            line(cv,p,value,plum?left:right-space,y,space,accent,fit(p,value,space-2,size-1),track?"center":plum?"left":"right");
        }
        p.clearShadowLayer();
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
            String skin=s.optString("skin","plain");
            boolean grid="grid".equals(layout),horiz="horizontal".equals(layout),single="single".equals(layout);
            decorate(cv,skin,w,h,header,accent,fg);
            int cols=(horiz||grid)?Math.max(1,Math.min(grid?2:4,w/95)):1;
            boolean tiles=single||grid||horiz||w<190||!"left".equals(align);
            int pitch=tiles?Math.max(52,size*2+18):"matrix".equals(skin)?Math.max(26,size+10):Math.max(35,size+14);
            int rows=(horiz||single)?1:Math.max(1,(h-header)/pitch);
            int capacity=rows*cols,pages=Math.max(1,(items.size()+capacity-1)/capacity);
            int pos=Store.prefs(c).getInt("p"+id,0)%pages;
            String title=plan?Lang.text(c,"今日待办","Tasks"):Lang.text(c,"我的计日","My dates"),date=Translations.date(Lang.code(c),today.getMonthValue(),today.getDayOfMonth());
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
                line(cv,paint,("ticket".equals(skin)?"▥  ":"")+title+(w>220&&(custom.length()<6||w>320)?"   "+date:""),13,20,w-75,fg,14,"left");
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
                        float width=cw-(col==cols-1&&header==0&&pages>1?Math.min(20,cw*.26f):0);
                        if(single&&plan&&value.isEmpty())value=Lang.text(c,"待办","Task");
                        cv.save();cv.translate(col*cw,header+rh*r);cv.clipRect(0,0,width,rh);
                        item(cv,paint,skin,align,width,rh,tiles,single,idx,name,value,done,fg,accent,size,plan);
                        cv.restore();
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
