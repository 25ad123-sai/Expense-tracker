import type { CurrencyCode } from '../types';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  INR: { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN', decimals: 2 },
  USD: { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'en-IE', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', label: 'Japanese Yen (¥)', locale: 'en-US', decimals: 0 },
  AUD: { code: 'AUD', symbol: 'A$', label: 'Australian Dollar (A$)', locale: 'en-AU', decimals: 2 },
  CAD: { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar (C$)', locale: 'en-CA', decimals: 2 },
};

export const CURRENCY_LIST: CurrencyMeta[] = Object.values(CURRENCIES);

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { showDecimals?: boolean; showSign?: boolean }
): string {
  const meta = CURRENCIES[currency] ?? CURRENCIES.INR;
  const isNegative = amount < 0;
  const absVal = Math.abs(Number.isFinite(amount) ? amount : 0);
  const hasFraction = Math.abs(absVal - Math.round(absVal)) > 0.004;
  const maxDigits = options?.showDecimals === false ? 0 : meta.decimals;
  const minDigits =
    options?.showDecimals === true
      ? meta.decimals
      : options?.showDecimals === false
        ? 0
        : hasFraction
          ? meta.decimals
          : 0;

  const formatted = new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  }).format(absVal);

  if (isNegative) {
    return `−${formatted}`;
  }
  if (options?.showSign && absVal > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

export function formatCompactCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const meta = CURRENCIES[currency] ?? CURRENCIES.INR;
  const absVal = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';

  if (currency === 'INR') {
    if (absVal >= 100000) {
      return `${sign}${meta.symbol}${(absVal / 100000).toFixed(1).replace(/\.0$/, '')}L`;
    }
    if (absVal >= 1000) {
      return `${sign}${meta.symbol}${(absVal / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    }
    return `${sign}${meta.symbol}${Math.round(absVal)}`;
  }

  if (absVal >= 1000000) {
    return `${sign}${meta.symbol}${(absVal / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (absVal >= 1000) {
    return `${sign}${meta.symbol}${(absVal / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `${sign}${meta.symbol}${Math.round(absVal)}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTodayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getMonthKey(dateIso: string): string {
  return dateIso.slice(0, 7);
}

export function parseYearMonth(monthKey: string): { year: number; month: number } {
  const [y, m] = monthKey.split('-').map(Number);
  return { year: y || 2026, month: m || 1 };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const { year, month } = parseYearMonth(monthKey);
  const total = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12 + 1;
  return `${nextYear}-${pad2(nextMonth)}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  return shiftMonthKey(monthKey, -1);
}

export function getLastNMonths(anchorMonthKey: string, count: number): string[] {
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    result.push(shiftMonthKey(anchorMonthKey, -i));
  }
  return result;
}

export function getDaysInMonth(monthKey: string): number {
  const { year, month } = parseYearMonth(monthKey);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_NAMES_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthLabel(monthKey: string, short = false): string {
  const { year, month } = parseYearMonth(monthKey);
  const names = short ? MONTH_NAMES_SHORT : MONTH_NAMES_FULL;
  const name = names[month - 1] ?? 'Jan';
  return short ? `${name} ${String(year).slice(-2)}` : `${name} ${year}`;
}

export function formatShortDate(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateIso;
  const [year, month, day] = parts;
  const monthName = MONTH_NAMES_SHORT[month - 1] ?? '';
  return `${day} ${monthName} ${year}`;
}

export function addDaysIso(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

export function addMonthsIso(dateIso: string, months: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const targetMonthKey = shiftMonthKey(`${y}-${pad2(m)}`, months);
  const maxDay = getDaysInMonth(targetMonthKey);
  const clampedDay = Math.min(d, maxDay);
  return `${targetMonthKey}-${pad2(clampedDay)}`;
}
