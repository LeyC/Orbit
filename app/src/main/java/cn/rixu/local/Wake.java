package cn.rixu.local;

import android.content.*;
import android.app.AlarmManager;

public class Wake extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent){
        String a=intent.getAction();
        if("cn.rixu.CONTROL".equals(a)){Store.control(c,intent.getStringExtra("id"),intent.getStringExtra("op"),intent.getLongExtra("started",-1));return;}
        if("cn.rixu.LATER_CONTROL".equals(a)){
            Snooze.control(c,intent.getStringExtra("id"),intent.getLongExtra("started",-1),intent.getStringExtra("op"),0);return;
        }
        if("cn.rixu.ACK".equals(a)){TimerAlerts.dismiss(c,intent.getStringExtra("tag"));return;}
        if("cn.rixu.SNOOZE".equals(a)){Snooze.shortcut(c,intent);return;}
        if("cn.rixu.SILENCE".equals(a)){AlertService.silenceAll();return;}
        if("cn.rixu.TIMER_TEST".equals(a)){Live.sendTimerTest(c,intent);return;}
        if("cn.rixu.LATER".equals(a)){Snooze.refresh(c);return;}
        if("cn.rixu.PROBE".equals(a)){Live.probe(c);return;}
        if("cn.rixu.BACKUP".equals(a)){
            PendingResult result=goAsync();
            new Thread(()->{try{Backup.automatic(c);}finally{result.finish();}}).start();return;
        }
        if(Intent.ACTION_BOOT_COMPLETED.equals(a)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(a))Backup.schedule(c);
        if(Intent.ACTION_BOOT_COMPLETED.equals(a)||Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
            ||Intent.ACTION_TIME_CHANGED.equals(a)||Intent.ACTION_LOCALE_CHANGED.equals(a)||AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED.equals(a))Snooze.refresh(c);
        if("cn.rixu.CHECK".equals(a))Store.toggle(c,intent.getStringExtra("id"),intent.getStringExtra("day"));
        else if("cn.rixu.PAGE".equals(a))Widgets.turn(c,intent.getIntExtra("widget",-1),intent.getBooleanExtra("plan",true));
        else Store.refresh(c,!Intent.ACTION_TIMEZONE_CHANGED.equals(a));
    }
}
