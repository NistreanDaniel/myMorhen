import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef } from 'react';

import { navigationRef } from '@/navigation/navigationRef';
import { parseReminderNotificationData } from '@/utils/notifications';

/**
 * A reminder tap opens the reading screen for that utility (no camera — the user chooses there
 * between a photo and typing the value). Handles warm taps and cold starts once navigation is ready.
 */
export function useNotificationNavigation() {
  const pending = useRef<string | null>(null);
  const handledKeys = useRef<Set<string>>(new Set());

  const open = useCallback((utilityId: string) => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('ReadingCapture', { utilityId });
      pending.current = null;
    } else {
      pending.current = utilityId;
    }
  }, []);

  const handleResponse = useCallback(
    (response: Notifications.NotificationResponse | null) => {
      if (!response) {
        return;
      }
      // The same monthly notification reuses its identifier — key on delivery date too.
      const key = `${response.notification.request.identifier}:${response.notification.date}`;
      if (handledKeys.current.has(key)) {
        return;
      }
      const data = parseReminderNotificationData(response.notification.request.content.data);
      if (!data) {
        return;
      }
      handledKeys.current.add(key);
      open(data.utilityId);
    },
    [open],
  );

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
    void Notifications.getLastNotificationResponseAsync().then(handleResponse);
    return () => subscription.remove();
  }, [handleResponse]);

  const onNavigationReady = useCallback(() => {
    if (pending.current) {
      open(pending.current);
    }
  }, [open]);

  return { onNavigationReady };
}
