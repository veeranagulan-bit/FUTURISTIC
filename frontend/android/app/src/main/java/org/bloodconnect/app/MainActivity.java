package org.bloodconnect.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BloodConnectCallPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        createEmergencyRingtoneChannel();
    }

    private void createEmergencyRingtoneChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Uri ringtoneUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            AudioAttributes audioAttributes = new AudioAttributes.Builder()
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                .build();

            NotificationChannel channel = new NotificationChannel(
                "bloodconnect_emergency_call",
                "Emergency Blood Call Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Rings with your default phone ringtone when matching blood is urgently needed");
            channel.enableVibration(true);
            channel.setVibrationPattern(new long[]{0, 600, 300, 600, 300, 600});
            channel.setSound(ringtoneUri, audioAttributes);

            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }
}
