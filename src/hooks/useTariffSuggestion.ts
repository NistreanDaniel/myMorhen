import { format } from 'date-fns';
import { useEffect, useMemo, useState } from 'react';

import { fetchTariffs, getBundledTariffs } from '@/api/tariffs';
import type { TariffTable } from '@/data/tariffs.schema';
import { useActiveLocation } from '@/hooks/useActiveLocation';
import { useAppStore } from '@/store/useAppStore';
import type { Utility } from '@/types';
import { matchTariffs, type TariffSuggestion } from '@/utils/tariffMatch';

/** Relative difference below which the current price counts as "already set to the tariff". */
const SAME_PRICE_TOLERANCE = 0.005;

export function useTariffSuggestion(utility: Utility | undefined) {
  const { activeLocation } = useActiveLocation();
  const currentPrice = useAppStore((s) => (utility ? (s.pricesByUtility[utility.id] ?? 0) : 0));
  const [table, setTable] = useState<TariffTable>(() => getBundledTariffs());

  useEffect(() => {
    let cancelled = false;
    void fetchTariffs().then((t) => {
      if (!cancelled) {
        setTable(t);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const city = activeLocation?.city ?? activeLocation?.name ?? null;

  return useMemo(() => {
    if (!utility) {
      return { current: [] as TariffSuggestion[], upcoming: [] as TariffSuggestion[], city, alreadySet: false, updatedAt: table.updatedAt };
    }
    const result = matchTariffs(utility, city, table, format(new Date(), 'yyyy-MM-dd'));
    const alreadySet =
      currentPrice > 0 &&
      result.current.some((s) => Math.abs(s.suggestedPrice - currentPrice) / s.suggestedPrice <= SAME_PRICE_TOLERANCE);
    return { ...result, city, alreadySet, updatedAt: table.updatedAt };
  }, [utility, city, table, currentPrice]);
}
