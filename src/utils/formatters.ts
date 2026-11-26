import { format, parse } from 'date-fns';
import { ro } from 'date-fns/locale';

import { CURRENCY_LOCALE, DEFAULT_CURRENCY, type AppCurrency } from '@/types';

const NBSP = '\u00A0';

/**
 * Formats money as "1 234,56 MDL" (space thousands separator, comma decimals, ISO code suffix).
 * Built on Intl parts so the digits/decimal follow the ro-MD locale while the layout stays stable.
 */
export function formatCurrency(value: number, currency: AppCurrency = DEFAULT_CURRENCY): string {
  const formatter = new Intl.NumberFormat(CURRENCY_LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  let number: string;
  if (typeof formatter.formatToParts === 'function') {
    number = formatter
      .formatToParts(value)
      .map((part) => (part.type === 'group' ? NBSP : part.value))
      .join('');
  } else {
    number = formatter.format(value).replace(/\./g, NBSP);
  }

  return `${number}${NBSP}${currency}`;
}

export function formatNumber(value: number, fractionDigits = 2): string {
  return new Intl.NumberFormat(CURRENCY_LOCALE, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatDate(iso: string, pattern = 'd MMM yyyy'): string {
  const date = iso.includes('T') ? new Date(iso) : parse(iso, 'yyyy-MM-dd', new Date());
  return format(date, pattern, { locale: ro });
}

export function formatMonthLabel(monthKey: string): string {
  const date = parse(`${monthKey}-01`, 'yyyy-MM-dd', new Date());
  return format(date, 'LLLL yyyy', { locale: ro });
}
