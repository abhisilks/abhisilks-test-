// usePushNotifications.js — Section C (Push Notifications)
import { useEffect } from 'react';
import api from '../api/axios';

export function usePushNotifications(user) {
  useEffect(() => {
    if (!user) return;

    async function register() {
      try {
        const { PushNotifications } = await import('@capacitor/push-notifications');

        await PushNotifications.requestPermissions();
        await PushNotifications.register();

        PushNotifications.addListener('registration', async ({ value: fcmToken }) => {
          await api.post('/api/notifications/register-device', {
            fcmToken,
            platform: 'android',
          }).catch(() => {});
        });

        PushNotifications.addListener('pushNotificationReceived', notification => {
          console.log('[Push] Received:', notification);
        });

        PushNotifications.addListener('pushNotificationActionPerformed', action => {
          const data = action.notification?.data;
          if (data?.url) window.location.href = data.url;
        });

      } catch {
        // Not running in Capacitor (web) — skip push registration
      }
    }

    register();
  }, [user]);
}
