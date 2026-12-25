package com.mindsetner.app;

import android.Manifest;
import android.app.AlertDialog;
import android.content.*;
import android.location.LocationManager;
import android.telephony.TelephonyManager;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import org.json.*;
import static com.mindsetner.app.WanderingSmsService.*;

@CapacitorPlugin(name="WanderingSms",permissions={
    @Permission(alias="sms",strings={Manifest.permission.SEND_SMS}),
    @Permission(alias="gps",strings={Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.ACCESS_FINE_LOCATION})
})
public class WanderingSmsPlugin extends Plugin {
    private String patient="",verified;
    private boolean alreadyOutside;

    private String config(PluginCall call) throws Exception {
        String phone=call.getString("phone","").replaceAll("[\\s().-]","");
        String caregiver=call.getString("caregiver","");
        JSONObject data=call.getData();
        double radius=data.optDouble("radius"),lat=data.optDouble("latitude"),lng=data.optDouble("longitude");
        if(!phone.matches("\\+?[0-9]{7,15}") || !caregiver.matches("[a-f0-9]{24}") ||
           !(radius>=25 && radius<=100000 && Math.abs(lat)<=90 && Math.abs(lng)<=180)) return null;
        return new JSONObject().put("patient",patient).put("caregiver",caregiver).put("phone",phone)
            .put("radius",radius).put("latitude",lat).put("longitude",lng).toString();
    }
    @Override protected void handleOnResume(){
        Context c=getContext();
        if(patient.isEmpty() || running || !granted(c))return;
        try{
            String raw=state(c).getString("config",null);
            if(raw!=null && patient.equals(new JSONObject(raw).optString("patient")))start(c);
        }catch(Exception e){android.util.Log.w("MindCare","SMS monitoring paused");}
    }
    @PluginMethod public void configure(PluginCall call){
        getActivity().runOnUiThread(()->{
            try {
                Context c=getContext();
                String owner=call.getString("patient","");
                if(!owner.matches("[a-f0-9]{24}")){call.reject("Invalid patient");return;}
                if(!owner.equals(patient)){patient=owner;verified=null;}
                String old=state(c).getString("config",null);
                if(old!=null && !owner.equals(new JSONObject(old).getString("patient"))){
                    WanderingSmsService.disable(c);old=null;
                }
                if(call.getBoolean("fresh",false)){
                    verified=config(call);
                    alreadyOutside=call.getBoolean("outside",false);
                    // A change of recipient or boundary needs a new decision by the patient.
                    if(old!=null && !old.equals(verified)){WanderingSmsService.disable(c);old=null;}
                }
                if(old!=null && !granted(c)) WanderingSmsService.disable(c);
                else if(old!=null && !running && getActivity().hasWindowFocus())start(c);
                call.resolve();
            }catch(Exception e){call.reject("Unable to configure SMS safety");}
        });
    }
    @PluginMethod public void enable(PluginCall call){
        getActivity().runOnUiThread(()->{
            if(verified==null || !patient.equals(call.getString("patient")) || !online(getContext())){
                call.reject("Refresh patient safety settings first");return;
            }
            TelephonyManager phone=getContext().getSystemService(TelephonyManager.class);
            if(phone==null || !phone.isSmsCapable()){call.reject("SMS not supported on this device");return;}
            try {
                String consent=verified;
                String recipient=new JSONObject(consent).getString("phone");
                call.getData().put("consent",consent);
                new AlertDialog.Builder(getActivity()).setTitle("Enable offline safety SMS?")
                    .setMessage("MindCare will monitor precise GPS location even while the app is in the background. If you leave your safe zone without internet, it will automatically text your location and time to "+recipient+". SMS is not encrypted. Carrier charges may apply. Offline changes to caregiver access cannot be detected until reconnection. Stop anytime from My Profile or the monitoring notification.")
                    .setNegativeButton("Cancel",(d,w)->call.resolve())
                    .setOnCancelListener(d->call.resolve())
                    .setPositiveButton("Enable",(d,w)->{
                        if(granted(getContext()))permissionsDone(call);
                        else requestPermissionForAliases(new String[]{"gps","sms"},call,"permissionsDone");
                    }).show();
            }catch(Exception e){call.reject("Unable to confirm SMS safety");}
        });
    }
    @PermissionCallback private void permissionsDone(PluginCall call){
        Context c=getContext();
        if(!granted(c)){call.reject("Allow precise location and SMS to enable alerts");return;}
        if(verified==null || !verified.equals(call.getString("consent"))){call.reject("Safety settings changed");return;}
        try {
            if(!state(c).edit().putString("config",verified).putBoolean("outside",alreadyOutside).remove("incident").commit())
                throw new IllegalStateException();
            start(c);
            call.resolve();
        }catch(Exception e){WanderingSmsService.disable(c);call.reject("Unable to start monitoring");}
    }
    @PluginMethod public void stop(PluginCall call){
        getActivity().runOnUiThread(()->{
            verified=null;
            WanderingSmsService.disable(getContext());
            if(call.getBoolean("logout",false))patient="";
            call.resolve();
        });
    }
    @PluginMethod public void status(PluginCall call){
        getActivity().runOnUiThread(()->{
            if(!patient.equals(call.getString("patient")) || patient.isEmpty()){call.reject("Patient changed");return;}
            try {
                Context c=getContext();
                SharedPreferences h=history(c,patient);
                String latest=h.getString("latest","");
                JSObject result=new JSObject();
                JSArray pending=new JSArray();
                for(String key:h.getAll().keySet()){
                    if("latest".equals(key))continue;
                    JSONObject event=new JSONObject(h.getString(key,"{}"));
                    if(key.equals(latest))result.put("latest",event);
                    else if(!event.optBoolean("pending") && System.currentTimeMillis()-event.optLong("capturedAt")>86400000L)
                        h.edit().remove(key).apply();
                    if(event.optBoolean("pending"))pending.put(event);
                }
                String active=state(c).getString("config",null);
                result.put("pending",pending);
                result.put("enabled",active!=null);
                result.put("running",running && granted(c));
                result.put("gps",c.getSystemService(LocationManager.class).isProviderEnabled(LocationManager.GPS_PROVIDER));
                if(active!=null)result.put("phone",new JSONObject(active).getString("phone"));
                call.resolve(result);
            }catch(Exception e){call.reject("SMS status unavailable");}
        });
    }
    @PluginMethod public void acknowledge(PluginCall call){
        getActivity().runOnUiThread(()->{
            if(patient.isEmpty() || !patient.equals(call.getString("patient"))){call.reject("Patient changed");return;}
            try {
                SharedPreferences h=history(getContext(),patient);
                String key=call.getString("id","");
                JSONObject event=new JSONObject(h.getString(key,"{}"));
                if(event.getInt("revision")==call.getInt("revision",0)){
                    if(!key.equals(h.getString("latest","")) && ("delivered".equals(event.optString("status")) ||
                       "failed".equals(event.optString("status")) || "undelivered".equals(event.optString("status")) ||
                       System.currentTimeMillis()-event.optLong("capturedAt")>86400000L))
                        h.edit().remove(key).apply();
                    else h.edit().putString(key,event.put("pending",false).toString()).apply();
                }
                call.resolve();
            }catch(Exception e){call.reject("SMS status changed");}
        });
    }
}