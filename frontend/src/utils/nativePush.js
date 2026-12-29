import { Capacitor, registerPlugin } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import api, { getBackendBaseUrl } from '../services/api';

const BloodConnectCall = registerPlugin('BloodConnectCall');

/**
 * Registers native Android FCM push notifications + high-priority ringtone channel
 * AND starts the persistent background call-alert listener when running inside the APK.
 */
export async function initNativePush(user, availability = true) {
  if (!user || !Capacitor.isNativePlatform()) return;

  try {
    const perm = await PushNotifications.requestPermissions();
    if (perm.receive === 'granted') {
      await PushNotifications.createChannel({
        id: 'bloodconnect_emergency_call',
        name: 'Emergency Blood Call Alerts',
        description: 'Rings with your default phone ringtone when matching blood is urgently needed',
        importance: 5,
        visibility: 1,
        vibration: true,
        sound: 'default',
      });

      await PushNotifications.register();

      PushNotifications.addListener('registration', async (token) => {
        try {
          await api.post('/donors/fcm-token', { fcmToken: token.value });
        } catch {
          // ignore if offline
        }
      });
    }
  } catch (err) {
    console.warn('Native push setup skipped:', err.message);
  }

  // Start native background ringtone listener for donors
  if (user.role === 'donor') {
    const token = sessionStorage.getItem('bc_token') || localStorage.getItem('bc_token') || '';
    const serverUrl = getBackendBaseUrl();
    try {
      await BloodConnectCall.startBackgroundListener({
        serverUrl,
        token,
        bloodGroup: user.bloodGroup || '',
        availability,
      });
    } catch (err) {
      console.warn('Background call listener skipped:', err.message);
    }
  }
}

export async function requestCallOverlayPermission() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await BloodConnectCall.requestOverlayPermission();
  } catch {
    // ignore
  }
}
