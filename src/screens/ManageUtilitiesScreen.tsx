import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRef } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { EmptyState, InsetGroupedList, ListRow, Screen, SectionHeader, Text } from '@/components/ui';
import { useRootNavigation } from '@/navigation/hooks';
import { useAppStore } from '@/store/useAppStore';
import type { Utility } from '@/types';
import { utilityColor, utilityIcon } from '@/types';
import { useTheme } from '@/theme';

const DELETE_WIDTH = 88;

type RowProps = {
  utility: Utility;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function UtilityRow({ utility, onPress, onEdit, onDelete }: RowProps) {
  const { colors, spacing } = useTheme();
  const swipeRef = useRef<SwipeableMethods>(null);
  const accent = utilityColor(utility);

  const renderRightActions = () => (
    <View style={styles.actions}>
      <Pressable
        onPress={() => {
          swipeRef.current?.close();
          onEdit();
        }}
        style={[styles.deleteAction, { backgroundColor: colors.systemBlue }]}
      >
        <Ionicons name="pencil" size={20} color="#FFFFFF" />
        <Text variant="caption1" style={styles.deleteLabel}>
          Editează
        </Text>
      </Pressable>
      <Pressable
        onPress={() => {
          swipeRef.current?.close();
          onDelete();
        }}
        style={[styles.deleteAction, { backgroundColor: colors.systemRed }]}
      >
        <Ionicons name="trash-outline" size={22} color="#FFFFFF" />
        <Text variant="caption1" style={styles.deleteLabel}>
          Șterge
        </Text>
      </Pressable>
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
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        style={[
          styles.row,
          { minHeight: spacing.rowHeight, paddingHorizontal: spacing.lg, backgroundColor: colors.systemBackground },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: `${accent}22` }]}>
          <Ionicons name={utilityIcon(utility)} size={18} color={accent} />
        </View>
        <Text variant="body" style={styles.label} numberOfLines={1}>
          {utility.name}
        </Text>
        <Text variant="body" color="secondaryLabel" style={styles.unit}>
          {utility.unit}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={colors.systemGray2} />
      </Pressable>
    </ReanimatedSwipeable>
  );
}

export function ManageUtilitiesScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useRootNavigation();
  const utilities = useAppStore((s) => s.utilities);
  const activeLocationId = useAppStore((s) => s.activeLocationId);
  const removeUtility = useAppStore((s) => s.removeUtility);

  const confirmDelete = (utility: Utility) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      `Șterge „${utility.name}”`,
      'Se șterg și toate citirile, istoricul prețurilor și reminder-ul acestei utilități. Acțiunea nu poate fi anulată.',
      [
        { text: 'Anulează', style: 'cancel' },
        {
          text: 'Șterge',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await removeUtility(utility.id);
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              } catch {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                Alert.alert('Eroare', 'Utilitatea nu a putut fi ștearsă.');
              }
            })();
          },
        },
      ],
    );
  };

  if (!activeLocationId) {
    return (
      <Screen underNativeHeader>
        <EmptyState
          icon="home-outline"
          title="Nicio locație activă"
          message="Adaugă o locație din Setări înainte de a gestiona utilitățile."
        />
      </Screen>
    );
  }

  return (
    <Screen scroll underNativeHeader>
      <SectionHeader title="Utilități active" />
      {utilities.length === 0 ? (
        <EmptyState
          icon="cube-outline"
          title="Nicio utilitate"
          message="Adaugă prima utilitate pentru această locație."
          actionLabel="Adaugă utilitate"
          onAction={() => navigation.navigate('AddUtility')}
        />
      ) : (
        <InsetGroupedList>
          {utilities.map((utility) => (
            <UtilityRow
              key={utility.id}
              utility={utility}
              onPress={() => navigation.navigate('UtilityDetail', { utilityId: utility.id })}
              onEdit={() => navigation.navigate('UtilitySettings', { utilityId: utility.id })}
              onDelete={() => confirmDelete(utility)}
            />
          ))}
        </InsetGroupedList>
      )}

      <InsetGroupedList>
        <ListRow
          label="Adaugă utilitate"
          accessory={<Ionicons name="add-circle" size={22} color={colors.systemGreen} />}
          showChevron={false}
          onPress={() => navigation.navigate('AddUtility')}
        />
      </InsetGroupedList>

      <Text variant="footnote" color="secondaryLabel" style={{ marginHorizontal: spacing.lg }}>
        Glisează spre stânga pentru a edita sau șterge. Apasă pe o utilitate pentru preț, citiri și reminder.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  label: {
    flex: 1,
  },
  unit: {
    marginRight: 6,
  },
  actions: {
    flexDirection: 'row',
  },
  deleteAction: {
    width: DELETE_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteLabel: {
    color: '#FFFFFF',
    marginTop: 2,
  },
});
