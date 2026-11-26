import 'react-native-gesture-handler';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnimatedSplash } from '@/components/AnimatedSplash';
import { initialize } from '@/bootstrap/initialize';
import { RootNavigator } from '@/navigation/RootNavigator';
import { useTheme } from '@/theme';

// Keep the native splash until AnimatedSplash (an identical copy) is on screen.
void SplashScreen.preventAutoHideAsync();

function AppContent() {
  const { isDark } = useTheme();
  const [ready, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const onSplashFinish = useCallback(() => setSplashDone(true), []);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  // A font failure must not block the app — fall back to the system font.
  const fontsReady = fontsLoaded || fontError != null;

  useEffect(() => {
    void initialize().finally(() => setReady(true));
  }, []);

  return (
    <>
      {/* Light text while the indigo splash is up, then follow the theme. */}
      <StatusBar style={!splashDone || isDark ? 'light' : 'dark'} />
      {ready && fontsReady ? <RootNavigator /> : null}
      {splashDone ? null : <AnimatedSplash ready={ready && fontsReady} onFinish={onSplashFinish} />}
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
