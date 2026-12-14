import { FormEvent, useEffect, useRef, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Inbox,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  Receipt,
  RefreshCw,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { optimizePortfolioImage } from '../utils/imageOptimizer';
import {
  buildReceiptSummaryText,
  downloadBrandedReceiptCard,
} from '../utils/receiptGenerator';
import { auth, googleProvider, STUDIO_OWNER_EMAIL } from '../firebase';
import {
  CustomPortfolioDoc,
  CustomPricingDoc,
  InquiryStatus,
  OrderStage,
  OrderTrackDoc,
  PaymentStatus,
  PromoBannerSetting,
  PromoDealDoc,
  ProofStatus,
  StudioInquiry,
  addCustomPortfolioItem,
  deleteCustomPortfolioItem,
  deleteInquiryRecord,
  deletePricingItem,
  deletePromoDeal,
  fetchAdminOrderTracksMap,
  fetchStudioInquiries,
  generateTrackingCode,
  savePromoBannerSetting,
  syncOrderTrack,
  togglePortfolioItemVisibility,
  updateInquiryRecord,
  upsertPricingItem,
  upsertPromoDeal,
} from '../services/studioStore';
import {
  PortfolioCategory,
  SITE,
  buildWhatsAppUrl,
  formatBriefText,
} from '../data/siteData';
import { ORDER_STAGES } from './OrderTrackerSection';

interface StudioDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  customPortfolio: CustomPortfolioDoc[];
  customPricing: CustomPricingDoc[];
  promoDeals: PromoDealDoc[];
  promoBanner: PromoBannerSetting | null;
  onRefreshCatalog: () => Promise<void>;
}

type StudioTab = 'inbox' | 'portfolio' | 'pricing' | 'promos';

const PORTFOLIO_CATS: Array<Exclude<PortfolioCategory, 'All'>> = [
  'Birthday',
  'Food & drinks',
  'Product promos',
  'Brand & print',
  'Events',
  'Logos',
];

const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New',
  in_progress: 'In progress',
  completed: 'Completed',
  archived: 'Archived',
};

const PROOF_STATUS_LABELS: Record<ProofStatus, string> = {
  none: 'No draft attached',
  pending_review: 'Awaiting client review',
  revision_requested: 'Client requested edit',
  approved: 'Approved by client',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Quote / Unpaid',
  deposit_paid: 'Deposit paid',
  paid: 'Paid in full',
};

const STARTER_BUNDLES: Array<Omit<PromoDealDoc, 'id'>> = [
  {
    title: 'Birthday + Status Pack',
    savingsLabel: 'Save GH₵20',
    bundlePrice: '80',
    regularPrice: '100',
    description: '1 custom Birthday flyer plus 2 matching WhatsApp status countdown cards.',
    active: true,
    sortOrder: 1,
  },
  {
    title: 'Business Starter Kit',
    savingsLabel: 'Save GH₵20',
    bundlePrice: '100',
    regularPrice: '120',
    description: 'Custom Logo design plus double-sided Business Card print-ready files.',
    active: true,
    sortOrder: 2,
  },
  {
    title: 'Shop Weekend Promo Pack',
    savingsLabel: 'Save GH₵30',
    bundlePrice: '120',
    regularPrice: '150',
    description: '3 branded social media product flyers styled for Instagram and WhatsApp.',
    active: true,
    sortOrder: 3,
  },
];

function formatStudioError(err: unknown): string {
  if (!(err instanceof Error)) return 'Something went wrong. Please try again.';
  try {
    const parsed = JSON.parse(err.message) as { error?: string };
    if (typeof parsed?.error === 'string' && parsed.error) {
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'Permission denied — please sign in with your verified owner account (aliwala377@gmail.com).';
      }
      return parsed.error;
    }
  } catch {
    // Plain error message
  }
  return err.message || 'Something went wrong. Please try again.';
}

export function StudioDashboardModal({
  isOpen,
  onClose,
  user,
  authReady,
  customPortfolio,
  customPricing,
  promoDeals,
  promoBanner,
  onRefreshCatalog,
}: StudioDashboardModalProps) {
  const [tab, setTab] = useState<StudioTab>('inbox');
  const [authError, setAuthError] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<StudioInquiry[]>([]);
  const [orderTracksMap, setOrderTracksMap] = useState<Record<string, OrderTrackDoc>>({});
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [stageDraft, setStageDraft] = useState<Record<string, OrderStage>>({});
  const [trackNoteDraft, setTrackNoteDraft] = useState<Record<string, string>>({});
  const [etaDraft, setEtaDraft] = useState<Record<string, string>>({});
  const [proofDraft, setProofDraft] = useState<Record<string, string>>({});
  const [proofStatusDraft, setProofStatusDraft] = useState<Record<string, ProofStatus>>({});
  const [amountDraft, setAmountDraft] = useState<Record<string, string>>({});
  const [paymentStatusDraft, setPaymentStatusDraft] = useState<Record<string, PaymentStatus>>({});
  const [paymentMethodDraft, setPaymentMethodDraft] = useState<Record<string, string>>({});
  const [copiedTrackId, setCopiedTrackId] = useState<string | null>(null);
  const [syncingTrackId, setSyncingTrackId] = useState<string | null>(null);
  const [uploadingProofForId, setUploadingProofForId] = useState<string | null>(null);
  const [trackSyncBanner, setTrackSyncBanner] = useState<Record<string, string>>({});
  const proofInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // New portfolio item form
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<Exclude<PortfolioCategory, 'All'>>('Birthday');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [selectedPhotoInfo, setSelectedPhotoInfo] = useState<string | null>(null);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [publishingPortfolio, setPublishingPortfolio] = useState(false);
  const [useUrlMode, setUseUrlMode] = useState(false);
  const [portfolioStatus, setPortfolioStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // New/Edit pricing item form
  const [priceService, setPriceService] = useState('');
  const [priceValue, setPriceValue] = useState('');
  const [priceDesc, setPriceDesc] = useState('');
  const [priceOrder, setPriceOrder] = useState(1);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [pricingMsg, setPricingMsg] = useState<string | null>(null);

  // Promo banner + deals state
  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerHeadline, setBannerHeadline] = useState(
    'Weekend Promo: Birthday Flyer + 2 Status Cards for GH₵80',
  );
  const [bannerCta, setBannerCta] = useState('Claim offer');
  const [bannerHref, setBannerHref] = useState('#promo-bundles');
  const [bannerStatusMsg, setBannerStatusMsg] = useState<string | null>(null);

  const [dealTitle, setDealTitle] = useState('');
  const [dealSavings, setDealSavings] = useState('');
  const [dealPrice, setDealPrice] = useState('');
  const [dealRegular, setDealRegular] = useState('');
  const [dealDesc, setDealDesc] = useState('');
  const [dealActive, setDealActive] = useState(true);
  const [dealOrder, setDealOrder] = useState(1);
  const [editingDealId, setEditingDealId] = useState<string | null>(null);
  const [dealStatusMsg, setDealStatusMsg] = useState<string | null>(null);

  const isOwner =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === STUDIO_OWNER_EMAIL.toLowerCase();

  useEffect(() => {
    if (promoBanner) {
      setBannerEnabled(promoBanner.enabled);
      setBannerHeadline(promoBanner.headline);
      setBannerCta(promoBanner.ctaLabel);
      setBannerHref(promoBanner.targetHref);
    }
  }, [promoBanner]);

  const loadInbox = async () => {
    if (!isOwner) return;
    setLoadingInbox(true);
    setInboxError(null);
    try {
      const [list, tracksMap] = await Promise.all([
        fetchStudioInquiries(),
        fetchAdminOrderTracksMap(),
      ]);
      setInquiries(list);
      setOrderTracksMap(tracksMap);

      const initialNotes: Record<string, string> = {};
      const initialStages: Record<string, OrderStage> = {};
      const initialTrackNotes: Record<string, string> = {};
      const initialEta: Record<string, string> = {};
      const initialProofs: Record<string, string> = {};
      const initialProofStatus: Record<string, ProofStatus> = {};
      const initialAmounts: Record<string, string> = {};
      const initialPayStatus: Record<string, PaymentStatus> = {};
      const initialPayMethod: Record<string, string> = {};

      for (const item of list) {
        const track = item.trackingCode ? tracksMap[item.trackingCode] : undefined;
        initialNotes[item.id] = item.notes || '';
        initialStages[item.id] =
          track?.stage ??
          (item.status === 'completed'
            ? 'ready'
            : item.status === 'in_progress'
              ? 'drafting'
              : 'received');
        initialTrackNotes[item.id] = track?.statusNote || '';
        initialEta[item.id] = track?.eta || item.deadline || 'Within 24 hours';
        initialProofs[item.id] = track?.proofImageUrl || '';
        initialProofStatus[item.id] = track?.proofStatus || 'none';
        initialAmounts[item.id] = track?.receiptAmount || '';
        initialPayStatus[item.id] = track?.paymentStatus || 'unpaid';
        initialPayMethod[item.id] = track?.paymentMethod || 'MTN MoMo';
      }

      setNotesDraft(initialNotes);
      setStageDraft(initialStages);
      setTrackNoteDraft(initialTrackNotes);
      setEtaDraft(initialEta);
      setProofDraft(initialProofs);
      setProofStatusDraft(initialProofStatus);
      setAmountDraft(initialAmounts);
      setPaymentStatusDraft(initialPayStatus);
      setPaymentMethodDraft(initialPayMethod);
    } catch (err) {
      setInboxError(formatStudioError(err));
    } finally {
      setLoadingInbox(false);
    }
  };

  useEffect(() => {
    if (isOpen && authReady && isOwner) {
      void loadInbox();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, authReady, isOwner]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setInquiries([]);
  };

  const handlePickProofFile = async (inquiryId: string, file: File | null) => {
    if (!file) return;
    setUploadingProofForId(inquiryId);
    try {
      const optimized = await optimizePortfolioImage(file);
      setProofDraft((prev) => ({ ...prev, [inquiryId]: optimized.dataUrl }));
      setProofStatusDraft((prev) => ({ ...prev, [inquiryId]: 'pending_review' }));
      setStageDraft((prev) => ({ ...prev, [inquiryId]: 'review' }));
      setTrackSyncBanner((prev) => ({
        ...prev,
        [inquiryId]: 'Draft attached — tap "Update client tracker" to publish it.',
      }));
    } catch (err) {
      setTrackSyncBanner((prev) => ({
        ...prev,
        [inquiryId]: formatStudioError(err),
      }));
    } finally {
      setUploadingProofForId(null);
    }
  };

  const handlePickPhotoFile = async (file: File | null) => {
    if (!file) return;
    setPortfolioStatus(null);
    setCompressingPhoto(true);
    try {
      const optimized = await optimizePortfolioImage(file);
      setNewImageUrl(optimized.dataUrl);
      setSelectedPhotoInfo(`${file.name} · ${optimized.width}×${optimized.height} (${optimized.approxKb} KB)`);
      if (!newTitle.trim()) {
        const cleanBase = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (cleanBase) {
          setNewTitle(cleanBase.slice(0, 80));
        }
      }
    } catch (err) {
      setSelectedPhotoInfo(null);
      setPortfolioStatus({
        type: 'error',
        text: formatStudioError(err),
      });
    } finally {
      setCompressingPhoto(false);
    }
  };

  const handleAddPortfolio = async (e: FormEvent) => {
    e.preventDefault();
    setPortfolioStatus(null);
    if (!newTitle.trim()) {
      setPortfolioStatus({
        type: 'error',
        text: 'Please enter a design title first.',
      });
      return;
    }
    if (!newImageUrl.trim()) {
      setPortfolioStatus({
        type: 'error',
        text: useUrlMode
          ? 'Please paste an image URL starting with https:// or /assets/.'
          : 'Tap "Browse photos" to choose an image from your phone first.',
      });
      return;
    }
    if (!/^(https:\/\/|\/assets\/|data:image\/(jpeg|jpg|png|webp);base64,).+/.test(newImageUrl.trim())) {
      setPortfolioStatus({
        type: 'error',
        text: 'Please choose a photo from your phone or enter a valid https:// or /assets/ URL.',
      });
      return;
    }
    setPublishingPortfolio(true);
    try {
      await addCustomPortfolioItem({
        title: newTitle,
        cat: newCat,
        imageUrl: newImageUrl,
      });
      setNewTitle('');
      setNewImageUrl('');
      setSelectedPhotoInfo(null);
      await onRefreshCatalog();
      setPortfolioStatus({
        type: 'success',
        text: 'Published! Your new design is now live at the top of your portfolio.',
      });
    } catch (err) {
      setPortfolioStatus({
        type: 'error',
        text: formatStudioError(err),
      });
    } finally {
      setPublishingPortfolio(false);
    }
  };

  const handleSavePricing = async (e: FormEvent) => {
    e.preventDefault();
    setPricingMsg(null);
    if (!priceService.trim() || !priceValue.trim() || !priceDesc.trim()) return;
    try {
      await upsertPricingItem({
        id: editingPriceId || `price_${Date.now()}`,
        service: priceService,
        price: priceValue,
        isNumeric: /^\d+(\.\d+)?$/.test(priceValue.trim()),
        description: priceDesc,
        sortOrder: priceOrder,
      });
      setEditingPriceId(null);
      setPriceService('');
      setPriceValue('');
      setPriceDesc('');
      setPriceOrder(customPricing.length + 1);
      setPricingMsg('Rate card saved.');
      await onRefreshCatalog();
    } catch (err) {
      setPricingMsg(formatStudioError(err));
    }
  };

  const seedDefaultPricing = async () => {
    setPricingMsg(null);
    try {
      for (let i = 0; i < SITE.prices.length; i++) {
        const p = SITE.prices[i];
        await upsertPricingItem({
          id: `default_${i + 1}`,
          service: p.service,
          price: p.price,
          isNumeric: p.isNumeric,
          description: p.description,
          sortOrder: i + 1,
        });
      }
      setPricingMsg('Loaded current rate card into Studio Manager.');
      await onRefreshCatalog();
    } catch (err) {
      setPricingMsg(formatStudioError(err));
    }
  };

  const handleSaveBanner = async (e: FormEvent) => {
    e.preventDefault();
    setBannerStatusMsg(null);
    try {
      await savePromoBannerSetting({
        enabled: bannerEnabled,
        headline: bannerHeadline,
        ctaLabel: bannerCta,
        targetHref: bannerHref,
      });
      await onRefreshCatalog();
      setBannerStatusMsg(
        bannerEnabled ? 'Announcement banner is now live on the site.' : 'Announcement banner hidden.',
      );
    } catch (err) {
      setBannerStatusMsg(formatStudioError(err));
    }
  };

  const handleSaveDeal = async (e: FormEvent) => {
    e.preventDefault();
    setDealStatusMsg(null);
    if (!dealTitle.trim() || !dealPrice.trim() || !dealDesc.trim()) {
      setDealStatusMsg('Please enter bundle title, promo price, and description.');
      return;
    }
    try {
      await upsertPromoDeal({
        id: editingDealId || `deal_${Date.now()}`,
        title: dealTitle,
        savingsLabel: dealSavings,
        bundlePrice: dealPrice,
        regularPrice: dealRegular,
        description: dealDesc,
        active: dealActive,
        sortOrder: dealOrder,
      });
      setEditingDealId(null);
      setDealTitle('');
      setDealSavings('');
      setDealPrice('');
      setDealRegular('');
      setDealDesc('');
      setDealActive(true);
      setDealOrder(promoDeals.length + 1);
      setDealStatusMsg('Promo bundle saved.');
      await onRefreshCatalog();
    } catch (err) {
      setDealStatusMsg(formatStudioError(err));
    }
  };

  const seedStarterBundles = async () => {
    setDealStatusMsg(null);
    try {
      for (let i = 0; i < STARTER_BUNDLES.length; i++) {
        await upsertPromoDeal({
          id: `starter_${i + 1}`,
          ...STARTER_BUNDLES[i],
        });
      }
      setDealStatusMsg('Loaded 3 starter bundles.');
      await onRefreshCatalog();
    } catch (err) {
      setDealStatusMsg(formatStudioError(err));
    }
  };

  const filteredInquiries =
    statusFilter === 'all'
      ? inquiries
      : inquiries.filter((i) => i.status === statusFilter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Smart Don Studio Manager"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-4xl h-[100dvh] sm:h-[88dvh] flex flex-col sm:rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border-0 sm:border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold truncate">
              Smart Don Studio Manager
            </h3>
            <p className="text-xs text-[#cfcbff] truncate">
              {user
                ? `Signed in as ${user.email}`
                : 'Owner access for briefs, proofs, portfolio, pricing, and promos'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Studio Manager"
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth Gate */}
        {!authReady ? (
          <div className="flex-1 flex items-center justify-center p-8 text-sm text-[#5b5880] dark:text-[#b3afdd]">
            Checking studio session...
          </div>
        ) : !user ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center justify-center mb-4">
              <Inbox className="w-7 h-7 text-[#ff3d81]" aria-hidden="true" />
            </div>
            <h4 className="font-display text-2xl font-extrabold text-[#14123a] dark:text-white">
              Owner Studio Login
            </h4>
            <p className="mt-2 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[44ch]">
              Sign in with your verified Google account ({STUDIO_OWNER_EMAIL}) to manage briefs, post client draft proofs, download receipts, and edit prices or promos.
            </p>
            {authError && (
              <p className="mt-3 text-xs font-semibold text-[#ff3d81]">{authError}</p>
            )}
            <button
              type="button"
              onClick={handleSignIn}
              className="mt-6 inline-flex items-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : !isOwner ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center">
            <h4 className="font-display text-xl font-extrabold text-[#14123a] dark:text-white">
              Owner access required
            </h4>
            <p className="mt-2 text-sm text-[#5b5880] dark:text-[#b3afdd] max-w-[44ch]">
              You are signed in as <strong>{user.email}</strong>. Only the verified studio owner account can view customer briefs and edit the studio catalog.
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-5 inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-[#ff3d81] text-white text-sm font-semibold cursor-pointer"
            >
              Switch account
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="px-4 py-2.5 bg-[#f4f1ff] dark:bg-[#0e0d28] border-b border-[#d8d3f5] dark:border-[#2d2a6b] flex items-center gap-2 overflow-x-auto shrink-0">
              {(
                [
                  { id: 'inbox', label: `Briefs & Proofs (${inquiries.length})` },
                  { id: 'portfolio', label: `Portfolio (${customPortfolio.length})` },
                  { id: 'pricing', label: `Rate Card (${customPricing.length})` },
                  { id: 'promos', label: `Promos & Banner (${promoDeals.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    tab === t.id
                      ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                      : 'bg-white dark:bg-[#1a1850] text-[#5b5880] dark:text-[#b3afdd] border border-[#d8d3f5] dark:border-[#2d2a6b]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {tab === 'inbox' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', 'new', 'in_progress', 'completed', 'archived'] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setStatusFilter(s)}
                          className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                            statusFilter === s
                              ? 'bg-[#ff3d81] text-white'
                              : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#5b5880] dark:text-[#b3afdd]'
                          }`}
                        >
                          {s === 'all' ? 'All' : STATUS_LABELS[s]}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadInbox()}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingInbox ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                  </div>

                  {inboxError && (
                    <p className="text-xs font-semibold text-[#ff3d81]">{inboxError}</p>
                  )}

                  {loadingInbox ? (
                    <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] py-8 text-center">
                      Loading customer briefs...
                    </p>
                  ) : filteredInquiries.length === 0 ? (
                    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] p-8 text-center">
                      <p className="font-display font-bold text-base text-[#14123a] dark:text-white">
                        No briefs in this view
                      </p>
                      <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] mt-1">
                        Briefs submitted through the Design Assistant appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredInquiries.map((inq) => {
                        const activeCode = inq.trackingCode || '';
                        const track = activeCode ? orderTracksMap[activeCode] : undefined;
                        const trackUrl = activeCode
                          ? `${window.location.origin}/?track=${activeCode}#track-order`
                          : '';
                        const draftProofUrl = proofDraft[inq.id] ?? '';
                        const draftProofStatus = proofStatusDraft[inq.id] ?? 'none';
                        const draftPayStatus = paymentStatusDraft[inq.id] ?? 'unpaid';
                        const draftAmount = amountDraft[inq.id] ?? '';
                        const draftPayMethod = paymentMethodDraft[inq.id] ?? 'MTN MoMo';

                        return (
                          <div
                            key={inq.id}
                            className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                                  {inq.name} · {inq.type}
                                </h4>
                                <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] tabular-nums mt-0.5">
                                  {inq.phone} · {new Date(inq.createdAtMs).toLocaleString()}
                                  {activeCode ? ` · Code: ${activeCode}` : ''}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {activeCode && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(trackUrl);
                                        setCopiedTrackId(inq.id);
                                        setTimeout(
                                          () =>
                                            setCopiedTrackId((c) =>
                                              c === inq.id ? null : c,
                                            ),
                                          2000,
                                        );
                                      } catch {
                                        // Ignore
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold cursor-pointer"
                                  >
                                    {copiedTrackId === inq.id ? (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-[#1faa59]" />
                                        <span>Link copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5" />
                                        <span>Copy track link</span>
                                      </>
                                    )}
                                  </button>
                                )}

                                <select
                                  aria-label="Brief status"
                                  value={inq.status}
                                  onChange={(e) => {
                                    const nextStatus = e.target.value as InquiryStatus;
                                    void updateInquiryRecord(
                                      inq.id,
                                      nextStatus,
                                      notesDraft[inq.id] ?? '',
                                    ).then(loadInbox);
                                  }}
                                  className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                                >
                                  {Object.entries(STATUS_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>
                                      {label}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void deleteInquiryRecord(inq.id).then(loadInbox)
                                  }
                                  aria-label="Delete brief"
                                  className="p-2 rounded-lg text-[#5b5880] hover:text-[#ff3d81] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-[#1c1a3d] dark:text-[#f1eeff] bg-white dark:bg-[#1a1850] rounded-xl p-3 border border-[#d8d3f5]/60 dark:border-[#2d2a6b]">
                              {formatBriefText(inq)}
                            </pre>

                            {/* Client Public Progress Tracker, Draft Proof & Receipt Sync */}
                            <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] p-3.5 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-xs font-bold text-[#14123a] dark:text-[#ffb400]">
                                  Order Tracker, Draft Proof & Receipt {activeCode ? `(${activeCode})` : '(No code yet)'}
                                </p>
                                {track && (
                                  <span className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
                                    {PROOF_STATUS_LABELS[track.proofStatus]} · {track.revisionsUsed}/2 edits used
                                  </span>
                                )}
                              </div>

                              {track?.clientFeedback && (
                                <div className="rounded-lg bg-[#ff3d81]/10 border border-[#ff3d81]/30 px-3 py-2 text-xs">
                                  <span className="font-bold text-[#ff3d81]">Client feedback: </span>
                                  <span className="text-[#1c1a3d] dark:text-[#f1eeff]">
                                    {track.clientFeedback}
                                  </span>
                                </div>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <select
                                  aria-label="Client tracker milestone"
                                  value={stageDraft[inq.id] ?? 'received'}
                                  onChange={(e) =>
                                    setStageDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value as OrderStage,
                                    }))
                                  }
                                  className="min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                                >
                                  {ORDER_STAGES.map((st) => (
                                    <option key={st.id} value={st.id}>
                                      {st.label}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="text"
                                  value={etaDraft[inq.id] ?? ''}
                                  onChange={(e) =>
                                    setEtaDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Target ETA (e.g. Today 5 PM)"
                                  className="min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs"
                                />
                                <input
                                  type="text"
                                  value={trackNoteDraft[inq.id] ?? ''}
                                  onChange={(e) =>
                                    setTrackNoteDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Public update note for client"
                                  className="min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs"
                                />
                              </div>

                              {/* Payment & Receipt fields */}
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <input
                                  type="text"
                                  value={draftAmount}
                                  onChange={(e) =>
                                    setAmountDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Receipt amount (e.g. GH₵60)"
                                  className="min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs"
                                />
                                <select
                                  aria-label="Payment status"
                                  value={draftPayStatus}
                                  onChange={(e) =>
                                    setPaymentStatusDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value as PaymentStatus,
                                    }))
                                  }
                                  className="min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                                >
                                  {Object.entries(PAYMENT_STATUS_LABELS).map(([k, label]) => (
                                    <option key={k} value={k}>
                                      {label}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  aria-label="Payment method"
                                  value={draftPayMethod}
                                  onChange={(e) =>
                                    setPaymentMethodDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value,
                                    }))
                                  }
                                  className="min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                                >
                                  <option value="MTN MoMo">MTN MoMo</option>
                                  <option value="GCB Bank Transfer">GCB Bank Transfer</option>
                                  <option value="Cash">Cash</option>
                                </select>
                              </div>

                              {/* Draft Proof Picker + Receipt Actions */}
                              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                <input
                                  ref={(el) => {
                                    proofInputRefs.current[inq.id] = el;
                                  }}
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0] ?? null;
                                    void handlePickProofFile(inq.id, file);
                                    e.target.value = '';
                                  }}
                                  className="hidden"
                                />

                                {draftProofUrl && (
                                  <img
                                    src={draftProofUrl}
                                    alt="Draft proof thumbnail"
                                    className="w-11 h-11 object-cover rounded-lg border border-[#d8d3f5] dark:border-[#2d2a6b] shrink-0"
                                  />
                                )}

                                <button
                                  type="button"
                                  disabled={uploadingProofForId === inq.id}
                                  onClick={() => proofInputRefs.current[inq.id]?.click()}
                                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-dashed border-[#3a36ff] dark:border-[#ffb400] text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] cursor-pointer"
                                >
                                  <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {uploadingProofForId === inq.id
                                      ? 'Optimizing draft...'
                                      : draftProofUrl
                                        ? 'Change draft proof'
                                        : 'Attach draft proof photo'}
                                  </span>
                                </button>

                                {draftProofUrl && (
                                  <>
                                    <select
                                      aria-label="Draft proof review status"
                                      value={draftProofStatus}
                                      onChange={(e) =>
                                        setProofStatusDraft((prev) => ({
                                          ...prev,
                                          [inq.id]: e.target.value as ProofStatus,
                                        }))
                                      }
                                      className="min-h-[36px] px-2.5 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                                    >
                                      <option value="pending_review">Pending client review</option>
                                      <option value="approved">Approved</option>
                                      <option value="revision_requested">Revision requested</option>
                                      <option value="none">Hidden / None</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setProofDraft((prev) => ({ ...prev, [inq.id]: '' }));
                                        setProofStatusDraft((prev) => ({
                                          ...prev,
                                          [inq.id]: 'none',
                                        }));
                                      }}
                                      className="text-xs font-semibold text-[#ff3d81] hover:underline cursor-pointer"
                                    >
                                      Remove proof
                                    </button>
                                  </>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={syncingTrackId === inq.id}
                                  onClick={async () => {
                                    setSyncingTrackId(inq.id);
                                    try {
                                      const codeToUse = activeCode || generateTrackingCode();
                                      await syncOrderTrack({
                                        trackingCode: codeToUse,
                                        firstName: inq.name?.split(/\s+/)[0] || 'Client',
                                        designType: inq.type || 'Custom Design',
                                        stage: stageDraft[inq.id] ?? 'received',
                                        statusNote:
                                          trackNoteDraft[inq.id] ||
                                          ORDER_STAGES.find(
                                            (s) => s.id === (stageDraft[inq.id] ?? 'received'),
                                          )?.description ||
                                          '',
                                        eta: etaDraft[inq.id] || '',
                                        proofImageUrl: draftProofUrl,
                                        proofStatus: draftProofUrl ? draftProofStatus : 'none',
                                        revisionsUsed: track?.revisionsUsed ?? 0,
                                        receiptAmount: draftAmount,
                                        paymentStatus: draftPayStatus,
                                        paymentMethod: draftPayMethod,
                                        inquiryId: inq.id,
                                      });
                                      await loadInbox();
                                      setTrackSyncBanner((prev) => ({
                                        ...prev,
                                        [inq.id]: `Saved & synced to ${codeToUse}!`,
                                      }));
                                    } catch (err) {
                                      setTrackSyncBanner((prev) => ({
                                        ...prev,
                                        [inq.id]: formatStudioError(err),
                                      }));
                                    } finally {
                                      setSyncingTrackId(null);
                                    }
                                  }}
                                  className="min-h-[38px] px-4 rounded-lg bg-[#3a36ff] hover:bg-[#ff3d81] text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                                >
                                  {syncingTrackId === inq.id
                                    ? 'Updating...'
                                    : activeCode
                                      ? 'Update client tracker'
                                      : 'Generate & sync code'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadBrandedReceiptCard({
                                      trackingCode: activeCode || 'SD-QUOTE',
                                      clientName: inq.name || 'Client',
                                      designType: inq.type || 'Custom Design',
                                      amount: draftAmount,
                                      paymentStatus: draftPayStatus,
                                      paymentMethod: draftPayMethod,
                                      eta: etaDraft[inq.id] || 'Within 24 hours',
                                    })
                                  }
                                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold cursor-pointer hover:border-[#ff3d81]"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download Receipt PNG</span>
                                </button>

                                <a
                                  href={buildWhatsAppUrl(
                                    buildReceiptSummaryText({
                                      trackingCode: activeCode || 'SD-QUOTE',
                                      clientName: inq.name || 'Client',
                                      designType: inq.type || 'Custom Design',
                                      amount: draftAmount,
                                      paymentStatus: draftPayStatus,
                                      paymentMethod: draftPayMethod,
                                      eta: etaDraft[inq.id] || 'Within 24 hours',
                                    }),
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#ffb400] text-[#14123a] text-xs font-bold whitespace-nowrap"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                  <span>Send Quote / Receipt</span>
                                </a>
                              </div>

                              {trackSyncBanner[inq.id] && (
                                <p className="text-xs font-semibold text-[#17893f] dark:text-[#7ef0a8]">
                                  {trackSyncBanner[inq.id]}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={notesDraft[inq.id] ?? ''}
                                onChange={(e) =>
                                  setNotesDraft((prev) => ({
                                    ...prev,
                                    [inq.id]: e.target.value,
                                  }))
                                }
                                placeholder="Private studio note (e.g. Deposit paid via MoMo)..."
                                className="flex-1 min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  void updateInquiryRecord(
                                    inq.id,
                                    inq.status,
                                    notesDraft[inq.id] ?? '',
                                  ).then(loadInbox)
                                }
                                className="min-h-[38px] px-4 rounded-lg bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Save private note
                              </button>
                              <a
                                href={buildWhatsAppUrl(
                                  `Hi ${inq.name}, this is Smart Don Graphics following up on your ${inq.type} brief!${trackUrl ? ` Track your live progress & draft proof here: ${trackUrl}` : ''}`,
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#1faa59] text-white text-xs font-semibold whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Message</span>
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {tab === 'portfolio' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleAddPortfolio}
                    noValidate
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                        Upload new portfolio sample
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          setUseUrlMode((prev) => !prev);
                          setPortfolioStatus(null);
                        }}
                        className="text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                      >
                        {useUrlMode ? 'Choose from phone photos instead' : 'Or paste an image URL'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Design title (e.g. Tamale Food Fest)"
                        aria-label="Design title"
                        className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <select
                        aria-label="Portfolio category"
                        value={newCat}
                        onChange={(e) =>
                          setNewCat(e.target.value as Exclude<PortfolioCategory, 'All'>)
                        }
                        className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      >
                        {PORTFOLIO_CATS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    {!useUrlMode ? (
                      <div className="space-y-2.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0] ?? null;
                            void handlePickPhotoFile(file);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full min-h-[96px] p-4 rounded-2xl border-2 border-dashed border-[#3a36ff]/60 dark:border-[#ffb400]/60 bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] transition-colors cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
                            {newImageUrl ? (
                              <img
                                src={newImageUrl}
                                alt="Selected sample preview"
                                className="w-16 h-20 object-cover rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] flex items-center justify-center shrink-0">
                                <ImagePlus className="w-6 h-6 text-[#ff3d81]" aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                                {compressingPhoto
                                  ? 'Preparing photo...'
                                  : newImageUrl
                                    ? 'Tap to choose a different photo'
                                    : 'Tap to choose image from phone photos or files'}
                              </p>
                              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] truncate mt-0.5">
                                {selectedPhotoInfo || 'Opens your gallery, camera roll, or device storage (JPG, PNG, WebP)'}
                              </p>
                            </div>
                          </div>

                          <span className="inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold whitespace-nowrap shrink-0">
                            {newImageUrl ? 'Change photo' : 'Browse photos'}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={newImageUrl}
                        onChange={(e) => {
                          setNewImageUrl(e.target.value);
                          setSelectedPhotoInfo(null);
                        }}
                        placeholder="Image URL (https://... or /assets/...)"
                        aria-label="Image URL"
                        className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                    )}

                    {portfolioStatus && (
                      <div
                        className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
                          portfolioStatus.type === 'success'
                            ? 'bg-[#1faa59]/15 text-[#17893f] dark:text-[#7ef0a8] border border-[#1faa59]/30'
                            : 'bg-[#ff3d81]/10 text-[#d81b60] dark:text-[#ff7aa8] border border-[#ff3d81]/30'
                        }`}
                      >
                        <span>{portfolioStatus.text}</span>
                        {portfolioStatus.type === 'success' && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="underline font-bold cursor-pointer"
                          >
                            View in live portfolio
                          </button>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={compressingPhoto || publishingPortfolio}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] disabled:opacity-55 text-white text-sm font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>
                        {publishingPortfolio ? 'Publishing...' : 'Publish to portfolio'}
                      </span>
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    <h4 className="font-display text-sm font-bold text-[#5b5880] dark:text-[#b3afdd]">
                      Custom portfolio items ({customPortfolio.length}) — shown before the 40 built-in designs
                    </h4>
                    {customPortfolio.length === 0 ? (
                      <p className="text-sm text-[#5b5880] dark:text-[#b3afdd]">
                        No custom items added yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {customPortfolio.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3"
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="w-14 h-16 object-cover rounded-lg shrink-0 bg-[#14123a]"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-display font-bold text-sm truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                                {item.cat} · {item.hidden ? 'Hidden' : 'Visible'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                setPortfolioStatus(null);
                                try {
                                  await togglePortfolioItemVisibility(item.id, !item.hidden);
                                  await onRefreshCatalog();
                                } catch (err) {
                                  setPortfolioStatus({
                                    type: 'error',
                                    text: formatStudioError(err),
                                  });
                                }
                              }}
                              aria-label={item.hidden ? 'Show item' : 'Hide item'}
                              className="p-2 rounded-lg hover:bg-white dark:hover:bg-[#1a1850] cursor-pointer"
                            >
                              {item.hidden ? (
                                <EyeOff className="w-4 h-4 text-[#5b5880]" />
                              ) : (
                                <Eye className="w-4 h-4 text-[#1faa59]" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setPortfolioStatus(null);
                                try {
                                  await deleteCustomPortfolioItem(item.id);
                                  await onRefreshCatalog();
                                } catch (err) {
                                  setPortfolioStatus({
                                    type: 'error',
                                    text: formatStudioError(err),
                                  });
                                }
                              }}
                              aria-label="Delete portfolio item"
                              className="p-2 rounded-lg hover:text-[#ff3d81] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'pricing' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSavePricing}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                        {editingPriceId ? 'Edit package price' : 'Add or update rate card item'}
                      </h4>
                      {customPricing.length === 0 && (
                        <button
                          type="button"
                          onClick={seedDefaultPricing}
                          className="text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                        >
                          Import default 6 packages to edit
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={priceService}
                        onChange={(e) => setPriceService(e.target.value)}
                        placeholder="Service name"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={priceValue}
                        onChange={(e) => setPriceValue(e.target.value)}
                        placeholder="Price (e.g. 50 or Ask for a quote)"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={priceOrder}
                        onChange={(e) => setPriceOrder(Number(e.target.value) || 0)}
                        placeholder="Sort order"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={priceDesc}
                      onChange={(e) => setPriceDesc(e.target.value)}
                      placeholder="Short description of what is included"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                    />
                    {pricingMsg && (
                      <p className="text-xs font-semibold text-[#ff3d81]">{pricingMsg}</p>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-full bg-[#ff3d81] text-white text-sm font-semibold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingPriceId ? 'Update package' : 'Save package'}</span>
                      </button>
                      {editingPriceId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPriceId(null);
                            setPriceService('');
                            setPriceValue('');
                            setPriceDesc('');
                          }}
                          className="text-xs font-semibold text-[#5b5880] hover:underline cursor-pointer"
                        >
                          Cancel edit
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {customPricing.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-bold text-sm">
                            {item.service} —{' '}
                            <span className="text-[#ff3d81] tabular-nums">
                              {item.isNumeric ? `GH₵${item.price}` : item.price}
                            </span>
                          </p>
                          <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                            {item.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPriceId(item.id);
                              setPriceService(item.service);
                              setPriceValue(item.price);
                              setPriceDesc(item.description);
                              setPriceOrder(item.sortOrder);
                            }}
                            className="text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void deletePricingItem(item.id).then(onRefreshCatalog)
                            }
                            aria-label="Delete price item"
                            className="p-1.5 text-[#5b5880] hover:text-[#ff3d81] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'promos' && (
                <div className="space-y-6">
                  {/* Announcement Banner Form */}
                  <form
                    onSubmit={handleSaveBanner}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Tag className="w-4 h-4 text-[#ff3d81]" />
                        <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                          Top announcement bar
                        </h4>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={bannerEnabled}
                          onChange={(e) => setBannerEnabled(e.target.checked)}
                          className="w-4 h-4 accent-[#ff3d81]"
                        />
                        <span>Show banner on site</span>
                      </label>
                    </div>

                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={bannerHeadline}
                      onChange={(e) => setBannerHeadline(e.target.value)}
                      placeholder="Banner headline (e.g. Weekend Promo: Birthday Flyer + 2 Status Cards for GH₵80)"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={bannerCta}
                        onChange={(e) => setBannerCta(e.target.value)}
                        placeholder="Button label (e.g. Claim offer)"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <select
                        aria-label="Banner link destination"
                        value={bannerHref}
                        onChange={(e) => setBannerHref(e.target.value)}
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      >
                        <option value="#promo-bundles">Scroll to Promo Bundles</option>
                        <option value="#pricing">Scroll to Rate Card</option>
                        <option value="#flyer-previewer">Scroll to Flyer Previewer</option>
                        <option value="#track-order">Scroll to Order Tracker</option>
                      </select>
                    </div>

                    {bannerStatusMsg && (
                      <p className="text-xs font-semibold text-[#17893f] dark:text-[#7ef0a8]">
                        {bannerStatusMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs sm:text-sm font-semibold cursor-pointer"
                    >
                      Save banner
                    </button>
                  </form>

                  {/* Promo Bundles Manager */}
                  <form
                    onSubmit={handleSaveDeal}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                        {editingDealId ? 'Edit promo bundle' : 'Add promo bundle'}
                      </h4>
                      {promoDeals.length === 0 && (
                        <button
                          type="button"
                          onClick={seedStarterBundles}
                          className="text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                        >
                          Load 3 starter bundles
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={dealTitle}
                        onChange={(e) => setDealTitle(e.target.value)}
                        placeholder="Bundle title (e.g. Birthday + Status Pack)"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <input
                        type="text"
                        value={dealSavings}
                        onChange={(e) => setDealSavings(e.target.value)}
                        placeholder="Savings label (e.g. Save GH₵20)"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={dealPrice}
                        onChange={(e) => setDealPrice(e.target.value)}
                        placeholder="Bundle price number (e.g. 80)"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <input
                        type="text"
                        value={dealRegular}
                        onChange={(e) => setDealRegular(e.target.value)}
                        placeholder="Regular price (optional, e.g. 100)"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                    </div>

                    <input
                      type="text"
                      required
                      value={dealDesc}
                      onChange={(e) => setDealDesc(e.target.value)}
                      placeholder="What is included in this promo bundle"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={dealActive}
                          onChange={(e) => setDealActive(e.target.checked)}
                          className="w-4 h-4 accent-[#ff3d81]"
                        />
                        <span>Active on live pricing page</span>
                      </label>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full bg-[#ff3d81] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{editingDealId ? 'Update bundle' : 'Save bundle'}</span>
                      </button>
                    </div>

                    {dealStatusMsg && (
                      <p className="text-xs font-semibold text-[#17893f] dark:text-[#7ef0a8]">
                        {dealStatusMsg}
                      </p>
                    )}
                  </form>

                  <div className="space-y-2.5">
                    {promoDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-display font-bold text-sm">
                            {deal.title} —{' '}
                            <span className="text-[#ff3d81] tabular-nums">
                              GH₵{deal.bundlePrice}
                            </span>{' '}
                            <span className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                              · {deal.active ? 'Live' : 'Hidden'}
                            </span>
                          </p>
                          <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                            {deal.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDealId(deal.id);
                              setDealTitle(deal.title);
                              setDealSavings(deal.savingsLabel);
                              setDealPrice(deal.bundlePrice);
                              setDealRegular(deal.regularPrice);
                              setDealDesc(deal.description);
                              setDealActive(deal.active);
                              setDealOrder(deal.sortOrder);
                            }}
                            className="text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void deletePromoDeal(deal.id).then(onRefreshCatalog)
                            }
                            aria-label="Delete promo bundle"
                            className="p-1.5 text-[#5b5880] hover:text-[#ff3d81] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
