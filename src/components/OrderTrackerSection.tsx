import { FormEvent, MouseEvent, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Lock,
  MapPin,
  MessageCircle,
  PackageCheck,
  PenTool,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  UserCircle2,
  X,
  Zap,
} from 'lucide-react';
import { PriceItem, buildWhatsAppUrl } from '../data/siteData';
import {
  OrderStage,
  OrderTrackDoc,
  PaystackSetting,
  PromoCodeDoc,
  PromoDealDoc,
  ProofPin,
  lookupOrderTrack,
  sanitizePaystackUrl,
  sanitizeTrackingCode,
  submitClientPaymentClaim,
  submitClientProofDecision,
  submitClientReview,
} from '../services/studioStore';
import {
  downloadBrandedReceiptCard,
  formatReceiptAmount,
  sanitizeReceiptProductName,
} from '../utils/receiptGenerator';
import {
  CheckoutPaymentPlan,
  EXPRESS_RUSH_FEE,
  calculateCheckoutTotals,
  normalizePromoCode,
} from '../utils/promoCodes';
import { AppLang, COPY } from '../utils/i18n';
import { verifyPaystackTransactionAmount } from '../services/paystackSync';

const MY_CODES_KEY = 'smartdon_my_tracking_codes_v1';
const VIP_CODE_KEY = 'smartdon_vip_referral_v1';
const REVIEWED_CODES_KEY = 'smartdon_reviewed_orders_v1';

function loadReviewedCodes(): string[] {
  try {
    const raw = localStorage.getItem(REVIEWED_CODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((c): c is string => typeof c === 'string')
      : [];
  } catch {
    return [];
  }
}

function rememberReviewedCode(code: string) {
  const clean = sanitizeTrackingCode(code);
  if (!clean) return;
  try {
    const next = Array.from(new Set([clean, ...loadReviewedCodes()])).slice(0, 20);
    localStorage.setItem(REVIEWED_CODES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
}

function getOrCreateVipCode(): string {
  try {
    const existing = localStorage.getItem(VIP_CODE_KEY);
    if (existing && /^SDG-VIP-[A-Z0-9]{4}$/.test(existing)) return existing;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const created = `SDG-VIP-${suffix}`;
    localStorage.setItem(VIP_CODE_KEY, created);
    return created;
  } catch {
    return 'SDG-VIP-2026';
  }
}

export const ORDER_STAGES: Array<{
  id: OrderStage;
  label: string;
  description: string;
}> = [
  {
    id: 'received',
    label: 'Brief received',
    description: 'Smart Don has your details and will confirm on WhatsApp.',
  },
  {
    id: 'drafting',
    label: 'Designing',
    description: 'Layout, typography, and colour styling are in progress.',
  },
  {
    id: 'review',
    label: 'First draft ready',
    description: 'Watermarked preview posted here for your approval or edits.',
  },
  {
    id: 'revisions',
    label: 'Final touches',
    description: 'Applying your requested edits and print sizing.',
  },
  {
    id: 'ready',
    label: 'Delivered',
    description: 'High-resolution digital & print files delivered.',
  },
];

export function loadRecentCodes(): string[] {
  try {
    const raw = localStorage.getItem(MY_CODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((c): c is string => typeof c === 'string' && c.length >= 4);
    }
  } catch {
    // Ignore storage issues
  }
  return [];
}

export function rememberTrackingCode(code: string) {
  const clean = sanitizeTrackingCode(code);
  if (!clean) return;
  try {
    const existing = loadRecentCodes().filter((c) => c !== clean);
    localStorage.setItem(MY_CODES_KEY, JSON.stringify([clean, ...existing].slice(0, 5)));
  } catch {
    // Ignore
  }
}

export function getStoredVipCode(): string {
  return getOrCreateVipCode();
}

export function parseReceiptPayAmount(
  raw?: string,
): { amount: number; currency: 'GHS' | 'USD' | 'NGN' | 'GBP' | 'ZAR' | 'KES' } | null {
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

export function OrderTrackerSection({
  latestCode,
  lang = 'en',
  syncedCodes = [],
  syncedVipCode = null,
  clientDisplayName = null,
  prices = [],
  promoDeals = [],
  customPromoCodes = [],
  paystackSetting = null,
  paystackApiEnabled = false,
  onOpenClientAccount,
  onReorderDesign,
}: {
  latestCode?: string | null;
  lang?: AppLang;
  syncedCodes?: string[];
  syncedVipCode?: string | null;
  clientDisplayName?: string | null;
  prices?: PriceItem[];
  promoDeals?: PromoDealDoc[];
  customPromoCodes?: PromoCodeDoc[];
  paystackSetting?: PaystackSetting | null;
  paystackApiEnabled?: boolean;
  onOpenClientAccount?: () => void;
  onReorderDesign?: (designType: string, trackingCode: string) => void;
}) {
  const labels = COPY[lang];
  const quickRateOptions = [
    ...prices
      .filter((p) => p.isNumeric && Number(p.price) > 0)
      .map((p, idx) => ({
        key: `tr-price-${p.id || p.service}-${idx}`,
        val: String(Number(p.price)),
        label: `${p.service} · GH₵${p.price}`,
      })),
    ...promoDeals
      .filter((d) => d.active && Number(d.bundlePrice) > 0)
      .map((d) => ({
        key: `tr-deal-${d.id}`,
        val: String(Number(d.bundlePrice)),
        label: `${d.title} · GH₵${d.bundlePrice}`,
      })),
  ].slice(0, 6);

  const [codeInput, setCodeInput] = useState('');
  const [recentCodes, setRecentCodes] = useState<string[]>(() => loadRecentCodes());
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OrderTrackDoc | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Proof review & tap-to-pin state
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [draftPins, setDraftPins] = useState<ProofPin[]>([]);
  const [pendingPinCoords, setPendingPinCoords] = useState<{ x: number; y: number } | null>(null);
  const [pendingPinNote, setPendingPinNote] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [proofMessage, setProofMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [localVipCode] = useState<string>(() => getOrCreateVipCode());
  const vipCode = syncedVipCode || localVipCode;
  const [vipName, setVipName] = useState('');
  const [vipCopied, setVipCopied] = useState(false);

  // Verified review state
  const [reviewedCodes, setReviewedCodes] = useState<string[]>(() => loadReviewedCodes());
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Client payment claim & Paystack checkout state
  const [paymentClaimOpen, setPaymentClaimOpen] = useState(false);
  const [paymentRefInput, setPaymentRefInput] = useState('');
  const [submittingPaymentClaim, setSubmittingPaymentClaim] = useState(false);
  const [paymentClaimMsg, setPaymentClaimMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [paystackPanelOpen, setPaystackPanelOpen] = useState(false);
  const [paystackAmountInput, setPaystackAmountInput] = useState('');
  const [orderPaymentPlan, setOrderPaymentPlan] = useState<CheckoutPaymentPlan>('full');
  const [orderExpressRush, setOrderExpressRush] = useState(false);
  const [paystackPromoCode, setPaystackPromoCode] = useState('');
  const [paystackEmail, setPaystackEmail] = useState('');
  const [showPaystackEmail, setShowPaystackEmail] = useState(false);
  const [initializingPaystack, setInitializingPaystack] = useState(false);
  const [verifyingPaystack, setVerifyingPaystack] = useState(false);
  const [paystackCheckoutData, setPaystackCheckoutData] = useState<{
    url: string;
    reference: string;
    amount: number;
    currency: string;
  } | null>(null);
  const [paystackStatusMsg, setPaystackStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [serverVerifiedOrderPay, setServerVerifiedOrderPay] = useState<{
    reference: string;
    amount: number;
    currency: string;
    channel: string;
    paymentPlan?: CheckoutPaymentPlan;
    expressRush?: boolean;
    orderTotal?: number;
  } | null>(null);

  useEffect(() => {
    if (syncedCodes.length > 0) {
      setRecentCodes((prev) => Array.from(new Set([...syncedCodes, ...prev])).slice(0, 8));
    }
  }, [syncedCodes]);

  const handleCopyVipCode = async () => {
    try {
      await navigator.clipboard.writeText(vipCode);
      setVipCopied(true);
      setTimeout(() => setVipCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const vipShareUrl = buildWhatsAppUrl(
    `Hey! Check out Smart Don Graphics for crisp flyers, logos, and birthday designs worldwide. Mention my VIP code ${vipCode}${vipName.trim() ? ` (from ${vipName.trim()})` : ''} when booking for priority 24-hr design!`,
  );

  const verifyPaystackReference = async (
    reference: string,
    trackingCode: string,
    silent = false,
  ): Promise<boolean> => {
    const cleanTrack = sanitizeTrackingCode(trackingCode);
    const cleanRef = reference.trim();
    if (!cleanTrack || !cleanRef) return false;
    if (!silent) {
      setVerifyingPaystack(true);
      setPaystackStatusMsg(null);
    }
    try {
      const res = await fetch(
        `/api/paystack/verify?reference=${encodeURIComponent(cleanRef)}&trackingCode=${encodeURIComponent(cleanTrack)}`,
      );
      const data = (await res.json()) as {
        verified?: boolean;
        reference?: string;
        amount?: number;
        baseAmount?: number;
        orderTotal?: number;
        paymentPlan?: CheckoutPaymentPlan;
        expressRush?: boolean;
        promoCode?: string;
        currency?: string;
        channel?: string;
        error?: string;
      };
      if (!res.ok || !data.verified) {
        if (!silent) {
          setPaystackStatusMsg({
            type: 'error',
            text: data.error || 'Could not confirm Paystack payment yet. Try again after completing payment.',
          });
        }
        return false;
      }
      const verifiedRef = data.reference || cleanRef;
      const verifiedAmt = typeof data.amount === 'number' ? data.amount : 0;
      const verifiedBaseAmt = typeof data.baseAmount === 'number' ? data.baseAmount : undefined;
      const verifiedCurrency = data.currency || 'GHS';
      const verifiedChannel = data.channel || 'paystack';
      const verifiedPlan: CheckoutPaymentPlan =
        data.paymentPlan === 'deposit' || data.paymentPlan === 'balance'
          ? data.paymentPlan
          : orderPaymentPlan;
      const verifiedRush = Boolean(data.expressRush);
      const verifiedOrderTotal = typeof data.orderTotal === 'number' ? data.orderTotal : undefined;

      const targetTrack = result?.trackingCode === cleanTrack ? result : await lookupOrderTrack(cleanTrack).catch(() => null);
      const amountCheck = verifyPaystackTransactionAmount({
        tx: {
          reference: verifiedRef,
          amount: verifiedAmt,
          baseAmount: verifiedBaseAmt,
          currency: verifiedCurrency,
          paymentPlan: verifiedPlan,
          promoCode: data.promoCode,
        },
        existingTrack: targetTrack || undefined,
        pricing: prices,
        promoDeals,
        customPromoCodes,
      });

      if (!amountCheck.ok) {
        if (!silent) {
          setPaystackStatusMsg({
            type: 'error',
            text:
              amountCheck.reason ||
              'Paid amount does not match the agreed order quote or service price. Please message Smart Don on WhatsApp.',
          });
        }
        return false;
      }

      setServerVerifiedOrderPay({
        reference: verifiedRef,
        amount: verifiedAmt,
        currency: verifiedCurrency,
        channel: verifiedChannel,
        paymentPlan: verifiedPlan,
        expressRush: verifiedRush,
        orderTotal: verifiedOrderTotal,
      });

      const planTag =
        verifiedPlan === 'deposit'
          ? ' [50% Deposit]'
          : verifiedPlan === 'balance'
            ? ' [50% Balance]'
            : '';
      const rushTag = verifiedRush ? ' [Express]' : '';
      const claimRef = `PAYSTACK-VERIFIED: ${verifiedRef} (${verifiedCurrency} ${verifiedAmt})${planTag}${rushTag}`.slice(0, 120);
      await submitClientPaymentClaim({
        trackingCode: cleanTrack,
        paymentRef: claimRef,
      }).catch(() => {});
      const updated = await lookupOrderTrack(cleanTrack).catch(() => null);
      if (updated) {
        setResult(updated);
        setPaymentRefInput(updated.paymentRef || claimRef);
      }
      setPaystackCheckoutData(null);
      setPaystackPanelOpen(false);
      setPaystackStatusMsg({
        type: 'success',
        text:
          verifiedPlan === 'deposit'
            ? `Paystack 50% deposit received (${verifiedCurrency} ${verifiedAmt})! Balance unlocks clean final files.`
            : `Paystack payment received (${verifiedCurrency} ${verifiedAmt}) & auto-approved!`,
      });
      return true;
    } catch {
      if (!silent) {
        setPaystackStatusMsg({
          type: 'error',
          text: 'Unable to verify Paystack transaction right now.',
        });
      }
      return false;
    } finally {
      if (!silent) {
        setVerifyingPaystack(false);
      }
    }
  };

  const runLookup = async (raw: string, preservePaystackNotice = false) => {
    const clean = sanitizeTrackingCode(raw);
    if (clean.length < 4) {
      setErrorMsg('Enter your tracking code (e.g. SD-7K4M2).');
      return;
    }
    setCodeInput(clean);
    setLoading(true);
    setNotFound(false);
    setErrorMsg(null);
    setProofMessage(null);
    setRevisionOpen(false);
    setServerVerifiedOrderPay(null);
    try {
      const found = await lookupOrderTrack(clean);
      if (found) {
        setResult(found);
        setReviewName((prev) => prev || clientDisplayName || found.firstName || '');
        setReviewComment('');
        setReviewRating(5);
        setReviewMessage(null);
        setDraftPins([]);
        setPendingPinCoords(null);
        setPendingPinNote('');
        setPaymentClaimOpen(false);
        setPaymentRefInput(found.paymentRef || '');
        setPaymentClaimMsg(null);
        setOrderExpressRush(/express|same[- ]day|rush/i.test(found.eta || ''));
        setOrderPaymentPlan(found.paymentStatus === 'deposit_paid' ? 'balance' : 'full');
        const parsedOrderAmt = parseReceiptPayAmount(found.receiptAmount);
        setPaystackAmountInput(
          parsedOrderAmt && parsedOrderAmt.currency === 'GHS'
            ? String(parsedOrderAmt.amount)
            : '',
        );
        if (!preservePaystackNotice) {
          setPaystackPanelOpen(false);
          setPaystackCheckoutData(null);
          setPaystackStatusMsg(null);
        }
        rememberTrackingCode(found.trackingCode);
        setRecentCodes(loadRecentCodes());

        if (found.paymentStatus !== 'paid' && paystackApiEnabled) {
          void fetch(`/api/paystack/check-order?trackingCode=${encodeURIComponent(found.trackingCode)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then(
              async (
                check: {
                  verified?: boolean;
                  reference?: string;
                  amount?: number;
                  baseAmount?: number;
                  orderTotal?: number;
                  paymentPlan?: CheckoutPaymentPlan;
                  expressRush?: boolean;
                  promoCode?: string;
                  currency?: string;
                  channel?: string;
                } | null,
              ) => {
                if (!check?.verified || !check.reference) return;
                const amt = typeof check.amount === 'number' ? check.amount : 0;
                const curr = check.currency || 'GHS';
                const checkPlan: CheckoutPaymentPlan =
                  check.paymentPlan === 'deposit' || check.paymentPlan === 'balance'
                    ? check.paymentPlan
                    : 'full';
                if (found.paymentStatus === 'deposit_paid' && checkPlan === 'deposit') {
                  return;
                }
                const amountCheck = verifyPaystackTransactionAmount({
                  tx: {
                    reference: check.reference,
                    amount: amt,
                    baseAmount: check.baseAmount,
                    currency: curr,
                    paymentPlan: checkPlan,
                    promoCode: check.promoCode,
                  },
                  existingTrack: found,
                  pricing: prices,
                  promoDeals,
                  customPromoCodes,
                });
                if (!amountCheck.ok) {
                  return;
                }
                setServerVerifiedOrderPay({
                  reference: check.reference,
                  amount: amt,
                  currency: curr,
                  channel: check.channel || 'paystack',
                  paymentPlan: checkPlan,
                  expressRush: Boolean(check.expressRush),
                  orderTotal: check.orderTotal,
                });
                const planTag =
                  checkPlan === 'deposit'
                    ? ' [50% Deposit]'
                    : checkPlan === 'balance'
                      ? ' [50% Balance]'
                      : '';
                const rushTag = check.expressRush ? ' [Express]' : '';
                const claimRef = `PAYSTACK-VERIFIED: ${check.reference} (${curr} ${amt})${planTag}${rushTag}`.slice(0, 120);
                if (!found.paymentRef.includes(check.reference)) {
                  await submitClientPaymentClaim({
                    trackingCode: found.trackingCode,
                    paymentRef: claimRef,
                  }).catch(() => {});
                }
                setPaystackStatusMsg({
                  type: 'success',
                  text:
                    checkPlan === 'deposit'
                      ? `Paystack 50% deposit received (${curr} ${amt})!`
                      : `Paystack payment received (${curr} ${amt}) & auto-approved!`,
                });
              },
            )
            .catch(() => {});
        }
      } else {
        setResult(null);
        setNotFound(true);
      }
    } catch (err) {
      setResult(null);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to check order right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const trackParam = params.get('track');
      const refParam = params.get('trxref') || params.get('reference');
      if (trackParam) {
        const cleanTrack = sanitizeTrackingCode(trackParam);
        void runLookup(cleanTrack, Boolean(refParam));
        if (refParam && cleanTrack.length >= 4) {
          void verifyPaystackReference(refParam, cleanTrack);
          params.delete('trxref');
          params.delete('reference');
          const nextSearch = params.toString();
          const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
          window.history.replaceState({}, '', nextUrl);
        }
      }
    } catch {
      // Ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (latestCode) {
      setRecentCodes(loadRecentCodes());
      setCodeInput(latestCode);
    }
  }, [latestCode]);

  useEffect(() => {
    if (!paystackCheckoutData || !result) return;
    let cancelled = false;
    let attempts = 0;

    const pollOnce = async () => {
      if (cancelled || attempts >= 45) return;
      attempts += 1;
      await verifyPaystackReference(paystackCheckoutData.reference, result.trackingCode, true);
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void pollOnce();
      }
    }, 4000);

    const onFocus = () => {
      void pollOnce();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paystackCheckoutData?.reference, result?.trackingCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(codeInput);
  };

  const handleProofImageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!result || result.proofStatus !== 'pending_review' || result.revisionsUsed >= 2) return;
    if (draftPins.length >= 8) {
      setProofMessage({
        type: 'error',
        text: 'Maximum of 8 pins reached for this draft. Remove a pin or type extra notes below.',
      });
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.max(2, Math.min(98, Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1))));
    const y = Math.max(2, Math.min(98, Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1))));
    setPendingPinCoords({ x, y });
    setPendingPinNote('');
    setRevisionOpen(true);
    setProofMessage(null);
  };

  const handleConfirmPendingPin = () => {
    if (!pendingPinCoords) return;
    const note = pendingPinNote.trim().slice(0, 160);
    if (note.length < 2) return;
    const nextId = (draftPins.reduce((max, p) => Math.max(max, p.id), 0) || 0) + 1;
    setDraftPins((prev) => [...prev, { id: nextId, x: pendingPinCoords.x, y: pendingPinCoords.y, note }].slice(0, 8));
    setPendingPinCoords(null);
    setPendingPinNote('');
  };

  const handleProofDecision = async (decision: 'approved' | 'revision_requested') => {
    if (!result) return;
    setProofMessage(null);
    if (
      decision === 'revision_requested' &&
      feedbackInput.trim().length < 3 &&
      draftPins.length === 0
    ) {
      setProofMessage({
        type: 'error',
        text: 'Tap on the draft image to drop a pin or type what you would like changed.',
      });
      return;
    }

    setSubmittingDecision(true);
    try {
      await submitClientProofDecision({
        trackingCode: result.trackingCode,
        decision,
        currentRevisionsUsed: result.revisionsUsed,
        feedback: decision === 'revision_requested' ? feedbackInput : 'Client approved draft proof.',
        proofPins: decision === 'revision_requested' ? draftPins : undefined,
      });
      const updated = await lookupOrderTrack(result.trackingCode);
      if (updated) {
        setResult(updated);
      }
      setRevisionOpen(false);
      setFeedbackInput('');
      setDraftPins([]);
      setPendingPinCoords(null);
      setPendingPinNote('');
      setProofMessage({
        type: 'success',
        text:
          decision === 'approved'
            ? 'Draft approved! Smart Don will prepare and send your clean print-ready files.'
            : 'Revision request & pinned spots sent to Smart Don! We will post your updated draft soon.',
      });
    } catch (err) {
      setProofMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not submit your response right now.',
      });
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!result) return;
    setReviewMessage(null);
    if (reviewComment.trim().length < 5) {
      setReviewMessage({
        type: 'error',
        text: 'Please write a short comment (at least 5 characters).',
      });
      return;
    }

    setSubmittingReview(true);
    try {
      await submitClientReview({
        trackingCode: result.trackingCode,
        clientName: reviewName.trim() || clientDisplayName || result.firstName || 'Smart Don Client',
        designType: result.designType,
        rating: reviewRating,
        comment: reviewComment,
      });
      rememberReviewedCode(result.trackingCode);
      setReviewedCodes(loadReviewedCodes());
      setReviewComment('');
      setReviewMessage({
        type: 'success',
        text: 'Submitted! Pending studio owner approval before appearing on the page.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('missing')) {
        rememberReviewedCode(result.trackingCode);
        setReviewedCodes(loadReviewedCodes());
        setReviewMessage({
          type: 'success',
          text: 'A review has already been submitted for this order code. Thank you!',
        });
      } else {
        setReviewMessage({
          type: 'error',
          text: msg || 'Could not submit your review right now.',
        });
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handlePaymentClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!result) return;
    setPaymentClaimMsg(null);
    if (paymentRefInput.trim().length < 3) {
      setPaymentClaimMsg({
        type: 'error',
        text: 'Enter your MoMo, transfer, or Remitly ID and sender name (at least 3 characters).',
      });
      return;
    }
    setSubmittingPaymentClaim(true);
    try {
      await submitClientPaymentClaim({
        trackingCode: result.trackingCode,
        paymentRef: paymentRefInput,
      });
      const updated = await lookupOrderTrack(result.trackingCode);
      if (updated) {
        setResult(updated);
      }
      setPaymentClaimOpen(false);
      setPaymentClaimMsg({
        type: 'success',
        text: 'Reference received! Smart Don will verify your payment shortly.',
      });
    } catch (err) {
      setPaymentClaimMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send payment reference right now.',
      });
    } finally {
      setSubmittingPaymentClaim(false);
    }
  };

  const downloadFinalAsset = () => {
    if (!result?.finalFileUrl) return;
    const link = document.createElement('a');
    link.href = result.finalFileUrl;
    link.download = `SmartDon-${result.trackingCode}-Final.png`;
    link.click();
  };

  const isDepositSettledStage = result?.paymentStatus === 'deposit_paid';
  const effectivePlan: CheckoutPaymentPlan = isDepositSettledStage
    ? 'balance'
    : orderPaymentPlan === 'balance'
      ? 'full'
      : orderPaymentPlan;
  const effectiveRush = effectivePlan === 'balance' ? false : orderExpressRush;

  const orderCheckoutTotals = calculateCheckoutTotals({
    rawAmount: Number(paystackAmountInput),
    promoCode: paystackPromoCode,
    customPromoCodes,
    expressRush: effectiveRush,
    paymentPlan: effectivePlan,
    paystackSetting,
  });
  const orderPromoSummary = orderCheckoutTotals.promo;
  const orderSubtotal = orderCheckoutTotals.planDueAmount;
  const orderFeeSummary = orderCheckoutTotals.fee;

  const startPaystackCheckout = async (
    amountValue: number,
    trackingCode: string,
    overridePlan?: CheckoutPaymentPlan,
    overrideRush?: boolean,
  ) => {
    const chosenPlan = overridePlan ?? effectivePlan;
    const chosenRush = chosenPlan === 'balance' ? false : (overrideRush ?? effectiveRush);
    const calc = calculateCheckoutTotals({
      rawAmount: amountValue,
      promoCode: paystackPromoCode,
      customPromoCodes,
      expressRush: chosenRush,
      paymentPlan: chosenPlan,
      paystackSetting,
    });
    if (!Number.isFinite(calc.planDueAmount) || calc.planDueAmount <= 0) {
      setPaystackStatusMsg({
        type: 'error',
        text: 'Enter the agreed GH₵ amount (or pick a Rate Card package) first.',
      });
      return;
    }
    setPaystackStatusMsg(null);
    setPaystackCheckoutData(null);
    setInitializingPaystack(true);
    try {
      const res = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingCode,
          email: paystackEmail.trim(),
          amount: calc.paystackTotal,
          baseAmount: calc.planDueAmount,
          processingFee: calc.fee.feeAmount,
          orderTotal: calc.orderTotal,
          paymentPlan: calc.plan,
          expressRush: chosenRush,
          currency: 'GHS',
          returnTarget: 'track',
          ...(calc.promo.valid ? { promoCode: calc.promo.code } : {}),
        }),
      });
      const data = (await res.json()) as {
        authorizationUrl?: string;
        reference?: string;
        error?: string;
      };
      if (!res.ok || !data.authorizationUrl || !data.reference) {
        setPaystackStatusMsg({
          type: 'error',
          text: data.error || 'Could not start Paystack checkout.',
        });
        return;
      }
      setPaystackCheckoutData({
        url: data.authorizationUrl,
        reference: data.reference,
        amount: calc.paystackTotal,
        currency: 'GHS',
      });
    } catch {
      setPaystackStatusMsg({
        type: 'error',
        text: 'Network error while connecting to Paystack.',
      });
    } finally {
      setInitializingPaystack(false);
    }
  };

  const handleInitializePaystack = async (e: FormEvent) => {
    e.preventDefault();
    if (!result) return;
    await startPaystackCheckout(Number(paystackAmountInput), result.trackingCode);
  };

  const activeStageIndex = result
    ? Math.max(
        0,
        ORDER_STAGES.findIndex((s) => s.id === result.stage),
      )
    : -1;

  const revisionsLeft = result ? Math.max(0, 2 - result.revisionsUsed) : 2;
  const isOrderPaidInFull = Boolean(
    result &&
      (result.paymentStatus === 'paid' ||
        (serverVerifiedOrderPay && serverVerifiedOrderPay.paymentPlan !== 'deposit')),
  );
  const isDepositPaidNow = Boolean(
    !isOrderPaidInFull &&
      result &&
      (result.paymentStatus === 'deposit_paid' ||
        serverVerifiedOrderPay?.paymentPlan === 'deposit'),
  );
  const effectivePaymentMethod = serverVerifiedOrderPay
    ? `Paystack (${serverVerifiedOrderPay.channel || 'Verified'})`
    : result?.paymentMethod || 'Paystack';
  const showDraftWatermark = Boolean(
    result && (result.proofStatus !== 'approved' || !isOrderPaidInFull),
  );
  const parsedPayAmount = result ? parseReceiptPayAmount(result.receiptAmount) : null;
  const directPaystackUrl = paystackSetting?.enabled
    ? sanitizePaystackUrl(paystackSetting.checkoutUrl)
    : '';

  return (
    <section id="track-order" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-8 items-start">
            {/* Left Lookup Form */}
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
                {labels.trackerEyebrow}
              </p>
              <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.08] [text-wrap:balance]">
                {labels.trackerTitle}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[52ch]">
                {labels.trackerSubtitle}
              </p>

              {onOpenClientAccount && (
                <button
                  type="button"
                  onClick={onOpenClientAccount}
                  className="mt-3 inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline underline-offset-4 cursor-pointer"
                >
                  <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {clientDisplayName
                      ? `${clientDisplayName} · ${labels.footerAccount}`
                      : labels.trackerSignedOut}
                  </span>
                </button>
              )}

              <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder={labels.trackerPlaceholder}
                  aria-label="Order tracking code"
                  maxLength={32}
                  className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] font-mono text-sm font-semibold tracking-wider text-[#1c1a3d] dark:text-[#f1eeff] placeholder:font-sans placeholder:tracking-normal placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{loading ? labels.trackerChecking : labels.trackerBtn}</span>
                </button>
              </form>

              {recentCodes.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                    {labels.trackerRecentLabel}
                  </span>
                  {recentCodes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => void runLookup(code)}
                      className="min-h-[34px] px-3 py-1 rounded-full bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] font-mono text-xs font-bold text-[#14123a] dark:text-white cursor-pointer"
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}

              {errorMsg && (
                <p className="mt-3 text-xs font-semibold text-[#ff3d81]">{errorMsg}</p>
              )}
              {notFound && (
                <p className="mt-3 text-sm font-semibold text-[#ff3d81]">
                  No order matched that tracking code. Double-check the letters or ask Smart Don on WhatsApp.
                </p>
              )}
            </div>

            {/* Right Progress Card */}
            <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-6">
              {!result ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white">
                      5-step delivery milestone
                    </h3>
                    <span className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                      Live studio sync
                    </span>
                  </div>
                  <div className="space-y-3">
                    {ORDER_STAGES.map((stage, idx) => (
                      <div key={stage.id} className="flex items-start gap-3">
                        <span className="w-7 h-7 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center justify-center text-xs font-extrabold text-[#14123a] dark:text-[#ffb400] tabular-nums shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-display text-sm font-bold text-[#14123a] dark:text-white">
                            {stage.label}
                          </p>
                          <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                            {stage.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d8d3f5] dark:border-[#2d2a6b] pb-4">
                    <div>
                      <p className="font-mono text-xs font-bold text-[#ff3d81] tracking-wider">
                        {result.trackingCode}
                      </p>
                      <h3 className="font-display text-xl font-extrabold text-[#14123a] dark:text-white mt-0.5">
                        {result.firstName} · {sanitizeReceiptProductName(result.designType)}
                      </h3>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] tabular-nums mt-1">
                        Updated {new Date(result.updatedAtMs).toLocaleString()}
                        {result.eta ? ` · Target: ${result.eta}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14123a] dark:text-[#ffb400]">
                        {result.stage === 'ready' ? (
                          <PackageCheck className="w-4 h-4 text-[#1faa59]" aria-hidden="true" />
                        ) : result.stage === 'drafting' || result.stage === 'revisions' ? (
                          <PenTool className="w-4 h-4 text-[#ff3d81]" aria-hidden="true" />
                        ) : result.stage === 'review' ? (
                          <Sparkles className="w-4 h-4 text-[#3a36ff] dark:text-[#ffb400]" aria-hidden="true" />
                        ) : (
                          <Clock className="w-4 h-4 text-[#3a36ff] dark:text-[#ffb400]" aria-hidden="true" />
                        )}
                        <span>{ORDER_STAGES[activeStageIndex]?.label || 'In progress'}</span>
                      </span>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void runLookup(result.trackingCode, true)}
                        aria-label="Refresh order status"
                        className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[11px] font-semibold text-[#14123a] dark:text-white hover:border-[#ff3d81] cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                        <span>{lang === 'fr' ? 'Actualiser' : 'Refresh'}</span>
                      </button>
                      {onReorderDesign && (
                        <button
                          type="button"
                          onClick={() =>
                            onReorderDesign(
                              sanitizeReceiptProductName(result.designType),
                              result.trackingCode,
                            )
                          }
                          className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-full bg-[#ff3d81] hover:bg-[#e03270] text-white text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>{lang === 'fr' ? 'Recommander' : 'Reorder'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stepper */}
                  <div className="space-y-2.5">
                    {ORDER_STAGES.map((stage, idx) => {
                      const done = idx < activeStageIndex || result.stage === 'ready';
                      const current = idx === activeStageIndex && result.stage !== 'ready';
                      return (
                        <div key={stage.id} className="flex items-start gap-3">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 tabular-nums ${
                              done
                                ? 'bg-[#1faa59] text-white'
                                : current
                                  ? 'bg-[#ff3d81] text-white'
                                  : 'bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[#5b5880] dark:text-[#b3afdd]'
                            }`}
                          >
                            {done ? <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold ${
                                done || current
                                  ? 'text-[#14123a] dark:text-white'
                                  : 'text-[#5b5880] dark:text-[#b3afdd]'
                              }`}
                            >
                              {stage.label}
                              {current ? ' (Current step)' : ''}
                            </p>
                            {current && (
                              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                                {stage.description}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {result.statusNote && (
                    <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5">
                      <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                        Studio update note
                      </p>
                      <p className="text-sm font-semibold text-[#14123a] dark:text-white mt-0.5">
                        {result.statusNote}
                      </p>
                    </div>
                  )}

                  {/* Draft Proof & Client Approval Block */}
                  {result.proofImageUrl && (
                    <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#3a36ff] dark:text-[#ffb400]" aria-hidden="true" />
                          <p className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                            Client draft preview
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
                          {result.proofStatus === 'approved'
                            ? 'Approved'
                            : result.proofStatus === 'revision_requested'
                              ? `Edits requested · ${revisionsLeft}/2 free left`
                              : `Awaiting your review · ${revisionsLeft}/2 free edits left`}
                        </span>
                      </div>

                      <div
                        onClick={handleProofImageClick}
                        onContextMenu={(e) => e.preventDefault()}
                        title={
                          result.proofStatus === 'pending_review' && revisionsLeft > 0
                            ? 'Tap anywhere on the draft to pin feedback for Smart Don'
                            : undefined
                        }
                        className={`relative rounded-xl overflow-hidden bg-[#14123a] border border-[#d8d3f5] dark:border-[#2d2a6b] select-none ${
                          result.proofStatus === 'pending_review' && revisionsLeft > 0
                            ? 'cursor-crosshair'
                            : ''
                        }`}
                      >
                        <img
                          src={result.proofImageUrl}
                          alt={`Draft design proof for ${result.trackingCode}`}
                          referrerPolicy="no-referrer"
                          draggable={false}
                          className="w-full max-h-[380px] object-contain mx-auto pointer-events-none"
                        />
                        {showDraftWatermark && (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
                          >
                            <div className="grid grid-cols-2 gap-10 -rotate-24 opacity-35">
                              {Array.from({ length: 6 }).map((_, idx) => (
                                <span
                                  key={idx}
                                  className="font-display text-sm sm:text-base font-extrabold tracking-widest uppercase text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] whitespace-nowrap"
                                >
                                  SMART DON DRAFT
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Rendered Revision Pins (drafting or already submitted) */}
                        {(draftPins.length > 0 ? draftPins : result.proofPins).map((pin) => (
                          <div
                            key={`${pin.id}-${pin.x}-${pin.y}`}
                            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                            onClick={(ev) => ev.stopPropagation()}
                            title={`#${pin.id}: ${pin.note}`}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#ff3d81] text-white border-2 border-white shadow-md flex items-center justify-center text-[11px] font-extrabold tabular-nums pointer-events-auto"
                          >
                            {pin.id}
                          </div>
                        ))}

                        {pendingPinCoords && (
                          <div
                            style={{ left: `${pendingPinCoords.x}%`, top: `${pendingPinCoords.y}%` }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#ffb400] text-[#14123a] border-2 border-white shadow-lg flex items-center justify-center text-xs font-extrabold animate-bounce pointer-events-none"
                          >
                            +
                          </div>
                        )}
                      </div>

                      {result.proofStatus === 'pending_review' && revisionsLeft > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#3a36ff] dark:text-[#ffb400] font-semibold">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Tap directly on any spot of the draft above to pin an edit note.</span>
                          </span>
                          {draftPins.length > 0 && (
                            <span className="tabular-nums font-bold text-[#ff3d81]">
                              {draftPins.length} pin{draftPins.length === 1 ? '' : 's'} placed
                            </span>
                          )}
                        </div>
                      )}

                      {pendingPinCoords && (
                        <div className="rounded-xl bg-[#fff7d6] dark:bg-[#2a210d] border border-[#ffb400] p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#14123a] dark:text-[#ffb400]">
                              New pin at ({pendingPinCoords.x}%, {pendingPinCoords.y}%)
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setPendingPinCoords(null);
                                setPendingPinNote('');
                              }}
                              aria-label="Cancel pin"
                              className="text-[#5b5880] hover:text-[#ff3d81] cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={160}
                              autoFocus
                              value={pendingPinNote}
                              onChange={(e) => setPendingPinNote(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleConfirmPendingPin();
                                }
                              }}
                              placeholder="What should Smart Don change at this spot?"
                              className="flex-1 min-w-0 min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs focus:outline-none focus:ring-2 focus:ring-[#ffb400]"
                            />
                            <button
                              type="button"
                              disabled={pendingPinNote.trim().length < 2}
                              onClick={handleConfirmPendingPin}
                              className="min-h-[36px] px-3.5 rounded-lg bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                            >
                              Add pin
                            </button>
                          </div>
                        </div>
                      )}

                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        {showDraftWatermark
                          ? 'Preview watermarked for review. Clean high-resolution files are sent after approval & payment.'
                          : 'Approved & paid — clean high-resolution files ready in your vault.'}
                      </p>

                      {result.proofPins.length > 0 && draftPins.length === 0 && (
                        <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] p-3 space-y-1.5 text-xs">
                          <p className="font-bold text-[#14123a] dark:text-[#ffb400]">
                            Your pinned spots ({result.proofPins.length}):
                          </p>
                          <div className="space-y-1">
                            {result.proofPins.map((pin) => (
                              <p key={pin.id} className="text-[#1c1a3d] dark:text-[#f1eeff]">
                                <span className="font-extrabold text-[#ff3d81] tabular-nums">#{pin.id}</span> · {pin.note}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}

                      {result.clientFeedback && (
                        <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] px-3 py-2.5 text-xs">
                          <span className="font-bold text-[#14123a] dark:text-[#ffb400]">
                            Your feedback:{' '}
                          </span>
                          <span className="text-[#1c1a3d] dark:text-[#f1eeff]">
                            {result.clientFeedback}
                          </span>
                        </div>
                      )}

                      {proofMessage && (
                        <p
                          className={`text-xs font-semibold ${
                            proofMessage.type === 'success'
                              ? 'text-[#17893f] dark:text-[#7ef0a8]'
                              : 'text-[#ff3d81]'
                          }`}
                        >
                          {proofMessage.text}
                        </p>
                      )}

                      {result.proofStatus === 'pending_review' && (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex flex-col sm:flex-row gap-2">
                            <button
                              type="button"
                              disabled={submittingDecision}
                              onClick={() => void handleProofDecision('approved')}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                            >
                              <ThumbsUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Approve this draft</span>
                            </button>
                            {revisionsLeft > 0 && (
                              <button
                                type="button"
                                disabled={submittingDecision}
                                onClick={() => setRevisionOpen((prev) => !prev)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full border border-[#ff3d81] text-[#ff3d81] hover:bg-[#ff3d81] hover:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                              >
                                <PenTool className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>
                                  {draftPins.length > 0
                                    ? `Send ${draftPins.length} pin edit${draftPins.length === 1 ? '' : 's'}`
                                    : `Request edit (${revisionsLeft} free left)`}
                                </span>
                              </button>
                            )}
                          </div>

                          {revisionOpen && (
                            <div className="space-y-2.5 pt-1">
                              {draftPins.length > 0 && (
                                <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3 space-y-1.5">
                                  <p className="text-[11px] font-bold text-[#14123a] dark:text-[#ffb400]">
                                    Pinned edits to send ({draftPins.length}):
                                  </p>
                                  {draftPins.map((pin) => (
                                    <div
                                      key={pin.id}
                                      className="flex items-center justify-between gap-2 text-xs bg-white dark:bg-[#1a1850] rounded-lg px-2.5 py-1.5 border border-[#d8d3f5]/60 dark:border-[#2d2a6b]"
                                    >
                                      <span className="min-w-0 truncate">
                                        <strong className="text-[#ff3d81] tabular-nums">#{pin.id}</strong>{' '}
                                        {pin.note}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDraftPins((prev) => prev.filter((item) => item.id !== pin.id))
                                        }
                                        aria-label={`Remove pin ${pin.id}`}
                                        className="text-[#5b5880] hover:text-[#ff3d81] cursor-pointer shrink-0"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <textarea
                                rows={2}
                                maxLength={400}
                                value={feedbackInput}
                                onChange={(e) => setFeedbackInput(e.target.value)}
                                placeholder={
                                  draftPins.length > 0
                                    ? 'Optional extra summary note (or tap Send edit request now)...'
                                    : 'Tell Smart Don what to adjust (or tap directly on the draft image above to pin)...'
                                }
                                className="w-full p-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                              />
                              <button
                                type="button"
                                disabled={submittingDecision}
                                onClick={() => void handleProofDecision('revision_requested')}
                                className="inline-flex items-center justify-center min-h-[40px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                {submittingDecision ? 'Sending...' : 'Send edit request'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Final High-Res Download Vault */}
                  {result.finalFileUrl && (
                    <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5 space-y-2.5">
                      {isOrderPaidInFull ? (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={result.finalFileUrl}
                              alt={`Final clean design for ${result.trackingCode}`}
                              className="w-12 h-12 rounded-lg object-cover border border-[#1faa59]/50 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-display text-sm font-extrabold text-[#17893f] dark:text-[#7ef0a8] truncate">
                                Clean High-Res File Unlocked
                              </p>
                              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                                Unwatermarked print-ready design saved in your order vault.
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={downloadFinalAsset}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Download Clean Design</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5">
                          <Lock className="w-4 h-4 text-[#ffb400] shrink-0 mt-0.5" aria-hidden="true" />
                          <div>
                            <p className="font-display text-xs font-extrabold text-[#14123a] dark:text-white">
                              Clean High-Res File Ready in Vault
                            </p>
                            <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                              Unwatermarked download unlocks automatically once Paystack payment confirms or Smart Don marks your order Paid in full.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Payment & Receipt Card + Client MoMo Reference Claim */}
                  <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                          Payment & receipt ·{' '}
                          <span className="font-bold text-[#14123a] dark:text-[#ffb400]">
                            {isOrderPaidInFull
                              ? serverVerifiedOrderPay && result.paymentStatus !== 'paid'
                                ? 'Paid via Paystack (Auto-Approved)'
                                : 'Paid in full'
                              : isDepositPaidNow
                                ? '50% Deposit paid'
                                : 'Quote / Awaiting payment'}
                          </span>
                        </p>
                        <p className="text-sm font-bold text-[#14123a] dark:text-white tabular-nums mt-0.5">
                          {formatReceiptAmount(result.receiptAmount) ||
                            (serverVerifiedOrderPay
                              ? `GH₵${serverVerifiedOrderPay.orderTotal || serverVerifiedOrderPay.amount}`
                              : 'Price confirmed on WhatsApp')}{' '}
                          · {effectivePaymentMethod}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isOrderPaidInFull && paystackApiEnabled && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpen = !paystackPanelOpen;
                              setPaystackPanelOpen(nextOpen);
                              setPaymentClaimOpen(false);
                              if (
                                nextOpen &&
                                parsedPayAmount &&
                                parsedPayAmount.currency === 'GHS' &&
                                !paystackCheckoutData
                              ) {
                                void startPaystackCheckout(
                                  parsedPayAmount.amount,
                                  result.trackingCode,
                                  isDepositPaidNow ? 'balance' : orderPaymentPlan,
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            <CreditCard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {parsedPayAmount && parsedPayAmount.currency === 'GHS'
                                ? isDepositPaidNow
                                  ? `Pay 50% Balance (GH₵${Number((parsedPayAmount.amount * 0.5).toFixed(2))})`
                                  : `Pay GH₵${parsedPayAmount.amount} (Full or 50%)`
                                : isDepositPaidNow
                                  ? 'Pay Remaining 50% Balance'
                                  : 'Pay with Paystack'}
                            </span>
                          </button>
                        )}
                        {!isOrderPaidInFull &&
                          !paystackApiEnabled &&
                          directPaystackUrl && (
                            <a
                              href={directPaystackUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-xs font-bold whitespace-nowrap"
                            >
                              <CreditCard className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{paystackSetting?.label || 'Pay via Paystack'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </a>
                          )}
                        {!isOrderPaidInFull && (
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentClaimOpen((prev) => !prev);
                              setPaystackPanelOpen(false);
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-[#ffb400] text-[#14123a] text-xs font-bold cursor-pointer whitespace-nowrap hover:opacity-90"
                          >
                            <span>{result.paymentRef ? 'Update Payment Ref' : 'Submit Payment Ref'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void downloadBrandedReceiptCard({
                              trackingCode: result.trackingCode,
                              clientName: result.firstName,
                              designType: sanitizeReceiptProductName(result.designType),
                              amount:
                                result.receiptAmount ||
                                (serverVerifiedOrderPay
                                  ? `GH₵${serverVerifiedOrderPay.orderTotal || serverVerifiedOrderPay.amount}`
                                  : ''),
                              paymentStatus: isOrderPaidInFull
                                ? 'paid'
                                : isDepositPaidNow
                                  ? 'deposit_paid'
                                  : result.paymentStatus,
                              paymentMethod: effectivePaymentMethod,
                              paymentRef: serverVerifiedOrderPay?.reference || result.paymentRef || undefined,
                              eta: result.eta,
                            })
                          }
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-xs font-semibold text-[#14123a] dark:text-white cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {!isOrderPaidInFull && !isDepositPaidNow
                              ? 'Download quote card'
                              : 'Download receipt PNG'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {result.paymentRef && !isOrderPaidInFull && !paymentClaimOpen && (
                      <p className="text-xs font-semibold text-[#17893f] dark:text-[#7ef0a8] bg-[#f4f1ff] dark:bg-[#0e0d28] rounded-lg px-3 py-2">
                        Payment ref submitted: {result.paymentRef} (Pending studio confirmation)
                      </p>
                    )}

                    {paymentClaimMsg && (
                      <p
                        className={`text-xs font-semibold ${
                          paymentClaimMsg.type === 'success'
                            ? 'text-[#17893f] dark:text-[#7ef0a8]'
                            : 'text-[#ff3d81]'
                        }`}
                      >
                        {paymentClaimMsg.text}
                      </p>
                    )}

                    {paystackStatusMsg && (
                      <p
                        className={`text-xs font-semibold ${
                          paystackStatusMsg.type === 'success'
                            ? 'text-[#17893f] dark:text-[#7ef0a8]'
                            : 'text-[#ff3d81]'
                        }`}
                      >
                        {paystackStatusMsg.text}
                      </p>
                    )}

                    {paystackPanelOpen &&
                      !isOrderPaidInFull &&
                      paystackApiEnabled && (
                        <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#09A5DB]/40 p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#14123a] dark:text-white">
                              Paystack Checkout (MoMo, Visa, Mastercard, Apple Pay)
                            </p>
                            {directPaystackUrl && (
                              <a
                                href={directPaystackUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#09A5DB] hover:underline"
                              >
                                <span>Quick Payment Page</span>
                                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>

                          <form onSubmit={handleInitializePaystack} className="space-y-2.5">
                            {quickRateOptions.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {quickRateOptions.map((opt) => (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => {
                                      setPaystackAmountInput(opt.val);
                                      void startPaystackCheckout(Number(opt.val), result.trackingCode);
                                    }}
                                    className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                                      paystackAmountInput === opt.val
                                        ? 'bg-[#09A5DB] text-white'
                                        : 'bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[#14123a] dark:text-white'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                                <span className="text-xs font-extrabold text-[#14123a] dark:text-[#ffb400]">
                                  GH₵
                                </span>
                                <input
                                  type="number"
                                  min={1}
                                  max={100000}
                                  step="0.01"
                                  required
                                  value={paystackAmountInput}
                                  onChange={(e) => {
                                    setPaystackAmountInput(e.target.value);
                                    setPaystackCheckoutData(null);
                                  }}
                                  placeholder="Enter agreed amount"
                                  aria-label="Payment amount in GH₵"
                                  className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#09A5DB]"
                                />
                              </div>
                              {!paystackCheckoutData && (
                                <button
                                  type="submit"
                                  disabled={initializingPaystack}
                                  className="min-h-[38px] px-4 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                                >
                                  {initializingPaystack ? 'Preparing...' : 'Continue'}
                                </button>
                              )}
                            </div>

                            {isDepositSettledStage ? (
                              <div className="rounded-lg bg-[#1faa59]/15 border border-[#1faa59]/35 px-3 py-2 text-xs font-bold text-[#17893f] dark:text-[#7ef0a8]">
                                50% deposit already received — pay your remaining 50% balance below to unlock clean final files.
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Order payment plan">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOrderPaymentPlan('full');
                                      setPaystackCheckoutData(null);
                                    }}
                                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                                      orderPaymentPlan === 'full'
                                        ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                                        : 'bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[#14123a] dark:text-white'
                                    }`}
                                  >
                                    Full Payment (100%)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOrderPaymentPlan('deposit');
                                      setPaystackCheckoutData(null);
                                    }}
                                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                                      orderPaymentPlan === 'deposit'
                                        ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                                        : 'bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[#14123a] dark:text-white'
                                    }`}
                                  >
                                    50% Deposit to Start
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  aria-pressed={orderExpressRush}
                                  onClick={() => {
                                    setOrderExpressRush((prev) => !prev);
                                    setPaystackCheckoutData(null);
                                  }}
                                  className={`w-full min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                    orderExpressRush
                                      ? 'bg-[#ff3d81]/15 border-[#ff3d81] text-[#14123a] dark:text-white'
                                      : 'bg-white dark:bg-[#1a1850] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#5b5880] dark:text-[#b3afdd]'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Zap className="w-3.5 h-3.5 text-[#ff3d81] shrink-0" aria-hidden="true" />
                                    <span>Same-day Express Rush (3–4 hrs)</span>
                                  </span>
                                  <span className="font-bold tabular-nums text-[#ff3d81]">
                                    {orderExpressRush ? `Added (+GH₵${EXPRESS_RUSH_FEE})` : `+GH₵${EXPRESS_RUSH_FEE}`}
                                  </span>
                                </button>
                              </div>
                            )}

                            {orderPromoSummary.valid && orderPromoSummary.discountAmount > 0 && (
                              <div className="rounded-lg bg-[#1faa59]/15 border border-[#1faa59]/35 px-3 py-1.5 text-[11px] font-bold text-[#17893f] dark:text-[#7ef0a8] flex items-center justify-between gap-2 tabular-nums">
                                <span>
                                  Promo {orderPromoSummary.code} ({orderPromoSummary.discountSummary})
                                </span>
                                <span>
                                  Save GH₵{orderPromoSummary.discountAmount} · Design GH₵{orderCheckoutTotals.baseAfterPromo}
                                </span>
                              </div>
                            )}

                            {orderPromoSummary.expired && (
                              <p className="text-[11px] font-semibold text-[#ff3d81]">
                                Promo code {orderPromoSummary.code} has expired.
                              </p>
                            )}

                            {orderCheckoutTotals.orderTotal > 0 &&
                              (orderFeeSummary.feeEnabled || effectiveRush || effectivePlan !== 'full') && (
                                <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] px-3 py-2 text-[11px] space-y-1 tabular-nums">
                                  <div className="flex items-center justify-between gap-2 text-[#5b5880] dark:text-[#b3afdd]">
                                    <span>{isDepositSettledStage ? 'Order total' : 'Design amount'}</span>
                                    <span className="font-bold text-[#14123a] dark:text-white">
                                      GH₵{orderCheckoutTotals.baseAfterPromo}
                                    </span>
                                  </div>
                                  {orderCheckoutTotals.rushFee > 0 && (
                                    <div className="flex items-center justify-between gap-2 text-[#5b5880] dark:text-[#b3afdd]">
                                      <span>Same-day Express Rush</span>
                                      <span className="font-bold text-[#ff3d81]">
                                        +GH₵{orderCheckoutTotals.rushFee}
                                      </span>
                                    </div>
                                  )}
                                  {effectivePlan !== 'full' && (
                                    <div className="flex items-center justify-between gap-2 text-[#5b5880] dark:text-[#b3afdd]">
                                      <span>
                                        {effectivePlan === 'balance'
                                          ? 'Remaining 50% balance due'
                                          : `50% deposit due now (of GH₵${orderCheckoutTotals.orderTotal})`}
                                      </span>
                                      <span className="font-bold text-[#17893f] dark:text-[#7ef0a8]">
                                        GH₵{orderSubtotal}
                                      </span>
                                    </div>
                                  )}
                                  {orderFeeSummary.feeEnabled && orderFeeSummary.feeAmount > 0 && (
                                    <div className="flex items-center justify-between gap-2 text-[#5b5880] dark:text-[#b3afdd]">
                                      <span>Paystack fee ({orderFeeSummary.feeLabel})</span>
                                      <span className="font-bold text-[#ff3d81]">
                                        +GH₵{orderFeeSummary.feeAmount}
                                      </span>
                                    </div>
                                  )}
                                  <div className="pt-1 border-t border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center justify-between gap-2 text-xs font-extrabold text-[#14123a] dark:text-white">
                                    <span>Total to pay on Paystack</span>
                                    <span>GH₵{orderFeeSummary.totalAmount}</span>
                                  </div>
                                </div>
                              )}

                            <div className="flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setShowPaystackEmail((prev) => !prev)}
                                className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd] hover:underline cursor-pointer"
                              >
                                {showPaystackEmail
                                  ? 'Hide email & promo code'
                                  : '+ Add promo code or receipt email (optional)'}
                              </button>
                              {vipCode && paystackPromoCode !== vipCode && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPaystackPromoCode(vipCode);
                                    setShowPaystackEmail(true);
                                    setPaystackCheckoutData(null);
                                  }}
                                  className="text-[11px] font-bold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                                >
                                  Apply my {vipCode} (-10%)
                                </button>
                              )}
                            </div>

                            {showPaystackEmail && (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  maxLength={24}
                                  value={paystackPromoCode}
                                  onChange={(e) => {
                                    setPaystackPromoCode(normalizePromoCode(e.target.value));
                                    setPaystackCheckoutData(null);
                                  }}
                                  placeholder="Promo / VIP code (e.g. SMARTDON10 or SDG-VIP-...)"
                                  aria-label="Promo or VIP discount code (optional)"
                                  className="w-full min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] font-mono text-xs uppercase focus:outline-none focus:ring-2 focus:ring-[#09A5DB]"
                                />
                                <div className="flex flex-col sm:flex-row gap-2">
                                  <input
                                    type="email"
                                    maxLength={160}
                                    value={paystackEmail}
                                    onChange={(e) => {
                                      setPaystackEmail(e.target.value);
                                      setPaystackCheckoutData(null);
                                    }}
                                    placeholder="Optional email for Paystack receipt"
                                    aria-label="Email address for Paystack receipt (optional)"
                                    className="flex-1 min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs focus:outline-none focus:ring-2 focus:ring-[#09A5DB]"
                                  />
                                  <button
                                    type="submit"
                                    disabled={initializingPaystack}
                                    className="min-h-[36px] px-3.5 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                                  >
                                    Update link
                                  </button>
                                </div>
                              </div>
                            )}
                          </form>

                          {initializingPaystack && (
                            <p className="text-xs font-semibold text-[#09A5DB]">
                              Preparing secure Paystack checkout...
                            </p>
                          )}

                          {paystackCheckoutData && (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <a
                                href={paystackCheckoutData.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-bold whitespace-nowrap shadow-sm"
                              >
                                <span>
                                  Tap to Pay {paystackCheckoutData.currency} {paystackCheckoutData.amount} Now
                                </span>
                                <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                              </a>
                              <button
                                type="button"
                                disabled={verifyingPaystack}
                                onClick={() =>
                                  void verifyPaystackReference(
                                    paystackCheckoutData.reference,
                                    result.trackingCode,
                                  )
                                }
                                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                              >
                                {verifyingPaystack ? 'Checking Paystack...' : 'I completed payment — Verify'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                    {paymentClaimOpen && !isOrderPaidInFull && (
                      <form onSubmit={handlePaymentClaimSubmit} className="pt-1 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={paymentRefInput}
                          onChange={(e) => setPaymentRefInput(e.target.value)}
                          placeholder="MoMo / Paystack / Bank / Remitly Ref & sender name"
                          aria-label="Payment Transaction ID or sender name"
                          className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                        />
                        <button
                          type="submit"
                          disabled={submittingPaymentClaim}
                          className="min-h-[40px] px-4 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                        >
                          {submittingPaymentClaim ? 'Sending...' : 'Submit Ref'}
                        </button>
                      </form>
                    )}
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      `Hello Smart Don, I am checking on order ${result.trackingCode} (${sanitizeReceiptProductName(result.designType)}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Message Smart Don about {result.trackingCode}</span>
                  </a>

                  {(result.proofStatus === 'approved' || result.stage === 'ready') && (
                    <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                          How was your design experience?
                        </p>
                        <span className="text-[11px] font-semibold text-[#ff3d81]">
                          Verified order
                        </span>
                      </div>

                      {reviewedCodes.includes(result.trackingCode) ? (
                        <p className="text-xs font-semibold text-[#17893f] dark:text-[#7ef0a8]">
                          {reviewMessage?.text ||
                            'Thank you! Your verified review has been submitted for this order.'}
                        </p>
                      ) : (
                        <form onSubmit={handleReviewSubmit} className="space-y-2.5">
                          <div className="flex items-center gap-1.5" role="group" aria-label="Star rating">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setReviewRating(star)}
                                aria-label={`${star} star${star === 1 ? '' : 's'}`}
                                className="p-1 rounded-lg hover:scale-110 transition-transform cursor-pointer"
                              >
                                <Star
                                  className={`w-5 h-5 ${
                                    star <= reviewRating
                                      ? 'fill-[#ffb400] text-[#ffb400]'
                                      : 'text-[#d8d3f5] dark:text-[#2d2a6b]'
                                  }`}
                                />
                              </button>
                            ))}
                            <span className="ml-1.5 text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
                              {reviewRating}/5
                            </span>
                          </div>

                          <input
                            type="text"
                            maxLength={60}
                            value={reviewName}
                            onChange={(e) => setReviewName(e.target.value)}
                            placeholder="Your name or business name"
                            aria-label="Reviewer display name"
                            className="w-full min-h-[38px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm"
                          />

                          <textarea
                            rows={2}
                            maxLength={300}
                            required
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            placeholder="Share a quick word about your finished design..."
                            aria-label="Review comment"
                            className="w-full p-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                          />

                          {reviewMessage && (
                            <p
                              className={`text-xs font-semibold ${
                                reviewMessage.type === 'success'
                                  ? 'text-[#17893f] dark:text-[#7ef0a8]'
                                  : 'text-[#ff3d81]'
                              }`}
                            >
                              {reviewMessage.text}
                            </p>
                          )}

                          <button
                            type="submit"
                            disabled={submittingReview}
                            className="inline-flex items-center justify-center min-h-[40px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold hover:opacity-90 cursor-pointer disabled:opacity-60"
                          >
                            {submittingReview ? 'Submitting...' : 'Submit studio review'}
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Don Club VIP Referral Pass */}
          <div className="mt-8 pt-7 border-t border-[#d8d3f5] dark:border-[#2d2a6b]">
            <div className="rounded-2xl bg-[#14123a] text-white p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 items-center">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] uppercase text-[#ffb400]">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Don Club VIP Pass</span>
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white mt-1">
                  Refer a friend, earn 20% off or a free resize
                </h3>
                <p className="mt-2 text-sm text-[#cfcbff] max-w-[54ch] leading-relaxed">
                  Share your personal studio code with business owners or celebrants. When they book with your code, you unlock a reward on your next design.
                </p>

                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <input
                    type="text"
                    value={vipName}
                    onChange={(e) => setVipName(e.target.value)}
                    maxLength={40}
                    placeholder="Your name (optional, for the invite)"
                    aria-label="Your name for VIP invite"
                    className="sm:w-64 min-h-[42px] px-3.5 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-[#ffb400]"
                  />

                  <button
                    type="button"
                    onClick={handleCopyVipCode}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {vipCopied ? (
                      <>
                        <Check className="w-4 h-4 text-[#1faa59]" aria-hidden="true" />
                        <span>Code copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Copy code</span>
                      </>
                    )}
                  </button>

                  <a
                    href={vipShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Share VIP invite</span>
                  </a>
                </div>
              </div>

              <div className="rounded-xl bg-gradient-to-br from-[#231f6b] via-[#1a1752] to-[#3a36ff]/60 border border-[#ffb400]/45 p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#cfcbff]">
                  <span>Smart Don Graphics · Member Pass</span>
                  <span className="font-semibold text-[#ffb400]">Worldwide Studio</span>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/70">
                    Your personal referral code
                  </p>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold tracking-widest text-[#ffb400] tabular-nums mt-1">
                    {vipCode}
                  </p>
                </div>
                <p className="text-xs text-[#dcd9ff]">
                  {vipName.trim() ? `Issued to ${vipName.trim()} · ` : ''}Valid for flyers, logos, cards &amp; banners
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
