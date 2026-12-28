import { User } from 'firebase/auth';
import { PriceItem, SITE } from '../data/siteData';
import { calculatePromoTotals, CustomPromoRule } from '../utils/promoCodes';
import {
  OrderTrackDoc,
  PromoCodeDoc,
  PromoDealDoc,
  StudioInquiry,
  fetchAdminOrderTracksMap,
  fetchStudioInquiries,
  sanitizeTrackingCode,
  syncOrderTrack,
} from './studioStore';

export interface PaystackTransactionRecord {
  reference: string;
  amount: number;
  baseAmount?: number;
  processingFee?: number;
  orderTotal?: number;
  paymentPlan?: 'full' | 'deposit' | 'balance';
  expressRush?: boolean;
  promoCode?: string;
  currency: string;
  channel: string;
  trackingCode: string;
  email: string;
  customerName: string;
  paidAt: string;
  source: 'webhook' | 'api';
}

export type PaystackFeedStatus =
  | 'auto_approved'
  | 'already_paid'
  | 'amount_mismatch'
  | 'awaiting_quote'
  | 'unlinked';

export interface AnnotatedPaystackTx extends PaystackTransactionRecord {
  matchedTrackingCode: string;
  status: PaystackFeedStatus;
  expectedAmount?: number;
  expectedDueAmount?: number;
  expectedCurrency?: string;
  expectedSource?: 'order_quote' | 'rate_card' | 'promo_deal';
  expectedLabel?: string;
  mismatchReason?: string;
  wasPreviouslyApproved?: boolean;
}

export interface AutoApprovedOrderNotice {
  trackingCode: string;
  amount: number;
  currency: string;
  reference: string;
  channel: string;
  paymentPlan?: 'full' | 'deposit' | 'balance';
}

export interface ParsedMoneyAmount {
  amount: number;
  currency: 'GHS' | 'USD' | 'NGN' | 'GBP' | 'ZAR' | 'KES';
}

export interface OrderAmountCheckResult {
  ok: boolean;
  status: 'ok' | 'amount_mismatch' | 'awaiting_quote';
  expectedFullAmount?: number;
  expectedDueAmount?: number;
  expectedCurrency?: string;
  expectedSource?: 'order_quote' | 'rate_card' | 'promo_deal';
  expectedLabel?: string;
  paidBaseAmount: number;
  reason?: string;
}

const processedOrInFlightRefs = new Set<string>();
const AMOUNT_ROUNDING_TOLERANCE = 0.5;

export function formatPaystackMethod(channel?: string): string {
  const c = (channel || '').toLowerCase();
  if (c === 'mobile_money' || c === 'momo') return 'Paystack (Mobile Money)';
  if (c === 'card') return 'Paystack (Card)';
  if (c === 'apple_pay') return 'Paystack (Apple Pay)';
  if (c === 'bank' || c === 'bank_transfer') return 'Paystack (Bank)';
  return 'Paystack';
}

export function formatTxCurrencyAmount(amount: number, currency: string): string {
  const upper = (currency || 'GHS').toUpperCase();
  return upper === 'GHS' ? `GH₵${amount}` : `${upper} ${amount}`;
}

export function parseOrderMoneyAmount(raw?: string | null): ParsedMoneyAmount | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const numMatch = trimmed.replace(/,/g, '').match(/\d+(?:\.\d{1,2})?/);
  if (!numMatch) return null;
  const amount = Number(numMatch[0]);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const upper = trimmed.toUpperCase();
  if (upper.includes('$') || upper.includes('USD')) return { amount, currency: 'USD' };
  if (upper.includes('£') || upper.includes('GBP')) return { amount, currency: 'GBP' };
  if (upper.includes('₦') || upper.includes('NGN') || upper.includes('NAIRA')) {
    return { amount, currency: 'NGN' };
  }
  if (upper.includes('ZAR') || upper.startsWith('R ')) return { amount, currency: 'ZAR' };
  if (upper.includes('KES') || upper.includes('KSH')) return { amount, currency: 'KES' };
  if (upper.includes('€') || upper.includes('EUR')) return null;
  return { amount, currency: 'GHS' };
}

function normalizeServiceText(input: string): string {
  return input
    .toLowerCase()
    .replace(/\((.*?)\)/g, ' $1 ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemToken(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

const IGNORED_SERVICE_TOKENS = new Set([
  'design',
  'designs',
  'digital',
  'custom',
  'only',
  'print',
  'pickup',
  'tamale',
  'worldwide',
  'delivered',
  'high',
  'res',
  'similar',
  'order',
  'for',
  'the',
  'and',
  'with',
  'one',
  'two',
  'sided',
]);

function extractMeaningfulTokens(input: string): string[] {
  return normalizeServiceText(input)
    .split(' ')
    .map(stemToken)
    .filter((t) => t.length >= 2 && !IGNORED_SERVICE_TOKENS.has(t));
}

function parseCatalogNumericPrice(item: PriceItem): number | null {
  if (!item.isNumeric) return null;
  const parsed = parseOrderMoneyAmount(item.price);
  if (!parsed || parsed.amount <= 0) return null;
  return parsed.amount;
}

export function resolveCatalogPriceForService(params: {
  designType?: string;
  pricing?: PriceItem[];
  promoDeals?: PromoDealDoc[];
}): { amount: number; currency: 'GHS'; source: 'rate_card' | 'promo_deal'; label: string } | null {
  const rawType = (params.designType || '').trim();
  if (!rawType) return null;

  const normType = normalizeServiceText(rawType);
  if (!normType || normType === 'custom design') return null;

  // 1. Check active promo bundle deals first (exact or contained title match)
  for (const deal of params.promoDeals || []) {
    if (!deal.active) continue;
    const normDeal = normalizeServiceText(deal.title);
    if (!normDeal) continue;
    const parsedBundle = parseOrderMoneyAmount(deal.bundlePrice);
    if (!parsedBundle || parsedBundle.currency !== 'GHS') continue;
    if (normType === normDeal || normType.includes(normDeal)) {
      return {
        amount: parsedBundle.amount,
        currency: 'GHS',
        source: 'promo_deal',
        label: deal.title,
      };
    }
  }

  // 2. Match against live Rate Card (falling back to bundled SITE.prices)
  const priceList = params.pricing && params.pricing.length > 0 ? params.pricing : SITE.prices;
  const typeTokens = new Set(extractMeaningfulTokens(rawType));

  // Treat call card / business card as synonyms for matching
  if (typeTokens.has('call') && typeTokens.has('card')) {
    typeTokens.add('business');
  }

  let bestItem: { item: PriceItem; score: number } | null = null;
  for (const item of priceList) {
    const normService = normalizeServiceText(item.service);
    if (!normService) continue;

    let score = 0;
    if (normType === normService) {
      score = 100;
    } else if (normType.includes(normService)) {
      score = 80 + normService.length;
    } else {
      const serviceTokens = extractMeaningfulTokens(item.service);
      if (serviceTokens.length > 0) {
        let matchedCount = 0;
        for (const tok of serviceTokens) {
          if (typeTokens.has(tok)) matchedCount += 1;
        }
        if (matchedCount === serviceTokens.length) {
          score = 60 + matchedCount * 5;
        } else if (matchedCount >= 1 && serviceTokens.length === 1) {
          score = 50;
        } else if (matchedCount >= 2) {
          score = 45 + matchedCount * 5;
        }
      }
    }

    if (score > 0 && (!bestItem || score > bestItem.score)) {
      bestItem = { item, score };
    }
  }

  if (!bestItem) return null;

  // If the matched service is "Ask for a quote" (non-numeric), require an owner quote first
  const numericAmount = parseCatalogNumericPrice(bestItem.item);
  if (numericAmount === null) return null;

  return {
    amount: numericAmount,
    currency: 'GHS',
    source: 'rate_card',
    label: bestItem.item.service,
  };
}

export function getMinimumCatalogPrice(pricing?: PriceItem[]): number | null {
  const list = pricing && pricing.length > 0 ? pricing : SITE.prices;
  let minVal: number | null = null;
  for (const item of list) {
    const num = parseCatalogNumericPrice(item);
    if (num !== null && (minVal === null || num < minVal)) {
      minVal = num;
    }
  }
  return minVal;
}

export function verifyPaystackTransactionAmount(params: {
  tx: {
    reference?: string;
    amount: number;
    baseAmount?: number;
    currency: string;
    paymentPlan?: 'full' | 'deposit' | 'balance';
    promoCode?: string;
  };
  existingTrack?: Pick<OrderTrackDoc, 'receiptAmount' | 'designType' | 'paymentRef' | 'paymentStatus'>;
  matchingInquiry?: Pick<StudioInquiry, 'type' | 'occasion'>;
  pricing?: PriceItem[];
  promoDeals?: PromoDealDoc[];
  customPromoCodes?: Array<PromoCodeDoc | CustomPromoRule>;
}): OrderAmountCheckResult {
  const { tx, existingTrack, matchingInquiry, pricing, promoDeals, customPromoCodes } = params;
  const txCurrency = (tx.currency || 'GHS').toUpperCase();
  const plan = tx.paymentPlan || 'full';

  // Never trust a metadata baseAmount higher than what Paystack actually charged
  const settledAmount = Number.isFinite(tx.amount) && tx.amount > 0 ? tx.amount : 0;
  const paidBaseAmount =
    typeof tx.baseAmount === 'number' && tx.baseAmount > 0 && tx.baseAmount <= settledAmount
      ? Number(tx.baseAmount.toFixed(2))
      : Number(settledAmount.toFixed(2));

  const catalogMatch = resolveCatalogPriceForService({
    designType: existingTrack?.designType || matchingInquiry?.type || matchingInquiry?.occasion,
    pricing,
    promoDeals,
  });

  const ownerReceiptParsed = parseOrderMoneyAmount(existingTrack?.receiptAmount);

  // Detect records previously overwritten with a wrong small amount by older PAYSTACK-AUTO logic
  const isLegacyAutoWrittenReceipt = Boolean(
    ownerReceiptParsed &&
      tx.reference &&
      existingTrack?.paymentRef?.startsWith('PAYSTACK-AUTO:') &&
      existingTrack.paymentRef.toLowerCase().includes(tx.reference.toLowerCase()) &&
      Math.abs(ownerReceiptParsed.amount - paidBaseAmount) <= 0.5 &&
      catalogMatch &&
      catalogMatch.currency === ownerReceiptParsed.currency &&
      ownerReceiptParsed.amount + 0.5 < catalogMatch.amount * 0.85,
  );

  let expectedFullAmount: number | undefined;
  let expectedCurrency: string | undefined;
  let expectedSource: 'order_quote' | 'rate_card' | 'promo_deal' | undefined;
  let expectedLabel: string | undefined;

  if (ownerReceiptParsed && !isLegacyAutoWrittenReceipt) {
    expectedFullAmount = ownerReceiptParsed.amount;
    expectedCurrency = ownerReceiptParsed.currency;
    expectedSource = 'order_quote';
    expectedLabel = existingTrack?.designType || matchingInquiry?.type || 'Quoted order';
  } else if (catalogMatch) {
    expectedFullAmount = catalogMatch.amount;
    expectedCurrency = catalogMatch.currency;
    expectedSource = catalogMatch.source;
    expectedLabel = catalogMatch.label;
  }

  // If neither an agreed order quote nor a numeric Rate Card price exists, hold for owner review
  if (!expectedFullAmount || !expectedCurrency) {
    const minCatalog = txCurrency === 'GHS' ? getMinimumCatalogPrice(pricing) : null;
    if (minCatalog && paidBaseAmount + AMOUNT_ROUNDING_TOLERANCE < minCatalog * 0.45) {
      return {
        ok: false,
        status: 'amount_mismatch',
        expectedFullAmount: minCatalog,
        expectedDueAmount: minCatalog,
        expectedCurrency: 'GHS',
        expectedSource: 'rate_card',
        expectedLabel: 'Minimum studio service',
        paidBaseAmount,
        reason: `Paid ${formatTxCurrencyAmount(paidBaseAmount, txCurrency)}, below lowest studio service price (${formatTxCurrencyAmount(minCatalog, 'GHS')}).`,
      };
    }
    return {
      ok: false,
      status: 'awaiting_quote',
      paidBaseAmount,
      reason: 'No agreed price saved for this order yet — set the quote price first.',
    };
  }

  // Currency must match the expected quote/service currency
  if (txCurrency !== expectedCurrency.toUpperCase()) {
    return {
      ok: false,
      status: 'amount_mismatch',
      expectedFullAmount,
      expectedDueAmount: expectedFullAmount,
      expectedCurrency,
      expectedSource,
      expectedLabel,
      paidBaseAmount,
      reason: `Paid in ${txCurrency} (${formatTxCurrencyAmount(paidBaseAmount, txCurrency)}), expected ${expectedCurrency} (${formatTxCurrencyAmount(expectedFullAmount, expectedCurrency)}).`,
    };
  }

  // Apply only verified active promo codes when calculating minimum allowed amount
  let effectiveFull = expectedFullAmount;
  if (tx.promoCode && expectedCurrency === 'GHS') {
    const promoRes = calculatePromoTotals(
      expectedFullAmount,
      tx.promoCode,
      customPromoCodes || [],
    );
    if (promoRes.valid && promoRes.finalAmount > 0 && promoRes.finalAmount < effectiveFull) {
      effectiveFull = promoRes.finalAmount;
    }
  }

  const expectedDueAmount =
    plan === 'deposit' || plan === 'balance'
      ? Math.max(1, Number((effectiveFull * 0.5).toFixed(2)))
      : effectiveFull;

  if (paidBaseAmount + AMOUNT_ROUNDING_TOLERANCE < expectedDueAmount) {
    const planLabel =
      plan === 'deposit'
        ? `50% deposit of ${formatTxCurrencyAmount(effectiveFull, expectedCurrency)}`
        : plan === 'balance'
          ? `50% balance of ${formatTxCurrencyAmount(effectiveFull, expectedCurrency)}`
          : expectedLabel || 'order total';
    return {
      ok: false,
      status: 'amount_mismatch',
      expectedFullAmount: effectiveFull,
      expectedDueAmount,
      expectedCurrency,
      expectedSource,
      expectedLabel,
      paidBaseAmount,
      reason: `Paid ${formatTxCurrencyAmount(paidBaseAmount, txCurrency)}, expected at least ${formatTxCurrencyAmount(expectedDueAmount, expectedCurrency)} (${planLabel}).`,
    };
  }

  return {
    ok: true,
    status: 'ok',
    expectedFullAmount: effectiveFull,
    expectedDueAmount,
    expectedCurrency,
    expectedSource,
    expectedLabel,
    paidBaseAmount,
  };
}

export async function fetchPaystackTransactionsForOwner(user: User): Promise<{
  configured: boolean;
  transactions: PaystackTransactionRecord[];
}> {
  const token = await user.getIdToken();
  const res = await fetch('/api/paystack/transactions', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 503) {
    return { configured: false, transactions: [] };
  }
  if (!res.ok) {
    throw new Error('Could not load Paystack transactions.');
  }
  const data = (await res.json()) as {
    configured?: boolean;
    transactions?: PaystackTransactionRecord[];
  };
  return {
    configured: Boolean(data.configured),
    transactions: Array.isArray(data.transactions) ? data.transactions : [],
  };
}

async function applyAutoApprovalToOrder(params: {
  tx: PaystackTransactionRecord;
  trackingCode: string;
  existingTrack?: OrderTrackDoc;
  matchingInquiry?: StudioInquiry;
  verifiedExpectedFull: number;
  verifiedCurrency: string;
}): Promise<void> {
  const { tx, trackingCode, existingTrack, matchingInquiry, verifiedExpectedFull, verifiedCurrency } = params;
  const firstName =
    existingTrack?.firstName ||
    matchingInquiry?.name?.split(/\s+/)[0] ||
    tx.customerName?.split(/\s+/)[0] ||
    'Client';
  const designType =
    existingTrack?.designType || matchingInquiry?.type || 'Custom Design';
  const stage =
    existingTrack?.stage ||
    (matchingInquiry?.status === 'completed'
      ? 'ready'
      : matchingInquiry?.status === 'in_progress'
        ? 'drafting'
        : 'received');

  const plan = tx.paymentPlan || 'full';
  const isDepositOnly = plan === 'deposit' && existingTrack?.paymentStatus !== 'paid';

  // Keep the owner's agreed receiptAmount if set; otherwise store the verified service total
  const receiptAmount =
    existingTrack?.receiptAmount?.trim() ||
    formatTxCurrencyAmount(verifiedExpectedFull, verifiedCurrency);

  const eta =
    tx.expressRush && (!existingTrack?.eta || /24\s*hour/i.test(existingTrack.eta))
      ? 'Same-day Express (3–4 hrs)'
      : existingTrack?.eta || matchingInquiry?.deadline || 'Within 24 hours';

  const statusNote = isDepositOnly
    ? '50% deposit confirmed via Paystack! Designing is underway.'
    : existingTrack?.statusNote?.trim() ||
      (plan === 'balance'
        ? 'Remaining 50% balance confirmed via Paystack! Final files unlocked.'
        : 'Payment received via Paystack & auto-approved!');

  const planTag =
    plan === 'deposit' ? ' [50% Deposit]' : plan === 'balance' ? ' [50% Balance]' : '';
  const rushTag = tx.expressRush ? ' [Express]' : '';
  const paymentRef = `PAYSTACK-AUTO: ${tx.reference} (${tx.currency} ${tx.amount})${planTag}${rushTag}`.slice(
    0,
    120,
  );

  await syncOrderTrack({
    trackingCode,
    firstName,
    designType,
    stage,
    statusNote,
    eta,
    proofImageUrl: existingTrack?.proofImageUrl || '',
    finalFileUrl: existingTrack?.finalFileUrl || '',
    proofStatus: existingTrack?.proofStatus || 'none',
    revisionsUsed: existingTrack?.revisionsUsed ?? 0,
    receiptAmount,
    paymentStatus: isDepositOnly ? 'deposit_paid' : 'paid',
    paymentMethod: formatPaystackMethod(tx.channel),
    paymentRef,
    inquiryId: matchingInquiry?.id,
  });
}

export async function resetIncorrectlyApprovedOrder(params: {
  trackingCode: string;
  existingTrack?: OrderTrackDoc;
  matchingInquiry?: StudioInquiry;
  suggestedAmount?: number;
  suggestedCurrency?: string;
}): Promise<void> {
  const cleanCode = sanitizeTrackingCode(params.trackingCode);
  if (!cleanCode) {
    throw new Error('Missing order tracking code.');
  }
  const existingTrack = params.existingTrack;
  const matchingInquiry = params.matchingInquiry;
  const receiptAmount =
    params.suggestedAmount && params.suggestedAmount > 0
      ? formatTxCurrencyAmount(params.suggestedAmount, params.suggestedCurrency || 'GHS')
      : '';

  await syncOrderTrack({
    trackingCode: cleanCode,
    firstName: existingTrack?.firstName || matchingInquiry?.name?.split(/\s+/)[0] || 'Client',
    designType: existingTrack?.designType || matchingInquiry?.type || 'Custom Design',
    stage: existingTrack?.stage || 'received',
    statusNote: 'Payment amount did not match service price — awaiting correct payment.',
    eta: existingTrack?.eta || matchingInquiry?.deadline || 'Within 24 hours',
    proofImageUrl: existingTrack?.proofImageUrl || '',
    finalFileUrl: existingTrack?.finalFileUrl || '',
    proofStatus: existingTrack?.proofStatus || 'none',
    revisionsUsed: existingTrack?.revisionsUsed ?? 0,
    receiptAmount,
    paymentStatus: 'unpaid',
    paymentMethod: existingTrack?.paymentMethod || 'Paystack',
    paymentRef: '',
    inquiryId: matchingInquiry?.id,
  });
}

export async function syncAndAutoApprovePaystackOrders(params: {
  user: User;
  inquiries?: StudioInquiry[];
  orderTracksMap?: Record<string, OrderTrackDoc>;
  seedTransactions?: PaystackTransactionRecord[];
  pricing?: PriceItem[];
  promoDeals?: PromoDealDoc[];
  customPromoCodes?: PromoCodeDoc[];
}): Promise<{
  configured: boolean;
  transactions: AnnotatedPaystackTx[];
  newlyApproved: AutoApprovedOrderNotice[];
}> {
  const { user } = params;
  const [{ configured, transactions }, inquiries, orderTracksMap] = await Promise.all([
    fetchPaystackTransactionsForOwner(user),
    params.inquiries ? Promise.resolve(params.inquiries) : fetchStudioInquiries(),
    params.orderTracksMap
      ? Promise.resolve(params.orderTracksMap)
      : fetchAdminOrderTracksMap(),
  ]);

  if (!configured) {
    return { configured: false, transactions: [], newlyApproved: [] };
  }

  const mergedMap = new Map<string, PaystackTransactionRecord>();
  for (const tx of params.seedTransactions || []) {
    mergedMap.set(tx.reference, tx);
  }
  for (const tx of transactions) {
    mergedMap.set(tx.reference, tx);
  }
  const mergedList = Array.from(mergedMap.values()).sort(
    (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
  );

  const allTracks = Object.values(orderTracksMap);
  const inquiryByCode = new Map<string, StudioInquiry>();
  for (const inq of inquiries) {
    const code = inq.trackingCode ? sanitizeTrackingCode(inq.trackingCode) : '';
    if (code) inquiryByCode.set(code, inq);
  }

  const annotated: AnnotatedPaystackTx[] = [];
  const newlyApproved: AutoApprovedOrderNotice[] = [];

  for (const tx of mergedList) {
    const txCode =
      tx.trackingCode && tx.trackingCode !== 'DIRECT-PAY'
        ? sanitizeTrackingCode(tx.trackingCode)
        : '';

    let matchedTrack = txCode ? orderTracksMap[txCode] : undefined;
    if (!matchedTrack) {
      matchedTrack = allTracks.find(
        (t) =>
          Boolean(t.paymentRef) &&
          t.paymentRef.toLowerCase().includes(tx.reference.toLowerCase()),
      );
    }

    const matchingInquiry = txCode
      ? inquiryByCode.get(txCode)
      : matchedTrack
        ? inquiryByCode.get(matchedTrack.trackingCode)
        : undefined;

    const targetCode = matchedTrack?.trackingCode || matchingInquiry?.trackingCode || '';

    if (!targetCode) {
      annotated.push({
        ...tx,
        matchedTrackingCode: '',
        status: 'unlinked',
      });
      continue;
    }

    const amountCheck = verifyPaystackTransactionAmount({
      tx,
      existingTrack: matchedTrack,
      matchingInquiry,
      pricing: params.pricing,
      promoDeals: params.promoDeals,
      customPromoCodes: params.customPromoCodes,
    });

    const isAutoApprovedForThisTx = Boolean(
      matchedTrack &&
        matchedTrack.paymentStatus !== 'unpaid' &&
        matchedTrack.paymentRef?.startsWith('PAYSTACK-AUTO:') &&
        matchedTrack.paymentRef.toLowerCase().includes(tx.reference.toLowerCase()),
    );

    const depositAlreadySynced =
      matchedTrack?.paymentStatus === 'deposit_paid' &&
      tx.paymentPlan === 'deposit' &&
      Boolean(matchedTrack.paymentRef?.toLowerCase().includes(tx.reference.toLowerCase()));

    // Flag previously auto-approved wrong-amount transactions so the owner can reset them!
    if (isAutoApprovedForThisTx && !amountCheck.ok) {
      annotated.push({
        ...tx,
        matchedTrackingCode: targetCode,
        status: amountCheck.status === 'amount_mismatch' ? 'amount_mismatch' : 'awaiting_quote',
        expectedAmount: amountCheck.expectedFullAmount,
        expectedDueAmount: amountCheck.expectedDueAmount,
        expectedCurrency: amountCheck.expectedCurrency,
        expectedSource: amountCheck.expectedSource,
        expectedLabel: amountCheck.expectedLabel,
        mismatchReason: amountCheck.reason,
        wasPreviouslyApproved: true,
      });
      continue;
    }

    if (matchedTrack?.paymentStatus === 'paid' || depositAlreadySynced) {
      processedOrInFlightRefs.add(tx.reference);
      annotated.push({
        ...tx,
        matchedTrackingCode: targetCode,
        status: 'already_paid',
        expectedAmount: amountCheck.expectedFullAmount,
        expectedDueAmount: amountCheck.expectedDueAmount,
        expectedCurrency: amountCheck.expectedCurrency,
        expectedSource: amountCheck.expectedSource,
        expectedLabel: amountCheck.expectedLabel,
      });
      continue;
    }

    // Strict guard: never auto-approve wrong amounts or orders without a valid price
    if (!amountCheck.ok || !amountCheck.expectedFullAmount || !amountCheck.expectedCurrency) {
      annotated.push({
        ...tx,
        matchedTrackingCode: targetCode,
        status: amountCheck.status === 'amount_mismatch' ? 'amount_mismatch' : 'awaiting_quote',
        expectedAmount: amountCheck.expectedFullAmount,
        expectedDueAmount: amountCheck.expectedDueAmount,
        expectedCurrency: amountCheck.expectedCurrency,
        expectedSource: amountCheck.expectedSource,
        expectedLabel: amountCheck.expectedLabel,
        mismatchReason: amountCheck.reason,
      });
      continue;
    }

    if (processedOrInFlightRefs.has(tx.reference)) {
      annotated.push({
        ...tx,
        matchedTrackingCode: targetCode,
        status: 'auto_approved',
        expectedAmount: amountCheck.expectedFullAmount,
        expectedDueAmount: amountCheck.expectedDueAmount,
        expectedCurrency: amountCheck.expectedCurrency,
      });
      continue;
    }

    processedOrInFlightRefs.add(tx.reference);
    try {
      await applyAutoApprovalToOrder({
        tx,
        trackingCode: targetCode,
        existingTrack: matchedTrack,
        matchingInquiry,
        verifiedExpectedFull: amountCheck.expectedFullAmount,
        verifiedCurrency: amountCheck.expectedCurrency,
      });
      newlyApproved.push({
        trackingCode: targetCode,
        amount: tx.amount,
        currency: tx.currency,
        reference: tx.reference,
        channel: tx.channel,
        paymentPlan: tx.paymentPlan,
      });
      annotated.push({
        ...tx,
        matchedTrackingCode: targetCode,
        status: 'auto_approved',
        expectedAmount: amountCheck.expectedFullAmount,
        expectedDueAmount: amountCheck.expectedDueAmount,
        expectedCurrency: amountCheck.expectedCurrency,
      });
    } catch {
      processedOrInFlightRefs.delete(tx.reference);
      annotated.push({
        ...tx,
        matchedTrackingCode: targetCode,
        status: 'unlinked',
      });
    }
  }

  return {
    configured: true,
    transactions: annotated,
    newlyApproved,
  };
}

export async function linkAndApprovePaystackTransaction(params: {
  tx: PaystackTransactionRecord;
  trackingCode: string;
  inquiries: StudioInquiry[];
  orderTracksMap: Record<string, OrderTrackDoc>;
  pricing?: PriceItem[];
  promoDeals?: PromoDealDoc[];
  customPromoCodes?: PromoCodeDoc[];
}): Promise<void> {
  const cleanCode = sanitizeTrackingCode(params.trackingCode);
  if (!cleanCode) {
    throw new Error('Choose a valid order tracking code.');
  }
  const existingTrack = params.orderTracksMap[cleanCode];
  const matchingInquiry = params.inquiries.find(
    (inq) => inq.trackingCode && sanitizeTrackingCode(inq.trackingCode) === cleanCode,
  );

  const amountCheck = verifyPaystackTransactionAmount({
    tx: params.tx,
    existingTrack,
    matchingInquiry,
    pricing: params.pricing,
    promoDeals: params.promoDeals,
    customPromoCodes: params.customPromoCodes,
  });

  if (!amountCheck.ok || !amountCheck.expectedFullAmount || !amountCheck.expectedCurrency) {
    throw new Error(
      amountCheck.reason ||
        'Paid amount does not match the agreed quote or service price for this order.',
    );
  }

  processedOrInFlightRefs.add(params.tx.reference);
  try {
    await applyAutoApprovalToOrder({
      tx: params.tx,
      trackingCode: cleanCode,
      existingTrack,
      matchingInquiry,
      verifiedExpectedFull: amountCheck.expectedFullAmount,
      verifiedCurrency: amountCheck.expectedCurrency,
    });
  } catch (err) {
    processedOrInFlightRefs.delete(params.tx.reference);
    throw err;
  }
}

export function subscribeOwnerPaystackEvents(params: {
  user: User;
  onTransaction: (tx: PaystackTransactionRecord) => void;
}): () => void {
  const controller = new AbortController();
  let stopped = false;

  const connect = async () => {
    try {
      const token = await params.user.getIdToken();
      if (stopped) return;
      const res = await fetch('/api/paystack/events', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
      });
      if (!res.ok || !res.body) return;

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const evt of events) {
          const line = evt
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(6)) as {
              type?: string;
              transaction?: PaystackTransactionRecord;
            };
            if (payload.type === 'charge.success' && payload.transaction) {
              params.onTransaction(payload.transaction);
            }
          } catch {
            // Ignore heartbeat or partial frame
          }
        }
      }
    } catch {
      // Ignore abort or transient stream drop
    }
  };

  void connect();

  return () => {
    stopped = true;
    controller.abort();
  };
}
