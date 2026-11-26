import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { RootStackParamList } from '@/navigation/types';

/** Walks to the root stack so tab screens (nested one level deeper) can push detail routes. */
export function useRootNavigation() {
  const navigation = useNavigation();
  let current = navigation;
  let parent = current.getParent();
  while (parent) {
    current = parent;
    parent = current.getParent();
  }
  return current as NativeStackNavigationProp<RootStackParamList>;
}
