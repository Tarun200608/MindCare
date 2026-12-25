package com.mindsetner.app;

import android.app.Activity;
import android.content.*;
import android.telephony.SmsManager;
import android.telephony.SmsMessage;
import org.json.JSONObject;
import java.util.List;

public class WanderingSmsResult extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent intent){
        try {
            List<String> parts=intent.getData().getPathSegments();
            String patient=parts.get(0),id=parts.get(1);
            JSONObject e=new JSONObject(WanderingSmsService.history(c,patient).getString(id,"{}"));
            if(!id.equals(e.optString("id")) || Integer.parseInt(parts.get(2))!=e.optInt("attempts"))return;
            String status=e.getString("status");
            if("sent".equals(intent.getAction()) && "sending".equals(status)){
                int code=getResultCode();
                String next=code==Activity.RESULT_OK ? "sent" :
                    (code==SmsManager.RESULT_ERROR_NO_SERVICE || code==SmsManager.RESULT_ERROR_RADIO_OFF) ? "no_service" : "failed";
                WanderingSmsService.record(c,patient,e,next);
            } else if("delivery".equals(intent.getAction()) && ("sent".equals(status)||"sending".equals(status))){
                byte[] pdu=intent.getByteArrayExtra("pdu");
                if(pdu==null)return;
                String format=intent.getStringExtra("format");
                SmsMessage report=format==null ? SmsMessage.createFromPdu(pdu) : SmsMessage.createFromPdu(pdu,format);
                if(report==null || !report.isStatusReportMessage())return;
                int code=report.getStatus();
                if(code==0)WanderingSmsService.record(c,patient,e,"delivered");
                else if(code>=64 && code<=127)WanderingSmsService.record(c,patient,e,"undelivered");
            }
        }catch(Exception ignored){ /* Unknown delivery reports must never trigger another SMS. */ }
    }
}