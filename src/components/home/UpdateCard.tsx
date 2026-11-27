import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useAppUpdate, useForegroundUpdateCheck } from '@/hooks/useAppUpdate';
import { useTheme } from '@/theme';

/** Shown on Home once an over-the-air update has been downloaded and only needs a restart. */
export function UpdateCard() {
  const { colors } = useTheme();
  const { isUpdatePending, restart } = useAppUpdate();
  useForegroundUpdateCheck();

  if (!isUpdatePending) {
    return null;
  }

  return (
    <Card style={[styles.card, { backgroundColor: colors.brandSoft, borderColor: colors.brandSoft }]}>
      <Ionicons name="sparkles" size={22} color={colors.brand} />
      <View style={styles.flex}>
        <Text variant="headline">Actualizare disponibilă</Text>
        <Text variant="footnote" color="secondary" style={styles.subtitle}>
          Repornește ca să o aplici.
        </Text>
      </View>
      <Button label="Repornește" onPress={() => void restart().catch(() => undefined)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  subtitle: { marginTop: 2 },
});
