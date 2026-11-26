import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

type Props = {
  uri: string | null;
  scanning: boolean;
  onTakePhoto: () => void;
  onPickFromLibrary: () => void;
  /** Opens the full-screen viewer. */
  onOpen?: () => void;
};

export function PhotoPreview({ uri, scanning, onTakePhoto, onPickFromLibrary, onOpen }: Props) {
  const { colors, spacing } = useTheme();

  if (!uri) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.surfaceMuted, borderRadius: spacing.radius.xl }]}>
        <Pressable onPress={onTakePhoto} style={styles.emptyMain} accessibilityRole="button">
          <View style={[styles.camIcon, { backgroundColor: colors.brand }]}>
            <Ionicons name="camera" size={26} color={colors.onBrand} />
          </View>
          <Text variant="headline">Fă poza contorului</Text>
          <Text variant="footnote" color="secondary">
            Indexul se completează automat
          </Text>
        </Pressable>
        <Pressable onPress={onPickFromLibrary} hitSlop={8} style={styles.library}>
          <Ionicons name="images-outline" size={16} color={colors.brand} />
          <Text variant="label" color="brand">
            Din galerie
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.photoWrap, { borderRadius: spacing.radius.xl }]}>
      <Pressable onPress={onOpen} disabled={!onOpen} accessibilityRole="imagebutton" accessibilityLabel="Vezi poza contorului">
        <Image source={{ uri }} style={styles.photo} resizeMode="cover" />
      </Pressable>
      {scanning ? (
        <View style={styles.scanOverlay}>
          <ActivityIndicator color="#FFFFFF" />
          <Text variant="label" style={styles.onPhoto}>
            Se citește indexul…
          </Text>
        </View>
      ) : null}
      <Pressable
        onPress={onTakePhoto}
        style={[styles.retake, { borderRadius: spacing.radius.pill }]}
        accessibilityRole="button"
        accessibilityLabel="Refă poza"
      >
        <Ionicons name="refresh" size={14} color="#FFFFFF" />
        <Text variant="caption1" style={styles.onPhoto}>
          Refă
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { height: 200, alignItems: 'center', justifyContent: 'center' },
  emptyMain: { alignItems: 'center', gap: 6 },
  camIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  library: { position: 'absolute', bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 6 },
  photoWrap: { height: 220, overflow: 'hidden', backgroundColor: '#000' },
  photo: { width: '100%', height: '100%' },
  scanOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  onPhoto: { color: '#FFFFFF' },
  retake: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
});
