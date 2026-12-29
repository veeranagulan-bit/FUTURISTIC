import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import api from '../services/api';

/**
 * Registers native Android FCM push notifications + high-priority ringtone channel
 * when running inside the Capacitor Android APK.
 */
export async function initNativePush(user) {
  if (!user || !Capacitor.isNativePlatform()) return;

  try {
    const perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') return;

    // Create Android high-priority emergency ringtone channel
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
  } catch (err) {
    console.warn('Native push setup skipped:', err.message);
  }
}
