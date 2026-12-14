import { FormEvent, useEffect, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MessageCircle,
  PackageCheck,
  PenTool,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  UserCircle2,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import {
  OrderStage,
  OrderTrackDoc,
  lookupOrderTrack,
  sanitizeTrackingCode,
  submitClientProofDecision,
} from '../services/studioStore';
import { downloadBrandedReceiptCard } from '../utils/receiptGenerator';

const MY_CODES_KEY = 'smartdon_my_tracking_codes_v1';
const VIP_CODE_KEY = 'smartdon_vip_referral_v1';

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

export function OrderTrackerSection({
  latestCode,
  syncedCodes = [],
  syncedVipCode = null,
  clientDisplayName = null,
  onOpenClientAccount,
}: {
  latestCode?: string | null;
  syncedCodes?: string[];
  syncedVipCode?: string | null;
  clientDisplayName?: string | null;
  onOpenClientAccount?: () => void;
}) {
  const [codeInput, setCodeInput] = useState('');
  const [recentCodes, setRecentCodes] = useState<string[]>(() => loadRecentCodes());
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OrderTrackDoc | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Proof review interaction state
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [proofMessage, setProofMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [localVipCode] = useState<string>(() => getOrCreateVipCode());
  const vipCode = syncedVipCode || localVipCode;
  const [vipName, setVipName] = useState('');
  const [vipCopied, setVipCopied] = useState(false);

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
    `Hey! Check out Smart Don Graphics for crisp flyers, logos, and birthday designs in Tamale. Mention my VIP code ${vipCode}${vipName.trim() ? ` (from ${vipName.trim()})` : ''} when booking for priority 24-hr design!`,
  );

  const runLookup = async (raw: string) => {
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
    try {
      const found = await lookupOrderTrack(clean);
      if (found) {
        setResult(found);
        rememberTrackingCode(found.trackingCode);
        setRecentCodes(loadRecentCodes());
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
      if (trackParam) {
        void runLookup(trackParam);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (latestCode) {
      setRecentCodes(loadRecentCodes());
      setCodeInput(latestCode);
    }
  }, [latestCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(codeInput);
  };

  const handleProofDecision = async (decision: 'approved' | 'revision_requested') => {
    if (!result) return;
    setProofMessage(null);
    if (decision === 'revision_requested' && feedbackInput.trim().length < 3) {
      setProofMessage({
        type: 'error',
        text: 'Please type what you would like changed before submitting.',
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
      });
      const updated = await lookupOrderTrack(result.trackingCode);
      if (updated) {
        setResult(updated);
      }
      setRevisionOpen(false);
      setFeedbackInput('');
      setProofMessage({
        type: 'success',
        text:
          decision === 'approved'
            ? 'Draft approved! Smart Don will prepare and send your clean print-ready files.'
            : 'Revision request sent to Smart Don! We will post your updated draft soon.',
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

  const activeStageIndex = result
    ? Math.max(
        0,
        ORDER_STAGES.findIndex((s) => s.id === result.stage),
      )
    : -1;

  const revisionsLeft = result ? Math.max(0, 2 - result.revisionsUsed) : 2;
  const showDraftWatermark = Boolean(
    result && (result.proofStatus !== 'approved' || result.paymentStatus !== 'paid'),
  );

  return (
    <section id="track-order" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-8 items-start">
            {/* Left Lookup Form */}
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
                Order status & proofs
              </p>
              <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.08]">
                Track your design & review drafts
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[52ch]">
                Enter your tracking code to check live progress, preview your watermarked draft proof, request edits, or download your receipt.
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
                      ? `Signed in as ${clientDisplayName} · Manage synced orders`
                      : 'Sign in or create client account to sync orders across phones'}
                  </span>
                </button>
              )}

              <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. SD-7K4M2)"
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
                  <span>{loading ? 'Checking...' : 'Check status'}</span>
                </button>
              </form>

              {recentCodes.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                    Your recent codes:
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
                        {result.firstName} · {result.designType}
                      </h3>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] tabular-nums mt-1">
                        Updated {new Date(result.updatedAtMs).toLocaleString()}
                        {result.eta ? ` · Target: ${result.eta}` : ''}
                      </p>
                    </div>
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
                        onContextMenu={(e) => e.preventDefault()}
                        className="relative rounded-xl overflow-hidden bg-[#14123a] border border-[#d8d3f5] dark:border-[#2d2a6b] select-none"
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
                      </div>

                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        {showDraftWatermark
                          ? 'Preview watermarked for review. Clean high-resolution files are sent after approval & payment.'
                          : 'Approved & paid — clean high-resolution files ready on WhatsApp.'}
                      </p>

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
                                <span>Request edit ({revisionsLeft} free left)</span>
                              </button>
                            )}
                          </div>

                          {revisionOpen && (
                            <div className="space-y-2 pt-1">
                              <textarea
                                rows={2}
                                maxLength={400}
                                value={feedbackInput}
                                onChange={(e) => setFeedbackInput(e.target.value)}
                                placeholder="Tell Smart Don what to adjust (e.g. make the date bigger, change background colour to gold)..."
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

                  {/* Payment & Receipt Card */}
                  <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                        Payment & receipt ·{' '}
                        <span className="font-bold text-[#14123a] dark:text-[#ffb400]">
                          {result.paymentStatus === 'paid'
                            ? 'Paid in full'
                            : result.paymentStatus === 'deposit_paid'
                              ? 'Deposit paid'
                              : 'Quote / Awaiting payment'}
                        </span>
                      </p>
                      <p className="text-sm font-bold text-[#14123a] dark:text-white tabular-nums mt-0.5">
                        {result.receiptAmount
                          ? result.receiptAmount.toUpperCase().startsWith('GH')
                            ? result.receiptAmount
                            : `GH₵${result.receiptAmount}`
                          : 'Price confirmed on WhatsApp'}{' '}
                        · {result.paymentMethod || 'MTN MoMo'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadBrandedReceiptCard({
                          trackingCode: result.trackingCode,
                          clientName: result.firstName,
                          designType: result.designType,
                          amount: result.receiptAmount,
                          paymentStatus: result.paymentStatus,
                          paymentMethod: result.paymentMethod,
                          eta: result.eta,
                        })
                      }
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-xs font-semibold text-[#14123a] dark:text-white cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {result.paymentStatus === 'unpaid'
                          ? 'Download quote card'
                          : 'Download receipt PNG'}
                      </span>
                    </button>
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      `Hello Smart Don, I am checking on order ${result.trackingCode} (${result.designType}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Message Smart Don about {result.trackingCode}</span>
                  </a>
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
                  <span className="font-semibold text-[#ffb400]">Tamale Studio</span>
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
