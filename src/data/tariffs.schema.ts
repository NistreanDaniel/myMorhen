import { z } from 'zod';

/** One regulated tariff row. Prices are what the official source states — VAT is explicit, never assumed. */
export const tariffSchema = z.object({
  kind: z.enum(['gas', 'electricity', 'water_cold', 'water_hot']),
  unit: z.string(),
  /** Price per unit, as published. */
  price: z.number().positive(),
  /** Whether `price` already includes VAT. */
  vatIncluded: z.boolean(),
  /** VAT rate (0.08 = 8%) when confirmed from a source; null when not confirmed. */
  vatRate: z.number().min(0).max(1).nullable(),
  provider: z.string(),
  /** City names, or "*" for nationwide. */
  regions: z.array(z.string()).min(1),
  /** Human label for the coverage area, e.g. "Centru și sud". */
  regionLabel: z.string().optional(),
  /** In force from this date (YYYY-MM-DD); null = approved but not yet in force. */
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  approvedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  /** Price split, e.g. drinking water + sewerage. */
  components: z.array(z.object({ label: z.string(), price: z.number() })).optional(),
  source: z.string(),
  sourceUrl: z.string().url(),
});

export const tariffTableSchema = z.object({
  version: z.literal(1),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  country: z.literal('MD'),
  currency: z.literal('MDL'),
  tariffs: z.array(tariffSchema),
});

export type Tariff = z.infer<typeof tariffSchema>;
export type TariffTable = z.infer<typeof tariffTableSchema>;
