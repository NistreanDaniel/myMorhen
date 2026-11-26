import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DEFAULT_CURRENCY, isSupportedCurrency, type AppCurrency, type ThemePreference } from '@/types';

type SettingsState = {
  theme: ThemePreference;
  currency: AppCurrency;
  setTheme: (theme: ThemePreference) => void;
  setCurrency: (currency: AppCurrency) => void;
};

type PersistedSettings = Partial<Pick<SettingsState, 'theme' | 'currency'>>;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      currency: DEFAULT_CURRENCY,

      setTheme: (theme) => set({ theme }),
      setCurrency: (currency) => set({ currency }),
    }),
    {
      name: 'mymorhen-settings',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        theme: state.theme,
        currency: state.currency,
      }),
      // Older installs may have persisted RON/EUR — normalize to a supported currency.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as PersistedSettings;
        return {
          ...current,
          ...saved,
          currency: isSupportedCurrency(saved.currency) ? saved.currency : DEFAULT_CURRENCY,
        };
      },
    },
  ),
);
