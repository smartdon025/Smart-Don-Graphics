import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import { StudioQuickRepliesCard } from './StudioQuickRepliesCard';
import { OwnerQuickQuoteCard } from './OwnerQuickQuoteCard';
import { StudioRevenueCharts } from './StudioRevenueCharts';
import {
  AlertTriangle,
  BarChart3,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  Globe,
  ImagePlus,
  Inbox,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  Smartphone,
  Star,
  Tag,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { optimizePortfolioImage } from '../utils/imageOptimizer';
import {
  buildReceiptSummaryText,
  downloadBrandedInvoiceCard,
  downloadBrandedReceiptCard,
  sanitizeReceiptProductName,
} from '../utils/receiptGenerator';
import { auth, googleProvider, STUDIO_OWNER_EMAIL } from '../firebase';
import {
  AVAILABILITY_PRESETS,
  AvailabilityMode,
  ClientReviewDoc,
  CustomPortfolioDoc,
  CustomPricingDoc,
  DEFAULT_INTERNATIONAL_SETTING,
  InquiryStatus,
  OrderStage,
  OrderTrackDoc,
  PaymentStatus,
  PaystackSetting,
  PromoBannerSetting,
  PromoCodeDoc,
  PromoDealDoc,
  ProofStatus,
  SiteVisitStats,
  StudioAvailabilitySetting,
  StudioInquiry,
  StudioInternationalSetting,
  addCustomPortfolioItem,
  deleteClientReview,
  deleteCustomPortfolioItem,
  deleteInquiryRecord,
  deletePricingItem,
  deletePromoCode,
  deletePromoDeal,
  fetchAdminOrderTracksMap,
  fetchAllPromoCodesForAdmin,
  fetchAllReviewsForAdmin,
  fetchSiteVisitStats,
  fetchStudioInquiries,
  fetchStudioSmsSetting,
  generateTrackingCode,
  saveAvailabilitySetting,
  savePaystackSetting,
  savePromoBannerSetting,
  saveStudioInternationalSetting,
  saveStudioProfileSetting,
  saveStudioSmsSetting,
  setReviewApproval,
  StudioProfileSetting,
  StudioSmsSetting,
  syncOrderTrack,
  togglePortfolioItemVisibility,
  updateInquiryRecord,
  upsertPricingItem,
  upsertPromoCode,
  upsertPromoDeal,
} from '../services/studioStore';
import {
  AnnotatedPaystackTx,
  AutoApprovedOrderNotice,
  PaystackTransactionRecord,
  formatTxCurrencyAmount,
  linkAndApprovePaystackTransaction,
  resetIncorrectlyApprovedOrder,
  subscribeOwnerPaystackEvents,
  syncAndAutoApprovePaystackOrders,
} from '../services/paystackSync';
import {
  PORTFOLIO_CATEGORIES,
  PortfolioCategory,
  SITE,
  STUDIO_SERVICE_PRESETS,
  buildWhatsAppUrl,
  formatBriefText,
} from '../data/siteData';
import { ORDER_STAGES } from './OrderTrackerSection';
import {
  isStudioSoundEnabled,
  playStudioAlertChime,
  setStudioSoundEnabled,
} from '../utils/studioSound';

function buildStageWhatsAppMessage(input: {
  name: string;
  designType: string;
  trackingCode: string;
  trackUrl: string;
  stage: OrderStage;
  eta: string;
  hasProof: boolean;
  proofStatus: ProofStatus;
  hasFinalFile: boolean;
  paymentStatus: PaymentStatus;
}): string {
  const client = input.name || 'there';
  const codePart = input.trackingCode ? ` (${input.trackingCode})` : '';
  const linkPart = input.trackUrl ? `\nTrack & view here: ${input.trackUrl}` : '';

  if (input.stage === 'ready' && input.paymentStatus === 'paid' && input.hasFinalFile) {
    return `Hi ${client}! Payment is confirmed and your clean, unwatermarked ${input.designType}${codePart} is now unlocked and ready to download!${linkPart}`;
  }
  if (input.stage === 'ready' && input.hasFinalFile) {
    return `Hi ${client}! Your final ${input.designType}${codePart} is finished and uploaded to your Order Vault. Complete payment on your tracker to unlock the instant clean download:${linkPart}`;
  }
  if (input.hasProof && input.proofStatus === 'pending_review') {
    return `Hi ${client}! Your first draft preview for ${input.designType}${codePart} is ready! Open your tracker to approve it or send any edit notes:${linkPart}`;
  }
  if (input.stage === 'revisions') {
    return `Hi ${client}! Smart Don Graphics is working on your requested edits for ${input.designType}${codePart}. Target: ${input.eta || 'Soon'}.${linkPart}`;
  }
  if (input.stage === 'drafting') {
    return `Hi ${client}! Smart Don Graphics has started designing your ${input.designType}${codePart}. Target delivery: ${input.eta || 'Within 24 hours'}.${linkPart}`;
  }
  return `Hi ${client}, this is Smart Don Graphics following up on your ${input.designType} brief${codePart}!${linkPart}`;
}

function buildDirectClientWhatsAppUrl(rawPhone: string | undefined, message: string): string {
  const digits = (rawPhone || '').replace(/\D+/g, '');
  let intl = '';
  if (digits.startsWith('0') && digits.length === 10) {
    intl = `233${digits.slice(1)}`;
  } else if (digits.length >= 9 && digits.length <= 15) {
    intl = digits;
  }
  if (!intl) {
    return buildWhatsAppUrl(message);
  }
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

interface StudioDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  customPortfolio: CustomPortfolioDoc[];
  customPricing: CustomPricingDoc[];
  promoDeals: PromoDealDoc[];
  promoBanner: PromoBannerSetting | null;
  availability?: StudioAvailabilitySetting | null;
  paystackSetting?: PaystackSetting | null;
  paystackApiEnabled?: boolean;
  studioProfile?: StudioProfileSetting | null;
  internationalSetting?: StudioInternationalSetting | null;
  onRefreshCatalog: () => Promise<void>;
}

type StudioTab = 'inbox' | 'portfolio' | 'pricing' | 'promos' | 'reviews' | 'insights';

const PORTFOLIO_CATS = PORTFOLIO_CATEGORIES;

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
  availability,
  paystackSetting = null,
  paystackApiEnabled = false,
  studioProfile = null,
  internationalSetting = null,
  onRefreshCatalog,
}: StudioDashboardModalProps) {
  const [tab, setTab] = useState<StudioTab>('inbox');
  const [authError, setAuthError] = useState<string | null>(null);
  const [inquiries, setInquiries] = useState<StudioInquiry[]>([]);
  const [reviews, setReviews] = useState<ClientReviewDoc[]>([]);
  const [orderTracksMap, setOrderTracksMap] = useState<Record<string, OrderTrackDoc>>({});
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [shareCategory, setShareCategory] = useState<PortfolioCategory>('Business ads & digital flyers');
  const [copiedShareKey, setCopiedShareKey] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [stageDraft, setStageDraft] = useState<Record<string, OrderStage>>({});
  const [trackNoteDraft, setTrackNoteDraft] = useState<Record<string, string>>({});
  const [etaDraft, setEtaDraft] = useState<Record<string, string>>({});
  const [proofDraft, setProofDraft] = useState<Record<string, string>>({});
  const [finalFileDraft, setFinalFileDraft] = useState<Record<string, string>>({});
  const [proofStatusDraft, setProofStatusDraft] = useState<Record<string, ProofStatus>>({});
  const [amountDraft, setAmountDraft] = useState<Record<string, string>>({});
  const [designTypeDraft, setDesignTypeDraft] = useState<Record<string, string>>({});
  const [paymentStatusDraft, setPaymentStatusDraft] = useState<Record<string, PaymentStatus>>({});
  const [paymentMethodDraft, setPaymentMethodDraft] = useState<Record<string, string>>({});
  const [copiedTrackId, setCopiedTrackId] = useState<string | null>(null);
  const [syncingTrackId, setSyncingTrackId] = useState<string | null>(null);
  const [uploadingProofForId, setUploadingProofForId] = useState<string | null>(null);
  const [uploadingFinalForId, setUploadingFinalForId] = useState<string | null>(null);
  const [trackSyncBanner, setTrackSyncBanner] = useState<Record<string, string>>({});
  const proofInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const finalInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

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

  // Custom promo coupon codes state
  const [promoCodes, setPromoCodes] = useState<PromoCodeDoc[]>([]);
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponType, setCouponType] = useState<'percent' | 'flat'>('percent');
  const [couponValue, setCouponValue] = useState('15');
  const [couponLabel, setCouponLabel] = useState('');
  const [couponExpiry, setCouponExpiry] = useState('');
  const [couponActive, setCouponActive] = useState(true);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [couponMsg, setCouponMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Live Studio Availability state
  const [availMode, setAvailMode] = useState<AvailabilityMode>('open_rush');
  const [availMessage, setAvailMessage] = useState<string>(
    AVAILABILITY_PRESETS.open_rush.defaultMessage,
  );
  const [availStatusMsg, setAvailStatusMsg] = useState<string | null>(null);
  const [savingAvail, setSavingAvail] = useState(false);

  // Paystack checkout link & fee settings state
  const [paystackEnabled, setPaystackEnabled] = useState(false);
  const [paystackUrl, setPaystackUrl] = useState('');
  const [paystackLabel, setPaystackLabel] = useState('Pay with Paystack (Card / MoMo / Bank)');
  const [paystackFeeEnabled, setPaystackFeeEnabled] = useState(true);
  const [paystackFeeType, setPaystackFeeType] = useState<'percent' | 'flat'>('percent');
  const [paystackFeeValue, setPaystackFeeValue] = useState('2.5');
  const [paystackStatusMsg, setPaystackStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [savingPaystack, setSavingPaystack] = useState(false);

  // Paystack live transactions & auto-approval feed state
  const [paystackFeed, setPaystackFeed] = useState<AnnotatedPaystackTx[]>([]);
  const [syncingPaystackFeed, setSyncingPaystackFeed] = useState(false);
  const [autoApprovedBanner, setAutoApprovedBanner] = useState<AutoApprovedOrderNotice[]>([]);
  const [linkTargetByRef, setLinkTargetByRef] = useState<Record<string, string>>({});
  const [linkingTxRef, setLinkingTxRef] = useState<string | null>(null);
  const [copiedWebhookUrl, setCopiedWebhookUrl] = useState(false);
  const [visitStats, setVisitStats] = useState<SiteVisitStats | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isStudioSoundEnabled());
  const [reviewBusyId, setReviewBusyId] = useState<string | null>(null);
  const [reviewStatusMsg, setReviewStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Offline SMS & WhatsApp Alerts state
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [ownerPhone, setOwnerPhone] = useState('+233537714873');
  const [smsTemplate, setSmsTemplate] = useState('New order {code} from {name} ({type})! Check your Smart Don Studio Inbox.');
  const [savingSms, setSavingSms] = useState(false);
  const [testingSms, setTestingSms] = useState(false);
  const [smsMsg, setSmsMsg] = useState<{
    type: 'success' | 'error';
    text: string;
    whatsappUrl?: string;
  } | null>(null);

  const handleSaveSms = async (e: FormEvent) => {
    e.preventDefault();
    setSmsMsg(null);
    setSavingSms(true);
    try {
      await saveStudioSmsSetting({
        enabled: smsEnabled,
        ownerPhone,
        customTemplate: smsTemplate,
      });
      setSmsMsg({ type: 'success', text: 'WhatsApp alert settings saved!' });
    } catch (err) {
      setSmsMsg({ type: 'error', text: formatStudioError(err) });
    } finally {
      setSavingSms(false);
    }
  };

  const handleTestSms = async () => {
    setSmsMsg(null);
    setTestingSms(true);
    try {
      const formattedMessage = smsTemplate
        .replace(/\{code\}/g, 'SD-TEST')
        .replace(/\{name\}/g, 'Sample Client')
        .replace(/\{type\}/g, 'Business Flyer')
        .replace(/\{phone\}/g, ownerPhone || '+233537714873');
      const res = await fetch('/api/studio/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: ownerPhone,
          message: formattedMessage,
          orderCode: 'SD-TEST',
          clientName: 'Sample Client',
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        note?: string;
        whatsappUrl?: string;
      };
      if (!res.ok || !data.success) {
        setSmsMsg({
          type: 'error',
          text: data.error || 'Could not generate WhatsApp test alert link. Check your phone number.',
        });
        return;
      }
      const safeWaUrl =
        typeof data.whatsappUrl === 'string' && data.whatsappUrl.startsWith('https://wa.me/')
          ? data.whatsappUrl
          : undefined;
      setSmsMsg({
        type: 'success',
        text: data.note || 'WhatsApp test alert ready!',
        whatsappUrl: safeWaUrl,
      });
    } catch (err) {
      setSmsMsg({ type: 'error', text: formatStudioError(err) });
    } finally {
      setTestingSms(false);
    }
  };

  // Owner Profile / About Me Picture state
  const [ownerPhotoUrl, setOwnerPhotoUrl] = useState(studioProfile?.photoUrl || '');
  const [ownerHeadline, setOwnerHeadline] = useState(studioProfile?.headline || '');
  const [ownerBio, setOwnerBio] = useState(studioProfile?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingProfilePhoto, setUploadingProfilePhoto] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const profilePhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (studioProfile) {
      setOwnerPhotoUrl(studioProfile.photoUrl || '');
      setOwnerHeadline(studioProfile.headline || '');
      setOwnerBio(studioProfile.bio || '');
    }
  }, [studioProfile]);

  const handlePickProfilePhoto = async (file: File | null) => {
    if (!file) return;
    setProfileMsg(null);
    setUploadingProfilePhoto(true);
    try {
      const optimized = await optimizePortfolioImage(file);
      setOwnerPhotoUrl(optimized.dataUrl);
      setProfileMsg({
        type: 'success',
        text: `Photo optimized (${optimized.width}×${optimized.height}, ~${optimized.approxKb}KB). Click "Save About Me picture" below to make it live!`,
      });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not process selected photo.',
      });
    } finally {
      setUploadingProfilePhoto(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      await saveStudioProfileSetting({
        photoUrl: ownerPhotoUrl.trim() || '/assets/smartdon/portrait.jpg',
        headline: ownerHeadline.trim(),
        bio: ownerBio.trim(),
      });
      await onRefreshCatalog();
      setProfileMsg({
        type: 'success',
        text: 'About Me picture and profile updated live on your website!',
      });
    } catch (err) {
      setProfileMsg({ type: 'error', text: formatStudioError(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  // International Currency Rates & Global Payment Backup state
  const [intlUsdRate, setIntlUsdRate] = useState(
    String(internationalSetting?.usdPerGhs ?? DEFAULT_INTERNATIONAL_SETTING.usdPerGhs),
  );
  const [intlEurRate, setIntlEurRate] = useState(
    String(internationalSetting?.eurPerGhs ?? DEFAULT_INTERNATIONAL_SETTING.eurPerGhs),
  );
  const [intlGbpRate, setIntlGbpRate] = useState(
    String(internationalSetting?.gbpPerGhs ?? DEFAULT_INTERNATIONAL_SETTING.gbpPerGhs),
  );
  const [intlAutoDetect, setIntlAutoDetect] = useState(
    internationalSetting?.autoDetectCurrency ?? DEFAULT_INTERNATIONAL_SETTING.autoDetectCurrency,
  );
  const [intlBackupTitle, setIntlBackupTitle] = useState(
    internationalSetting?.backupMethodsTitle ?? DEFAULT_INTERNATIONAL_SETTING.backupMethodsTitle,
  );
  const [intlBackupNote, setIntlBackupNote] = useState(
    internationalSetting?.backupMethodsNote ?? DEFAULT_INTERNATIONAL_SETTING.backupMethodsNote,
  );
  const [intlWiseEmail, setIntlWiseEmail] = useState(
    internationalSetting?.wiseEmail ?? DEFAULT_INTERNATIONAL_SETTING.wiseEmail,
  );
  const [intlRemitlyName, setIntlRemitlyName] = useState(
    internationalSetting?.remitlyName ?? DEFAULT_INTERNATIONAL_SETTING.remitlyName,
  );
  const [intlBankDetails, setIntlBankDetails] = useState(
    internationalSetting?.bankDetails ?? DEFAULT_INTERNATIONAL_SETTING.bankDetails,
  );
  const [savingIntl, setSavingIntl] = useState(false);
  const [intlMsg, setIntlMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!internationalSetting) return;
    setIntlUsdRate(String(internationalSetting.usdPerGhs));
    setIntlEurRate(String(internationalSetting.eurPerGhs));
    setIntlGbpRate(String(internationalSetting.gbpPerGhs));
    setIntlAutoDetect(internationalSetting.autoDetectCurrency);
    setIntlBackupTitle(internationalSetting.backupMethodsTitle);
    setIntlBackupNote(internationalSetting.backupMethodsNote);
    setIntlWiseEmail(internationalSetting.wiseEmail);
    setIntlRemitlyName(internationalSetting.remitlyName);
    setIntlBankDetails(internationalSetting.bankDetails);
  }, [internationalSetting]);

  const handleSaveInternational = async (e: FormEvent) => {
    e.preventDefault();
    setSavingIntl(true);
    setIntlMsg(null);
    try {
      const parseRate = (val: string, fallback: number) => {
        const n = Number(val);
        return Number.isFinite(n) && n > 0 && n <= 1000 ? n : fallback;
      };
      await saveStudioInternationalSetting({
        usdPerGhs: parseRate(intlUsdRate, DEFAULT_INTERNATIONAL_SETTING.usdPerGhs),
        eurPerGhs: parseRate(intlEurRate, DEFAULT_INTERNATIONAL_SETTING.eurPerGhs),
        gbpPerGhs: parseRate(intlGbpRate, DEFAULT_INTERNATIONAL_SETTING.gbpPerGhs),
        autoDetectCurrency: intlAutoDetect,
        backupMethodsTitle: intlBackupTitle.trim() || DEFAULT_INTERNATIONAL_SETTING.backupMethodsTitle,
        backupMethodsNote: intlBackupNote.trim() || DEFAULT_INTERNATIONAL_SETTING.backupMethodsNote,
        wiseEmail: intlWiseEmail.trim(),
        remitlyName: intlRemitlyName.trim(),
        bankDetails: intlBankDetails.trim(),
      });
      await onRefreshCatalog();
      setIntlMsg({
        type: 'success',
        text: 'International exchange rates and global payment methods saved live!',
      });
    } catch (err) {
      setIntlMsg({ type: 'error', text: formatStudioError(err) });
    } finally {
      setSavingIntl(false);
    }
  };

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

  useEffect(() => {
    if (availability) {
      setAvailMode(availability.mode);
      setAvailMessage(availability.message);
    }
  }, [availability]);

  useEffect(() => {
    if (paystackSetting) {
      setPaystackEnabled(paystackSetting.enabled);
      setPaystackUrl(paystackSetting.checkoutUrl);
      setPaystackLabel(paystackSetting.label || 'Pay with Paystack (Card / MoMo / Bank)');
      setPaystackFeeEnabled(paystackSetting.feeEnabled ?? true);
      setPaystackFeeType(paystackSetting.feeType === 'flat' ? 'flat' : 'percent');
      setPaystackFeeValue(String(paystackSetting.feeValue ?? 2.5));
    }
  }, [paystackSetting]);

  const loadInbox = async () => {
    if (!isOwner) return;
    setLoadingInbox(true);
    setInboxError(null);
    try {
      const [list, tracksMap, reviewList, visitsData, couponList] = await Promise.all([
        fetchStudioInquiries(),
        fetchAdminOrderTracksMap(),
        fetchAllReviewsForAdmin().catch(() => [] as ClientReviewDoc[]),
        fetchSiteVisitStats().catch(() => null),
        fetchAllPromoCodesForAdmin().catch(() => [] as PromoCodeDoc[]),
      ]);
      setPromoCodes(couponList);
      if (visitsData) {
        setVisitStats(visitsData);
      }
      let effectiveInquiries = list;
      let effectiveTracks = tracksMap;

      if (user && paystackApiEnabled) {
        try {
          const syncRes = await syncAndAutoApprovePaystackOrders({
            user,
            inquiries: list,
            orderTracksMap: tracksMap,
            pricing: customPricing.length > 0 ? customPricing : SITE.prices,
            promoDeals,
            customPromoCodes: couponList,
          });
          setPaystackFeed(syncRes.transactions);
          if (syncRes.newlyApproved.length > 0) {
            setAutoApprovedBanner((prev) => {
              const seen = new Set(prev.map((p) => p.reference));
              const added = syncRes.newlyApproved.filter((a) => !seen.has(a.reference));
              return [...added, ...prev].slice(0, 6);
            });
            const [refreshedInq, refreshedTracks] = await Promise.all([
              fetchStudioInquiries(),
              fetchAdminOrderTracksMap(),
            ]);
            effectiveInquiries = refreshedInq;
            effectiveTracks = refreshedTracks;
          }
        } catch {
          // Keep inbox loading resilient if Paystack sync temporarily fails
        }
      }

      setInquiries(effectiveInquiries);
      setOrderTracksMap(effectiveTracks);
      setReviews(reviewList);

      const initialNotes: Record<string, string> = {};
      const initialStages: Record<string, OrderStage> = {};
      const initialTrackNotes: Record<string, string> = {};
      const initialEta: Record<string, string> = {};
      const initialProofs: Record<string, string> = {};
      const initialFinals: Record<string, string> = {};
      const initialProofStatus: Record<string, ProofStatus> = {};
      const initialAmounts: Record<string, string> = {};
      const initialDesignTypes: Record<string, string> = {};
      const initialPayStatus: Record<string, PaymentStatus> = {};
      const initialPayMethod: Record<string, string> = {};

      for (const item of effectiveInquiries) {
        const track = item.trackingCode ? effectiveTracks[item.trackingCode] : undefined;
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
        initialFinals[item.id] = track?.finalFileUrl || '';
        initialProofStatus[item.id] = track?.proofStatus || 'none';
        initialAmounts[item.id] = track?.receiptAmount || '';
        const trackedType =
          track?.designType && !/similar/i.test(track.designType) ? track.designType.trim() : '';
        const occasionName = item.occasion?.trim() || '';
        const rawType = item.type?.trim() || '';
        initialDesignTypes[item.id] = trackedType
          ? sanitizeReceiptProductName(trackedType)
          : /similar/i.test(rawType) && occasionName
            ? sanitizeReceiptProductName(occasionName, rawType)
            : sanitizeReceiptProductName(rawType, occasionName || 'Custom Design');
        initialPayStatus[item.id] = track?.paymentStatus || 'unpaid';
        initialPayMethod[item.id] = track?.paymentMethod || 'Paystack';
      }

      setNotesDraft(initialNotes);
      setStageDraft(initialStages);
      setTrackNoteDraft(initialTrackNotes);
      setEtaDraft(initialEta);
      setProofDraft(initialProofs);
      setFinalFileDraft(initialFinals);
      setProofStatusDraft(initialProofStatus);
      setAmountDraft(initialAmounts);
      setDesignTypeDraft(initialDesignTypes);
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
      fetchStudioSmsSetting()
        .then((s) => {
          setSmsEnabled(s.enabled);
          setOwnerPhone(s.ownerPhone);
          setSmsTemplate(s.customTemplate);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, authReady, isOwner]);

  useEffect(() => {
    if (!isOpen || !authReady || !isOwner || !user || !paystackApiEnabled) return;
    return subscribeOwnerPaystackEvents({
      user,
      onTransaction: (tx: PaystackTransactionRecord) => {
        setSyncingPaystackFeed(true);
        void syncAndAutoApprovePaystackOrders({
          user,
          seedTransactions: [tx],
          pricing: customPricing.length > 0 ? customPricing : SITE.prices,
          promoDeals,
          customPromoCodes: promoCodes,
        })
          .then(async (res) => {
            setPaystackFeed(res.transactions);
            if (res.newlyApproved.length > 0) {
              if (soundEnabled) playStudioAlertChime();
              setAutoApprovedBanner((prev) => {
                const seen = new Set(prev.map((p) => p.reference));
                const added = res.newlyApproved.filter((a) => !seen.has(a.reference));
                return [...added, ...prev].slice(0, 6);
              });
            }
            await loadInbox();
          })
          .catch(() => {})
          .finally(() => setSyncingPaystackFeed(false));
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, authReady, isOwner, user, paystackApiEnabled]);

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

  const insights = useMemo(() => {
    const parseAmount = (raw?: string): number => {
      if (!raw) return 0;
      const m = raw.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
      return m ? Number(m[0]) : 0;
    };

    let paidRevenue = 0;
    let depositRevenue = 0;
    let unpaidQuotesTotal = 0;
    let paidOrdersCount = 0;
    let pendingClaimCount = 0;
    const serviceCounts = new Map<string, { count: number; revenue: number }>();

    for (const inq of inquiries) {
      const track = inq.trackingCode ? orderTracksMap[inq.trackingCode] : undefined;
      const amt = parseAmount(track?.receiptAmount);
      const serviceName = sanitizeReceiptProductName(
        track?.designType || inq.type,
        inq.occasion || 'Custom Design',
      );
      const existing = serviceCounts.get(serviceName) ?? { count: 0, revenue: 0 };
      existing.count += 1;

      if (track?.paymentStatus === 'paid') {
        paidOrdersCount += 1;
        paidRevenue += amt;
        existing.revenue += amt;
      } else if (track?.paymentStatus === 'deposit_paid') {
        depositRevenue += amt;
        existing.revenue += amt;
      } else {
        unpaidQuotesTotal += amt;
      }

      if (track?.paymentRef && track.paymentStatus !== 'paid') {
        pendingClaimCount += 1;
      }

      serviceCounts.set(serviceName, existing);
    }

    const avgRating =
      reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length).toFixed(1)
        : '5.0';

    const topServices = Array.from(serviceCounts.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.count - a.count || b.revenue - a.revenue)
      .slice(0, 6);

    const completedCount = inquiries.filter((i) => i.status === 'completed').length;
    const paymentRate =
      inquiries.length > 0 ? Math.round((paidOrdersCount / inquiries.length) * 100) : 0;

    return {
      totalBriefs: inquiries.length,
      completedCount,
      paidOrdersCount,
      paidRevenue,
      depositRevenue,
      unpaidQuotesTotal,
      pendingClaimCount,
      avgRating,
      paymentRate,
      topServices,
    };
  }, [inquiries, orderTracksMap, reviews]);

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

  const handlePickFinalFile = async (inquiryId: string, file: File | null) => {
    if (!file) return;
    setUploadingFinalForId(inquiryId);
    try {
      const optimized = await optimizePortfolioImage(file);
      setFinalFileDraft((prev) => ({ ...prev, [inquiryId]: optimized.dataUrl }));
      setTrackSyncBanner((prev) => ({
        ...prev,
        [inquiryId]: 'Clean final file attached — tap "Update client tracker" to unlock when Paid in full.',
      }));
    } catch (err) {
      setTrackSyncBanner((prev) => ({
        ...prev,
        [inquiryId]: formatStudioError(err),
      }));
    } finally {
      setUploadingFinalForId(null);
    }
  };

  const handleSaveAvailability = async (e: FormEvent) => {
    e.preventDefault();
    setAvailStatusMsg(null);
    setSavingAvail(true);
    try {
      await saveAvailabilitySetting({
        mode: availMode,
        message: availMessage,
      });
      await onRefreshCatalog();
      setAvailStatusMsg('Live studio status updated on home hero!');
    } catch (err) {
      setAvailStatusMsg(formatStudioError(err));
    } finally {
      setSavingAvail(false);
    }
  };

  const handleSavePaystack = async (e: FormEvent) => {
    e.preventDefault();
    setPaystackStatusMsg(null);
    setSavingPaystack(true);
    try {
      const parsedFeeVal = Number(paystackFeeValue);
      const cleanFeeVal = Number.isFinite(parsedFeeVal)
        ? Math.max(0, Math.min(50, parsedFeeVal))
        : 2.5;
      await savePaystackSetting({
        enabled: paystackEnabled,
        checkoutUrl: paystackUrl,
        label: paystackLabel,
        feeEnabled: paystackFeeEnabled && cleanFeeVal > 0,
        feeType: paystackFeeType,
        feeValue: cleanFeeVal,
      });
      await onRefreshCatalog();
      setPaystackStatusMsg({
        type: 'success',
        text: paystackFeeEnabled && cleanFeeVal > 0
          ? `Paystack settings saved! Checkout adds ${paystackFeeType === 'flat' ? `GH₵${cleanFeeVal}` : `${cleanFeeVal}%`} fee automatically.`
          : 'Paystack settings saved with zero processing fee.',
      });
    } catch (err) {
      setPaystackStatusMsg({
        type: 'error',
        text: formatStudioError(err),
      });
    } finally {
      setSavingPaystack(false);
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
      const existingMatch = !editingPriceId
        ? customPricing.find(
            (cp) => cp.service.trim().toLowerCase() === priceService.trim().toLowerCase(),
          )
        : undefined;
      await upsertPricingItem({
        id: editingPriceId || existingMatch?.id || `price_${Date.now()}`,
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

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setCouponMsg(null);
    const val = Number(couponValue);
    if (!couponCodeInput.trim() || !Number.isFinite(val) || val <= 0) {
      setCouponMsg({
        type: 'error',
        text: 'Enter a promo code (e.g. EASTER15) and discount value above 0.',
      });
      return;
    }
    setSavingCoupon(true);
    try {
      await upsertPromoCode({
        code: couponCodeInput,
        discountType: couponType,
        discountValue: val,
        label: couponLabel,
        expiresAtDate: couponExpiry,
        active: couponActive,
      });
      const updatedCoupons = await fetchAllPromoCodesForAdmin().catch(() => [] as PromoCodeDoc[]);
      setPromoCodes(updatedCoupons);
      setCouponCodeInput('');
      setCouponLabel('');
      setCouponExpiry('');
      setCouponActive(true);
      setCouponMsg({
        type: 'success',
        text: 'Promo coupon saved & active for Paystack checkout.',
      });
      await onRefreshCatalog();
    } catch (err) {
      setCouponMsg({ type: 'error', text: formatStudioError(err) });
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleExportOrdersCsv = () => {
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/\r?\n/g, ' ');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const headers = [
      'Order Code',
      'Client Name',
      'Phone',
      'Design Type',
      'Inquiry Status',
      'Tracker Stage',
      'Amount',
      'Payment Status',
      'Payment Method',
      'Payment Ref',
      'Proof Status',
      'Created Date',
    ];
    const rows = inquiries.map((inq) => {
      const code = inq.trackingCode || '';
      const track = code ? orderTracksMap[code] : undefined;
      return [
        code || inq.id,
        inq.name,
        inq.phone,
        track?.designType || inq.type,
        inq.status,
        track?.stage || 'received',
        track?.receiptAmount || '',
        track?.paymentStatus || 'unpaid',
        track?.paymentMethod || 'Paystack',
        track?.paymentRef || '',
        track?.proofStatus || 'none',
        new Date(inq.createdAtMs).toISOString().slice(0, 10),
      ]
        .map(escapeCell)
        .join(',');
    });
    const csvContent = [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SmartDon-Orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4 overscroll-contain"
    >
      <div className="w-full sm:max-w-4xl h-[100dvh] sm:h-[88dvh] flex flex-col sm:rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border-0 sm:border border-[#d8d3f5] dark:border-[#2d2a6b] pb-[env(safe-area-inset-bottom,0px)] sm:pb-0 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#14123a] text-white pt-[max(1rem,env(safe-area-inset-top,0px))] pb-4 pl-[max(1.25rem,env(safe-area-inset-left,0px))] pr-[max(1.25rem,env(safe-area-inset-right,0px))] sm:px-5 sm:py-4 flex items-center justify-between gap-4 shrink-0">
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
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  setStudioSoundEnabled(next);
                  if (next) playStudioAlertChime();
                }}
                aria-label={soundEnabled ? 'Mute payment chimes' : 'Enable payment chimes'}
                title={soundEnabled ? 'Payment chimes On' : 'Payment chimes Muted'}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#ffb400]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#cfcbff]" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Alerts On' : 'Muted'}</span>
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer whitespace-nowrap"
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
                  { id: 'promos', label: `Promos & Settings (${promoDeals.length})` },
                  { id: 'reviews', label: `Reviews (${reviews.length})` },
                  { id: 'insights', label: 'Insights' },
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

                  <StudioQuickRepliesCard />
                  <OwnerQuickQuoteCard />

                  {paystackApiEnabled && (
                    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#09A5DB]/35 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-4 h-4 text-[#09A5DB] shrink-0" aria-hidden="true" />
                          <div>
                            <h4 className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                              Paystack Auto-Approval Feed
                            </h4>
                            <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                              Transactions matching an order code are auto-approved only when the paid amount matches the order quote or Rate Card price.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={syncingPaystackFeed || !user}
                          onClick={async () => {
                            if (!user) return;
                            setSyncingPaystackFeed(true);
                            try {
                              const res = await syncAndAutoApprovePaystackOrders({
                                user,
                                inquiries,
                                orderTracksMap,
                                pricing: customPricing.length > 0 ? customPricing : SITE.prices,
                                promoDeals,
                                customPromoCodes: promoCodes,
                              });
                              setPaystackFeed(res.transactions);
                              if (res.newlyApproved.length > 0) {
                                setAutoApprovedBanner((prev) => {
                                  const seen = new Set(prev.map((p) => p.reference));
                                  const added = res.newlyApproved.filter((a) => !seen.has(a.reference));
                                  return [...added, ...prev].slice(0, 6);
                                });
                              }
                              await loadInbox();
                            } catch {
                              // Ignore transient error
                            } finally {
                              setSyncingPaystackFeed(false);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${syncingPaystackFeed ? 'animate-spin' : ''}`} />
                          <span>{syncingPaystackFeed ? 'Syncing...' : 'Sync Paystack'}</span>
                        </button>
                      </div>

                      {autoApprovedBanner.length > 0 && (
                        <div className="rounded-xl bg-[#1faa59]/15 border border-[#1faa59]/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#17893f] dark:text-[#7ef0a8]">
                          <span>
                            Auto-approved {autoApprovedBanner.length} payment{autoApprovedBanner.length === 1 ? '' : 's'}:{' '}
                            {autoApprovedBanner
                              .map((a) => `${a.trackingCode} (${formatTxCurrencyAmount(a.amount, a.currency)})`)
                              .join(', ')}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAutoApprovedBanner([])}
                            className="text-[11px] underline cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}

                      {paystackFeed.length > 0 ? (
                        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                          {paystackFeed.slice(0, 10).map((tx) => {
                            const linkableInquiries = inquiries.filter((i) => Boolean(i.trackingCode));
                            const selectedLinkCode =
                              linkTargetByRef[tx.reference] ||
                              linkableInquiries[0]?.trackingCode ||
                              '';
                            const isMismatch = tx.status === 'amount_mismatch';
                            const isAwaitingQuote = tx.status === 'awaiting_quote';
                            return (
                              <div
                                key={tx.reference}
                                className={`rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                                  isMismatch
                                    ? 'bg-[#fff1f4] dark:bg-[#2a1026] border-[#ff3d81]/50'
                                    : isAwaitingQuote
                                      ? 'bg-[#fff9eb] dark:bg-[#282010] border-[#ffb400]/50'
                                      : 'bg-white dark:bg-[#1a1850] border-[#d8d3f5] dark:border-[#2d2a6b]'
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="font-bold text-[#14123a] dark:text-white tabular-nums">
                                    {formatTxCurrencyAmount(tx.amount, tx.currency)}{' '}
                                    <span className="font-normal text-[#5b5880] dark:text-[#b3afdd]">
                                      · {tx.channel}
                                      {tx.paymentPlan === 'deposit'
                                        ? ' · 50% Deposit'
                                        : tx.paymentPlan === 'balance'
                                          ? ' · 50% Balance'
                                          : ''}
                                      {tx.expressRush ? ' · Express' : ''} ·{' '}
                                      {new Date(tx.paidAt).toLocaleString()}
                                    </span>
                                  </p>
                                  <p className="font-mono text-[11px] text-[#5b5880] dark:text-[#b3afdd] truncate">
                                    Ref: {tx.reference}
                                    {tx.customerName ? ` · ${tx.customerName}` : ''}
                                  </p>
                                  {(isMismatch || isAwaitingQuote) && tx.mismatchReason && (
                                    <p
                                      className={`mt-1 text-[11px] font-semibold ${
                                        isMismatch
                                          ? 'text-[#c2185b] dark:text-[#ff85b3]'
                                          : 'text-[#8a5d00] dark:text-[#ffd56b]'
                                      }`}
                                    >
                                      {tx.mismatchReason}
                                      {tx.wasPreviouslyApproved ? ' (Previously approved automatically)' : ''}
                                    </p>
                                  )}
                                </div>

                                {tx.status === 'auto_approved' || tx.status === 'already_paid' ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1faa59]/15 text-[#17893f] dark:text-[#7ef0a8] font-bold whitespace-nowrap">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>Approved · {tx.matchedTrackingCode}</span>
                                  </span>
                                ) : isMismatch || isAwaitingQuote ? (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold whitespace-nowrap ${
                                        isMismatch
                                          ? 'bg-[#ff3d81]/15 text-[#c2185b] dark:text-[#ff85b3]'
                                          : 'bg-[#ffb400]/20 text-[#8a5d00] dark:text-[#ffd56b]'
                                      }`}
                                    >
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                      <span>
                                        {isMismatch ? 'Wrong amount' : 'Needs quote'} · {tx.matchedTrackingCode}
                                      </span>
                                    </span>
                                    {tx.wasPreviouslyApproved && (
                                      <button
                                        type="button"
                                        disabled={linkingTxRef === tx.reference}
                                        onClick={async () => {
                                          setLinkingTxRef(tx.reference);
                                          setInboxError(null);
                                          try {
                                            const existingTrack = orderTracksMap[tx.matchedTrackingCode];
                                            const matchingInquiry = inquiries.find(
                                              (i) => i.trackingCode === tx.matchedTrackingCode,
                                            );
                                            await resetIncorrectlyApprovedOrder({
                                              trackingCode: tx.matchedTrackingCode,
                                              existingTrack,
                                              matchingInquiry,
                                              suggestedAmount: tx.expectedAmount,
                                              suggestedCurrency: tx.expectedCurrency,
                                            });
                                            await loadInbox();
                                          } catch (err) {
                                            setInboxError(formatStudioError(err));
                                          } finally {
                                            setLinkingTxRef(null);
                                          }
                                        }}
                                        className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-lg bg-[#ff3d81] hover:bg-[#d81b60] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                                      >
                                        <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                                        <span>
                                          {linkingTxRef === tx.reference ? 'Resetting...' : 'Reset to Unpaid'}
                                        </span>
                                      </button>
                                    )}
                                  </div>
                                ) : linkableInquiries.length > 0 ? (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <select
                                      aria-label="Choose order tracking code to approve"
                                      value={selectedLinkCode}
                                      onChange={(e) =>
                                        setLinkTargetByRef((prev) => ({
                                          ...prev,
                                          [tx.reference]: e.target.value,
                                        }))
                                      }
                                      className="min-h-[30px] px-2 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[11px] font-semibold"
                                    >
                                      {linkableInquiries.map((inq) => (
                                        <option key={inq.id} value={inq.trackingCode}>
                                          {inq.trackingCode} ({inq.name})
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      disabled={linkingTxRef === tx.reference || !selectedLinkCode}
                                      onClick={async () => {
                                        if (!selectedLinkCode) return;
                                        setLinkingTxRef(tx.reference);
                                        setInboxError(null);
                                        try {
                                          await linkAndApprovePaystackTransaction({
                                            tx,
                                            trackingCode: selectedLinkCode,
                                            inquiries,
                                            orderTracksMap,
                                            pricing: customPricing.length > 0 ? customPricing : SITE.prices,
                                            promoDeals,
                                            customPromoCodes: promoCodes,
                                          });
                                          await loadInbox();
                                        } catch (err) {
                                          setInboxError(formatStudioError(err));
                                        } finally {
                                          setLinkingTxRef(null);
                                        }
                                      }}
                                      className="min-h-[30px] px-2.5 rounded-lg bg-[#1faa59] hover:bg-[#17893f] text-white text-[11px] font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                                    >
                                      {linkingTxRef === tx.reference ? 'Approving...' : 'Approve to Order'}
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                                    Direct payment (no order code)
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                          No recent completed Paystack transactions found yet. Tap Sync Paystack anytime to pull new receipts.
                        </p>
                      )}
                    </div>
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
                        const draftFinalUrl = finalFileDraft[inq.id] ?? '';
                        const draftProofStatus = proofStatusDraft[inq.id] ?? 'none';
                        const draftPayStatus = paymentStatusDraft[inq.id] ?? 'unpaid';
                        const draftAmount = amountDraft[inq.id] ?? '';
                        const draftDesignType = sanitizeReceiptProductName(
                          designTypeDraft[inq.id] ?? inq.type,
                          inq.occasion || 'Custom Design',
                        );
                        const draftPayMethod = paymentMethodDraft[inq.id] ?? 'Paystack';

                        return (
                          <div
                            key={inq.id}
                            className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                                  {inq.name} · {draftDesignType}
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
                                    )
                                      .then(loadInbox)
                                      .catch((err) => setInboxError(formatStudioError(err)));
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
                                    void deleteInquiryRecord(inq.id)
                                      .then(loadInbox)
                                      .catch((err) => setInboxError(formatStudioError(err)))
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

                            {inq.clientPhotoUrl && (
                              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] p-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    src={inq.clientPhotoUrl}
                                    alt={`Reference photo from ${inq.name}`}
                                    className="w-12 h-12 rounded-lg object-cover border border-[#d8d3f5] dark:border-[#2d2a6b] shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-[#14123a] dark:text-white">
                                      Client photo / logo attached
                                    </p>
                                    <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                                      Ready to use directly inside this design
                                    </p>
                                  </div>
                                </div>
                                <a
                                  href={inq.clientPhotoUrl}
                                  download={`${(inq.name || 'client').replace(/[^a-z0-9]/gi, '_')}_asset.jpg`}
                                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold whitespace-nowrap"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Download photo</span>
                                </a>
                              </div>
                            )}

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

                              {track?.paymentRef && (
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#ffb400]/15 border border-[#ffb400]/40 px-3 py-2 text-xs">
                                  <div className="min-w-0">
                                    <span className="font-bold text-[#946200] dark:text-[#ffb400]">
                                      Client Payment Ref:{' '}
                                    </span>
                                    <span className="font-mono font-bold text-[#14123a] dark:text-white">
                                      {track.paymentRef}
                                    </span>
                                  </div>
                                  {draftPayStatus !== 'paid' ? (
                                    <button
                                      type="button"
                                      disabled={syncingTrackId === inq.id}
                                      onClick={async () => {
                                        setSyncingTrackId(inq.id);
                                        try {
                                          const codeToUse = activeCode || generateTrackingCode();
                                          setPaymentStatusDraft((prev) => ({
                                            ...prev,
                                            [inq.id]: 'paid',
                                          }));
                                          await syncOrderTrack({
                                            trackingCode: codeToUse,
                                            firstName: inq.name?.split(/\s+/)[0] || 'Client',
                                            designType: draftDesignType,
                                            stage: stageDraft[inq.id] ?? 'received',
                                            statusNote:
                                              trackNoteDraft[inq.id] ||
                                              'Payment confirmed! Thank you.',
                                            eta: etaDraft[inq.id] || '',
                                            proofImageUrl: draftProofUrl,
                                            finalFileUrl: draftFinalUrl,
                                            proofStatus: draftProofUrl ? draftProofStatus : 'none',
                                            revisionsUsed: track?.revisionsUsed ?? 0,
                                            receiptAmount: draftAmount,
                                            paymentStatus: 'paid',
                                            paymentMethod: draftPayMethod,
                                            paymentRef: track.paymentRef,
                                            inquiryId: inq.id,
                                          });
                                          await loadInbox();
                                          setTrackSyncBanner((prev) => ({
                                            ...prev,
                                            [inq.id]: `Payment verified & marked Paid in full!`,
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
                                      className="inline-flex items-center gap-1 min-h-[30px] px-3 rounded-md bg-[#1faa59] hover:bg-[#17893f] text-white font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
                                    >
                                      <ShieldCheck className="w-3.5 h-3.5" />
                                      <span>Verify & Mark Paid</span>
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-bold text-[#17893f] dark:text-[#7ef0a8]">
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Verified Paid
                                    </span>
                                  )}
                                </div>
                              )}

                              {(track?.clientFeedback || (track?.proofPins && track.proofPins.length > 0)) && (
                                <div className="rounded-lg bg-[#ff3d81]/10 border border-[#ff3d81]/30 px-3 py-2.5 text-xs space-y-2">
                                  {track?.clientFeedback && (
                                    <div>
                                      <span className="font-bold text-[#ff3d81]">Client feedback: </span>
                                      <span className="text-[#1c1a3d] dark:text-[#f1eeff]">
                                        {track.clientFeedback}
                                      </span>
                                    </div>
                                  )}
                                  {track?.proofPins && track.proofPins.length > 0 && (
                                    <div className="flex flex-col sm:flex-row gap-3 pt-1 border-t border-[#ff3d81]/20">
                                      {track.proofImageUrl && (
                                        <div className="relative w-32 h-32 rounded-lg overflow-hidden bg-[#14123a] border border-[#ff3d81]/40 shrink-0">
                                          <img
                                            src={track.proofImageUrl}
                                            alt="Pinned proof locations"
                                            className="w-full h-full object-contain"
                                          />
                                          {track.proofPins.map((pin) => (
                                            <span
                                              key={`adm-pin-${pin.id}-${pin.x}-${pin.y}`}
                                              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                                              title={`#${pin.id}: ${pin.note}`}
                                              className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#ff3d81] text-white border border-white text-[11px] font-extrabold flex items-center justify-center shadow"
                                            >
                                              {pin.id}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                      <div className="space-y-1 min-w-0 flex-1">
                                        <p className="font-bold text-[#14123a] dark:text-[#ffb400]">
                                          Pinned spots on draft ({track.proofPins.length}):
                                        </p>
                                        {track.proofPins.map((pin) => (
                                          <p key={pin.id} className="text-[#1c1a3d] dark:text-[#f1eeff]">
                                            <span className="font-extrabold text-[#ff3d81] tabular-nums">
                                              #{pin.id}
                                            </span>{' '}
                                            · {pin.note}
                                          </p>
                                        ))}
                                      </div>
                                    </div>
                                  )}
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
                                <div className="flex items-center gap-1.5">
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
                                    className="flex-1 min-w-0 min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs"
                                  />
                                  <button
                                    type="button"
                                    title="Set Same-day Express ETA (3–4 hrs)"
                                    onClick={() =>
                                      setEtaDraft((prev) => ({
                                        ...prev,
                                        [inq.id]: /express|same[- ]day|rush/i.test(prev[inq.id] || '')
                                          ? 'Within 24 hours'
                                          : 'Same-day Express (3–4 hrs)',
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg border text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                                      /express|same[- ]day|rush/i.test(etaDraft[inq.id] ?? '')
                                        ? 'bg-[#ff3d81] border-[#ff3d81] text-white'
                                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#5b5880] dark:text-[#ffb400] hover:border-[#ff3d81]'
                                    }`}
                                  >
                                    <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                                    <span>Rush</span>
                                  </button>
                                </div>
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
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                <input
                                  type="text"
                                  aria-label="Product or design name on receipt"
                                  value={designTypeDraft[inq.id] ?? draftDesignType}
                                  onChange={(e) =>
                                    setDesignTypeDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Product on receipt (e.g. Birthday Flyer)"
                                  className="min-h-[38px] px-3 rounded-lg bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                                />
                                <input
                                  type="text"
                                  value={draftAmount}
                                  onChange={(e) =>
                                    setAmountDraft((prev) => ({
                                      ...prev,
                                      [inq.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Receipt amount (e.g. GH₵60 or $25)"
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
                                  <option value="Paystack">Paystack (Card / MoMo / Bank)</option>
                                  <option value="MTN MoMo">MTN MoMo (Manual)</option>
                                  <option value="GCB Bank Transfer">GCB Bank Transfer (Manual)</option>
                                  <option value="Remitly / WorldRemit">Remitly / WorldRemit</option>
                                  <option value="International Bank / Card">International Bank / Card</option>
                                  <option value="Western Union">Western Union</option>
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

                              {/* Final Clean High-Res File Vault Row */}
                              <div className="flex flex-wrap items-center gap-2.5 pt-1 border-t border-[#d8d3f5]/50 dark:border-[#2d2a6b]/70">
                                <input
                                  ref={(el) => {
                                    finalInputRefs.current[inq.id] = el;
                                  }}
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0] ?? null;
                                    void handlePickFinalFile(inq.id, file);
                                    e.target.value = '';
                                  }}
                                  className="hidden"
                                />

                                {draftFinalUrl && (
                                  <img
                                    src={draftFinalUrl}
                                    alt="Final clean design thumbnail"
                                    className="w-11 h-11 object-cover rounded-lg border-2 border-[#1faa59] shrink-0"
                                  />
                                )}

                                <button
                                  type="button"
                                  disabled={uploadingFinalForId === inq.id}
                                  onClick={() => finalInputRefs.current[inq.id]?.click()}
                                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-dashed border-[#1faa59] text-xs font-semibold text-[#17893f] dark:text-[#7ef0a8] cursor-pointer"
                                >
                                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {uploadingFinalForId === inq.id
                                      ? 'Optimizing final file...'
                                      : draftFinalUrl
                                        ? 'Change clean final file'
                                        : 'Attach clean final file (unlocks when Paid)'}
                                  </span>
                                </button>

                                {draftFinalUrl && (
                                  <>
                                    <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                                      {draftPayStatus === 'paid'
                                        ? 'Unlocked for client'
                                        : 'Locked until Paid in full'}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setFinalFileDraft((prev) => ({ ...prev, [inq.id]: '' }))
                                      }
                                      className="text-xs font-semibold text-[#ff3d81] hover:underline cursor-pointer"
                                    >
                                      Remove final file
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
                                          designType: draftDesignType,
                                          stage: stageDraft[inq.id] ?? 'received',
                                          statusNote:
                                            trackNoteDraft[inq.id] ||
                                            ORDER_STAGES.find(
                                              (s) => s.id === (stageDraft[inq.id] ?? 'received'),
                                            )?.description ||
                                            '',
                                          eta: etaDraft[inq.id] || '',
                                          proofImageUrl: draftProofUrl,
                                          finalFileUrl: draftFinalUrl,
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
                                      void downloadBrandedReceiptCard({
                                        trackingCode: activeCode || 'SD-QUOTE',
                                        clientName: inq.name || 'Client',
                                        designType: draftDesignType,
                                        amount: draftAmount,
                                        paymentStatus: draftPayStatus,
                                        paymentMethod: draftPayMethod,
                                        paymentRef: track?.paymentRef || undefined,
                                        eta: etaDraft[inq.id] || 'Within 24 hours',
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold cursor-pointer hover:border-[#ff3d81]"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download Receipt PNG</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void downloadBrandedInvoiceCard({
                                        trackingCode: activeCode || 'SD-QUOTE',
                                        clientName: inq.name || 'Client',
                                        designType: draftDesignType,
                                        amount: draftAmount,
                                        eta: etaDraft[inq.id] || 'Within 24 hours',
                                        expressRush: /express|same[- ]day|rush/i.test(
                                          etaDraft[inq.id] || '',
                                        ),
                                      })
                                    }
                                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#14123a] text-white dark:bg-[#3a36ff] text-xs font-bold cursor-pointer hover:opacity-90 whitespace-nowrap"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span>Invoice PNG (50% / Full)</span>
                                  </button>

                                  <a
                                    href={buildWhatsAppUrl(
                                      buildReceiptSummaryText({
                                        trackingCode: activeCode || 'SD-QUOTE',
                                        clientName: inq.name || 'Client',
                                        designType: draftDesignType,
                                        amount: draftAmount,
                                        paymentStatus: draftPayStatus,
                                        paymentMethod: draftPayMethod,
                                        paymentRef: track?.paymentRef || undefined,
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
                                  )
                                    .then(loadInbox)
                                    .catch((err) => setInboxError(formatStudioError(err)))
                                }
                                className="min-h-[38px] px-4 rounded-lg bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                Save private note
                              </button>
                              <a
                                href={buildDirectClientWhatsAppUrl(
                                  inq.phone,
                                  buildStageWhatsAppMessage({
                                    name: inq.name || 'there',
                                    designType: draftDesignType,
                                    trackingCode: activeCode,
                                    trackUrl,
                                    stage: stageDraft[inq.id] ?? 'received',
                                    eta: etaDraft[inq.id] || 'Within 24 hours',
                                    hasProof: Boolean(draftProofUrl),
                                    proofStatus: draftProofStatus,
                                    hasFinalFile: Boolean(draftFinalUrl),
                                    paymentStatus: draftPayStatus,
                                  }),
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#1faa59] hover:bg-[#17893f] text-white text-xs font-semibold whitespace-nowrap transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>
                                  {draftProofUrl && draftProofStatus === 'pending_review'
                                    ? 'Send draft alert'
                                    : stageDraft[inq.id] === 'ready' && draftPayStatus === 'paid' && draftFinalUrl
                                      ? 'Send unlocked file'
                                      : 'Send stage update'}
                                </span>
                              </a>
                            </div>

                            {/* 1-Tap Client WhatsApp Quick Actions */}
                            {activeCode && (
                              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                                <span className="font-bold text-[#5b5880] dark:text-[#b3afdd]">
                                  1-tap WhatsApp to client:
                                </span>
                                <a
                                  href={buildDirectClientWhatsAppUrl(
                                    inq.phone,
                                    `Hi ${inq.name?.split(/\s+/)[0] || 'there'}! Your ${draftDesignType} draft (${activeCode}) is ready for review. Tap your link to inspect, pin edits, or approve:\n${trackUrl}`,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#1faa59] font-semibold text-[#14123a] dark:text-white"
                                >
                                  Draft ready link
                                </a>
                                <a
                                  href={buildDirectClientWhatsAppUrl(
                                    inq.phone,
                                    `Hi ${inq.name?.split(/\s+/)[0] || 'there'}, quick payment reminder for your ${draftDesignType} (${activeCode})${draftAmount ? ` · Amount: ${draftAmount}` : ''}.\nPay securely with MoMo, Card, or Bank via Paystack right on your tracker:\n${trackUrl}`,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#09A5DB] font-semibold text-[#14123a] dark:text-white"
                                >
                                  Balance / Paystack link
                                </a>
                                <a
                                  href={buildDirectClientWhatsAppUrl(
                                    inq.phone,
                                    `Hi ${inq.name?.split(/\s+/)[0] || 'there'}! Your ${draftDesignType} (${activeCode}) is Paid & Ready — your clean high-res files are unlocked here:\n${trackUrl}`,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#1faa59] font-semibold text-[#14123a] dark:text-white"
                                >
                                  Final delivery notice
                                </a>
                              </div>
                            )}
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

                  <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                        WhatsApp Status share link
                      </p>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        Copy a direct link to any service category so clients land right on those samples.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Category link to copy"
                        value={shareCategory}
                        onChange={(e) => setShareCategory(e.target.value as PortfolioCategory)}
                        className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                      >
                        <option value="All">All Portfolio</option>
                        {PORTFOLIO_CATS.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          const url =
                            shareCategory === 'All'
                              ? `${window.location.origin}/#work`
                              : `${window.location.origin}/?category=${encodeURIComponent(shareCategory)}#work`;
                          try {
                            await navigator.clipboard.writeText(url);
                            setCopiedShareKey('cat');
                            setTimeout(() => setCopiedShareKey(null), 2000);
                          } catch {
                            // Ignore
                          }
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {copiedShareKey === 'cat' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1faa59] dark:text-[#14123a]" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Copy category link</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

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
                    {!editingPriceId && (
                      <div>
                        <label
                          htmlFor="rate-preset-select"
                          className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1"
                        >
                          Quick-pick from your service list (then type the price below)
                        </label>
                        <select
                          id="rate-preset-select"
                          value=""
                          onChange={(e) => {
                            const selected = STUDIO_SERVICE_PRESETS.find(
                              (p) => p.service === e.target.value,
                            );
                            if (!selected) return;
                            const existing = customPricing.find(
                              (cp) => cp.service.toLowerCase() === selected.service.toLowerCase(),
                            );
                            if (existing) {
                              setEditingPriceId(existing.id);
                              setPriceService(existing.service);
                              setPriceValue(existing.price);
                              setPriceDesc(existing.description);
                              setPriceOrder(existing.sortOrder);
                            } else {
                              setEditingPriceId(null);
                              setPriceService(selected.service);
                              setPriceDesc(selected.description);
                              setPriceOrder(customPricing.length + 1);
                            }
                            setPricingMsg(null);
                          }}
                          className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                        >
                          <option value="">Choose a service to price...</option>
                          {STUDIO_SERVICE_PRESETS.map((preset) => {
                            const alreadyAdded = customPricing.some(
                              (cp) => cp.service.toLowerCase() === preset.service.toLowerCase(),
                            );
                            return (
                              <option key={preset.service} value={preset.service}>
                                {preset.service}
                                {alreadyAdded ? ' (Added)' : ''}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}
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
                              void deletePricingItem(item.id)
                                .then(onRefreshCatalog)
                                .catch((err) => setPricingMsg(formatStudioError(err)))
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
                  {/* About Smart Don Picture & Bio Settings */}
                  <form
                    onSubmit={handleSaveProfile}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#ffb400]/50 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Camera className="w-4 h-4 text-[#ffb400]" aria-hidden="true" />
                        <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                          About Me Picture &amp; Profile (Homepage)
                        </h4>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ffb400]/20 text-[#14123a] dark:text-[#ffb400]">
                        Shown in "Hi, I’m Smart Don" Section
                      </span>
                    </div>

                    <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                      Change the portrait picture displayed in your "About Smart Don" section whenever you want. Pick any photo from your phone or PC, and it will be automatically optimized to load lightning-fast!
                    </p>

                    <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 pt-1">
                      {/* Photo Preview & Upload Controls */}
                      <div className="relative shrink-0">
                        <img
                          src={ownerPhotoUrl || '/assets/smartdon/portrait.jpg'}
                          alt="Smart Don portrait preview"
                          className="w-28 h-32 sm:w-32 sm:h-36 object-cover object-top rounded-2xl border-[3px] border-[#ffb400] shadow-md bg-[#14123a]"
                        />
                        <input
                          ref={profilePhotoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0] ?? null;
                            void handlePickProfilePhoto(file);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </div>

                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={uploadingProfilePhoto || savingProfile}
                            onClick={() => profilePhotoInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-[#14123a] hover:bg-[#201d52] dark:bg-[#ffb400] dark:hover:bg-[#e5a200] text-white dark:text-[#14123a] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{uploadingProfilePhoto ? 'Optimizing photo...' : 'Choose new photo'}</span>
                          </button>
                          {ownerPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setOwnerPhotoUrl('');
                                setProfileMsg({
                                  type: 'success',
                                  text: 'Reset to default studio portrait. Click Save to apply.',
                                });
                              }}
                              className="inline-flex items-center min-h-[38px] px-3.5 py-2 rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] hover:text-[#ff3d81] transition-colors cursor-pointer"
                            >
                              Reset to default
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                          Supports JPG, PNG, or WebP. Automatically resized and compressed to fit within Firestore.
                        </p>
                      </div>
                    </div>

                    {/* Optional Headline & Bio */}
                    <div className="space-y-3 pt-2 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b]">
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          About Headline (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={ownerHeadline}
                          onChange={(e) => setOwnerHeadline(e.target.value)}
                          placeholder="Hi, I’m Smart Don"
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          About Bio (optional)
                        </label>
                        <textarea
                          rows={3}
                          maxLength={600}
                          value={ownerBio}
                          onChange={(e) => setOwnerBio(e.target.value)}
                          placeholder="I’m a graphic designer based in Tamale, Ghana, serving clients across Ghana and worldwide..."
                          className="w-full p-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm resize-none"
                        />
                      </div>
                    </div>

                    {profileMsg && (
                      <p
                        className={`text-xs font-semibold ${
                          profileMsg.type === 'success'
                            ? 'text-[#17893f] dark:text-[#7ef0a8]'
                            : 'text-[#ff3d81]'
                        }`}
                      >
                        {profileMsg.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={savingProfile || uploadingProfilePhoto}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-6 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60 transition-colors shadow-sm"
                    >
                      <span>{savingProfile ? 'Saving picture...' : 'Save About Me picture & profile'}</span>
                    </button>
                  </form>

                  {/* Live Studio Availability Switcher */}
                  <form
                    onSubmit={handleSaveAvailability}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                          Live studio availability status
                        </h4>
                        <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                          Shown at the top of your home page so clients know how fast you can deliver today.
                        </p>
                      </div>
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: AVAILABILITY_PRESETS[availMode].dotColor }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(Object.keys(AVAILABILITY_PRESETS) as AvailabilityMode[]).map((modeKey) => {
                        const preset = AVAILABILITY_PRESETS[modeKey];
                        const active = availMode === modeKey;
                        return (
                          <button
                            key={modeKey}
                            type="button"
                            onClick={() => {
                              setAvailMode(modeKey);
                              setAvailMessage(preset.defaultMessage);
                            }}
                            className={`flex items-center gap-2.5 min-h-[42px] px-3.5 py-2 rounded-xl border text-left text-xs font-bold cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                                : 'bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: preset.dotColor }}
                            />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={availMessage}
                      onChange={(e) => setAvailMessage(e.target.value)}
                      placeholder="Custom status message shown to visitors..."
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                    />

                    {availStatusMsg && (
                      <p className="text-xs font-semibold text-[#17893f] dark:text-[#7ef0a8]">
                        {availStatusMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={savingAvail}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <span>{savingAvail ? 'Saving...' : 'Update live status'}</span>
                    </button>
                  </form>

                  {/* International Rates & Global Payments Card */}
                  <form
                    onSubmit={handleSaveInternational}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#00a896]/40 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-[#00a896]" aria-hidden="true" />
                        <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                          International Rates &amp; Global Payments
                        </h4>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#00a896]/15 text-[#007a6d] dark:text-[#6ee7db]">
                        USD · EUR · GBP · Wise / Wire
                      </span>
                    </div>

                    <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                      Set how many GH₵ equal 1 USD, EUR, or GBP for live visitor estimates and proforma invoices. Also add backup payment details for overseas clients whose cards decline.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          GH₵ per 1 USD ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.1"
                          max="1000"
                          required
                          value={intlUsdRate}
                          onChange={(e) => setIntlUsdRate(e.target.value)}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          GH₵ per 1 EUR (€)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.1"
                          max="1000"
                          required
                          value={intlEurRate}
                          onChange={(e) => setIntlEurRate(e.target.value)}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          GH₵ per 1 GBP (£)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.1"
                          max="1000"
                          required
                          value={intlGbpRate}
                          onChange={(e) => setIntlGbpRate(e.target.value)}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
                        />
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={intlAutoDetect}
                        onChange={(e) => setIntlAutoDetect(e.target.checked)}
                        className="w-4 h-4 accent-[#00a896]"
                      />
                      <span>Auto-detect visitor currency (USD / EUR / GBP / GHS) on first visit</span>
                    </label>

                    <div className="space-y-2.5 pt-2 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b]">
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          Backup Payments Heading
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={intlBackupTitle}
                          onChange={(e) => setIntlBackupTitle(e.target.value)}
                          placeholder="Global Transfers & Remittances"
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          Instructions Note (shown in Payment section)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={600}
                          value={intlBackupNote}
                          onChange={(e) => setIntlBackupNote(e.target.value)}
                          placeholder="Card declined internationally? We accept Wise, WorldRemit, Remitly..."
                          className="w-full p-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm resize-none"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                            Wise Email / Tag (optional)
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={intlWiseEmail}
                            onChange={(e) => setIntlWiseEmail(e.target.value)}
                            placeholder="e.g. yourname@email.com or @wisetag"
                            className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                            Remitly / WorldRemit Receiver Name (optional)
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={intlRemitlyName}
                            onChange={(e) => setIntlRemitlyName(e.target.value)}
                            placeholder="Full legal name matching MoMo / ID"
                            className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          Bank / Wire / SWIFT Details (optional)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={300}
                          value={intlBankDetails}
                          onChange={(e) => setIntlBankDetails(e.target.value)}
                          placeholder="Bank name, Account name, Account / IBAN number, SWIFT code"
                          className="w-full p-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm resize-none"
                        />
                      </div>
                    </div>

                    {intlMsg && (
                      <p
                        className={`text-xs font-semibold ${
                          intlMsg.type === 'success'
                            ? 'text-[#17893f] dark:text-[#7ef0a8]'
                            : 'text-[#ff3d81]'
                        }`}
                      >
                        {intlMsg.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={savingIntl}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full bg-[#00a896] hover:bg-[#008c7d] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <span>{savingIntl ? 'Saving...' : 'Save international settings'}</span>
                    </button>
                  </form>

                  {/* Free WhatsApp Order Alerts Card */}
                  <form
                    onSubmit={handleSaveSms}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#ff3d81]/40 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-[#ff3d81]" aria-hidden="true" />
                        <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                          Free WhatsApp Order Alerts (100% Free)
                        </h4>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#1faa59]/15 text-[#1faa59]">
                        Zero Cost · No Twilio Needed
                      </span>
                    </div>

                    <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                      When a client places an order, Smart Don Graphics formats a 1-tap WhatsApp alert link for your number (<span className="font-bold text-[#14123a] dark:text-white">{ownerPhone || '+233 53 771 4873'}</span>) with no SMS gateway fees.
                    </p>

                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={smsEnabled}
                        onChange={(e) => setSmsEnabled(e.target.checked)}
                        className="w-4 h-4 accent-[#ff3d81]"
                      />
                      <span>Enable instant WhatsApp order notifications</span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          Owner Mobile / WhatsApp Number
                        </label>
                        <input
                          type="text"
                          required
                          value={ownerPhone}
                          onChange={(e) => setOwnerPhone(e.target.value)}
                          placeholder="e.g. +233537714873"
                          aria-label="Owner Mobile Number"
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#14123a] dark:text-[#e6e3ff] mb-1">
                          Alert Message Template
                        </label>
                        <input
                          type="text"
                          required
                          value={smsTemplate}
                          onChange={(e) => setSmsTemplate(e.target.value)}
                          placeholder="New order {code} from {name} ({type})!"
                          aria-label="Alert Message Template"
                          className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                      Placeholders available: <code className="font-mono text-[#ff3d81]">{"{code}"}</code>, <code className="font-mono text-[#ff3d81]">{"{name}"}</code>, <code className="font-mono text-[#ff3d81]">{"{type}"}</code>, <code className="font-mono text-[#ff3d81]">{"{phone}"}</code>.
                    </p>

                    {smsMsg && (
                      <div className="space-y-2">
                        <p
                          className={`text-xs font-semibold ${
                            smsMsg.type === 'success'
                              ? 'text-[#17893f] dark:text-[#7ef0a8]'
                              : 'text-[#ff3d81]'
                          }`}
                        >
                          {smsMsg.text}
                        </p>
                        {smsMsg.whatsappUrl && (
                          <a
                            href={smsMsg.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs font-bold"
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Open WhatsApp Test Alert</span>
                          </a>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={savingSms}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <span>{savingSms ? 'Saving...' : 'Save WhatsApp alert settings'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={testingSms}
                        onClick={() => void handleTestSms()}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <span>{testingSms ? 'Testing...' : 'Test WhatsApp alert'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Paystack Online Payments Setup Card */}
                  <form
                    onSubmit={handleSavePaystack}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#09A5DB]/40 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-[#09A5DB]" aria-hidden="true" />
                        <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                          Paystack Online Payments
                        </h4>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          paystackApiEnabled
                            ? 'bg-[#1faa59]/15 text-[#17893f] dark:text-[#7ef0a8]'
                            : 'bg-[#09A5DB]/15 text-[#077ea8] dark:text-[#6fd9ff]'
                        }`}
                      >
                        {paystackApiEnabled
                          ? 'Full API Checkout Connected'
                          : 'Payment Page Link Mode'}
                      </span>
                    </div>

                    <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] p-3 text-xs text-[#5b5880] dark:text-[#b3afdd] space-y-1.5">
                      <p className="font-bold text-[#14123a] dark:text-white">
                        How to connect your Paystack account (2 options):
                      </p>
                      <p>
                        1. <strong className="text-[#14123a] dark:text-white">Instant link (no API key):</strong> Sign in at <span className="font-mono">dashboard.paystack.com</span> → Payment Pages → copy your <span className="font-mono">https://paystack.com/pay/...</span> link and paste it below.
                      </p>
                      <p>
                        2. <strong className="text-[#14123a] dark:text-white">Per-order checkout + auto-verify:</strong> In Paystack Settings → API Keys &amp; Webhooks, copy your Secret Key and save it as <span className="font-mono">PAYSTACK_SECRET_KEY</span> in AI Studio Settings → Secrets.
                      </p>
                      <div className="pt-1.5 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b] flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold text-[#14123a] dark:text-white">Webhook URL (instant auto-approval): </span>
                          <span className="font-mono break-all">
                            {`${window.location.origin}/api/paystack/webhook`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(
                                `${window.location.origin}/api/paystack/webhook`,
                              );
                              setCopiedWebhookUrl(true);
                              setTimeout(() => setCopiedWebhookUrl(false), 2000);
                            } catch {
                              // Ignore clipboard error
                            }
                          }}
                          className="inline-flex items-center gap-1 min-h-[28px] px-2.5 rounded-lg bg-[#09A5DB]/15 text-[#077ea8] dark:text-[#6fd9ff] font-bold cursor-pointer whitespace-nowrap"
                        >
                          {copiedWebhookUrl ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy Webhook URL</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={paystackEnabled}
                        onChange={(e) => setPaystackEnabled(e.target.checked)}
                        className="w-4 h-4 accent-[#09A5DB]"
                      />
                      <span>Show Paystack payment link in Payment Options &amp; Order Tracker</span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="url"
                        value={paystackUrl}
                        onChange={(e) => setPaystackUrl(e.target.value)}
                        placeholder="https://paystack.com/pay/your-studio-link"
                        aria-label="Paystack Payment Page URL"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <input
                        type="text"
                        maxLength={60}
                        value={paystackLabel}
                        onChange={(e) => setPaystackLabel(e.target.value)}
                        placeholder="Button label (e.g. Pay with Paystack)"
                        aria-label="Paystack button label"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                    </div>

                    <div className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5 space-y-3">
                      <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={paystackFeeEnabled}
                          onChange={(e) => setPaystackFeeEnabled(e.target.checked)}
                          className="w-4 h-4 accent-[#09A5DB]"
                        />
                        <span>Add small Paystack processing charge so transfer fees don&apos;t reduce your profit</span>
                      </label>

                      {paystackFeeEnabled && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <select
                              aria-label="Paystack fee calculation type"
                              value={paystackFeeType}
                              onChange={(e) => {
                                const nextType = e.target.value === 'flat' ? 'flat' : 'percent';
                                setPaystackFeeType(nextType);
                                if (nextType === 'flat' && paystackFeeValue === '2.5') {
                                  setPaystackFeeValue('2');
                                } else if (nextType === 'percent' && paystackFeeValue === '2') {
                                  setPaystackFeeValue('2.5');
                                }
                              }}
                              className="min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                            >
                              <option value="percent">Percentage (%) — Recommended (covers 1.95% + MoMo)</option>
                              <option value="flat">Fixed amount (GH₵) — Same small fee on every order</option>
                            </select>

                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                max={50}
                                step="0.1"
                                value={paystackFeeValue}
                                onChange={(e) => setPaystackFeeValue(e.target.value)}
                                aria-label="Paystack fee value"
                                placeholder={paystackFeeType === 'percent' ? '2.5' : '2'}
                                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-bold"
                              />
                              <span className="text-xs font-extrabold text-[#5b5880] dark:text-[#b3afdd] shrink-0">
                                {paystackFeeType === 'percent' ? '%' : 'GH₵'}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                            {(() => {
                              const n = Number(paystackFeeValue);
                              if (!Number.isFinite(n) || n <= 0) {
                                return 'Enter a rate above 0 (recommended: 2.5% or GH₵2).';
                              }
                              const sampleFee =
                                paystackFeeType === 'flat'
                                  ? Number(n.toFixed(2))
                                  : Math.max(0.5, Number(((100 * n) / 100).toFixed(2)));
                              return `Example on a GH₵100 design order: client pays GH₵${Number((100 + sampleFee).toFixed(2))} (GH₵100 + GH₵${sampleFee} fee), and your official receipt stays GH₵100.`;
                            })()}
                          </p>
                        </div>
                      )}
                    </div>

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

                    <button
                      type="submit"
                      disabled={savingPaystack}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <span>{savingPaystack ? 'Saving...' : 'Save Paystack settings'}</span>
                    </button>
                  </form>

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
                        <option value="#promo-bundles">Scroll to Promo Bundles / Offer</option>
                        <option value="#claim-offer">Open Design Brief to Claim Offer</option>
                        <option value="#pricing">Scroll to Rate Card</option>
                        <option value="#flyer-previewer">Scroll to Flyer Previewer</option>
                        <option value="#track-order">Scroll to Order Tracker</option>
                      </select>
                    </div>
                    <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                      Tip: “Scroll to Promo Bundles / Offer” takes visitors straight to your promo cards below Pricing (or shows this banner as a claimable card automatically if you haven’t added bundle cards yet).
                    </p>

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
                              void deletePromoDeal(deal.id)
                                .then(onRefreshCatalog)
                                .catch((err) => setDealStatusMsg(formatStudioError(err)))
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

                  <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                        Shareable promo bundles link
                      </p>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        Post this link on WhatsApp Status to send clients straight to your combo offers.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(`${window.location.origin}/#promo-bundles`);
                          setCopiedShareKey('promos');
                          setTimeout(() => setCopiedShareKey(null), 2000);
                        } catch {
                          // Ignore
                        }
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {copiedShareKey === 'promos' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Promo link copied!</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Copy promo bundles link</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Custom Promo / Discount Coupon Codes Manager */}
                  <form
                    onSubmit={handleSaveCoupon}
                    className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#3a36ff]/35 p-4 space-y-3"
                  >
                    <div>
                      <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                        Custom Promo &amp; Discount Coupon Codes
                      </h4>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        Create custom checkout codes (e.g. EASTER15 for 15% off or WELCOME20 for GH₵20 off). Built-in codes (SMARTDON10, VIP10) and client SDG-VIP codes also work automatically.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={couponCodeInput}
                        onChange={(e) =>
                          setCouponCodeInput(
                            e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
                          )
                        }
                        placeholder="Code (e.g. EASTER15)"
                        aria-label="Coupon code"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] font-mono text-sm uppercase font-bold"
                      />
                      <select
                        aria-label="Discount type"
                        value={couponType}
                        onChange={(e) =>
                          setCouponType(e.target.value === 'flat' ? 'flat' : 'percent')
                        }
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold"
                      >
                        <option value="percent">% Percentage Off (max 80%)</option>
                        <option value="flat">GH₵ Fixed Amount Off (max 500)</option>
                      </select>
                      <input
                        type="number"
                        required
                        min={1}
                        max={couponType === 'percent' ? 80 : 500}
                        step="1"
                        value={couponValue}
                        onChange={(e) => setCouponValue(e.target.value)}
                        placeholder={couponType === 'percent' ? 'e.g. 15 (%)' : 'e.g. 20 (GH₵)'}
                        aria-label="Discount amount"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
                      />
                      <input
                        type="date"
                        value={couponExpiry}
                        onChange={(e) => setCouponExpiry(e.target.value)}
                        aria-label="Optional expiry date"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
                      <input
                        type="text"
                        maxLength={80}
                        value={couponLabel}
                        onChange={(e) => setCouponLabel(e.target.value)}
                        placeholder="Optional label shown to client (e.g. Easter Weekend Special)"
                        className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                      />
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={couponActive}
                          onChange={(e) => setCouponActive(e.target.checked)}
                          className="w-4 h-4 accent-[#3a36ff]"
                        />
                        <span>Active now</span>
                      </label>
                    </div>

                    {couponMsg && (
                      <p
                        className={`text-xs font-semibold ${
                          couponMsg.type === 'success'
                            ? 'text-[#17893f] dark:text-[#7ef0a8]'
                            : 'text-[#ff3d81]'
                        }`}
                      >
                        {couponMsg.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={savingCoupon}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-5 py-2 rounded-full bg-[#3a36ff] hover:bg-[#ff3d81] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{savingCoupon ? 'Saving...' : 'Save coupon code'}</span>
                    </button>

                    {promoCodes.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#d8d3f5] dark:border-[#2d2a6b]">
                        {promoCodes.map((c) => (
                          <div
                            key={c.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] px-3.5 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-extrabold text-[#14123a] dark:text-[#ffb400]">
                                {c.code}
                              </span>{' '}
                              <span className="font-bold text-[#17893f] dark:text-[#7ef0a8]">
                                ({c.discountType === 'flat' ? `GH₵${c.discountValue} off` : `${c.discountValue}% off`})
                              </span>
                              <span className="text-[#5b5880] dark:text-[#b3afdd]">
                                {' '}· {c.label}
                                {c.expiresAtDate ? ` · Expires ${c.expiresAtDate}` : ''}
                                {' '}· {c.active ? 'Active' : 'Paused'}
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await upsertPromoCode({
                                    code: c.code,
                                    discountType: c.discountType,
                                    discountValue: c.discountValue,
                                    label: c.label,
                                    expiresAtDate: c.expiresAtDate,
                                    active: !c.active,
                                  });
                                  const next = await fetchAllPromoCodesForAdmin().catch(() => []);
                                  setPromoCodes(next);
                                  await onRefreshCatalog();
                                }}
                                className="text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                              >
                                {c.active ? 'Pause' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deletePromoCode(c.id);
                                  const next = await fetchAllPromoCodesForAdmin().catch(() => []);
                                  setPromoCodes(next);
                                  await onRefreshCatalog();
                                }}
                                aria-label={`Delete coupon ${c.code}`}
                                className="p-1 text-[#5b5880] hover:text-[#ff3d81] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </form>
                </div>
              )}

              {tab === 'reviews' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                        Verified client reviews ({reviews.length})
                      </h4>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        Clients with an approved draft or delivered order can submit reviews from Order Tracker. Approve them here to show on the home page.
                      </p>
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

                  {reviewStatusMsg && (
                    <div
                      className={`rounded-xl px-4 py-2.5 text-xs font-semibold border ${
                        reviewStatusMsg.type === 'success'
                          ? 'bg-[#e7fbef] dark:bg-[#103824] border-[#1faa59] text-[#116434] dark:text-[#7ef0a8]'
                          : 'bg-[#fff0f6] dark:bg-[#3a1226] border-[#ff3d81] text-[#b81652] dark:text-[#ff9ec1]'
                      }`}
                    >
                      {reviewStatusMsg.text}
                    </div>
                  )}

                  {reviews.length === 0 ? (
                    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] p-8 text-center">
                      <p className="font-display font-bold text-base text-[#14123a] dark:text-white">
                        No client reviews submitted yet
                      </p>
                      <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] mt-1">
                        Once you deliver an order or a client approves their draft, they can rate your work inside Track Order.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                                  {rev.clientName}
                                </span>
                                <span className="font-mono text-[11px] font-bold text-[#ff3d81]">
                                  {rev.trackingCode}
                                </span>
                              </div>
                              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                                {rev.designType} ·{' '}
                                <span
                                  className={
                                    rev.approved
                                      ? 'font-bold text-[#17893f] dark:text-[#7ef0a8]'
                                      : 'font-bold text-[#ff3d81]'
                                  }
                                >
                                  {rev.approved ? 'Live on website' : 'Pending approval'}
                                </span>
                              </p>
                            </div>

                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= rev.rating
                                      ? 'fill-[#ffb400] text-[#ffb400]'
                                      : 'text-[#d8d3f5] dark:text-[#2d2a6b]'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <p className="text-sm text-[#1c1a3d] dark:text-[#f1eeff] bg-white dark:bg-[#1a1850] rounded-xl p-3 border border-[#d8d3f5]/60 dark:border-[#2d2a6b]">
                            “{rev.comment}”
                          </p>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={reviewBusyId === rev.id}
                              onClick={async () => {
                                setReviewStatusMsg(null);
                                setReviewBusyId(rev.id);
                                const nextApproved = !rev.approved;
                                try {
                                  await setReviewApproval(rev.id, nextApproved);
                                  await Promise.all([loadInbox(), onRefreshCatalog()]);
                                  setReviewStatusMsg({
                                    type: 'success',
                                    text: nextApproved
                                      ? `Approved ${rev.clientName}'s review — now live on the website!`
                                      : `Hidden ${rev.clientName}'s review from the home page.`,
                                  });
                                } catch (err) {
                                  setReviewStatusMsg({
                                    type: 'error',
                                    text: formatStudioError(err),
                                  });
                                } finally {
                                  setReviewBusyId(null);
                                }
                              }}
                              className={`min-h-[36px] px-4 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                                rev.approved
                                  ? 'bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[#14123a] dark:text-white'
                                  : 'bg-[#1faa59] hover:bg-[#17893f] text-white'
                              }`}
                            >
                              {reviewBusyId === rev.id
                                ? 'Saving...'
                                : rev.approved
                                  ? 'Hide review'
                                  : 'Approve & publish'}
                            </button>
                            <button
                              type="button"
                              disabled={reviewBusyId === rev.id}
                              onClick={async () => {
                                setReviewStatusMsg(null);
                                setReviewBusyId(rev.id);
                                try {
                                  await deleteClientReview(rev.id);
                                  await Promise.all([loadInbox(), onRefreshCatalog()]);
                                  setReviewStatusMsg({
                                    type: 'success',
                                    text: `Deleted review for ${rev.trackingCode}.`,
                                  });
                                } catch (err) {
                                  setReviewStatusMsg({
                                    type: 'error',
                                    text: formatStudioError(err),
                                  });
                                } finally {
                                  setReviewBusyId(null);
                                }
                              }}
                              aria-label="Delete client review"
                              className="p-2 rounded-lg text-[#5b5880] hover:text-[#ff3d81] cursor-pointer disabled:opacity-60"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'insights' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[#ff3d81]" />
                        <span>Studio Revenue & Order Insights</span>
                      </h4>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        Live summary calculated from your synced orders, receipts, and client reviews.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportOrdersCsv}
                        disabled={inquiries.length === 0}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download CSV Report</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void loadInbox()}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingInbox ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                        Paid Revenue
                      </span>
                      <p className="font-display text-xl sm:text-2xl font-extrabold text-[#17893f] dark:text-[#7ef0a8] tabular-nums mt-1">
                        GH₵{insights.paidRevenue.toLocaleString()}
                      </p>
                      <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                        {insights.paidOrdersCount} paid orders
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                        Pending / Deposits
                      </span>
                      <p className="font-display text-xl sm:text-2xl font-extrabold text-[#ffb400] tabular-nums mt-1">
                        GH₵{(insights.unpaidQuotesTotal + insights.depositRevenue).toLocaleString()}
                      </p>
                      <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                        {insights.pendingClaimCount} payment claim{insights.pendingClaimCount === 1 ? '' : 's'} waiting
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                        Total Briefs
                      </span>
                      <p className="font-display text-xl sm:text-2xl font-extrabold text-[#14123a] dark:text-white tabular-nums mt-1">
                        {insights.totalBriefs}
                      </p>
                      <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                        {insights.completedCount} completed · {insights.paymentRate}% paid
                      </span>
                    </div>

                    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                        Client Rating
                      </span>
                      <p className="font-display text-xl sm:text-2xl font-extrabold text-[#ff3d81] tabular-nums mt-1">
                        {insights.avgRating} ★
                      </p>
                      <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                        {reviews.length} total review{reviews.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  <StudioRevenueCharts
                    inquiries={inquiries}
                    orderTracksMap={orderTracksMap}
                  />

                  <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3">
                    <h5 className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                      Most Requested Design Services
                    </h5>
                    {insights.topServices.length === 0 ? (
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        No orders yet. Once client briefs arrive, your top-selling design types appear here.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {insights.topServices.map((svc) => {
                          const maxCount = insights.topServices[0]?.count || 1;
                          const pct = Math.max(12, Math.round((svc.count / maxCount) * 100));
                          return (
                            <div key={svc.name} className="space-y-1">
                              <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="text-[#14123a] dark:text-white truncate pr-2">
                                  {svc.name}
                                </span>
                                <span className="text-[#5b5880] dark:text-[#b3afdd] tabular-nums shrink-0">
                                  {svc.count} order{svc.count === 1 ? '' : 's'}
                                  {svc.revenue > 0 ? ` · GH₵${svc.revenue.toLocaleString()}` : ''}
                                </span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-white dark:bg-[#1a1850] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#3a36ff] to-[#ff3d81]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* App Visits & Visitor Analytics */}
                  <div className="pt-2 border-t border-[#d8d3f5] dark:border-[#2d2a6b] space-y-4">
                    <div>
                      <h5 className="font-display text-base font-extrabold text-[#14123a] dark:text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#09A5DB]" aria-hidden="true" />
                        <span>App Visits &amp; Traffic Tracker</span>
                      </h5>
                      <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                        Automatically records every time a visitor opens your website or installed app.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                          Total Visits
                        </span>
                        <p className="font-display text-xl sm:text-2xl font-extrabold text-[#09A5DB] tabular-nums mt-1">
                          {(visitStats?.totalVisits ?? 0).toLocaleString()}
                        </p>
                        <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                          {visitStats?.uniqueVisitors ?? 0} unique device{visitStats?.uniqueVisitors === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                          Today
                        </span>
                        <p className="font-display text-xl sm:text-2xl font-extrabold text-[#17893f] dark:text-[#7ef0a8] tabular-nums mt-1">
                          {(visitStats?.todayVisits ?? 0).toLocaleString()}
                        </p>
                        <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                          Opens today
                        </span>
                      </div>

                      <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                          Last 7 Days
                        </span>
                        <p className="font-display text-xl sm:text-2xl font-extrabold text-[#14123a] dark:text-white tabular-nums mt-1">
                          {(visitStats?.last7DaysVisits ?? 0).toLocaleString()}
                        </p>
                        <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                          Weekly traffic
                        </span>
                      </div>

                      <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                          Devices &amp; PWA
                        </span>
                        <p className="font-display text-xl sm:text-2xl font-extrabold text-[#ff3d81] tabular-nums mt-1">
                          {visitStats?.deviceCounts.mobile ?? 0} Mob
                        </p>
                        <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                          {visitStats?.deviceCounts.desktop ?? 0} Desk · {visitStats?.pwaOpens ?? 0} PWA
                        </span>
                      </div>
                    </div>

                    {visitStats && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {/* 7-Day Daily Visits Bar Chart */}
                        <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-3">
                          <h6 className="font-display text-sm font-extrabold text-[#14123a] dark:text-white">
                            Daily Opens (Last 7 Days)
                          </h6>
                          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                            {visitStats.dailyTrend.map((day) => {
                              const maxDay = Math.max(
                                1,
                                ...visitStats.dailyTrend.map((d) => d.count),
                              );
                              const barPct =
                                day.count === 0 ? 8 : Math.max(16, Math.round((day.count / maxDay) * 100));
                              return (
                                <div
                                  key={day.dateKey}
                                  className="flex flex-col items-center justify-end h-full gap-1"
                                >
                                  <span className="text-[11px] font-bold text-[#14123a] dark:text-white tabular-nums">
                                    {day.count}
                                  </span>
                                  <div className="w-full max-w-[26px] flex-1 flex items-end">
                                    <div
                                      className={`w-full rounded-t-md transition-all ${
                                        day.count > 0
                                          ? 'bg-gradient-to-t from-[#3a36ff] to-[#09A5DB]'
                                          : 'bg-[#d8d3f5]/60 dark:bg-[#2d2a6b]'
                                      }`}
                                      style={{ height: `${barPct}%` }}
                                    />
                                  </div>
                                  <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                                    {day.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Top Sources */}
                        <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-2.5">
                          <h6 className="font-display text-sm font-extrabold text-[#14123a] dark:text-white flex items-center gap-1.5">
                            <Globe className="w-4 h-4 text-[#ff3d81]" aria-hidden="true" />
                            <span>How Visitors Opened Your App</span>
                          </h6>
                          {visitStats.topSources.length === 0 ? (
                            <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                              Visit sources will appear here as people open your link or app.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {visitStats.topSources.map((src) => (
                                <div
                                  key={src.name}
                                  className="flex items-center justify-between text-xs bg-white dark:bg-[#1a1850] rounded-xl px-3 py-2 border border-[#d8d3f5]/60 dark:border-[#2d2a6b]"
                                >
                                  <span className="font-semibold text-[#14123a] dark:text-white truncate pr-2">
                                    {src.name}
                                  </span>
                                  <span className="font-bold text-[#09A5DB] tabular-nums shrink-0">
                                    {src.count} visit{src.count === 1 ? '' : 's'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Recent Visits Log */}
                    {visitStats && visitStats.recentVisits.length > 0 && (
                      <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-2.5">
                        <h6 className="font-display text-sm font-extrabold text-[#14123a] dark:text-white flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-[#1faa59]" aria-hidden="true" />
                          <span>Recent App Visits</span>
                        </h6>
                        <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                          {visitStats.recentVisits.map((v) => (
                            <div
                              key={v.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white dark:bg-[#1a1850] rounded-xl px-3 py-2 border border-[#d8d3f5]/60 dark:border-[#2d2a6b]"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-[#14123a] dark:text-white capitalize">
                                  {v.device}
                                </span>
                                <span className="text-[#5b5880] dark:text-[#b3afdd]">
                                  {' '}· {v.source}
                                  {v.entryPath && v.entryPath !== '/' ? ` (${v.entryPath})` : ''}
                                </span>
                              </div>
                              <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd] tabular-nums shrink-0">
                                {new Date(v.createdAtMs).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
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
