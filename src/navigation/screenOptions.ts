import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { Platform } from 'react-native';

export function iosStackHeaderOptions(
  colors: { systemBlue: string },
  extra?: NativeStackNavigationOptions,
): NativeStackNavigationOptions {
  if (Platform.OS !== 'ios') {
    return { ...extra };
  }
  return {
    headerTintColor: colors.systemBlue,
    headerBackButtonDisplayMode: 'minimal',
    ...extra,
  };
}

/**
 * Compact title on a tab root. A large title leaves an empty navigation-bar
 * row above the text; the inline title sits directly under the status bar.
 */
export function tabRootHeaderOptions(
  colors: { systemBlue: string; label: string; secondarySystemBackground: string },
  title: string,
): NativeStackNavigationOptions {
  return {
    title,
    headerLargeTitle: false,
    headerShadowVisible: false,
    headerTintColor: colors.systemBlue,
    headerTitleStyle: { color: colors.label },
    contentStyle: { backgroundColor: colors.secondarySystemBackground },
  };
}

/**
 * Native iOS form sheet. On iOS 26+ (built with the iOS 26+ SDK) a sheet at a partial detent floats
 * with side margins and goes edge-to-edge when dragged to the top — the system does this, so we
 * must not override it with a custom corner radius or an opaque container background.
 * Android: regular modal.
 */
export function sheetOptions(detents: number[] = [0.6, 1]): NativeStackNavigationOptions {
  if (Platform.OS !== 'ios') {
    return { presentation: 'modal', headerShown: false };
  }
  return {
    presentation: 'formSheet',
    headerShown: false,
    sheetAllowedDetents: detents,
    sheetInitialDetentIndex: 0,
    sheetGrabberVisible: true,
    sheetExpandsWhenScrolledToEdge: true,
  };
}
