import { Alert } from 'react-native';

import { ListRow } from '@/components/ui';
import { updatesAvailable, useAppUpdate } from '@/hooks/useAppUpdate';

/** Settings → Despre: manual update check; becomes "restart" once an update is downloaded. */
export function UpdateCheckRow() {
  const { isUpdatePending, isBusy, restart, checkNow } = useAppUpdate();

  const askRestart = () => {
    Alert.alert('Actualizare disponibilă', 'Repornește aplicația ca să o aplici.', [
      { text: 'Mai târziu', style: 'cancel' },
      { text: 'Repornește', onPress: () => void restart().catch(() => undefined) },
    ]);
  };

  const onPress = async () => {
    if (!updatesAvailable) {
      Alert.alert('Indisponibil', 'Actualizările nu pot fi verificate în development.');
      return;
    }
    if (isUpdatePending) {
      askRestart();
      return;
    }
    if (isBusy) {
      return;
    }
    try {
      if ((await checkNow()) === 'ready') {
        askRestart();
      } else {
        Alert.alert('Ești la zi', 'Ai ultima versiune.');
      }
    } catch {
      Alert.alert('Eroare', 'Nu am putut verifica actualizările. Verifică internetul și încearcă din nou.');
    }
  };

  const value = isUpdatePending ? 'Repornește' : isBusy ? 'Se verifică…' : undefined;

  return <ListRow label="Verifică actualizări" value={value} onPress={() => void onPress()} />;
}
