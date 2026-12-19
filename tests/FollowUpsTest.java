package cn.rixu.local;

import org.json.*;

public class FollowUpsTest {
    static int checks;
    static void check(boolean b){if(!b)throw new AssertionError("Check "+(checks+1));checks++;}
    static JSONObject event(String id)throws Exception{
        return new JSONObject().put("id",id).put("name","Test").put("session",10000).put("final",true)
            .put("tone","orbit").put("ring",false).put("full",true).put("vibrate",true);
    }
    public static void main(String[] args)throws Exception{
        FollowUps q=new FollowUps("[]",100000,2000,1);
        JSONArray two=new JSONArray().put(event("a")).put(event("b"));
        check(!q.add(two,0)&&!q.add(two,61)&&!q.add(new JSONArray(),5));
        check(q.add(two,5)&&q.rows.length()==2);
        check(q.add(two,5)&&q.rows.length()==2);
        JSONObject first=q.rows.getJSONObject(0),second=q.rows.getJSONObject(1);
        String a=first.getString("id"),b=second.getString("id");
        long stamp=FollowUps.token(first);
        check(!a.equals(b)&&q.next()==400000&&q.remaining(first)==300000);
        q=new FollowUps(q.rows.toString(),104000,6000,1);
        check(q.change(a,stamp,"PAUSE",0));
        check(!q.change(a,stamp,"RESUME",0)&&!q.change(a,stamp,"STOP",0));
        check(q.next()==400000&&q.remaining(q.rows.getJSONObject(0))==296000);
        q=new FollowUps(q.rows.toString(),400000,302000,1);
        JSONArray due=q.takeDue();
        check(due.length()==1&&b.equals(due.getJSONObject(0).getString("id")));
        check(q.rows.length()==1&&q.remaining(q.rows.getJSONObject(0))==296000);
        check(q.next()==Long.MAX_VALUE&&q.takeDue().length()==0);
        check(!q.change(a,stamp+1,"EDIT",0)&&!q.change(a,stamp+1,"EDIT",3601));
        check(q.change(a,stamp+1,"EDIT",60)&&q.next()==Long.MAX_VALUE);
        q=new FollowUps(q.rows.toString(),850000,2000,2);
        check(q.change(a,stamp+2,"RESUME",0)&&q.next()==910000);
        check(q.change(a,stamp+3,"EDIT",30)&&q.next()==880000);
        q=new FollowUps(q.rows.toString(),900000,4000,2); // Wall time advanced, elapsed time advanced only 2 s
        check(q.next()==928000&&q.takeDue().length()==0);
        q=new FollowUps(q.rows.toString(),928000,32000,2);
        check(!q.change(a,stamp+4,"PAUSE",0)&&!q.change(a,stamp+4,"STOP",0));
        due=q.takeDue();check(due.length()==1&&q.takeDue().length()==0);
        AlarmPlan fired=new AlarmPlan(due.getJSONObject(0),"");
        check(!fired.ring&&fired.full&&fired.buzz&&fired.tone.equals("orbit")&&!fired.stale);
        check(q.add(due,1)&&q.next()==988000);
        JSONObject third=q.rows.getJSONObject(0);
        check(!a.equals(third.getString("id"))&&q.change(third.getString("id"),FollowUps.token(third),"STOP",0));
        check(q.rows.length()==0&&q.next()==Long.MAX_VALUE);
        // Version 3.3.2 persisted only an absolute alarm timestamp.
        JSONArray old=new JSONArray().put(AlarmPlan.later(event("old"),500000,5));
        q=new FollowUps(old.toString(),650000,2000,3);
        check(q.remaining(q.rows.getJSONObject(0))==150000&&q.next()==800000);
        q=new FollowUps(old.toString(),1150000,3000,4);
        check(q.takeDue().getJSONObject(0).getBoolean("stale"));
        q=new FollowUps(old.toString(),90000000,3000,4);
        check(q.takeDue().length()==0&&q.rows.length()==0);
        System.out.println("Passed "+checks+" follow-up queue, persistence, isolation and timing checks");
    }
}
