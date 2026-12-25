package com.mindsetner.app;

import android.app.Activity;
import android.content.Intent;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

@CapacitorPlugin(name = "ReminderSpeech")
public class ReminderSpeechPlugin extends Plugin {
    @PluginMethod
    public void listen(PluginCall call) {
        String language = call.getString("language", "en-IN");
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            startActivityForResult(call, intent, "recognized");
        } catch (RuntimeException unavailable) {
            call.reject("Speech recognition unavailable");
        }
    }

    @ActivityCallback
    private void recognized(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        ArrayList<String> words = data == null ? null :
            data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        JSObject answer = new JSObject();
        answer.put("text", result.getResultCode() == Activity.RESULT_OK &&
            words != null && !words.isEmpty() ? words.get(0) : "");
        call.resolve(answer);
    }
}
