import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import { File } from 'expo-file-system';
import Constants from 'expo-constants';
import { Alert, View } from 'react-native';

import { UpdateCheckRow } from '@/components/settings/UpdateCheckRow';
import { InsetGroupedList, ListRow, Screen, SectionHeader } from '@/components/ui';
import { resetDatabase } from '@/db/reset';
import { useRootNavigation } from '@/navigation/hooks';
import { useAppStore } from '@/store/useAppStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type { ThemePreference } from '@/types';
import { useTheme } from '@/theme';
import { exportBackup, importBackup } from '@/utils/backup';

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Automat',
  light: 'Deschis',
  dark: 'Întunecat',
};

export function SettingsScreen() {
  const { spacing } = useTheme();
  const navigation = useRootNavigation();
  const location = useAppStore((s) => s.locations[0]);
  const utilities = useAppStore((s) => s.utilities);
  const hydrate = useAppStore((s) => s.hydrate);

  const theme = useSettingsStore((s) => s.theme);
  const currency = useSettingsStore((s) => s.currency);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const pickTheme = () => {
    Alert.alert('Temă', undefined, [
      { text: 'Automat', onPress: () => setTheme('system') },
      { text: 'Deschis', onPress: () => setTheme('light') },
      { text: 'Întunecat', onPress: () => setTheme('dark') },
      { text: 'Anulează', style: 'cancel' },
    ]);
  };

  const onExport = async () => {
    try {
      await exportBackup();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Eroare', 'Exportul a eșuat.');
    }
  };

  const onImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) {
        return;
      }
      const file = new File(result.assets[0].uri);
      const json = await file.text();
      await importBackup(json);
      await hydrate();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Import reușit', 'Datele au fost restaurate.');
    } catch {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Eroare', 'Importul a eșuat.');
    }
  };

  const onReset = () => {
    Alert.alert(
      'Resetează datele',
      'Locația, citirile și prețurile vor fi șterse. Acțiunea nu poate fi anulată.',
      [
        { text: 'Anulează', style: 'cancel' },
        {
          text: 'Resetează',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              await resetDatabase();
              await hydrate();
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            })();
          },
        },
      ],
    );
  };

  return (
    <Screen scroll inTab>
      <SectionHeader title="Locație" />
      <InsetGroupedList>
        {location ? (
          <ListRow
            label={location.name}
            value={location.city ?? 'Oraș nesetat'}
            onPress={() => navigation.navigate('LocationSettings', { locationId: location.id })}
          />
        ) : (
          <ListRow label="Adaugă locația" onPress={() => navigation.navigate('LocationPicker', undefined)} />
        )}
      </InsetGroupedList>

      <SectionHeader title="Notificări" />
      <InsetGroupedList>
        <ListRow label="Notificări" onPress={() => navigation.navigate('Notifications')} />
      </InsetGroupedList>

      <SectionHeader title="Utilități" />
      <InsetGroupedList>
        <ListRow
          label="Gestionare utilități"
          value={`${utilities.length} active`}
          onPress={() => navigation.navigate('ManageUtilities')}
        />
      </InsetGroupedList>

      <SectionHeader title="Preferințe" />
      <InsetGroupedList>
        <ListRow label="Temă" value={THEME_LABELS[theme]} onPress={pickTheme} />
        <ListRow label="Valută" value={currency} showChevron={false} />
      </InsetGroupedList>

      <SectionHeader title="Date" />
      <InsetGroupedList>
        <ListRow label="Export backup" onPress={() => void onExport()} />
        <ListRow label="Import backup" onPress={() => void onImport()} />
        <ListRow label="Resetează aplicația" destructive onPress={onReset} showChevron={false} />
      </InsetGroupedList>

      <SectionHeader title="Despre" />
      <InsetGroupedList>
        <ListRow label="MyMorhen" value={`v${Constants.expoConfig?.version ?? '1.0.0'}`} showChevron={false} />
        <ListRow label="Date locale SQLite" value="Fără cloud" showChevron={false} />
        <UpdateCheckRow />
      </InsetGroupedList>

      <View style={{ height: spacing.xxl }} />
    </Screen>
  );
}
