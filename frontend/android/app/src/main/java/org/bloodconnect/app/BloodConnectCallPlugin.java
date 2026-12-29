package org.bloodconnect.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BloodConnectCall")
public class BloodConnectCallPlugin extends Plugin {

    @PluginMethod
    public void startBackgroundListener(PluginCall call) {
        String serverUrl = call.getString("serverUrl", "");
        String token = call.getString("token", "");
        String bloodGroup = call.getString("bloodGroup", "");
        boolean availability = Boolean.TRUE.equals(call.getBoolean("availability", true));

        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences("bc_prefs", Context.MODE_PRIVATE);
        prefs.edit()
            .putString("serverUrl", serverUrl)
            .putString("token", token)
            .putString("bloodGroup", bloodGroup)
            .putBoolean("availability", availability)
            .apply();

        Intent svc = new Intent(ctx, BloodConnectBackgroundService.class);
        if (!availability || token.isEmpty()) {
            svc.setAction("STOP");
            ctx.startService(svc);
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ctx.startForegroundService(svc);
        } else {
            ctx.startService(svc);
        }

        JSObject ret = new JSObject();
        ret.put("started", availability && !token.isEmpty());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(getContext())) {
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + getContext().getPackageName())
            );
            getActivity().startActivity(intent);
        }
        call.resolve();
    }
}
