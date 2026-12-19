package cn.rixu.local;

import org.json.*;

/** Follow-ups have their own identities, independent of the finished timer and its history. */
final class FollowUps {
    final JSONArray rows;
    final long now;
    final long mono;
    private final int boot;
    boolean rebased;

    FollowUps(String saved,long now,long mono,int boot)throws JSONException{
        this.now=now;this.mono=mono;this.boot=boot;
        rows=new JSONArray(saved);
        for(int i=0;i<rows.length();i++){
            JSONObject x=rows.getJSONObject(i);
            if(paused(x))continue;
            // During one boot wall-clock changes should not lengthen the countdown.
            if(boot>=0&&boot==x.optInt("boot",-1)&&x.has("until")){
                long at=now+(x.getLong("until")-mono);
                if(Math.abs(at-x.getLong("at"))>250)rebased=true;
                x.put("at",at);
            }else{schedule(x,x.getLong("at")-now);rebased=boot>=0;} // old format or reboot
        }
    }
    private void schedule(JSONObject x,long ms)throws JSONException{
        x.remove("held");
        x.put("at",now+ms).put("until",mono+ms).put("boot",boot);
    }
    static boolean paused(JSONObject x){return x.optLong("held")>0;}
    static long token(JSONObject x){return x.optLong("token",x.optLong("session"));}
    long remaining(JSONObject x){return paused(x)?x.optLong("held"):x.optLong("at")-now;}
    long next()throws JSONException{
        long next=Long.MAX_VALUE;
        for(int i=0;i<rows.length();i++){
            JSONObject x=rows.getJSONObject(i);
            if(!paused(x))next=Math.min(next,x.getLong("at"));
        }
        return next;
    }
    boolean add(JSONArray events,int minutes)throws JSONException{
        if(events.length()==0||minutes<1||minutes>60)return false;
        for(int i=0;i<events.length();i++){
            JSONObject source=events.getJSONObject(i);
            String tag=new AlarmPlan(source,"").tag;
            // A full-screen click and a notification click can race on the same alert.
            boolean present=false;
            for(int j=0;j<rows.length();j++)if(tag.equals(rows.getJSONObject(j).optString("origin"))){present=true;break;}
            if(present)continue;
            if(rows.length()>=256)return false;
            JSONObject x=AlarmPlan.later(source,now,minutes).put("origin",tag);
            schedule(x,minutes*60000L);
            rows.put(x);
        }
        return true;
    }
    int index(String id,long token)throws JSONException{
        for(int i=0;i<rows.length();i++){
            JSONObject x=rows.getJSONObject(i);
            if(x.optString("id").equals(id)&&token(x)==token&&remaining(x)>0)return i;
        }
        return -1;
    }
    boolean change(String id,long stamp,String op,int seconds)throws JSONException{
        int index=index(id,stamp);
        if(index<0)return false;
        JSONObject x=rows.getJSONObject(index);
        if("STOP".equals(op)){rows.remove(index);return true;}
        if("PAUSE".equals(op)&&!paused(x))x.put("held",remaining(x));
        else if("RESUME".equals(op)&&paused(x))schedule(x,remaining(x));
        else if("EDIT".equals(op)&&seconds>0&&seconds<=3600){
            if(paused(x))x.put("held",seconds*1000L);
            else schedule(x,seconds*1000L);
        }else return false;
        x.put("token",stamp+1);
        return true;
    }
    JSONArray takeDue()throws JSONException{
        JSONArray due=new JSONArray();
        for(int i=0;i<rows.length();){
            JSONObject x=rows.getJSONObject(i);
            long late=-remaining(x);
            if(late<0){i++;continue;}
            rows.remove(i);
            if(late<86400000L)due.put(x.put("stale",late>=300000L));
        }
        return due;
    }
}
