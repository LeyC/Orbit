package cn.rixu.local;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.view.View;
import android.view.animation.LinearInterpolator;

/** Small, self-contained animated emblem shared by the lock screen and overlay. */
final class AlarmBadge extends View {
    private final ArrivalStyle look;
    private final float radius,unit;
    private final Drawable glyph;
    private final Paint ink=new Paint(Paint.ANTI_ALIAS_FLAG);
    private final ValueAnimator animation;
    private float phase;

    AlarmBadge(Context c,ArrivalStyle style,int diameter){
        super(c);
        look=style;
        unit=getResources().getDisplayMetrics().density;
        radius=diameter*unit*.5f;
        glyph=c.getDrawable(style.symbol()).mutate();
        glyph.setTint(look.onAccent);
        int half=Math.round(radius*.52f);
        glyph.setBounds(-half,-half,half,half);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        if("still".equals(look.effect)||!ValueAnimator.areAnimatorsEnabled()||!Store.prefs(c).getBoolean("alarmMotion",true)){
            animation=null;return;
        }
        animation=ValueAnimator.ofFloat(0f,1f);
        int duration;
        switch(look.effect){
            case "wave":duration=2400;break;
            case "breath":duration=2600;break;
            case "swing":duration=2200;break;
            case "bounce":duration=2000;break;
            default:duration=2800;
        }
        animation.setDuration(duration);
        animation.setRepeatCount(ValueAnimator.INFINITE);
        animation.setInterpolator(new LinearInterpolator());
        animation.addUpdateListener(v->{phase=(float)v.getAnimatedValue();invalidate();});
    }
    @Override protected void onAttachedToWindow(){super.onAttachedToWindow();if(animation!=null)animation.start();}
    @Override protected void onDetachedFromWindow(){if(animation!=null)animation.cancel();super.onDetachedFromWindow();}
    private static float ease(float t){
        return (float)(.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t))));
    }
    private void orbit(Canvas canvas){
        ink.setColor(look.accent);ink.setStyle(Paint.Style.STROKE);ink.setStrokeWidth(unit);
        ink.setAlpha(94);canvas.drawCircle(0,0,radius*1.34f,ink);
        ink.setAlpha(255);ink.setStyle(Paint.Style.FILL);
        canvas.save();canvas.rotate(phase*360);
        canvas.drawCircle(0,-radius*1.34f,radius*.10f,ink);
        canvas.drawCircle(0,radius*1.34f,radius*.065f,ink);
        canvas.restore();
    }
    private void animateBadge(Canvas canvas){
        float cycle=(float)(phase*Math.PI*2);
        switch(look.effect){
            case "breath":
                float scale=1+.13f*ease(phase<.5f?phase*2:2-phase*2);
                canvas.scale(scale,scale);break;
            case "orbit":orbit(canvas);break;
            case "float":canvas.translate(0,(float)(-.17*radius*(1-Math.cos(cycle))));break;
            case "swing":canvas.rotate((float)(17*Math.sin(cycle)),0,-1.48f*radius);break;
            case "bounce":
                float jump=phase<.30f?ease(1-Math.abs(phase-.18f)/.12f):0;
                float small=phase>=.30f?ease(1-Math.abs(phase-.37f)/.07f):0;
                canvas.translate(0,-radius*(.56f*jump+.18f*small));break;
            case "flip":
                canvas.scale((float)Math.cos(2*Math.PI*ease((phase-.18f)/.60f)),1f);break;
            case "wave":
                ink.setStyle(Paint.Style.STROKE);ink.setColor(look.accent);ink.setStrokeWidth(unit*1.5f);
                for(int i=0;i<2;i++){
                    float t=(phase+i*.5f)%1f;
                    ink.setAlpha(Math.round(215*(1-t)));
                    canvas.drawCircle(0,0,radius*(1+.82f*t),ink);
                }
                if(phase<.30f)canvas.rotate((float)(-13*Math.sin(phase*Math.PI*4/.30f)),0,-radius*.3f);
                break;
        }
    }
    @Override protected void onDraw(Canvas canvas){
        super.onDraw(canvas);
        canvas.save();canvas.translate(getWidth()*.5f,getHeight()*.5f);
        // Keep expanding rings inside the emblem even in the compact header.
        if(animation!=null&&"wave".equals(look.effect)){
            float fit=Math.min(1,Math.min(getWidth(),getHeight())/(3.68f*radius));
            canvas.scale(fit,fit);
        }
        if(animation!=null)animateBadge(canvas);
        ink.setStyle(Paint.Style.FILL);ink.setColor(look.accent);
        canvas.drawCircle(0,0,radius,ink);
        glyph.draw(canvas);canvas.restore();
    }
}
