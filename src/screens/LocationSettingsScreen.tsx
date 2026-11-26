import * as Haptics from 'expo-haptics';
import { useLayoutEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { InsetGroupedList, Input, ListRow, Screen, SectionHeader, Text } from '@/components/ui';
import type { RootStackParamList } from '@/navigation/types';
import { useRootNavigation } from '@/navigation/hooks';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme';

type Route = RouteProp<RootStackParamList, 'LocationSettings'>;

export function LocationSettingsScreen() {
  const { spacing } = useTheme();
  const route = useRoute<Route>();
  const stackNav = useNavigation<NativeStackNavigationProp<RootStackParamList, 'LocationSettings'>>();
  const rootNav = useRootNavigation();
  const locations = useAppStore((s) => s.locations);
  const editLocation = useAppStore((s) => s.editLocation);
  const removeLocation = useAppStore((s) => s.removeLocation);
  const setActiveLocation = useAppStore((s) => s.setActiveLocation);

  const location = locations.find((l) => l.id === route.params.locationId);
  const [name, setName] = useState(location?.name ?? '');

  useLayoutEffect(() => {
    stackNav.setOptions({ title: location?.name ?? 'Locație' });
  }, [stackNav, location?.name]);

  if (!location) {
    return (
      <Screen underNativeHeader>
        <Text variant="body" color="secondaryLabel" style={{ padding: spacing.lg }}>
          Locația nu a fost găsită.
        </Text>
      </Screen>
    );
  }

  const onRename = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    await editLocation(location.id, { name: trimmed });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    stackNav.setOptions({ title: trimmed });
  };

  const onDelete = () => {
    Alert.alert('Șterge locația', 'Toate utilitățile și citirile asociate vor fi șterse.', [
      { text: 'Anulează', style: 'cancel' },
      {
        text: 'Șterge',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            await removeLocation(location.id);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            rootNav.goBack();
          })();
        },
      },
    ]);
  };

  return (
    <Screen scroll underNativeHeader>
      <SectionHeader title="Detalii" />
      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
        <Input value={name} onChangeText={setName} placeholder="Nume locație" />
      </View>
      <InsetGroupedList>
        <ListRow label="Salvează numele" onPress={() => void onRename()} />
        <ListRow
          label="Coordonate & oraș"
          value={location.city ?? 'Nesetat'}
          onPress={() => rootNav.navigate('LocationPicker', { locationId: location.id })}
        />
        <ListRow
          label="Setează ca activă"
          onPress={() => {
            void setActiveLocation(location.id);
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        />
        <ListRow label="Șterge locația" destructive onPress={onDelete} showChevron={false} />
      </InsetGroupedList>
    </Screen>
  );
}
