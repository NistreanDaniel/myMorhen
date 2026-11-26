import type { FieldErrors, Resolver } from 'react-hook-form';
import { z } from 'zod';

export function parseReadingValue(raw: string): number {
  return Number(raw.trim().replace(',', '.'));
}

/** Inline "Adaugă citire" form on UtilityDetail — the utility is fixed by the screen. */
export const readingFormSchema = z.object({
  value: z
    .string()
    .min(1, 'Introdu indexul')
    .refine((v) => !Number.isNaN(parseReadingValue(v)), 'Index invalid')
    .refine((v) => parseReadingValue(v) > 0, 'Indexul trebuie să fie pozitiv'),
  price: z
    .string()
    .min(1, 'Introdu prețul')
    .refine((v) => !Number.isNaN(parseReadingValue(v)), 'Preț invalid')
    .refine((v) => parseReadingValue(v) >= 0, 'Prețul nu poate fi negativ'),
  reading_date: z.string().min(1, 'Alege data citirii'),
  note: z.string().optional(),
});

export type ReadingFormValues = z.infer<typeof readingFormSchema>;

/** Minimal zod resolver so we don't need @hookform/resolvers. */
export const readingFormResolver: Resolver<ReadingFormValues> = async (values) => {
  const result = readingFormSchema.safeParse(values);
  if (result.success) {
    return { values: result.data, errors: {} };
  }

  const errors: FieldErrors<ReadingFormValues> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (key === 'value' || key === 'price' || key === 'reading_date' || key === 'note') {
      if (!errors[key]) {
        errors[key] = { type: issue.code, message: issue.message };
      }
    }
  }
  return { values: {}, errors };
};
