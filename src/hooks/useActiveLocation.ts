import { useMemo } from 'react';

import { useAppStore } from '@/store/useAppStore';

export function useActiveLocation() {
  const locations = useAppStore((s) => s.locations);
  const utilities = useAppStore((s) => s.utilities);
  const activeLocationId = useAppStore((s) => s.activeLocationId);
  const setActiveLocation = useAppStore((s) => s.setActiveLocation);
  const isLoading = useAppStore((s) => s.isLoading);

  const activeLocation = useMemo(
    () => locations.find((l) => l.id === activeLocationId) ?? null,
    [locations, activeLocationId],
  );

  return {
    locations,
    activeLocation,
    activeLocationId,
    utilities,
    setActiveLocation,
    isLoading,
  };
}
