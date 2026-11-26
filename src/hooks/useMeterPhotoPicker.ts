import * as ImagePicker from 'expo-image-picker';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { normalizeMeterPhoto } from '@/utils/meterPhotos';

/**
 * Camera / library access for meter photos. Each call resolves to a downscaled temporary URI,
 * or null when cancelled or denied — persist it with `saveMeterPhoto` when the reading is saved.
 */
export function useMeterPhotoPicker() {
  const takePhoto = useCallback(async (): Promise<string | null> => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Fără acces la cameră', 'Poți introduce indexul manual sau permite accesul din Setări.');
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.9 });
    if (result.canceled || !result.assets[0]) {
      return null;
    }
    return normalizeMeterPhoto(result.assets[0].uri);
  }, []);

  const pickFromLibrary = useCallback(async (): Promise<string | null> => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (result.canceled || !result.assets[0]) {
      return null;
    }
    return normalizeMeterPhoto(result.assets[0].uri);
  }, []);

  return { takePhoto, pickFromLibrary };
}
