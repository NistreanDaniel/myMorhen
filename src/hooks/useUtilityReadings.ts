import { useMemo } from 'react';

import { useAppStore } from '@/store/useAppStore';
import type { CreateReadingInput, UpdateReadingInput } from '@/db/repositories/readings';

export function useUtilityReadings(utilityId: string) {
  const readingsByUtility = useAppStore((s) => s.readingsByUtility);
  const addReading = useAppStore((s) => s.addReading);
  const editReading = useAppStore((s) => s.editReading);
  const removeReading = useAppStore((s) => s.removeReading);
  const isLoading = useAppStore((s) => s.isLoading);

  const readings = useMemo(
    () => readingsByUtility[utilityId] ?? [],
    [readingsByUtility, utilityId],
  );

  return {
    readings,
    isLoading,
    createReading: (input: Omit<CreateReadingInput, 'utility_id'>) =>
      addReading({ ...input, utility_id: utilityId }),
    updateReading: (id: string, input: UpdateReadingInput) => editReading(id, input),
    deleteReading: (id: string) => removeReading(id, utilityId),
  };
}
