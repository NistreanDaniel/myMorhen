import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

/** Foreground checks are throttled: each one is a network call and Expo may rate-limit them. */
const MIN_CHECK_INTERVAL_MS = 15 * 60 * 1000;

/** The update APIs reject in development and when expo-updates is off. */
export const updatesAvailable = !__DEV__ && Updates.isEnabled;

export type UpdateCheckResult = 'up-to-date' | 'ready';

/** Checks the server and downloads the update if there is one. Throws on network errors. */
async function checkAndDownload(): Promise<UpdateCheckResult> {
  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) {
    return 'up-to-date';
  }
  await Updates.fetchUpdateAsync();
  return 'ready';
}

export function useAppUpdate() {
  const { isUpdatePending, isChecking, isDownloading } = Updates.useUpdates();

  const restart = useCallback(
    () =>
      Updates.reloadAsync({
        reloadScreenOptions: { backgroundColor: '#4F46E5', fade: true, spinner: { color: '#FFFFFF' } },
      }),
    [],
  );

  return { isUpdatePending, isBusy: isChecking || isDownloading, restart, checkNow: checkAndDownload };
}

/**
 * Looks for an update whenever the app returns to the foreground. The check on cold start is
 * already done natively by expo-updates. Mount once.
 */
export function useForegroundUpdateCheck() {
  const lastCheck = useRef(0);

  useEffect(() => {
    if (!updatesAvailable) {
      return;
    }
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || Date.now() - lastCheck.current < MIN_CHECK_INTERVAL_MS) {
        return;
      }
      lastCheck.current = Date.now();
      // Silent: offline or server errors must not bother the user.
      checkAndDownload().catch(() => undefined);
    });
    return () => subscription.remove();
  }, []);
}
