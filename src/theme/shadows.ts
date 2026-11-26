import type { ViewStyle } from 'react-native';

/** Light: a very soft, wide shadow. Dark: no shadow — cards are separated by a 1px border instead. */
export function cardShadow(isDark: boolean): ViewStyle {
  if (isDark) {
    return {
      shadowColor: 'transparent',
      shadowOpacity: 0,
      shadowRadius: 0,
      shadowOffset: { width: 0, height: 0 },
      elevation: 0,
    };
  }
  return {
    shadowColor: '#1A1F36',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  };
}
