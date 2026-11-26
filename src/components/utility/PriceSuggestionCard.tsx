import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useTariffSuggestion } from '@/hooks/useTariffSuggestion';
import { useTheme } from '@/theme';
import type { Utility } from '@/types';
import { formatDate, formatNumber } from '@/utils/formatters';
import type { TariffSuggestion } from '@/utils/tariffMatch';

type Props = {
  utility: Utility;
  onApply: (price: number, effectiveFrom: string) => void;
  onSetCity: () => void;
};

function priceLabel(s: TariffSuggestion, unit: string): string {
  return `${formatNumber(s.suggestedPrice, s.suggestedPrice < 10 ? 3 : 2)} MDL/${unit}`;
}

/**
 * Suggests the regulated tariff from the tariff table (official source + date shown).
 * Never applies anything by itself — the user taps "Folosește".
 */
export function PriceSuggestionCard({ utility, onApply, onSetCity }: Props) {
  const { colors, spacing } = useTheme();
  const { current, upcoming, city, alreadySet, updatedAt } = useTariffSuggestion(utility);

  if (utility.kind === 'custom' || (current.length === 0 && upcoming.length === 0 && city)) {
    return null;
  }

  if (current.length === 0 && upcoming.length === 0) {
    return (
      <Pressable onPress={onSetCity} style={{ marginHorizontal: spacing.lg, marginBottom: spacing.md }}>
        <Text variant="footnote" color="brand">
          Setează orașul locației ca să căutăm tariful →
        </Text>
      </Pressable>
    );
  }

  return (
    <Card style={{ marginHorizontal: spacing.lg, marginBottom: spacing.md, gap: spacing.md }}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: colors.brandSoft }]}>
          <Ionicons name="sparkles" size={16} color={colors.brand} />
        </View>
        <View style={styles.flex}>
          <Text variant="headline">{alreadySet ? 'Prețul corespunde tarifului' : 'Tarif găsit'}</Text>
          <Text variant="caption1" color="secondary">
            Tabel tarife actualizat {formatDate(updatedAt)}
          </Text>
        </View>
      </View>

      {current.map((s) => (
        <View key={`${s.tariff.provider}|${s.tariff.regionLabel}`} style={[styles.row, { borderTopColor: colors.border }]}>
          <View style={styles.flex}>
            <Text variant="title3" tabular>
              {priceLabel(s, utility.unit)}
            </Text>
            <Text variant="caption1" color="secondary">
              {s.tariff.provider}
              {s.tariff.regionLabel ? ` · ${s.tariff.regionLabel}` : ''}
              {s.tariff.effectiveFrom ? ` · din ${formatDate(s.tariff.effectiveFrom)}` : ''}
            </Text>
            {s.tariff.components ? (
              <Text variant="caption1" color="tertiary" tabular>
                {s.tariff.components.map((c) => `${c.label} ${formatNumber(c.price, 2)}`).join(' + ')}
              </Text>
            ) : null}
            {s.excludesVat ? (
              <Text variant="caption1" color="warning">
                Preț fără TVA — dacă factura ta include TVA, ajustează după factură.
              </Text>
            ) : null}
            <Pressable onPress={() => void Linking.openURL(s.tariff.sourceUrl)} hitSlop={6}>
              <Text variant="caption1" color="brand" numberOfLines={2}>
                {s.tariff.source} ↗
              </Text>
            </Pressable>
          </View>
          <Button
            label="Folosește"
            variant="secondary"
            onPress={() => onApply(s.suggestedPrice, s.tariff.effectiveFrom ?? '')}
          />
        </View>
      ))}

      {upcoming.length > 0 ? (
        <View style={[styles.upcoming, { backgroundColor: colors.warningSoft }]}>
          <Ionicons name="time-outline" size={14} color={colors.warning} />
          <Text variant="caption1" style={[styles.flex, { color: colors.textPrimary }]}>
            Tarife noi aprobate, încă neintrate în vigoare:{' '}
            {upcoming.map((s) => `${s.tariff.provider} ${priceLabel(s, utility.unit)}`).join(', ')}.
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  upcoming: { flexDirection: 'row', gap: 6, padding: 10, borderRadius: 12 },
});
