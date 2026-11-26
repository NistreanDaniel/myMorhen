import { Ionicons } from '@expo/vector-icons';
import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { format, parse } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, PhotoViewer, SectionHeader, SheetHeader, Text } from '@/components/ui';
import { ReadingFormFields } from '@/components/utility';
import { parseReadingValue, readingFormSchema } from '@/forms/addReadingSchema';
import { useMeterPhotoPicker } from '@/hooks/useMeterPhotoPicker';
import { useRootNavigation } from '@/navigation/hooks';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme';
import type { ReadingWithConsumption } from '@/types';
import { formatDate, formatNumber } from '@/utils/formatters';
import { meterPhotoUri, saveMeterPhoto } from '@/utils/meterPhotos';

type Route = RouteProp<RootStackParamList, 'EditReading'>;

const DATE_FORMAT = 'yyyy-MM-dd';

function findReading(readingsByUtility: Record<string, ReadingWithConsumption[]>, readingId: string) {
  for (const [utilityId, list] of Object.entries(readingsByUtility)) {
    const index = list.findIndex((r) => r.id === readingId);
    if (index >= 0) {
      return { reading: list[index]!, previous: list[index - 1] ?? null, utilityId };
    }
  }
  return null;
}

/** Photo state: keep the stored one, replace it with a new temp file, or remove it. */
type PhotoState = { kind: 'keep' } | { kind: 'new'; uri: string } | { kind: 'removed' };

export function EditReadingScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useRootNavigation();
  const { readingId } = useRoute<Route>().params;
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const utilities = useAppStore((s) => s.utilities);
  const editReading = useAppStore((s) => s.editReading);
  const { takePhoto, pickFromLibrary } = useMeterPhotoPicker();

  const found = findReading(readingsByUtility, readingId);
  const utility = utilities.find((u) => u.id === found?.utilityId);

  const [value, setValue] = useState(() => (found ? String(found.reading.value).replace('.', ',') : ''));
  const [price, setPrice] = useState(() => (found ? String(found.reading.price_at_reading).replace('.', ',') : ''));
  const [readingDate, setReadingDate] = useState(() => found?.reading.reading_date.slice(0, 10) ?? format(new Date(), DATE_FORMAT));
  const [note, setNote] = useState(found?.reading.note ?? '');
  const [photo, setPhoto] = useState<PhotoState>({ kind: 'keep' });
  const [viewerOpen, setViewerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!found || !utility) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.bg }]}>
        <SheetHeader title="Citire" onCancel={() => navigation.goBack()} cancelLabel="Închide" />
        <Text variant="body" color="secondary" style={{ padding: spacing.lg }}>
          Citirea nu a fost găsită.
        </Text>
      </View>
    );
  }

  const { reading, previous } = found;
  const photoUri =
    photo.kind === 'new' ? photo.uri : photo.kind === 'removed' ? null : meterPhotoUri(reading.photo_path);

  const choosePhoto = async (source: 'camera' | 'library') => {
    const uri = source === 'camera' ? await takePhoto() : await pickFromLibrary();
    if (uri) {
      setPhoto({ kind: 'new', uri });
    }
  };

  const commit = async (input: { value: number; reading_date: string; price: number; note: string | null }) => {
    setSaving(true);
    try {
      let photo_path: string | null | undefined;
      if (photo.kind === 'new') {
        photo_path = await saveMeterPhoto(photo.uri, utility.id);
      } else if (photo.kind === 'removed') {
        photo_path = null;
      }
      await editReading(reading.id, {
        value: input.value,
        reading_date: input.reading_date,
        price_at_reading: input.price,
        note: input.note,
        ...(photo_path !== undefined ? { photo_path } : null),
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError('Citirea nu a putut fi salvată.');
    } finally {
      setSaving(false);
    }
  };

  const onSave = () => {
    if (saving) {
      return;
    }
    const parsed = readingFormSchema.safeParse({ value, price, reading_date: readingDate, note });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Verifică datele.');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    const numeric = parseReadingValue(parsed.data.value);
    const input = {
      value: numeric,
      reading_date: parsed.data.reading_date,
      price: parseReadingValue(parsed.data.price),
      note: parsed.data.note?.trim() ? parsed.data.note.trim() : null,
    };
    if (previous && numeric < previous.value) {
      Alert.alert('Index mai mic', 'Indexul este mai mic decât citirea anterioară. Salvezi oricum?', [
        { text: 'Anulează', style: 'cancel' },
        { text: 'Salvează', style: 'destructive', onPress: () => void commit(input) },
      ]);
      return;
    }
    void commit(input);
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      <SheetHeader
        title="Editează citirea"
        onCancel={() => navigation.goBack()}
        actionLabel="Salvează"
        onAction={onSave}
        actionDisabled={saving}
      />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }} keyboardShouldPersistTaps="handled">
          <SectionHeader title={utility.name} />
          <ReadingFormFields
            unit={utility.unit}
            value={value}
            onChangeValue={(next) => {
              setValue(next);
              setError(null);
            }}
            price={price}
            onChangePrice={(next) => {
              setPrice(next);
              setError(null);
            }}
            date={parse(readingDate, DATE_FORMAT, new Date())}
            onChangeDate={(d) => setReadingDate(format(d, DATE_FORMAT))}
            note={note}
            onChangeNote={setNote}
            error={error ?? undefined}
          />

          <SectionHeader title="Poză" />
          <View style={{ marginHorizontal: spacing.lg, gap: spacing.sm }}>
            {photoUri ? (
              <>
                <Pressable
                  onPress={() => setViewerOpen(true)}
                  accessibilityRole="imagebutton"
                  accessibilityLabel="Vezi poza contorului"
                  style={[styles.photo, { borderRadius: spacing.radius.lg, backgroundColor: colors.surfaceMuted }]}
                >
                  <Image source={{ uri: photoUri }} style={styles.photoImage} resizeMode="cover" />
                  <View style={styles.zoomHint}>
                    <Ionicons name="expand" size={14} color="#FFFFFF" />
                  </View>
                </Pressable>
                <View style={styles.actions}>
                  <Button label="Înlocuiește" icon="camera" variant="secondary" style={styles.flex} onPress={() => void choosePhoto('camera')} />
                  <Button label="Șterge" icon="trash-outline" variant="danger" style={styles.flex} onPress={() => setPhoto({ kind: 'removed' })} />
                </View>
              </>
            ) : (
              <View style={styles.actions}>
                <Button label="Fă poza" icon="camera" variant="secondary" style={styles.flex} onPress={() => void choosePhoto('camera')} />
                <Button label="Din galerie" icon="images-outline" variant="secondary" style={styles.flex} onPress={() => void choosePhoto('library')} />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <PhotoViewer
        uri={photoUri}
        visible={viewerOpen}
        onClose={() => setViewerOpen(false)}
        title={`${formatNumber(reading.value, 2)} ${utility.unit}`}
        subtitle={formatDate(reading.reading_date)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  photo: { height: 200, overflow: 'hidden' },
  photoImage: { width: '100%', height: '100%' },
  zoomHint: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: 8 },
});
