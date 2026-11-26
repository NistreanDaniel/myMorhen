import { Ionicons } from '@expo/vector-icons';
import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { format, parse } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CaptureSuccess, MeterNumberInput, PhotoPreview } from '@/components/capture';
import { Button, DateField, PhotoViewer, SheetHeader, Text } from '@/components/ui';
import { parseReadingValue } from '@/forms/addReadingSchema';
import { useGasEstimation } from '@/hooks/useGasEstimation';
import { useMeterPhotoPicker } from '@/hooks/useMeterPhotoPicker';
import { useReadingStatuses } from '@/hooks/useReadingStatuses';
import { useRootNavigation } from '@/navigation/hooks';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/store/useAppStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTheme } from '@/theme';
import { formatCurrency, formatDate, formatNumber } from '@/utils/formatters';
import { saveMeterPhoto } from '@/utils/meterPhotos';
import { isOcrAvailable, recognizeMeterValue, type MeterCandidate } from '@/utils/meterOcr';

type Route = RouteProp<RootStackParamList, 'ReadingCapture'>;

const DATE_FORMAT = 'yyyy-MM-dd';

function toInput(value: number): string {
  return String(value).replace('.', ',');
}

type SavedSummary = { consumption: number | null; cost: number | null };

export function ReadingCaptureScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useRootNavigation();
  const route = useRoute<Route>();
  const { utilityId, queue, total } = route.params;

  const utility = useAppStore((s) => s.utilities.find((u) => u.id === utilityId));
  const readings = useAppStore((s) => s.readingsByUtility[utilityId]);
  const price = useAppStore((s) => s.pricesByUtility[utilityId] ?? 0);
  const addReading = useAppStore((s) => s.addReading);
  const currency = useSettingsStore((s) => s.currency);
  const { due } = useReadingStatuses();
  const { estimation } = useGasEstimation();

  const lastReading = readings?.[readings.length - 1];
  const inputRef = useRef<TextInputInstance>(null);
  const userEdited = useRef(false);

  const [phase, setPhase] = useState<'capture' | 'saved'>('capture');
  const [saved, setSaved] = useState<SavedSummary | null>(null);
  const [value, setValue] = useState('');
  const [ocrFilled, setOcrFilled] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [candidates, setCandidates] = useState<MeterCandidate[]>([]);
  const [readingDate, setReadingDate] = useState(() => format(new Date(), DATE_FORMAT));
  const [viewerOpen, setViewerOpen] = useState(false);
  const [note, setNote] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [saving, setSaving] = useState(false);

  const focusInput = useCallback(() => {
    setTimeout(() => inputRef.current?.focus(), 150);
  }, []);

  const handlePhoto = useCallback(
    async (normalized: string) => {
      setPhotoUri(normalized);
      if (!isOcrAvailable()) {
        focusInput();
        return;
      }
      setScanning(true);
      const result = await recognizeMeterValue(normalized, lastReading?.value ?? null);
      setScanning(false);
      setCandidates(result.candidates);
      if (result.value != null && !userEdited.current) {
        setValue(toInput(result.value));
        setOcrFilled(true);
        void Haptics.selectionAsync();
      } else if (result.value == null) {
        focusInput();
      }
    },
    [focusInput, lastReading?.value],
  );

  const picker = useMeterPhotoPicker();
  const takePhoto = useCallback(async () => {
    const uri = await picker.takePhoto();
    if (uri) {
      await handlePhoto(uri);
    }
  }, [picker, handlePhoto]);

  const pickFromLibrary = useCallback(async () => {
    const uri = await picker.pickFromLibrary();
    if (uri) {
      await handlePhoto(uri);
    }
  }, [picker, handlePhoto]);

  const parsed = useMemo(() => (value.trim() ? parseReadingValue(value) : NaN), [value]);
  const preview = useMemo(() => {
    if (Number.isNaN(parsed) || !lastReading) {
      return null;
    }
    const consumption = parsed - lastReading.value;
    return { consumption, cost: price > 0 && consumption >= 0 ? consumption * price : null };
  }, [parsed, lastReading, price]);

  const nextUtility = useMemo(() => {
    if (queue && queue.length > 0) {
      return useAppStore.getState().utilities.find((u) => u.id === queue[0]) ?? null;
    }
    if (queue) {
      return null; // "Citește toate" finished
    }
    return due.find((d) => d.utility.id !== utilityId)?.utility ?? null;
  }, [queue, due, utilityId]);

  const progress =
    total && queue ? { index: total - queue.length, total } : null;

  const save = useCallback(async () => {
    if (!utility || saving) {
      return;
    }
    if (Number.isNaN(parsed) || parsed <= 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert('Index lipsă', 'Introdu indexul de pe contor.');
      focusInput();
      return;
    }

    const proceed = async () => {
      setSaving(true);
      try {
        const photo_path = photoUri ? await saveMeterPhoto(photoUri, utility.id) : null;
        await addReading({
          utility_id: utility.id,
          value: parsed,
          reading_date: readingDate,
          note: note.trim() || null,
          photo_path,
        });
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSaved({ consumption: preview?.consumption ?? null, cost: preview?.cost ?? null });
        setPhase('saved');
      } catch {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert('Eroare', 'Citirea nu a putut fi salvată.');
      } finally {
        setSaving(false);
      }
    };

    if (lastReading && parsed < lastReading.value) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert('Index mai mic', 'Indexul e mai mic decât citirea anterioară. Salvezi oricum?', [
        { text: 'Corectez', style: 'cancel', onPress: focusInput },
        { text: 'Salvează', style: 'destructive', onPress: () => void proceed() },
      ]);
      return;
    }
    await proceed();
  }, [utility, saving, parsed, photoUri, addReading, readingDate, note, preview, lastReading, focusInput]);

  const goNext = useCallback(() => {
    if (!nextUtility) {
      return;
    }
    navigation.replace('ReadingCapture', {
      utilityId: nextUtility.id,
      queue: queue ? queue.slice(1) : undefined,
      total,
    });
  }, [navigation, nextUtility, queue, total]);

  if (!utility) {
    return (
      <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
        <Text variant="body" color="secondary" style={{ padding: spacing.xl }}>
          Utilitatea nu a fost găsită.
        </Text>
        <Button label="Închide" variant="ghost" onPress={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  const unit = utility.unit;

  if (phase === 'saved') {
    const forecastLabel =
      utility.kind === 'gas' && estimation
        ? `Până la ${formatDate(estimation.periodEnd, 'd MMM')}: ~${formatNumber(estimation.estimatedM3, 0)} m³` +
          (estimation.estimatedCost > 0 ? ` ≈ ${formatCurrency(estimation.estimatedCost, currency)}` : '')
        : null;
    return (
      <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]}>
        <Animated.View entering={FadeIn.duration(200)} style={styles.fill}>
          <CaptureSuccess
            utility={utility}
            consumptionLabel={
              saved?.consumption != null ? `${formatNumber(saved.consumption, 2)} ${unit}` : null
            }
            costLabel={saved?.cost != null ? formatCurrency(saved.cost, currency) : null}
            forecastLabel={forecastLabel}
            next={nextUtility}
            progress={progress}
            onNext={goNext}
            onDone={() => navigation.goBack()}
          />
        </Animated.View>
      </SafeAreaView>
    );
  }

  const readingDateObj = parse(readingDate, DATE_FORMAT, new Date());

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.bg }]} edges={['bottom', 'left', 'right']}>
      <SheetHeader
        title={progress ? `${utility.name} · ${progress.index}/${progress.total}` : utility.name}
        onCancel={() => navigation.goBack()}
        cancelLabel="Închide"
      />

      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <PhotoPreview
            uri={photoUri}
            scanning={scanning}
            onTakePhoto={() => void takePhoto()}
            onOpen={() => setViewerOpen(true)}
            onPickFromLibrary={() => void pickFromLibrary()}
          />

          <View style={{ gap: spacing.sm, alignItems: 'center' }}>
            <MeterNumberInput
              ref={inputRef}
              value={value}
              unit={unit}
              placeholder={lastReading ? toInput(lastReading.value) : '0'}
              invalid={preview != null && preview.consumption < 0}
              onChangeText={(t) => {
                userEdited.current = true;
                setOcrFilled(false);
                setValue(t);
              }}
            />

            {ocrFilled ? (
              <View style={[styles.ocrHint, { backgroundColor: colors.brandSoft }]}>
                <Ionicons name="sparkles" size={12} color={colors.brand} />
                <Text variant="caption1" color="brand">
                  Detectat automat — verifică cifrele
                </Text>
              </View>
            ) : null}

            {candidates.length > 1 ? (
              <View style={styles.chips}>
                {candidates.slice(0, 4).map((c) => {
                  const selected = toInput(c.value) === value;
                  return (
                    <Pressable
                      key={c.value}
                      onPress={() => {
                        userEdited.current = true;
                        setValue(toInput(c.value));
                        void Haptics.selectionAsync();
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? colors.brand : colors.surface,
                          borderColor: selected ? colors.brand : colors.border,
                        },
                      ]}
                    >
                      <Text variant="label" tabular style={{ color: selected ? colors.onBrand : colors.textPrimary }}>
                        {toInput(c.value)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <Text variant="subhead" color="secondary" tabular style={styles.centerText}>
              {lastReading
                ? `Anterior ${formatNumber(lastReading.value, 2)} · ${formatDate(lastReading.reading_date, 'd MMM')}`
                : 'Prima citire — consumul se calculează de la următoarea'}
            </Text>
            {preview ? (
              <Text
                variant="headline"
                tabular
                style={{ color: preview.consumption < 0 ? colors.danger : colors.textPrimary }}
              >
                {preview.consumption >= 0 ? '+' : ''}
                {formatNumber(preview.consumption, 2)} {unit}
                {preview.cost != null ? `  ≈ ${formatCurrency(preview.cost, currency)}` : ''}
              </Text>
            ) : null}
          </View>

          <View style={[styles.dateCard, { backgroundColor: colors.surface, borderRadius: spacing.radius.lg }]}>
            <DateField
              label="Data citirii"
              value={readingDateObj}
              maximumDate={new Date()}
              onChange={(d) => setReadingDate(format(d, DATE_FORMAT))}
            />
          </View>
          <View style={[styles.meta, { gap: spacing.lg }]}>
            {!showNote ? (
              <Pressable onPress={() => setShowNote(true)} hitSlop={8} style={styles.metaItem}>
                <Ionicons name="create-outline" size={16} color={colors.brand} />
                <Text variant="label" color="brand">
                  Notă
                </Text>
              </Pressable>
            ) : null}
          </View>
          {showNote ? (
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Notă (opțional)"
              placeholderTextColor={colors.textTertiary}
              autoFocus
              style={[
                styles.note,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderRadius: spacing.radius.md,
                },
              ]}
            />
          ) : null}

          <View style={styles.spacer} />
          <Button label="Salvează" icon="checkmark" size="lg" loading={saving} onPress={() => void save()} />
          {price <= 0 ? (
            <Pressable onPress={() => navigation.navigate('UtilitySettings', { utilityId })} hitSlop={8}>
              <Text variant="caption1" color="brand" style={styles.centerText}>
                Setează prețul ca să vezi costul →
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <PhotoViewer
        uri={photoUri}
        visible={viewerOpen}
        onClose={() => setViewerOpen(false)}
        title={utility.name}
        subtitle={value ? `${value} ${unit}` : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  dateCard: { overflow: 'hidden' },
  title: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  progress: { width: 36, textAlign: 'right' },
  ocrHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  centerText: { textAlign: 'center' },
  meta: { flexDirection: 'row', justifyContent: 'center' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  note: { borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  spacer: { flex: 1, minHeight: 8 },
});
