export type DisplayCurrency = 'GHS' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyRates {
  usdPerGhs: number;
  eurPerGhs: number;
  gbpPerGhs: number;
}

export const DEFAULT_CURRENCY_RATES: CurrencyRates = {
  usdPerGhs: 11.93,
  eurPerGhs: 12.74,
  gbpPerGhs: 15.24,
};

export const CURRENCY_META: Record<
  DisplayCurrency,
  { code: DisplayCurrency; symbol: string; label: string; perGhsRate: number }
> = {
  GHS: { code: 'GHS', symbol: 'GH₵', label: 'GH₵ Ghana', perGhsRate: 1 },
  USD: { code: 'USD', symbol: '$', label: 'USD $', perGhsRate: 1 / DEFAULT_CURRENCY_RATES.usdPerGhs },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR €', perGhsRate: 1 / DEFAULT_CURRENCY_RATES.eurPerGhs },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP £', perGhsRate: 1 / DEFAULT_CURRENCY_RATES.gbpPerGhs },
};

function resolvePerGhsMultiplier(currency: DisplayCurrency, rates?: CurrencyRates): number {
  if (currency === 'USD') {
    const r = rates?.usdPerGhs;
    return r && Number.isFinite(r) && r > 0 ? 1 / r : 1 / DEFAULT_CURRENCY_RATES.usdPerGhs;
  }
  if (currency === 'EUR') {
    const r = rates?.eurPerGhs;
    return r && Number.isFinite(r) && r > 0 ? 1 / r : 1 / DEFAULT_CURRENCY_RATES.eurPerGhs;
  }
  if (currency === 'GBP') {
    const r = rates?.gbpPerGhs;
    return r && Number.isFinite(r) && r > 0 ? 1 / r : 1 / DEFAULT_CURRENCY_RATES.gbpPerGhs;
  }
  return 1;
}

export function getConvertedAmountNumber(
  ghsAmount: number,
  currency: DisplayCurrency,
  rates?: CurrencyRates,
): number {
  if (!Number.isFinite(ghsAmount) || ghsAmount <= 0) return 0;
  if (currency === 'GHS') return Number(ghsAmount.toFixed(2));
  const multiplier = resolvePerGhsMultiplier(currency, rates);
  return Math.max(1, Number((ghsAmount * multiplier).toFixed(2)));
}

export function formatPrimaryPrice(
  ghsAmount: number,
  currency: DisplayCurrency,
  rates?: CurrencyRates,
): string {
  if (!Number.isFinite(ghsAmount) || ghsAmount <= 0) {
    return currency === 'GHS' ? 'GH₵0' : `${CURRENCY_META[currency].symbol}0`;
  }
  if (currency === 'GHS') {
    const clean = Number.isInteger(ghsAmount)
      ? ghsAmount.toString()
      : ghsAmount.toFixed(2).replace(/\.00$/, '');
    return `GH₵${clean}`;
  }
  const meta = CURRENCY_META[currency];
  const converted = getConvertedAmountNumber(ghsAmount, currency, rates);
  return `${meta.symbol}${converted.toFixed(2)}`;
}

export function formatConvertedEstimate(
  ghsAmount: number,
  currency: DisplayCurrency,
  rates?: CurrencyRates,
): string | null {
  if (currency === 'GHS' || !Number.isFinite(ghsAmount) || ghsAmount <= 0) {
    return null;
  }
  const meta = CURRENCY_META[currency];
  const converted = getConvertedAmountNumber(ghsAmount, currency, rates);
  return `≈ ${meta.symbol}${converted.toFixed(2)} ${currency}`;
}

export function detectVisitorCurrency(): DisplayCurrency {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lang = (navigator.language || '').toLowerCase();

    if (tz === 'Africa/Accra' || lang.endsWith('-gh')) return 'GHS';
    if (tz === 'Europe/London' || tz === 'Europe/Belfast' || lang === 'en-gb') return 'GBP';
    if (
      tz.startsWith('Europe/') ||
      lang.startsWith('fr') ||
      lang.startsWith('de') ||
      lang.startsWith('es-es') ||
      lang.startsWith('it') ||
      lang.startsWith('nl') ||
      lang.startsWith('pt-pt')
    ) {
      return 'EUR';
    }
    if (tz.startsWith('America/') || tz.startsWith('Pacific/Honolulu') || lang === 'en-us' || lang === 'en-ca') {
      return 'USD';
    }
    // Francophone West & Central Africa fallback to EUR preview (XOF/XAF pegged to EUR)
    if (
      tz === 'Africa/Abidjan' ||
      tz === 'Africa/Dakar' ||
      tz === 'Africa/Lome' ||
      tz === 'Africa/Bamako' ||
      tz === 'Africa/Douala'
    ) {
      return 'EUR';
    }
  } catch {
    // Fallback to GHS
  }
  return 'GHS';
}

