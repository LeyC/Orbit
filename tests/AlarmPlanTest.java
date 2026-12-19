package cn.rixu.local;

import org.json.*;

public final class AlarmPlanTest {
    private static int n;
    private static void check(boolean value){
        if(!value)throw new AssertionError("Alarm route "+(n+1));
        n++;
    }
    private static AlarmPlan fire(JSONObject timer,long elapsed)throws Exception{
        JSONObject db=new JSONObject().put("timers",new JSONArray().put(timer));
        JSONArray prior=new JSONArray(),events=new JSONArray();
        Session.schedule(db,prior,100000,2000,7,null,events);
        JSONArray next=new JSONArray();
        Session.schedule(db,next,100000+elapsed,2000+elapsed,7,prior,events);
        check(events.length()==1);
        Session.schedule(db,new JSONArray(),100000+elapsed,2000+elapsed,7,next,events);
        check(events.length()==1);
        return new AlarmPlan(events.getJSONObject(0),"");
    }
    public static void main(String[] args)throws Exception{
        for(String tone:new String[]{"bell","harp","pulse","dawn","bamboo","dew","orbit","beacon","echo","notice","system"}){
            for(int mask=0;mask<8;mask++){
                boolean ring=(mask&1)>0,buzz=(mask&2)>0,full=(mask&4)>0;
                JSONObject a=new JSONObject().put("ring",ring).put("vibrate",buzz).put("tone",tone).put("full",full);
                AlarmPlan p=fire(SessionTest.create("down").put("alert",a),10000);
                check(p.end&&!p.stale&&p.ring==ring&&p.buzz==buzz&&p.tone.equals(tone));
                check(AlarmPlan.valid(p.tag)&&p.full==full&&p.duration==8000);
                check(p.useWindow(false,true,true)==full&&!p.useWindow(true,true,true));
                check(!p.useWindow(false,false,true)&&!p.useWindow(false,true,false));
                check(p.useLockScreen(false,true)==full&&!p.useLockScreen(true,true)&&!p.useLockScreen(false,false));
            }
        }
        AlarmPlan old=fire(SessionTest.create("down"),10000);
        check(old.ring&&old.buzz&&"bell".equals(old.tone)&&!old.full);
        AlarmPlan stale=fire(SessionTest.create("down").put("alert",new JSONObject().put("full",true)),310000);
        check(stale.stale&&!stale.full&&!stale.ring&&!stale.buzz);
        AlarmPlan step=fire(SessionTest.create("loop").put("alert",new JSONObject().put("full",true)),10000);
        check(!step.end&&!step.full&&step.buzz&&step.ring&&step.duration<old.duration&&AlarmPlan.valid(step.tag));
        AlarmPlan lateStep=fire(SessionTest.create("loop").put("rounds",99),310000);
        check(!lateStep.end&&lateStep.stale&&!lateStep.buzz&&!lateStep.ring);
        check(!AlarmPlan.valid("end.1")&&!AlarmPlan.valid(null)&&!AlarmPlan.valid("step.one.2"));
        check("bell".equals(AlarmPlan.soundKey("unknown"))&&"bell".equals(AlarmPlan.soundKey(null)));
        for(int mask=0;mask<16;mask++)
            check(AlarmPlan.media((mask&1)!=0,(mask&2)!=0,(mask&4)!=0,(mask&8)!=0)==(mask==15));
        String custom="atone123456789";
        for(String bad:new String[]{"a../f.wav","/storage/file","a1","content://","abc_defghijkl"})
            check(!AlarmPlan.custom(bad)&&AlarmPlan.soundKey(bad).equals("bell"));
        check(AlarmPlan.custom(custom)&&custom.equals(AlarmPlan.soundKey(custom)));
        AlarmPlan first=fire(SessionTest.create("down").put("alert",new JSONObject().put("silentMedia",false)
            .put("ring",true).put("tone",custom).put("full",true).put("vibrate",false)),10000);
        check(!first.silentMedia&&first.tone.equals(custom));
        JSONObject a=AlarmPlan.later(new JSONObject(first.event),1000000,1);
        JSONObject b=AlarmPlan.later(a,5000000,60);
        check(a.getLong("at")==1060000&&b.getLong("at")==8600000);
        AlarmPlan repeat=new AlarmPlan(b,"");
        check(!repeat.silentMedia&&repeat.tone.equals(custom)&&!repeat.buzz&&repeat.full&&repeat.end&&repeat.ring);
        check(AlarmPlan.valid(repeat.tag)&&!repeat.tag.equals(first.tag)&&!a.getString("id").equals(b.getString("id")));
        for(int m:new int[]{-1,0,61,100000})try{AlarmPlan.later(a,0,m);throw new AssertionError("Invalid snooze accepted");}
            catch(IllegalArgumentException expected){check(true);}
        JSONObject current=new JSONObject().put("id","clock19").put("session",1900).put("name","19 s")
            .put("final",true).put("full",true);
        String key="end.clock19.1900";
        check(AlarmPlan.posted(key,current.toString(),"Time is up")!=null);
        check(AlarmPlan.posted("end.clock17.1700",current.toString(),"")==null);
        check(AlarmPlan.posted(key,"bad","")==null);
        check(AlarmPlan.posted(key,null,"")==null);
        check(AlarmPlan.posted(key,current.put("stale",true).toString(),"")==null);
        check(AlarmPlan.posted(key,current.put("stale",false).put("full",false).toString(),"")==null);
        System.out.println("Passed "+n+" alarm option, timing and presentation checks");
    }
}
