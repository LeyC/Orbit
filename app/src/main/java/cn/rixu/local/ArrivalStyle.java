package cn.rixu.local;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.*;
import org.json.JSONObject;

/** A cached, small display preference avoids parsing personal calendar data at alarm time. */
final class ArrivalStyle {
    private final JSONObject style;
    final int bg,second,fg,accent,onAccent,delay,step,radius;
    final float size;
    final String layout,mark,effect,digits,message,dismiss;
    final boolean poster,card,brand;
    final Typeface font;
    ArrivalStyle(Context c){
        JSONObject raw;
        try{raw=new JSONObject(Store.prefs(c).getString("alarmLook","{}"));}
        catch(Exception e){raw=new JSONObject();}
        style=raw;
        bg=color("bg",0xff0e2143);second=color("second",0xff234f87);
        fg=color("fg",0xfff4f9ff);accent=color("accent",0xffa8f0e7);
        onAccent=Color.luminance(accent)>.20?0xff101820:Color.WHITE;
        delay=number("delay",5,1,60);step=number("step",1,1,10);
        radius=number("radius",28,4,28);size=number("size",100,80,130)/100f;
        layout=raw.optString("layout","halo");
        poster="poster".equals(layout);card="panel".equals(layout);brand=raw.optBoolean("brand",true);
        mark=raw.optString("mark","bell");effect=raw.optString("effect","wave");
        digits=raw.optString("digits","zero");message=raw.optString("message");dismiss=raw.optString("dismiss");
        font=loadFont(c);
    }
    int symbol(){
        switch(mark){
            case "star":return R.drawable.alarm_star;
            case "moon":return R.drawable.alarm_moon;
            case "sun":return R.drawable.alarm_sun;
            case "planet":return R.drawable.alarm_planet;
            case "hourglass":return R.drawable.alarm_hourglass;
            case "leaf":return R.drawable.alarm_leaf;
            default:return R.drawable.alarm_bell;
        }
    }
    private int color(String k,int d){
        String v=style.optString(k);
        return v.matches("#[0-9a-fA-F]{6}")?Color.parseColor(v):d;
    }
    private int number(String k,int d,int lo,int hi){return Math.max(lo,Math.min(hi,style.optInt(k,d)));}
    private Typeface loadFont(Context c){
        String key=style.optString("fontKey");
        switch(style.optString("font")){
            case "mono":return Typeface.MONOSPACE;
            case "serif":return Typeface.SERIF;
            case "local":
                if(Backup.legal(key)&&Backup.font(key))try{return Typeface.createFromFile(Backup.file(c,key));}
                catch(RuntimeException|OutOfMemoryError ignored){}
        }
        return Typeface.DEFAULT;
    }
    Drawable background(Context c){
        String key=style.optString("pic");
        if(Backup.legal(key)&&!Backup.font(key))try{
            String path=Backup.file(c,key).getAbsolutePath();
            BitmapFactory.Options opt=new BitmapFactory.Options();opt.inJustDecodeBounds=true;
            BitmapFactory.decodeFile(path,opt);
            opt.inJustDecodeBounds=false;opt.inSampleSize=1;
            while(Math.max(opt.outWidth,opt.outHeight)/opt.inSampleSize>1500)opt.inSampleSize*=2;
            Bitmap image=BitmapFactory.decodeFile(path,opt);
            if(image!=null){
                int tint=(bg&0xffffff)|(Math.round(number("shade",58,0,95)*2.55f)<<24);
                return new Drawable(){
                    final Paint paint=new Paint(Paint.FILTER_BITMAP_FLAG);
                    @Override public void draw(Canvas canvas){
                        Rect r=getBounds();
                        float scale=Math.max(r.width()/(float)image.getWidth(),r.height()/(float)image.getHeight());
                        float w=scale*image.getWidth()/2,h=scale*image.getHeight()/2;
                        canvas.drawBitmap(image,null,new RectF(r.exactCenterX()-w,r.exactCenterY()-h,r.exactCenterX()+w,r.exactCenterY()+h),paint);
                        canvas.drawColor(tint);
                    }
                    public void setAlpha(int a){paint.setAlpha(a);}
                    public void setColorFilter(ColorFilter f){paint.setColorFilter(f);}
                    public int getOpacity(){return PixelFormat.OPAQUE;}
                };
            }
        }catch(RuntimeException|OutOfMemoryError ignored){}
        return new GradientDrawable(GradientDrawable.Orientation.TL_BR,new int[]{second,bg});
    }
}
