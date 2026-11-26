import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { Input, InsetGroupedList, ListRow, SectionHeader, SheetHeader, Text } from '@/components/ui';
import { formatReminderTime, ReminderScheduleFields } from '@/components/utility/ReminderScheduleFields';
import { hasUtilityOfKind } from '@/db';
import {
  DEFAULT_REMINDER_DAY,
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_MINUTE,
  saveUtilityReminder,
} from '@/hooks/useUtilityReminder';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/store/useAppStore';
import type { UtilityKind } from '@/types';
import { UNIT_PRESETS, UTILITY_COLORS, UTILITY_ICONS, UTILITY_KINDS, UTILITY_LABELS, UTILITY_UNITS } from '@/types';
import { useTheme } from '@/theme';

const OTHER_UNIT = '__other__';

type ChipProps = {
  label: string;
  selected: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  tint?: string;
  onPress: () => void;
};

function Chip({ label, selected, icon, tint, onPress }: ChipProps) {
  const { colors } = useTheme();
  const bg = selected ? (tint ?? colors.systemBlue) : colors.systemGray6;
  const fg = selected ? '#FFFFFF' : colors.label;
  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={[styles.chip, { backgroundColor: bg }]}
    >
      {icon ? <Ionicons name={icon} size={16} color={fg} style={styles.chipIcon} /> : null}
      <Text variant="subhead" style={{ color: fg }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function AddUtilityScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'AddUtility'>>();
  const activeLocationId = useAppStore((s) => s.activeLocationId);
  const addUtility = useAppStore((s) => s.addUtility);

  const [kind, setKind] = useState<UtilityKind>('custom');
  const [name, setName] = useState('');
  const [unitChoice, setUnitChoice] = useState<string>(UNIT_PRESETS[0]);
  const [customUnit, setCustomUnit] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [day, setDay] = useState<number>(DEFAULT_REMINDER_DAY);
  const [hour, setHour] = useState<number>(DEFAULT_REMINDER_HOUR);
  const [minute, setMinute] = useState<number>(DEFAULT_REMINDER_MINUTE);
  const [saving, setSaving] = useState(false);

  const unit = unitChoice === OTHER_UNIT ? customUnit.trim() : unitChoice;
  const canSave = name.trim().length > 0 && unit.length > 0 && !saving && Boolean(activeLocationId);

  const selectKind = (next: UtilityKind) => {
    setKind(next);
    if (next === 'custom') {
      return;
    }
    // Prefill from the system preset; user can still override both fields.
    setName(UTILITY_LABELS[next]);
    const presetUnit = UTILITY_UNITS[next];
    if ((UNIT_PRESETS as readonly string[]).includes(presetUnit)) {
      setUnitChoice(presetUnit);
    } else {
      setUnitChoice(OTHER_UNIT);
      setCustomUnit(presetUnit);
    }
  };

  const onSave = useCallback(async () => {
    if (!activeLocationId || !canSave) {
      return;
    }
    setSaving(true);
    try {
      if (await hasUtilityOfKind(activeLocationId, kind)) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        Alert.alert(
          'Utilitate existentă',
          `Această locație are deja „${UTILITY_LABELS[kind]}”. Alege categoria „Alta” dacă vrei un contor suplimentar.`,
        );
        return;
      }

      const utility = await addUtility({
        location_id: activeLocationId,
        name: name.trim(),
        unit,
        kind,
      });

      let permissionDenied = false;
      if (reminderEnabled) {
        const saved = await saveUtilityReminder(utility.id, utility.name, {
          enabled: true,
          day_of_month: day,
          hour,
          minute,
        });
        permissionDenied = !saved.enabled;
      }

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (permissionDenied) {
        Alert.alert(
          'Utilitate adăugată',
          'Reminder-ul nu a putut fi activat: permite notificările din Setările iOS.',
          [{ text: 'OK', onPress: () => navigation.goBack() }],
        );
        return;
      }
      navigation.goBack();
    } catch {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Eroare', 'Utilitatea nu a putut fi salvată.');
    } finally {
      setSaving(false);
    }
  }, [activeLocationId, canSave, kind, name, unit, reminderEnabled, day, hour, minute, addUtility, navigation]);

  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      <SheetHeader
        title="Adaugă utilitate"
        onCancel={() => navigation.goBack()}
        actionLabel="Adaugă"
        onAction={() => void onSave()}
        actionDisabled={!canSave || saving}
      />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <SectionHeader title="Categorie" />
          <View style={[styles.chips, { paddingHorizontal: spacing.lg, marginBottom: spacing.md }]}>
            {UTILITY_KINDS.map((k) => (
              <Chip
                key={k}
                label={UTILITY_LABELS[k]}
                icon={UTILITY_ICONS[k]}
                tint={UTILITY_COLORS[k]}
                selected={kind === k}
                onPress={() => selectKind(k)}
              />
            ))}
          </View>

          <SectionHeader title="Nume" />
          <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
            <Input
              value={name}
              onChangeText={setName}
              placeholder="ex. Apă rece, Încălzire, Contor garaj"
              autoCapitalize="sentences"
              returnKeyType="done"
            />
          </View>

          <SectionHeader title="Unitate de măsură" />
          <View style={[styles.chips, { paddingHorizontal: spacing.lg, marginBottom: spacing.sm }]}>
            {UNIT_PRESETS.map((u) => (
              <Chip key={u} label={u} selected={unitChoice === u} onPress={() => setUnitChoice(u)} />
            ))}
            <Chip label="Altele" selected={unitChoice === OTHER_UNIT} onPress={() => setUnitChoice(OTHER_UNIT)} />
          </View>
          {unitChoice === OTHER_UNIT ? (
            <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
              <Input
                value={customUnit}
                onChangeText={setCustomUnit}
                placeholder="ex. MWh, litri"
                autoCapitalize="none"
                returnKeyType="done"
              />
            </View>
          ) : (
            <View style={{ height: spacing.sm }} />
          )}

          <SectionHeader title="Reminder lunar" />
          <InsetGroupedList>
            <ListRow
              label="Reminder lunar"
              showChevron={false}
              accessory={
                <Switch
                  value={reminderEnabled}
                  onValueChange={(v) => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setReminderEnabled(v);
                  }}
                  trackColor={{ true: colors.success }}
                />
              }
            />
            {reminderEnabled ? (
              <ReminderScheduleFields
                day={day}
                hour={hour}
                minute={minute}
                onChange={(d, h, m) => {
                  setDay(d);
                  setHour(h);
                  setMinute(m);
                }}
              />
            ) : null}
          </InsetGroupedList>

          <Text variant="footnote" color="secondaryLabel" style={{ marginHorizontal: spacing.lg, marginTop: -spacing.xs }}>
            {reminderEnabled
              ? `Vei primi „Înregistrează datele” pe data de ${day} a lunii, la ${formatReminderTime(hour, minute)}. Poți schimba oricând din setările utilității.`
              : 'Poți activa reminder-ul mai târziu din pagina utilității.'}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
  },
  chipIcon: {
    marginRight: 6,
  },
});
