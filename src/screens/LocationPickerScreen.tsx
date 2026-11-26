import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import type { RouteProp } from '@react-navigation/native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Button, Input, Screen, SheetHeader, Text } from '@/components/ui';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/store/useAppStore';
import { useWeatherStore } from '@/store/useWeatherStore';
import type { GeoResult } from '@/types';
import { useTheme } from '@/theme';

type Route = RouteProp<RootStackParamList, 'LocationPicker'>;

export function LocationPickerScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'LocationPicker'>>();
  const route = useRoute<Route>();
  const locations = useAppStore((s) => s.locations);
  const addLocation = useAppStore((s) => s.addLocation);
  const editLocation = useAppStore((s) => s.editLocation);
  const setActiveLocation = useAppStore((s) => s.setActiveLocation);
  const searchCity = useWeatherStore((s) => s.searchCity);
  const loadWeather = useWeatherStore((s) => s.loadWeather);

  const existing = locations.find((l) => l.id === route.params?.locationId);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoResult[]>([]);
  const [loadingGps, setLoadingGps] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoadingSearch(true);
      void searchCity(query).then((r) => {
        if (!cancelled) {
          setResults(r);
          setLoadingSearch(false);
        }
      });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchCity]);

  const displayedResults = query.trim() ? results : [];

  const saveCoordinates = async (city: string, latitude: number, longitude: number) => {
    setSaving(true);
    try {
      if (existing) {
        await editLocation(existing.id, { city, latitude, longitude });
        await setActiveLocation(existing.id);
      } else {
        const loc = await addLocation({
          name: city,
          city,
          latitude,
          longitude,
        });
        await setActiveLocation(loc.id);
      }
      await loadWeather(latitude, longitude, true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
    }
  };

  const onUseMyLocation = async () => {
    setLoadingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      const places = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      const place = places[0];
      const city = place?.city ?? place?.subregion ?? place?.region ?? 'Locația mea';
      await saveCoordinates(city, position.coords.latitude, position.coords.longitude);
    } finally {
      setLoadingGps(false);
    }
  };

  return (
    <Screen scroll edges={['left', 'right']}>
      <SheetHeader title={existing ? existing.name : 'Locație'} onCancel={() => navigation.goBack()} />
      <View style={{ padding: spacing.lg }}>
        <Button
          label={loadingGps ? 'Se obține locația…' : 'Folosește locația mea'}
          onPress={() => void onUseMyLocation()}
          loading={loadingGps}
          disabled={saving}
        />

        <Text variant="footnote" color="secondaryLabel" style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
          SAU CAUTĂ ORAȘUL
        </Text>
        <Input value={query} onChangeText={setQuery} placeholder="Ex. Chișinău" autoCapitalize="words" />

        {loadingSearch ? <ActivityIndicator style={{ marginTop: spacing.md }} color={colors.systemBlue} /> : null}

        <FlatList
          data={displayedResults}
          keyExtractor={(item) => `${item.latitude}-${item.longitude}-${item.name}`}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                void saveCoordinates(item.name, item.latitude, item.longitude);
              }}
              style={[styles.resultRow, { borderBottomColor: colors.separator }]}
            >
              <Text variant="body">{item.name}</Text>
              <Text variant="footnote" color="secondaryLabel">
                {[item.admin1, item.country].filter(Boolean).join(', ')}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            query.trim() && !loadingSearch ? (
              <Text variant="subhead" color="secondaryLabel" style={{ marginTop: spacing.md }}>
                Niciun rezultat
              </Text>
            ) : undefined
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  resultRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
