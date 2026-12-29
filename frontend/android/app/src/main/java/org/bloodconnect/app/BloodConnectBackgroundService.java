package org.bloodconnect.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashSet;
import java.util.Set;

/**
 * Persistent background listener so donors receive incoming-call ringtone alerts
 * even while using other apps or when the screen is locked.
 */
public class BloodConnectBackgroundService extends Service {
    private static final String CHANNEL_ID = "bloodconnect_bg_monitor";
    private static final int BG_NOTIF_ID = 4100;
    private volatile boolean running = false;
    private Thread worker;
    private final Set<String> alertedRequestIds = new HashSet<>();

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "STOP".equals(intent.getAction())) {
            running = false;
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }

        createMonitorChannel();
        Notification notif = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setContentTitle("BloodConnect Emergency Standby Active")
            .setContentText("Listening for matching blood requests in your area")
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setOngoing(true)
            .build();
        startForeground(BG_NOTIF_ID, notif);

        if (!running) {
            running = true;
            worker = new Thread(this::pollLoop);
            worker.start();
        }
        return START_STICKY;
    }

    private void createMonitorChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "BloodConnect Standby Listener",
                NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private void pollLoop() {
        while (running) {
            try {
                SharedPreferences prefs = getSharedPreferences("bc_prefs", MODE_PRIVATE);
                String serverUrl = prefs.getString("serverUrl", "");
                String token = prefs.getString("token", "");
                String bloodGroup = prefs.getString("bloodGroup", "");
                boolean available = prefs.getBoolean("availability", true);

                if (available && !serverUrl.isEmpty() && !token.isEmpty()) {
                    checkRequests(serverUrl, token, bloodGroup);
                }
                Thread.sleep(5000);
            } catch (InterruptedException e) {
                break;
            } catch (Exception ignored) {
                try { Thread.sleep(5000); } catch (InterruptedException ignored2) { break; }
            }
        }
    }

    private void checkRequests(String serverUrl, String token, String myBloodGroup) {
        try {
            URL url = new URL(serverUrl + "/api/requests");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setRequestProperty("Authorization", "Bearer " + token);
            conn.setConnectTimeout(4000);
            conn.setReadTimeout(4000);

            if (conn.getResponseCode() == 200) {
                BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream()));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) sb.append(line);
                br.close();

                JSONObject json = new JSONObject(sb.toString());
                JSONArray list = json.optJSONArray("requests");
                if (list != null) {
                    for (int i = 0; i < list.length(); i++) {
                        JSONObject r = list.getJSONObject(i);
                        String id = r.optString("_id");
                        String bg = r.optString("bloodGroup");
                        boolean acceptedByOthers = r.optBoolean("acceptedByOthers", false);
                        String myResp = r.optString("myResponse", "");

                        if (!alertedRequestIds.contains(id)
                            && !acceptedByOthers
                            && (myResp.isEmpty() || "null".equals(myResp))
                            && bg.equalsIgnoreCase(myBloodGroup)) {
                            alertedRequestIds.add(id);
                            Intent callIntent = new Intent(this, EmergencyCallService.class);
                            callIntent.setAction(EmergencyCallService.ACTION_START);
                            callIntent.putExtra("requestId", id);
                            callIntent.putExtra("serverUrl", serverUrl);
                            callIntent.putExtra("token", token);
                            callIntent.putExtra("bloodGroup", bg);
                            callIntent.putExtra("hospitalName", r.optString("hospitalName"));
                            double dist = r.optDouble("distanceKm", -1);
                            callIntent.putExtra("distanceKm", dist >= 0 ? String.valueOf(dist) : "");
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                                startForegroundService(callIntent);
                            } else {
                                startService(callIntent);
                            }
                            break;
                        }
                    }
                }
            }
            conn.disconnect();
        } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        running = false;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
