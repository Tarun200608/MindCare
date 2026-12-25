package com.mindsetner.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ReminderSpeechPlugin.class);
        registerPlugin(MindPushPlugin.class);
        registerPlugin(MicrophonePermissionPlugin.class);
        registerPlugin(NativeAudioRecorderPlugin.class);
        // Use Capacitor's WebChromeClient for file selection and runtime permissions.
        super.onCreate(savedInstanceState);
    }
}
