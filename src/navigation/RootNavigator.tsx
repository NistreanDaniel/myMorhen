import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useNotificationNavigation } from '@/hooks/useNotificationNavigation';
import type { RootStackParamList } from '@/navigation/types';
import { AddUtilityScreen } from '@/screens/AddUtilityScreen';
import { LocationPickerScreen } from '@/screens/LocationPickerScreen';
import { LocationSettingsScreen } from '@/screens/LocationSettingsScreen';
import { ManageUtilitiesScreen } from '@/screens/ManageUtilitiesScreen';
import { NotificationsScreen } from '@/screens/NotificationsScreen';
import { EditReadingScreen } from '@/screens/EditReadingScreen';
import { ReadingCaptureScreen } from '@/screens/ReadingCaptureScreen';
import { UtilitySettingsScreen } from '@/screens/UtilitySettingsScreen';
import { UtilityDetailScreen } from '@/screens/UtilityDetailScreen';
import { useTheme } from '@/theme';

import { MainTabs } from './MainTabs';
import { navigationRef } from './navigationRef';
import { iosStackHeaderOptions, sheetOptions } from './screenOptions';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { colors, isDark } = useTheme();
  const { onNavigationReady } = useNotificationNavigation();

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.secondarySystemBackground,
          card: colors.systemBackground,
          text: colors.label,
          border: colors.separator,
          primary: colors.systemBlue,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.secondarySystemBackground,
          card: colors.systemBackground,
          text: colors.label,
          border: colors.separator,
          primary: colors.systemBlue,
        },
      };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme} onReady={onNavigationReady}>
      <Stack.Navigator>
        <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="UtilityDetail"
          component={UtilityDetailScreen}
          options={iosStackHeaderOptions(colors, {
            headerLargeTitle: false,
          })}
        />
        <Stack.Screen name="UtilitySettings" component={UtilitySettingsScreen} options={sheetOptions([0.6, 1])} />
        <Stack.Screen name="EditReading" component={EditReadingScreen} options={sheetOptions([0.6, 1])} />
        <Stack.Screen
          name="ReadingCapture"
          component={ReadingCaptureScreen}
          options={sheetOptions([0.75, 1])}
        />
        <Stack.Screen
          name="LocationPicker"
          component={LocationPickerScreen}
          options={sheetOptions([0.6, 1])}
        />
        <Stack.Screen
          name="LocationSettings"
          component={LocationSettingsScreen}
          options={iosStackHeaderOptions(colors, {
            title: 'Locație',
          })}
        />
        <Stack.Screen
          name="ManageUtilities"
          component={ManageUtilitiesScreen}
          options={iosStackHeaderOptions(colors, {
            title: 'Utilități',
          })}
        />
        <Stack.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={iosStackHeaderOptions(colors, {
            title: 'Notificări',
          })}
        />
        <Stack.Screen
          name="AddUtility"
          component={AddUtilityScreen}
          options={sheetOptions([0.6, 1])}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
