/** Plain-language observations for the Analiză tab. Pure — no React. */
import { format, subMonths } from 'date-fns';

import type { MonthlyAggregate, Utility } from '@/types';

import type { AnalysisResult } from './analysis';
import { monthNameFull } from './analysis';
import { detectAnomaly } from './calculations';

export type InsightTone = 'neutral' | 'good' | 'warning';
export type InsightIcon = 'pricetag-outline' | 'trending-up' | 'trending-down' | 'alert-circle-outline' | 'calendar-outline' | 'thermometer-outline';

export type Insight = {
  id: string;
  icon: InsightIcon;
  tone: InsightTone;
  text: string;
  utilityId?: string;
};

const MIN_MOM_CHANGE = 15;
const MAX_INSIGHTS = 3;

function pct(n: number): string {
  return `${Math.round(Math.abs(n))}%`;
}

export function generateInsights(input: {
  utilities: Utility[];
  monthlyByUtility: Record<string, MonthlyAggregate[]>;
  analysis: AnalysisResult;
  monthlyTemps: Map<string, number>;
  now?: Date;
}): Insight[] {
  const { utilities, monthlyByUtility, analysis, monthlyTemps } = input;
  const now = input.now ?? new Date();
  const out: Insight[] = [];
  const nameOf = (id: string) => utilities.find((u) => u.id === id)?.name ?? '';

  // 1. Missing price → costs are understated.
  for (const id of analysis.missingPrice) {
    out.push({
      id: `price:${id}`,
      icon: 'pricetag-outline',
      tone: 'warning',
      text: `Setează prețul la ${nameOf(id).toLowerCase()} ca să vezi costul.`,
      utilityId: id,
    });
  }

  // 2. Big month-over-month change in consumption (latest complete pair of months with data).
  const curKey = format(now, 'yyyy-MM');
  const prevKey = format(subMonths(now, 1), 'yyyy-MM');
  const changes: { u: Utility; change: number; from: string; to: string }[] = [];
  for (const u of utilities) {
    const m = monthlyByUtility[u.id] ?? [];
    const sorted = [...m].sort((a, b) => b.monthKey.localeCompare(a.monthKey));
    const latest = sorted[0];
    const before = sorted[1];
    if (!latest || !before || before.consumption <= 0) {
      continue;
    }
    if (latest.monthKey !== curKey && latest.monthKey !== prevKey) {
      continue; // stale data — not news anymore
    }
    const change = ((latest.consumption - before.consumption) / before.consumption) * 100;
    if (Math.abs(change) >= MIN_MOM_CHANGE) {
      changes.push({ u, change, from: before.monthKey, to: latest.monthKey });
    }
  }
  changes.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  for (const c of changes.slice(0, 2)) {
    let text = `${c.u.name} ${c.change > 0 ? '+' : '−'}${pct(c.change)} față de ${monthNameFull(c.from)}`;
    if (c.u.kind === 'gas') {
      const tFrom = monthlyTemps.get(c.from);
      const tTo = monthlyTemps.get(c.to);
      if (tFrom != null && tTo != null && Math.abs(tTo - tFrom) >= 1) {
        const diff = Math.round(Math.abs(tTo - tFrom));
        text += ` — a fost cu ${diff}°C mai ${tTo < tFrom ? 'frig' : 'cald'}`;
      }
    }
    out.push({
      id: `mom:${c.u.id}`,
      icon: c.change > 0 ? 'trending-up' : 'trending-down',
      tone: c.change > 0 ? 'neutral' : 'good',
      text: `${text}.`,
      utilityId: c.u.id,
    });
  }

  // 3. Anomaly: latest month far above recent average (non-gas — gas swings with weather).
  for (const u of utilities) {
    if (u.kind === 'gas' || changes.some((c) => c.u.id === u.id)) {
      continue;
    }
    const a = detectAnomaly(monthlyByUtility[u.id] ?? []);
    if (a.isAnomaly) {
      out.push({
        id: `anomaly:${u.id}`,
        icon: 'alert-circle-outline',
        tone: 'warning',
        text:
          u.kind === 'water_cold' || u.kind === 'water_hot'
            ? `${u.name}: consum mult peste medie — verifică eventuale scurgeri.`
            : `${u.name}: luna aceasta e mult peste medie.`,
        utilityId: u.id,
      });
    }
  }

  // 4. Period vs comparison period.
  if (analysis.deltaPercent != null && Math.abs(analysis.deltaPercent) >= 3) {
    const down = analysis.deltaPercent < 0;
    out.push({
      id: 'period',
      icon: down ? 'trending-down' : 'trending-up',
      tone: down ? 'good' : 'neutral',
      text: `Cu ${pct(analysis.deltaPercent)} ${down ? 'mai puțin' : 'mai mult'} decât în aceleași luni de anul trecut.`,
    });
  }

  // 5. Most expensive month.
  if (analysis.peakMonth && analysis.months.filter((m) => m.total > 0).length >= 3) {
    out.push({
      id: 'peak',
      icon: 'calendar-outline',
      tone: 'neutral',
      text: `Cea mai scumpă lună: ${monthNameFull(analysis.peakMonth.monthKey)} ${analysis.peakMonth.monthKey.slice(0, 4)}.`,
    });
  }

  return out.slice(0, MAX_INSIGHTS);
}
