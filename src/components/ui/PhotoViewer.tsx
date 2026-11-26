import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from './Text';

type Props = {
  uri: string | null;
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
};

const MAX_ZOOM = 4;
const DOUBLE_TAP_MS = 280;

/** Full-screen photo with native pinch-zoom (iOS) and double-tap to zoom. */
export function PhotoViewer({ uri, visible, onClose, title, subtitle }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const lastTap = useRef(0);
  const zoomed = useRef(false);

  if (!uri) {
    return null;
  }

  const onTap = (e: { nativeEvent: { locationX: number; locationY: number } }) => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      const { locationX, locationY } = e.nativeEvent;
      if (zoomed.current) {
        scrollRef.current?.scrollResponderZoomTo({ x: 0, y: 0, width, height, animated: true });
      } else {
        scrollRef.current?.scrollResponderZoomTo({
          x: locationX - width / 4,
          y: locationY - height / 4,
          width: width / 2,
          height: height / 2,
          animated: true,
        });
      }
      zoomed.current = !zoomed.current;
    }
    lastTap.current = now;
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait']}>
      <View style={styles.root}>
        <ScrollView
          ref={scrollRef}
          style={styles.root}
          contentContainerStyle={{ width, height }}
          maximumZoomScale={Platform.OS === 'ios' ? MAX_ZOOM : 1}
          minimumZoomScale={1}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          bouncesZoom
        >
          <Pressable onPress={onTap} style={{ width, height }}>
            <Image source={{ uri }} style={{ width, height }} resizeMode="contain" accessibilityLabel="Poza contorului" />
          </Pressable>
        </ScrollView>

        <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <View style={styles.flex}>
            {title ? (
              <Text variant="headline" style={styles.light}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text variant="caption1" style={styles.dim} tabular>
                {subtitle}
              </Text>
            ) : null}
          </View>
          <Pressable onPress={onClose} hitSlop={12} style={styles.close} accessibilityRole="button" accessibilityLabel="Închide">
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  flex: { flex: 1 },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  light: { color: '#FFFFFF' },
  dim: { color: 'rgba(255,255,255,0.7)' },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
