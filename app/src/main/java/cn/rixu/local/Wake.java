package cn.rixu.local;

import android.content.*;

public class Wake extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent){
        String a=intent.getAction();
        if("cn.rixu.CHECK".equals(a))Store.toggle(c,intent.getStringExtra("id"),intent.getStringExtra("day"));
        else if("cn.rixu.PAGE".equals(a))Widgets.turn(c,intent.getIntExtra("widget",-1),intent.getBooleanExtra("plan",true));
        else Store.refresh(c,!Intent.ACTION_TIMEZONE_CHANGED.equals(a));
    }
}
