package org.bloodconnect.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.core.app.NotificationCompat;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class EmergencyCallService extends Service {
    public static final String ACTION_START = "org.bloodconnect.app.ACTION_START_CALL";
    public static final String ACTION_ACCEPT = "org.bloodconnect.app.ACTION_ACCEPT_CALL";
    public static final String ACTION_REJECT = "org.bloodconnect.app.ACTION_REJECT_CALL";
    private static final String CHANNEL_ID = "bloodconnect_incoming_call_v2";
    private static final int NOTIF_ID = 9110;

    private MediaPlayer mediaPlayer;
    private Vibrator vibrator;
    private String currentRequestId = "";
    private String currentServerUrl = "";
    private String currentToken = "";

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (ACTION_REJECT.equals(action)) {
            final String reqId = intent.getStringExtra("requestId");
            final String sUrl = intent.getStringExtra("serverUrl");
            final String tok = intent.getStringExtra("token");
            stopRingtoneAndVibration();
            if (reqId != null && sUrl != null && tok != null) {
                sendDeclineInBackground(sUrl, tok, reqId);
            }
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_ACCEPT.equals(action)) {
            String reqId = intent.getStringExtra("requestId");
            stopRingtoneAndVibration();
            stopForeground(true);
            Intent launch = new Intent(this, MainActivity.class);
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            launch.putExtra("acceptedRequestId", reqId);
            startActivity(launch);
            stopSelf();
            return START_NOT_STICKY;
        }

        // ACTION_START
        currentRequestId = intent.getStringExtra("requestId");
        currentServerUrl = intent.getStringExtra("serverUrl");
        currentToken = intent.getStringExtra("token");
        String bloodGroup = intent.getStringExtra("bloodGroup");
        String hospitalName = intent.getStringExtra("hospitalName");
        String distanceKm = intent.getStringExtra("distanceKm");

        createCallChannel();
        Notification notification = buildCallNotification(
            bloodGroup != null ? bloodGroup : "O+",
            hospitalName != null ? hospitalName : "Emergency Blood Request",
            distanceKm != null ? distanceKm : ""
        );
        startForeground(NOTIF_ID, notification);
        startRingtoneAndVibration();

        // Launch full-screen incoming call UI
        Intent fullScreen = new Intent(this, EmergencyCallActivity.class);
        fullScreen.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        fullScreen.putExtra("requestId", currentRequestId);
        fullScreen.putExtra("serverUrl", currentServerUrl);
        fullScreen.putExtra("token", currentToken);
        fullScreen.putExtra("bloodGroup", bloodGroup);
        fullScreen.putExtra("hospitalName", hospitalName);
        fullScreen.putExtra("distanceKm", distanceKm);
        try {
            startActivity(fullScreen);
        } catch (Exception ignored) {}

        return START_STICKY;
    }

    private void createCallChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Incoming Blood Call Alerts",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Full-screen incoming call alerts for matching blood requests");
            channel.setSound(null, null); // Service plays looping MediaPlayer ringtone directly
            channel.enableVibration(false);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(channel);
        }
    }

    private Notification buildCallNotification(String bloodGroup, String hospitalName, String distanceKm) {
        Intent fullScreenIntent = new Intent(this, EmergencyCallActivity.class);
        fullScreenIntent.putExtra("requestId", currentRequestId);
        fullScreenIntent.putExtra("serverUrl", currentServerUrl);
        fullScreenIntent.putExtra("token", currentToken);
        fullScreenIntent.putExtra("bloodGroup", bloodGroup);
        fullScreenIntent.putExtra("hospitalName", hospitalName);
        fullScreenIntent.putExtra("distanceKm", distanceKm);
        PendingIntent fullScreenPending = PendingIntent.getActivity(
            this, 0, fullScreenIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent acceptIntent = new Intent(this, EmergencyCallService.class);
        acceptIntent.setAction(ACTION_ACCEPT);
        acceptIntent.putExtra("requestId", currentRequestId);
        PendingIntent acceptPending = PendingIntent.getService(
            this, 1, acceptIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent rejectIntent = new Intent(this, EmergencyCallService.class);
        rejectIntent.setAction(ACTION_REJECT);
        rejectIntent.putExtra("requestId", currentRequestId);
        rejectIntent.putExtra("serverUrl", currentServerUrl);
        rejectIntent.putExtra("token", currentToken);
        PendingIntent rejectPending = PendingIntent.getService(
            this, 2, rejectIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        String sub = distanceKm.isEmpty() ? hospitalName : hospitalName + " (" + distanceKm + " km away)";

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_call)
            .setContentTitle("INCOMING " + bloodGroup + " BLOOD CALL")
            .setContentText(sub)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setFullScreenIntent(fullScreenPending, true)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Reject", rejectPending)
            .addAction(android.R.drawable.ic_menu_call, "Accept", acceptPending)
            .build();
    }

    private void startRingtoneAndVibration() {
        stopRingtoneAndVibration();
        try {
            Uri ringtoneUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
            if (ringtoneUri == null) {
                ringtoneUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            }
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setDataSource(this, ringtoneUri);
            mediaPlayer.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            );
            mediaPlayer.setLooping(true);
            mediaPlayer.prepare();
            mediaPlayer.start();
        } catch (Exception ignored) {}

        try {
            vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator != null) {
                long[] pattern = {0, 700, 400, 700, 400};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
                } else {
                    vibrator.vibrate(pattern, 0);
                }
            }
        } catch (Exception ignored) {}
    }

    private void stopRingtoneAndVibration() {
        try {
            if (mediaPlayer != null) {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
                mediaPlayer.release();
                mediaPlayer = null;
            }
        } catch (Exception ignored) {}
        try {
            if (vibrator != null) {
                vibrator.cancel();
                vibrator = null;
            }
        } catch (Exception ignored) {}
    }

    private void sendDeclineInBackground(String serverUrl, String token, String reqId) {
        new Thread(() -> {
            try {
                URL url = new URL(serverUrl + "/api/responses");
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("POST");
                conn.setRequestProperty("Content-Type", "application/json");
                conn.setRequestProperty("Authorization", "Bearer " + token);
                conn.setDoOutput(true);
                String body = "{\"requestId\":\"" + reqId + "\",\"response\":\"declined\"}";
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(body.getBytes());
                }
                conn.getResponseCode();
                conn.disconnect();
            } catch (Exception ignored) {}
        }).start();
    }

    @Override
    public void onDestroy() {
        stopRingtoneAndVibration();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
