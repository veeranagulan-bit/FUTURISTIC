package org.bloodconnect.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class EmergencyCallActivity extends Activity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        );

        String requestId = getIntent().getStringExtra("requestId");
        String serverUrl = getIntent().getStringExtra("serverUrl");
        String token = getIntent().getStringExtra("token");
        String bloodGroup = getIntent().getStringExtra("bloodGroup");
        String hospitalName = getIntent().getStringExtra("hospitalName");
        String distanceKm = getIntent().getStringExtra("distanceKm");

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setPadding(64, 120, 64, 120);
        GradientDrawable bg = new GradientDrawable(
            GradientDrawable.Orientation.TOP_BOTTOM,
            new int[]{Color.parseColor("#3B070B"), Color.parseColor("#11151D")}
        );
        root.setBackground(bg);

        TextView kicker = new TextView(this);
        kicker.setText("INCOMING EMERGENCY BLOOD CALL");
        kicker.setTextColor(Color.parseColor("#FCA5A5"));
        kicker.setTextSize(13f);
        kicker.setGravity(Gravity.CENTER);
        root.addView(kicker);

        TextView badge = new TextView(this);
        badge.setText(bloodGroup != null ? bloodGroup : "O+");
        badge.setTextColor(Color.WHITE);
        badge.setTextSize(42f);
        badge.setGravity(Gravity.CENTER);
        badge.setPadding(0, 48, 0, 24);
        root.addView(badge);

        TextView hosp = new TextView(this);
        hosp.setText(hospitalName != null ? hospitalName : "Verified Hospital");
        hosp.setTextColor(Color.WHITE);
        hosp.setTextSize(22f);
        hosp.setGravity(Gravity.CENTER);
        root.addView(hosp);

        if (distanceKm != null && !distanceKm.isEmpty()) {
            TextView dist = new TextView(this);
            dist.setText(distanceKm + " km from your location");
            dist.setTextColor(Color.parseColor("#93C5FD"));
            dist.setTextSize(15f);
            dist.setGravity(Gravity.CENTER);
            dist.setPadding(0, 16, 0, 64);
            root.addView(dist);
        }

        LinearLayout buttons = new LinearLayout(this);
        buttons.setOrientation(LinearLayout.HORIZONTAL);
        buttons.setGravity(Gravity.CENTER);
        buttons.setPadding(0, 48, 0, 0);

        Button rejectBtn = new Button(this);
        rejectBtn.setText("REJECT");
        rejectBtn.setTextColor(Color.WHITE);
        rejectBtn.setBackgroundColor(Color.parseColor("#DC2626"));
        rejectBtn.setPadding(48, 28, 48, 28);
        rejectBtn.setOnClickListener(v -> {
            Intent i = new Intent(this, EmergencyCallService.class);
            i.setAction(EmergencyCallService.ACTION_REJECT);
            i.putExtra("requestId", requestId);
            i.putExtra("serverUrl", serverUrl);
            i.putExtra("token", token);
            startService(i);
            finish();
        });

        Button acceptBtn = new Button(this);
        acceptBtn.setText("ACCEPT");
        acceptBtn.setTextColor(Color.WHITE);
        acceptBtn.setBackgroundColor(Color.parseColor("#16A34A"));
        acceptBtn.setPadding(48, 28, 48, 28);
        acceptBtn.setOnClickListener(v -> {
            Intent i = new Intent(this, EmergencyCallService.class);
            i.setAction(EmergencyCallService.ACTION_ACCEPT);
            i.putExtra("requestId", requestId);
            startService(i);
            finish();
        });

        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        lp.setMargins(24, 0, 24, 0);
        buttons.addView(rejectBtn, lp);
        buttons.addView(acceptBtn, lp);
        root.addView(buttons);

        setContentView(root);
    }
}
