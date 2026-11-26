import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Image, type ImageSourcePropType, StyleSheet, useColorScheme, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

// Same file the native splash shows (app.json -> expo-splash-screen.image).
const splashLogo: ImageSourcePropType = require('../../assets/splash-icon.png');

/** Must match `expo-splash-screen` in app.json, so the hand-off from the native splash is invisible. */
const SPLASH_BG = '#4F46E5';
const SPLASH_BG_DARK = '#1E1B4B';
const LOGO_SIZE = 200;

type Props = {
  /** App finished booting (DB, fonts); the exit animation starts once this is true. */
  ready: boolean;
  onFinish: () => void;
};

/**
 * Pixel-identical copy of the native splash, drawn by React. As soon as it is on screen we
 * hide the native one (no flash), then — when the app is ready — the logo "breathes in",
 * zooms out and the whole layer fades to reveal the app underneath.
 */
export function AnimatedSplash({ ready, onFinish }: Props) {
  // The native splash follows the system scheme, not the in-app theme setting.
  const isDark = useColorScheme() === 'dark';
  const reduceMotion = useReducedMotion();
  const [logoShown, setLogoShown] = useState(false);

  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (logoShown) {
      SplashScreen.hide();
      return;
    }
    // Safety net: never leave the native splash up if the image callback doesn't fire.
    const t = setTimeout(() => setLogoShown(true), 1500);
    return () => clearTimeout(t);
  }, [logoShown]);

  useEffect(() => {
    if (!logoShown || !ready) {
      return;
    }
    const finish = (finished?: boolean) => {
      'worklet';
      if (finished) {
        scheduleOnRN(onFinish);
      }
    };
    if (reduceMotion) {
      opacity.value = withTiming(0, { duration: 250 }, finish);
      return;
    }
    scale.value = withSequence(
      withTiming(0.92, { duration: 180, easing: Easing.out(Easing.quad) }),
      withTiming(1.35, { duration: 420, easing: Easing.in(Easing.cubic) }),
    );
    opacity.value = withDelay(260, withTiming(0, { duration: 340, easing: Easing.out(Easing.quad) }, finish));
  }, [logoShown, ready, reduceMotion, onFinish, scale, opacity]);

  const layerStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View
      pointerEvents={ready ? 'none' : 'auto'}
      style={[styles.layer, { backgroundColor: isDark ? SPLASH_BG_DARK : SPLASH_BG }, layerStyle]}
    >
      <View style={styles.center}>
        <Animated.View style={logoStyle}>
          <Image
            source={splashLogo}
            style={styles.logo}
            fadeDuration={0}
            onLoadEnd={() => setLogoShown(true)}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { width: LOGO_SIZE, height: LOGO_SIZE },
});
