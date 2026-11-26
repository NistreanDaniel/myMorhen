import type { RouteProp } from '@react-navigation/native';
import { useRoute } from '@react-navigation/native';
import { format } from 'date-fns';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { InsetGroupedList, ListRow, SectionHeader, SheetHeader, Text } from '@/components/ui';
import { UtilityReminderSection } from '@/components/utility';
import { PriceSuggestionCard } from '@/components/utility/PriceSuggestionCard';
import { listPriceHistory } from '@/db';
import { parseReadingValue } from '@/forms/addReadingSchema';
import { useUtilityReminder } from '@/hooks/useUtilityReminder';
import { useRootNavigation } from '@/navigation/hooks';
import type { RootStackParamList } from '@/navigation/types';
import { useActiveLocation } from '@/hooks/useActiveLocation';
import { useAppStore } from '@/store/useAppStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTheme } from '@/theme';
import { UNIT_PRESETS, type PriceHistory } from '@/types';
import { formatCurrency, formatDate } from '@/utils/formatters';

type Route = RouteProp<RootStackParamList, 'UtilitySettings'>;

const OTHER_UNIT = '__other__';

function priceToInput(price: number): string {
  return price > 0 ? String(price).replace('.', ',') : '';
}

/** Everything set once per utility: unit price, monthly reminder, name and unit. Native sheet. */
export function UtilitySettingsScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useRootNavigation();
  const { utilityId } = useRoute<Route>().params;
  const utility = useAppStore((s) => s.utilities.find((u) => u.id === utilityId));
  const currentPrice = useAppStore((s) => s.pricesByUtility[utilityId] ?? 0);
  const setUtilityPrice = useAppStore((s) => s.setUtilityPrice);
  const editUtility = useAppStore((s) => s.editUtility);
  const currency = useSettingsStore((s) => s.currency);
  const reminderState = useUtilityReminder(utilityId, utility?.name);
  const { activeLocation } = useActiveLocation();

  const [priceInput, setPriceInput] = useState(() => priceToInput(currentPrice));
  const [history, setHistory] = useState<PriceHistory[]>([]);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [name, setName] = useState(utility?.name ?? '');
  const isPreset = utility ? (UNIT_PRESETS as readonly string[]).includes(utility.unit) : true;
  const [unitChoice, setUnitChoice] = useState(isPreset ? (utility?.unit ?? UNIT_PRESETS[0]) : OTHER_UNIT);
  const [customUnit, setCustomUnit] = useState(isPreset ? '' : (utility?.unit ?? ''));

  useEffect(() => {
    let cancelled = false;
    void listPriceHistory(utilityId).then((rows) => {
      if (!cancelled) {
        setHistory(rows.filter((r) => r.price > 0));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [utilityId, historyVersion]);

  const savePrice = useCallback(async () => {
    const trimmed = priceInput.trim();
    if (!trimmed) {
      return;
    }
    const next = parseReadingValue(trimmed);
    if (Number.isNaN(next) || next < 0) {
      Alert.alert('Preț invalid', 'Introdu un număr, de ex. 12,50.');
      return;
    }
    if (Math.abs(next - currentPrice) < 1e-9) {
      return;
    }
    await setUtilityPrice(utilityId, next, format(new Date(), 'yyyy-MM-dd'));
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setHistoryVersion((v) => v + 1);
  }, [priceInput, currentPrice, setUtilityPrice, utilityId]);

  const applyTariff = useCallback(
    async (price: number, effectiveFrom: string) => {
      const today = format(new Date(), 'yyyy-MM-dd');
      // Past effective date is fine: readings keep their own price_at_reading.
      await setUtilityPrice(utilityId, price, effectiveFrom && effectiveFrom <= today ? effectiveFrom : today);
      setPriceInput(priceToInput(price));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setHistoryVersion((v) => v + 1);
    },
    [setUtilityPrice, utilityId],
  );

  const saveIdentity = useCallback(
    async (nextName: string, nextUnit: string) => {
      if (!utility) {
        return;
      }
      const n = nextName.trim();
      const u = nextUnit.trim();
      if (!n || !u || (n === utility.name && u === utility.unit)) {
        return;
      }
      try {
        await editUtility(utility.id, { name: n, unit: u });
      } catch {
        Alert.alert('Eroare', 'Utilitatea nu a putut fi actualizată.');
      }
    },
    [editUtility, utility],
  );

  if (!utility) {
    return null;
  }

  const unit = unitChoice === OTHER_UNIT ? customUnit : unitChoice;

  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      <SheetHeader
        title={utility.name}
        actionLabel="Gata"
        onAction={() => {
          void savePrice();
          void saveIdentity(name, unit);
          navigation.goBack();
        }}
      />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }} keyboardShouldPersistTaps="handled">
          <SectionHeader title="Preț pe unitate" />
          <InsetGroupedList>
            <View style={[styles.inputRow, { paddingHorizontal: spacing.lg, minHeight: spacing.rowHeight }]}>
              <Text variant="body">Preț curent</Text>
              <TextInput
                value={priceInput}
                onChangeText={setPriceInput}
                onEndEditing={() => void savePrice()}
                onSubmitEditing={() => void savePrice()}
                keyboardType="decimal-pad"
                returnKeyType="done"
                placeholder="0,00"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.textPrimary }]}
              />
              <Text variant="body" color="secondary">
                {currency}/{utility.unit}
              </Text>
            </View>
          </InsetGroupedList>
          <Text variant="footnote" color="secondary" style={{ marginHorizontal: spacing.lg, marginBottom: spacing.sm }}>
            Se aplică automat citirilor de azi înainte. Citirile vechi își păstrează prețul.
          </Text>
          <PriceSuggestionCard
            utility={utility}
            onApply={(price, from) => void applyTariff(price, from)}
            onSetCity={() =>
              activeLocation
                ? navigation.navigate('LocationPicker', { locationId: activeLocation.id })
                : navigation.navigate('LocationPicker')
            }
          />
          {history.length > 1 ? (
            <InsetGroupedList>
              {history.slice(0, 6).map((h) => (
                <ListRow key={h.id} label={`din ${formatDate(h.effective_from)}`} value={formatCurrency(h.price, currency)} />
              ))}
            </InsetGroupedList>
          ) : null}

          <SectionHeader title="Reminder" />
          <UtilityReminderSection state={reminderState} />

          <SectionHeader title="Nume și unitate" />
          <InsetGroupedList>
            <View style={[styles.inputRow, { paddingHorizontal: spacing.lg, minHeight: spacing.rowHeight }]}>
              <Text variant="body">Nume</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                onEndEditing={() => void saveIdentity(name, unit)}
                autoCapitalize="sentences"
                returnKeyType="done"
                placeholder="Nume"
                placeholderTextColor={colors.textTertiary}
                style={[styles.input, { color: colors.textPrimary }]}
              />
            </View>
          </InsetGroupedList>
          <View style={[styles.chips, { paddingHorizontal: spacing.lg, marginBottom: spacing.md }]}>
            {[...UNIT_PRESETS, OTHER_UNIT].map((u) => {
              const selected = unitChoice === u;
              return (
                <Pressable
                  key={u}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setUnitChoice(u);
                    if (u !== OTHER_UNIT) {
                      void saveIdentity(name, u);
                    }
                  }}
                  style={[styles.chip, { backgroundColor: selected ? colors.brand : colors.surfaceMuted }]}
                >
                  <Text variant="label" style={{ color: selected ? colors.onBrand : colors.textPrimary }}>
                    {u === OTHER_UNIT ? 'Altele' : u}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {unitChoice === OTHER_UNIT ? (
            <InsetGroupedList>
              <View style={[styles.inputRow, { paddingHorizontal: spacing.lg, minHeight: spacing.rowHeight }]}>
                <Text variant="body">Unitate</Text>
                <TextInput
                  value={customUnit}
                  onChangeText={setCustomUnit}
                  onEndEditing={() => void saveIdentity(name, customUnit)}
                  autoCapitalize="none"
                  placeholder="ex. MWh"
                  placeholderTextColor={colors.textTertiary}
                  style={[styles.input, { color: colors.textPrimary }]}
                />
              </View>
            </InsetGroupedList>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { flex: 1, textAlign: 'right', fontSize: 16, paddingVertical: 10, fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
