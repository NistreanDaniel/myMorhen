import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { PhotoViewer, Text } from '@/components/ui';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTheme } from '@/theme';
import type { ReadingWithConsumption } from '@/types';
import { formatCurrency, formatDate, formatNumber } from '@/utils/formatters';
import { meterPhotoUri } from '@/utils/meterPhotos';

type Props = {
  reading: ReadingWithConsumption;
  unit: string;
  onPress?: () => void;
  onDelete?: () => void;
};

const ACTION_WIDTH = 88;

export function ReadingRow({ reading, unit, onPress, onDelete }: Props) {
  const { colors, spacing } = useTheme();
  const currency = useSettingsStore((s) => s.currency);
  const swipeRef = useRef<SwipeableMethods>(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const photoUri = meterPhotoUri(reading.photo_path);

  const consumptionText =
    reading.consumption == null
      ? 'Prima citire'
      : reading.consumption < 0
        ? 'Consum negativ'
        : `+${formatNumber(reading.consumption, 2)} ${unit}`;

  const body = (
    <Pressable
      onPress={onPress}
      style={[
        styles.row,
        {
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          backgroundColor: colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        },
      ]}
    >
      {photoUri ? (
        <Pressable onPress={() => setPhotoOpen(true)} accessibilityRole="imagebutton" accessibilityLabel="Vezi poza contorului">
          <Image source={{ uri: photoUri }} style={[styles.thumb, { backgroundColor: colors.surfaceMuted }]} />
        </Pressable>
      ) : null}
      <View style={styles.content}>
      <View style={styles.line}>
        <Text variant="caption1" color="secondaryLabel">
          {formatDate(reading.reading_date)}
        </Text>
        <Text variant="headline" style={styles.index}>
          {formatNumber(reading.value, 1)} {unit}
        </Text>
      </View>
      <View style={[styles.line, { marginTop: spacing.xs }]}>
        <Text
          variant="subhead"
          color={reading.consumption != null && reading.consumption < 0 ? 'systemRed' : 'secondaryLabel'}
        >
          {consumptionText}
        </Text>
        {reading.cost != null && reading.cost >= 0 ? (
          <Text variant="subhead" color="secondaryLabel">
            {formatCurrency(reading.cost, currency)}
          </Text>
        ) : null}
      </View>
      {reading.note ? (
        <Text variant="footnote" style={{ marginTop: spacing.xs, color: colors.tertiaryLabel }} numberOfLines={2}>
          {reading.note}
        </Text>
      ) : null}
      </View>
      <PhotoViewer
        uri={photoUri}
        visible={photoOpen}
        onClose={() => setPhotoOpen(false)}
        title={`${formatNumber(reading.value, 2)} ${unit}`}
        subtitle={formatDate(reading.reading_date)}
      />
    </Pressable>
  );

  if (!onPress && !onDelete) {
    return body;
  }

  const renderRightActions = () => (
    <View style={styles.actions}>
      {onPress ? (
        <Pressable
          onPress={() => {
            swipeRef.current?.close();
            onPress();
          }}
          style={[styles.action, { backgroundColor: colors.systemBlue }]}
        >
          <Ionicons name="pencil" size={20} color="#FFFFFF" />
          <Text variant="caption1" style={styles.actionLabel}>
            Editează
          </Text>
        </Pressable>
      ) : null}
      {onDelete ? (
        <Pressable
          onPress={() => {
            swipeRef.current?.close();
            onDelete();
          }}
          style={[styles.action, { backgroundColor: colors.systemRed }]}
        >
          <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
          <Text variant="caption1" style={styles.actionLabel}>
            Șterge
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={renderRightActions}
    >
      {body}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {},
  content: { flex: 1 },
  thumb: { width: 44, height: 44, borderRadius: 10 },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 12,
  },
  index: {
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
  },
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    color: '#FFFFFF',
    marginTop: 2,
  },
});