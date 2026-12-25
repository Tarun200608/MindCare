package com.mindsetner.app;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.location.*;
import android.net.*;
import android.os.*;
import android.telephony.SmsManager;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;
import java.util.*;

public class WanderingSmsService extends Service implements LocationListener {
    static final String CHANNEL="offline_wandering";
    static volatile boolean running;
    private LocationManager gps;
    private ExitGate gate;
    private String config;
    private SharedPreferences prefs;
    static SharedPreferences state(Context c) { return c.getSharedPreferences("wanderingSMS",MODE_PRIVATE); }
    static SharedPreferences history(Context c,String id) { return c.getSharedPreferences("exit-"+id,MODE_PRIVATE); }
    static boolean granted(Context c) {
        return c.checkSelfPermission(Manifest.permission.SEND_SMS)==PackageManager.PERMISSION_GRANTED &&
            c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED;
    }
    static boolean online(Context c) {
        ConnectivityManager cm=c.getSystemService(ConnectivityManager.class);
        NetworkCapabilities n=cm.getNetworkCapabilities(cm.getActiveNetwork());
        return n!=null && n.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }
    static void disable(Context c) {
        state(c).edit().clear().commit();
        c.stopService(new Intent(c,WanderingSmsService.class));
    }
    static void start(Context c) {
        androidx.core.content.ContextCompat.startForegroundService(c,new Intent(c,WanderingSmsService.class));
    }
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public int onStartCommand(Intent intent,int flags,int startId) {
        prefs=state(this);
        if (intent!=null && "stop".equals(intent.getAction())) {
            disable(this);
            return START_NOT_STICKY;
        }
        config=prefs.getString("config",null);
        if (config==null || !granted(this)) { disable(this); return START_NOT_STICKY; }
        try {
            NotificationManager nm=getSystemService(NotificationManager.class);
            if(Build.VERSION.SDK_INT>=26) nm.createNotificationChannel(
                new NotificationChannel(CHANNEL,"Offline safety",NotificationManager.IMPORTANCE_LOW));
            PendingIntent stop=PendingIntent.getService(this,0,new Intent(this,getClass()).setAction("stop"),PendingIntent.FLAG_IMMUTABLE);
            Notification notice=new NotificationCompat.Builder(this,CHANNEL)
                .setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("MindCare safety monitoring")
                .setContentText("GPS active for offline safe-zone SMS alerts").setOngoing(true)
                .setContentIntent(PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),PendingIntent.FLAG_IMMUTABLE))
                .addAction(0,"Stop SMS alerts",stop).build();
            startForeground(78215,notice);
            gps=getSystemService(LocationManager.class);
            gate=new ExitGate(prefs.getBoolean("outside",false));
            gps.requestLocationUpdates(LocationManager.GPS_PROVIDER,5000L,0,this);
            running=true;
            return START_STICKY;
        } catch(RuntimeException e) {
            running=false;
            stopSelf();
            return START_NOT_STICKY;
        }
    }
    @Override public void onDestroy(){
        running=false;
        if(gps!=null) gps.removeUpdates(this);
        super.onDestroy();
    }
    @Override public void onProviderDisabled(String p){}
    @Override public void onProviderEnabled(String p){}
    @Override public void onStatusChanged(String p,int s,Bundle b){}

    @Override public void onLocationChanged(Location fix){
        if(!config.equals(prefs.getString("config",null)))return;
        if(!granted(this)){disable(this);return;}
        if(!fix.hasAccuracy() || fix.isFromMockProvider() || fix.getAccuracy()<=0 || fix.getAccuracy()>25 ||
            SystemClock.elapsedRealtimeNanos()-fix.getElapsedRealtimeNanos()>30000000000L)return;
        try {
            JSONObject zone=new JSONObject(config);
            float[] result=new float[1];
            Location.distanceBetween(zone.getDouble("latitude"),zone.getDouble("longitude"),
                fix.getLatitude(),fix.getLongitude(),result);
            long now=System.currentTimeMillis();
            double radius=zone.getDouble("radius");
            ExitGate.Action action=gate.accept(now,fix.getTime(),result[0],radius,fix.getAccuracy());
            if(action==ExitGate.Action.RETURN){
                prefs.edit().putBoolean("outside",false).remove("incident").commit();
                return;
            }
            if (!gate.outside) return;
            if(action==ExitGate.Action.EXIT) {
                String id=ExitGate.shouldSend(action,online(this),granted(this)) ? UUID.randomUUID().toString() : "";
                if (!prefs.edit().putBoolean("outside",true).putString("incident",id).commit() || id.isEmpty()) return;
                String owner=zone.getString("patient");
                JSONObject event=new JSONObject().put("id",id).put("capturedAt",fix.getTime())
                    .put("latitude",fix.getLatitude()).put("longitude",fix.getLongitude())
                    .put("accuracy",fix.getAccuracy()).put("distance",result[0]).put("radius",radius)
                    .put("attempts",0).put("revision",0);
                send(owner,event,zone.getString("phone"));
            } else {
                String id=prefs.getString("incident","");
                if(id.isEmpty() || result[0]<=radius+Math.max(5,fix.getAccuracy()) ||
                    fix.getAccuracy()>25 || now-fix.getTime()>30000 || online(this))return;
                String owner=zone.getString("patient");
                JSONObject event=new JSONObject(history(this,owner).getString(id,"{}"));
                if(ExitGate.retry(event.optString("status"),event.optInt("attempts"),now-event.optLong("attemptAt"))
                    && now-event.optLong("capturedAt")<600000)
                    send(owner,event,zone.getString("phone"));
            }
        } catch(Exception e){android.util.Log.w("MindCare","Offline safety check failed");}
    }

    private PendingIntent callback(String owner,String id,int attempt,String action) {
        Intent i=new Intent(this,WanderingSmsResult.class).setAction(action)
            .setData(Uri.parse("mindcare-sms://result/"+owner+"/"+id+"/"+attempt));
        int flags=PendingIntent.FLAG_ONE_SHOT;
        if("sent".equals(action)) flags|=PendingIntent.FLAG_IMMUTABLE;
        else if(Build.VERSION.SDK_INT>=31) flags|=PendingIntent.FLAG_MUTABLE;
        return PendingIntent.getBroadcast(this,0,i,flags);
    }
    private void send(String owner,JSONObject event,String number) throws Exception {
        int attempt=event.getInt("attempts")+1;
        String id=event.getString("id");
        event.put("attempts",attempt).put("attemptAt",System.currentTimeMillis());
        if(!record(this,owner,event,"sending"))return;
        try {
            String text=ExitGate.text(event.getLong("capturedAt"),event.getDouble("latitude"),event.getDouble("longitude"));
            SmsManager manager=Build.VERSION.SDK_INT>=31 ? getSystemService(SmsManager.class) : SmsManager.getDefault();
            if(manager==null || !granted(this) || !config.equals(prefs.getString("config",null)) || manager.divideMessage(text).size()!=1) {record(this,owner,event,"failed");return;}
            manager.sendTextMessage(number,null,text,callback(owner,id,attempt,"sent"),callback(owner,id,attempt,"delivery"));
        } catch(RuntimeException e){record(this,owner,event,"failed");}
    }
    static boolean record(Context c,String patient,JSONObject event,String status) throws Exception {
        event.put("status",status).put("revision",event.getInt("revision")+1).put("pending",true);
        SharedPreferences h=history(c,patient);
        SharedPreferences.Editor edit=h.edit().putString(event.getString("id"),event.toString());
        if(event.getInt("revision")==1)edit.putString("latest",event.getString("id"));
        return edit.commit();
    }
}