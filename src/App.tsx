import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, STUDIO_OWNER_EMAIL } from './firebase';
import {
  AutoApprovedOrderNotice,
  formatTxCurrencyAmount,
  subscribeOwnerPaystackEvents,
  syncAndAutoApprovePaystackOrders,
} from './services/paystackSync';
import { playStudioAlertChime } from './utils/studioSound';
import {
  ClientProfileDoc,
  ClientReviewDoc,
  CustomPortfolioDoc,
  CustomPricingDoc,
  PaystackSetting,
  PromoBannerSetting,
  PromoCodeDoc,
  PromoDealDoc,
  StudioAvailabilitySetting,
  StudioInternationalSetting,
  StudioProfileSetting,
  fetchActivePromoCodes,
  fetchApprovedReviews,
  fetchAvailabilitySetting,
  fetchCustomPortfolioItems,
  fetchCustomPricingItems,
  fetchOrCreateClientProfile,
  fetchPaystackSetting,
  fetchPromoBannerSetting,
  fetchPromoDeals,
  fetchStudioInternationalSetting,
  fetchStudioProfileSetting,
  recordSiteVisit,
  syncClientProfileToCloud,
} from './services/studioStore';
import {
  CurrencyRates,
  DEFAULT_CURRENCY_RATES,
  DisplayCurrency,
  detectVisitorCurrency,
} from './utils/currencyPreview';
import { AppLang, loadInitialLang, saveLang } from './utils/i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PortfolioSection } from './components/PortfolioSection';
import type { LightboxViewMode } from './components/LightboxModal';
import type { CorporateQuotePreset } from './components/CorporateQuoteModal';

const LightboxModal = lazy(() =>
  import('./components/LightboxModal').then((m) => ({ default: m.LightboxModal })),
);
const SavedStylesModal = lazy(() =>
  import('./components/SavedStylesModal').then((m) => ({ default: m.SavedStylesModal })),
);
const StudioDashboardModal = lazy(() =>
  import('./components/StudioDashboardModal').then((m) => ({ default: m.StudioDashboardModal })),
);
const ClientAccountModal = lazy(() =>
  import('./components/ClientAccountModal').then((m) => ({ default: m.ClientAccountModal })),
);
const ClientSettingsModal = lazy(() =>
  import('./components/ClientSettingsModal').then((m) => ({ default: m.ClientSettingsModal })),
);
const StudioPolicyModal = lazy(() =>
  import('./components/StudioPolicyModal').then((m) => ({ default: m.StudioPolicyModal })),
);
const ShareStudioModal = lazy(() =>
  import('./components/ShareStudioModal').then((m) => ({ default: m.ShareStudioModal })),
);
const CorporateQuoteModal = lazy(() =>
  import('./components/CorporateQuoteModal').then((m) => ({ default: m.CorporateQuoteModal })),
);
import {
  ClientAppSettings,
  DEFAULT_CLIENT_SETTINGS,
  loadClientSettings,
  saveClientSettings,
} from './utils/clientSettings';
import {
  CaseStudiesSection,
  FormatGuideSection,
} from './components/ShowcaseAndFormats';
import {
  PerksBand,
  AboutSection,
  ServicesSection,
  PricingSection,
  PaymentSection,
  ProcessSection,
  ReviewsSection,
  FaqSection,
  ContactAndFooter,
} from './components/Sections';
import { DesignAssistant } from './components/DesignAssistant';
import { BrandDnaSection } from './components/BrandDnaSection';
import { FlyerPreviewerSection } from './components/FlyerPreviewerSection';
import { BrandMockupBuilderSection } from './components/BrandMockupBuilderSection';
import { RetainerPackagesSection } from './components/RetainerPackagesSection';
import { BeforeAfterSliderSection } from './components/BeforeAfterSliderSection';
import { EventInvitePreviewerSection } from './components/EventInvitePreviewerSection';
import { PaletteFontStudioSection } from './components/PaletteFontStudioSection';
import { DeliveryTimezoneSection } from './components/DeliveryTimezoneSection';
import { MultiSizePreviewerSection } from './components/MultiSizePreviewerSection';
import { StudioToolsNav } from './components/StudioToolsNav';
import { TicketPassPreviewerSection } from './components/TicketPassPreviewerSection';
import { PrintSpecsCalculatorSection } from './components/PrintSpecsCalculatorSection';
import { ClientQrMakerSection } from './components/ClientQrMakerSection';
import { CertificatePreviewerSection } from './components/CertificatePreviewerSection';
import { MenuPriceListSection } from './components/MenuPriceListSection';
import { CountdownBannerSection } from './components/CountdownBannerSection';
import { TrustGuaranteeSection } from './components/TrustGuaranteeSection';
import {
  OrderTrackerSection,
  getStoredVipCode,
  loadRecentCodes,
  rememberTrackingCode,
} from './components/OrderTrackerSection';
import { PromoBannerBar } from './components/PromoBannerBar';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  PORTFOLIO_SAMPLES,
  PortfolioSample,
  PriceItem,
  SITE,
} from './data/siteData';

const THEME_KEY = 'smartdon_theme';
const SAVED_STYLES_KEY = 'smartdon_saved_styles_v1';
const CURRENCY_KEY = 'smartdon_currency_v1';
const PUBLIC_CATALOG_CACHE_KEY = 'smartdon_public_catalog_v1';

interface PublicCatalogCache {
  updatedAt: number;
  customPricing: CustomPricingDoc[];
  promoDeals: PromoDealDoc[];
  customPromoCodes: PromoCodeDoc[];
  promoBanner: PromoBannerSetting | null;
  availability: StudioAvailabilitySetting | null;
  paystackSetting: PaystackSetting | null;
  studioProfile: StudioProfileSetting | null;
  internationalSetting: StudioInternationalSetting | null;
}

function loadPublicCatalogCache(): PublicCatalogCache | null {
  try {
    const raw = localStorage.getItem(PUBLIC_CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PublicCatalogCache> | null;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.updatedAt !== 'number') {
      return null;
    }
    return {
      updatedAt: parsed.updatedAt,
      customPricing: Array.isArray(parsed.customPricing) ? parsed.customPricing : [],
      promoDeals: Array.isArray(parsed.promoDeals) ? parsed.promoDeals : [],
      customPromoCodes: Array.isArray(parsed.customPromoCodes) ? parsed.customPromoCodes : [],
      promoBanner: parsed.promoBanner ?? null,
      availability: parsed.availability ?? null,
      paystackSetting: parsed.paystackSetting ?? null,
      studioProfile: parsed.studioProfile ?? null,
      internationalSetting: parsed.internationalSetting ?? null,
    };
  } catch {
    return null;
  }
}

function savePublicCatalogCache(snapshot: Omit<PublicCatalogCache, 'updatedAt'>): void {
  try {
    const payload: PublicCatalogCache = { ...snapshot, updatedAt: Date.now() };
    localStorage.setItem(PUBLIC_CATALOG_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function getInitialSavedCurrency(): DisplayCurrency | null {
  try {
    const saved = localStorage.getItem(CURRENCY_KEY);
    if (saved === 'GHS' || saved === 'USD' || saved === 'EUR' || saved === 'GBP') {
      return saved;
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Default to light
  }
  return 'light';
}

function getInitialSavedIds(): number[] {
  try {
    const raw = localStorage.getItem(SAVED_STYLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is number => typeof id === 'number' && id >= 0);
    }
  } catch {
    // Ignore
  }
  return [];
}

function getInitialDesignId(): number | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const designParam = params.get('design');
    if (designParam) {
      const id = Number(designParam) - 1;
      if (Number.isInteger(id) && id >= 0) {
        return id;
      }
    }
  } catch {
    // Ignore
  }
  return null;
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());
  const [activeSampleId, setActiveSampleId] = useState<number | null>(() => {
    const initialId = getInitialDesignId();
    return initialId !== null && initialId < PORTFOLIO_SAMPLES.length ? initialId : null;
  });
  const [lightboxMode, setLightboxMode] = useState<LightboxViewMode>('preview');
  const [savedIds, setSavedIds] = useState<number[]>(() => getInitialSavedIds());
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [studioModalOpen, setStudioModalOpen] = useState(false);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [shareQrOpen, setShareQrOpen] = useState(false);
  const [corporateQuoteOpen, setCorporateQuoteOpen] = useState(false);
  const [corporateQuotePreset, setCorporateQuotePreset] = useState<CorporateQuotePreset | null>(null);
  const [clientSettings, setClientSettings] = useState<ClientAppSettings>(() =>
    loadClientSettings(),
  );
  const [quickPayPreset, setQuickPayPreset] = useState<{
    amount: string;
    label?: string;
    promoCode?: string;
    expressRush?: boolean;
    nonce: number;
  } | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [briefContext, setBriefContext] = useState<{ label: string; nonce: number } | null>(null);
  const [latestTrackingCode, setLatestTrackingCode] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [clientProfile, setClientProfile] = useState<ClientProfileDoc | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [customPortfolio, setCustomPortfolio] = useState<CustomPortfolioDoc[]>([]);
  const [customPricing, setCustomPricing] = useState<CustomPricingDoc[]>([]);
  const [promoDeals, setPromoDeals] = useState<PromoDealDoc[]>([]);
  const [customPromoCodes, setCustomPromoCodes] = useState<PromoCodeDoc[]>([]);
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>(
    () => getInitialSavedCurrency() ?? 'GHS',
  );
  const [lang, setLang] = useState<AppLang>(() => loadInitialLang());
  const autoCurrencyAppliedRef = useRef(Boolean(getInitialSavedCurrency()));
  const [internationalSetting, setInternationalSetting] = useState<StudioInternationalSetting | null>(
    null,
  );
  const [promoBanner, setPromoBanner] = useState<PromoBannerSetting | null>(null);
  const [availability, setAvailability] = useState<StudioAvailabilitySetting | null>(null);
  const [paystackSetting, setPaystackSetting] = useState<PaystackSetting | null>(null);
  const [paystackApiEnabled, setPaystackApiEnabled] = useState(false);
  const [autoApprovedToast, setAutoApprovedToast] = useState<AutoApprovedOrderNotice | null>(null);
  const [approvedReviews, setApprovedReviews] = useState<ClientReviewDoc[]>([]);
  const [studioProfile, setStudioProfile] = useState<StudioProfileSetting | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [catalogReady, setCatalogReady] = useState(false);
  const catalogRef = useRef<{
    pricing: PriceItem[];
    promoDeals: PromoDealDoc[];
    customPromoCodes: PromoCodeDoc[];
  }>({
    pricing: SITE.prices,
    promoDeals: [],
    customPromoCodes: [],
  });

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setClientProfile(null);
      }
    });
    return unsub;
  }, []);

  const loadClientCloudProfile = useCallback(async () => {
    if (!authReady || !user) return;
    setProfileLoading(true);
    try {
      let localDna = '';
      try {
        localDna = localStorage.getItem('smartdon_brand_dna_v1') || '';
      } catch {
        localDna = '';
      }
      const profile = await fetchOrCreateClientProfile({
        uid: user.uid,
        displayName: user.displayName || user.email?.split('@')[0] || 'Smart Don Client',
        email: user.email || `${user.uid}@client.local`,
        photoUrl: user.photoURL || '',
        localSavedIds: getInitialSavedIds(),
        localTrackingCodes: loadRecentCodes(),
        localVipCode: getStoredVipCode(),
        localBrandDna: localDna,
      });
      setClientProfile(profile);
      setSavedIds(profile.savedStyleIds);
      for (const code of [...profile.trackingCodes].reverse()) {
        rememberTrackingCode(code);
      }
      try {
        localStorage.setItem('smartdon_vip_referral_v1', profile.vipCode);
        if (profile.brandDna) {
          localStorage.setItem('smartdon_brand_dna_v1', profile.brandDna);
        }
      } catch {
        // Ignore storage error
      }
    } catch {
      // Keep local experience available if offline
    } finally {
      setProfileLoading(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    if (authReady && user) {
      void loadClientCloudProfile();
    }
  }, [authReady, user, loadClientCloudProfile]);

  const refreshPublicCatalog = useCallback(async () => {
    void fetchCustomPortfolioItems()
      .then((portDocs) => setCustomPortfolio(portDocs))
      .catch(() => {});

    try {
      const [
        priceDocs,
        dealDocs,
        couponDocs,
        bannerDoc,
        availDoc,
        paystackDoc,
        reviewDocs,
        profileDoc,
        intlDoc,
      ] = await Promise.all([
        fetchCustomPricingItems(),
        fetchPromoDeals(),
        fetchActivePromoCodes(),
        fetchPromoBannerSetting(),
        fetchAvailabilitySetting(),
        fetchPaystackSetting(),
        fetchApprovedReviews(),
        fetchStudioProfileSetting(),
        fetchStudioInternationalSetting(),
      ]);
      setCustomPricing(priceDocs);
      setPromoDeals(dealDocs);
      setCustomPromoCodes(couponDocs);
      setPromoBanner(bannerDoc);
      setAvailability(availDoc);
      setPaystackSetting(paystackDoc);
      setApprovedReviews(reviewDocs);
      setStudioProfile(profileDoc);
      setInternationalSetting(intlDoc);
      savePublicCatalogCache({
        customPricing: priceDocs,
        promoDeals: dealDocs,
        customPromoCodes: couponDocs,
        promoBanner: bannerDoc,
        availability: availDoc,
        paystackSetting: paystackDoc,
        studioProfile: profileDoc,
        internationalSetting: intlDoc,
      });
      if (!autoCurrencyAppliedRef.current) {
        autoCurrencyAppliedRef.current = true;
        if (intlDoc.autoDetectCurrency !== false) {
          setDisplayCurrency(detectVisitorCurrency());
        }
      }
    } catch {
      // Fall back silently to cached or bundled static catalog when offline
    } finally {
      setCatalogReady(true);
    }
  }, []);

  useEffect(() => {
    const cached = loadPublicCatalogCache();
    if (cached) {
      if (cached.customPricing.length > 0) setCustomPricing(cached.customPricing);
      if (cached.promoDeals.length > 0) setPromoDeals(cached.promoDeals);
      if (cached.customPromoCodes.length > 0) setCustomPromoCodes(cached.customPromoCodes);
      if (cached.promoBanner) setPromoBanner(cached.promoBanner);
      if (cached.availability) setAvailability(cached.availability);
      if (cached.paystackSetting) setPaystackSetting(cached.paystackSetting);
      if (cached.studioProfile) setStudioProfile(cached.studioProfile);
      if (cached.internationalSetting) {
        setInternationalSetting(cached.internationalSetting);
        if (!autoCurrencyAppliedRef.current && cached.internationalSetting.autoDetectCurrency !== false) {
          autoCurrencyAppliedRef.current = true;
          setDisplayCurrency(detectVisitorCurrency());
        }
      }
    }
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  useEffect(() => {
    void recordSiteVisit();
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/paystack/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (active && data?.configured) {
          setPaystackApiEnabled(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const isOwnerSession =
      authReady &&
      Boolean(user) &&
      user?.emailVerified === true &&
      user?.email?.toLowerCase() === STUDIO_OWNER_EMAIL.toLowerCase();
    if (!isOwnerSession || !user || !paystackApiEnabled || !catalogReady) return;

    let cancelled = false;
    const runSync = (
      seedTx?: Parameters<typeof syncAndAutoApprovePaystackOrders>[0]['seedTransactions'],
      playAlert = false,
    ) => {
      void syncAndAutoApprovePaystackOrders({
        user,
        seedTransactions: seedTx,
        pricing: catalogRef.current.pricing,
        promoDeals: catalogRef.current.promoDeals,
        customPromoCodes: catalogRef.current.customPromoCodes,
      })
        .then((res) => {
          if (cancelled || res.newlyApproved.length === 0) return;
          if (playAlert) playStudioAlertChime();
          setAutoApprovedToast(res.newlyApproved[0]);
        })
        .catch(() => {});
    };

    runSync(undefined, false);
    const unsubscribeSse = subscribeOwnerPaystackEvents({
      user,
      onTransaction: (tx) => {
        runSync([tx], true);
      },
    });

    return () => {
      cancelled = true;
      unsubscribeSse();
    };
  }, [authReady, user, paystackApiEnabled, catalogReady]);

  useEffect(() => {
    if (!autoApprovedToast) return;
    const timer = window.setTimeout(() => setAutoApprovedToast(null), 6500);
    return () => window.clearTimeout(timer);
  }, [autoApprovedToast]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('text-scale-large', clientSettings.textScale === 'large');
    root.classList.toggle('reduce-motion', clientSettings.reduceMotion);
    saveClientSettings(clientSettings);
  }, [clientSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STYLES_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore
    }
  }, [savedIds]);

  const allSamples: PortfolioSample[] = useMemo(() => {
    const stableId = (docId: string) => {
      let hash = 0;
      for (let i = 0; i < docId.length; i++) {
        hash = (hash * 31 + docId.charCodeAt(i)) | 0;
      }
      return 10_000 + Math.abs(hash % 900_000);
    };
    const customVisible: PortfolioSample[] = customPortfolio
      .filter((item) => !item.hidden)
      .map((item) => ({
        id: stableId(item.id),
        title: item.title,
        cat: item.cat,
        image: item.imageUrl,
      }));
    return [...customVisible, ...PORTFOLIO_SAMPLES];
  }, [customPortfolio]);

  const resolvedDesignParamRef = useRef(false);

  useEffect(() => {
    if (resolvedDesignParamRef.current) return;
    const targetId = getInitialDesignId();
    if (targetId === null) {
      resolvedDesignParamRef.current = true;
      return;
    }
    const found = allSamples.find((s) => s.id === targetId);
    if (found) {
      resolvedDesignParamRef.current = true;
      setLightboxMode('preview');
      setActiveSampleId(found.id);
    }
  }, [allSamples]);

  const lightboxIndex = useMemo(() => {
    if (activeSampleId === null) return null;
    const idx = allSamples.findIndex((s) => s.id === activeSampleId);
    return idx >= 0 ? idx : null;
  }, [activeSampleId, allSamples]);

  const activePrices: PriceItem[] = useMemo(() => {
    if (customPricing.length > 0) {
      const seen = new Set<string>();
      const unique: PriceItem[] = [];
      for (const p of customPricing) {
        const key = p.service.trim().toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        unique.push({
          id: p.id,
          service: p.service,
          price: p.price,
          isNumeric: p.isNumeric,
          description: p.description,
        });
      }
      return unique;
    }
    return SITE.prices;
  }, [customPricing]);

  useEffect(() => {
    catalogRef.current = {
      pricing: activePrices,
      promoDeals,
      customPromoCodes,
    };
  }, [activePrices, promoDeals, customPromoCodes]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const toggleSaveStyle = (id: number) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      if (user) {
        void syncClientProfileToCloud(user.uid, { savedStyleIds: next }).catch(() => {});
      }
      return next;
    });
  };

  const savedSamples = useMemo(
    () =>
      savedIds
        .map((id) => allSamples.find((s) => s.id === id))
        .filter((s): s is PortfolioSample => Boolean(s)),
    [savedIds, allSamples],
  );

  const handleSelectSample = (
    sample: PortfolioSample,
    mode: LightboxViewMode = 'preview',
  ) => {
    setLightboxMode(mode);
    setActiveSampleId(sample.id);
  };

  const handleOrderSimilarSample = (sample: PortfolioSample) => {
    handleSelectSample(sample, 'order');
  };

  const handleStartBriefWithContext = (label: string) => {
    if (label.startsWith('Brand DNA:')) {
      try {
        localStorage.setItem('smartdon_brand_dna_v1', label);
      } catch {
        // Ignore storage error
      }
      if (user) {
        void syncClientProfileToCloud(user.uid, { brandDna: label })
          .then(() => setClientProfile((prev) => (prev ? { ...prev, brandDna: label } : prev)))
          .catch(() => {});
      }
    }
    setBriefContext({ label, nonce: Date.now() });
    setAssistantOpen(true);
  };

  const handlePayWithPaystack = (
    amount: string,
    label: string,
    promoCode?: string,
    expressRush?: boolean,
  ) => {
    setQuickPayPreset({ amount, label, promoCode, expressRush, nonce: Date.now() });
    document.getElementById('pay')?.scrollIntoView({ behavior: 'smooth' });
  };

  const openCorporateQuote = (preset: CorporateQuotePreset) => {
    setCorporateQuotePreset(preset);
    setCorporateQuoteOpen(true);
  };

  const handleReorderDesign = (designType: string, trackingCode: string) => {
    handleStartBriefWithContext(
      `Reorder of ${trackingCode} (${designType}) — keep my brand style & contact info, just update new date/text`,
    );
  };

  const handleOrderTracked = (code: string) => {
    setLatestTrackingCode(code);
    if (user) {
      const nextCodes = Array.from(
        new Set([code, ...(clientProfile?.trackingCodes || [])]),
      ).slice(0, 20);
      setClientProfile((prev) => (prev ? { ...prev, trackingCodes: nextCodes } : prev));
      void syncClientProfileToCloud(user.uid, { trackingCodes: nextCodes }).catch(() => {});
    }
  };

  const clientDisplayName = clientProfile?.displayName || user?.displayName || null;
  const clientPhotoUrl =
    clientProfile !== null
      ? clientProfile.photoUrl || null
      : user?.photoURL || null;
  const savedBrandDna = useMemo(() => {
    if (clientProfile?.brandDna) return clientProfile.brandDna;
    try {
      return localStorage.getItem('smartdon_brand_dna_v1') || '';
    } catch {
      return '';
    }
  }, [clientProfile?.brandDna]);

  const currencyRates = useMemo<CurrencyRates>(
    () => ({
      usdPerGhs: internationalSetting?.usdPerGhs ?? DEFAULT_CURRENCY_RATES.usdPerGhs,
      eurPerGhs: internationalSetting?.eurPerGhs ?? DEFAULT_CURRENCY_RATES.eurPerGhs,
      gbpPerGhs: internationalSetting?.gbpPerGhs ?? DEFAULT_CURRENCY_RATES.gbpPerGhs,
    }),
    [internationalSetting],
  );

  const handleChangeDisplayCurrency = useCallback((next: DisplayCurrency) => {
    autoCurrencyAppliedRef.current = true;
    setDisplayCurrency(next);
    try {
      localStorage.setItem(CURRENCY_KEY, next);
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleChangeLang = useCallback((next: AppLang) => {
    setLang(next);
    saveLang(next);
  }, []);

  useEffect(() => {
    try {
      document.documentElement.lang = lang;
      const canonicalHref = window.location.origin + window.location.pathname;
      let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = canonicalHref;

      let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
      if (!ogUrl) {
        ogUrl = document.createElement('meta');
        ogUrl.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrl);
      }
      ogUrl.content = canonicalHref;
    } catch {
      // Ignore DOM error in restricted environments
    }
  }, [lang]);

  return (
    <ErrorBoundary>
      <div className="min-h-[100dvh] flex flex-col">
        <Navbar
          theme={theme}
          onToggleTheme={toggleTheme}
          lang={lang}
          onChangeLang={handleChangeLang}
          onOpenBrief={() => setAssistantOpen(true)}
          onOpenClientAccount={() => setClientModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShareQr={() => setShareQrOpen(true)}
          clientDisplayName={clientDisplayName}
          clientPhotoUrl={clientPhotoUrl}
        />

        <main className="flex-1">
          <PromoBannerBar
            banner={promoBanner}
            dismissed={bannerDismissed}
            onDismiss={() => setBannerDismissed(true)}
            onClaimOffer={(banner) =>
              handleStartBriefWithContext(`Promo Offer: ${banner.headline}`)
            }
          />
          <HeroSection
            lang={lang}
            onSelectSample={handleSelectSample}
            onOpenBrief={() => setAssistantOpen(true)}
            onOpenClientAccount={() => setClientModalOpen(true)}
            clientDisplayName={clientDisplayName}
            availability={availability}
          />
          <PerksBand lang={lang} />
          <StudioToolsNav lang={lang} />
          <PortfolioSection
            samples={allSamples}
            lang={lang}
            density={clientSettings.portfolioDensity}
            showCardOrderButtons={clientSettings.showCardOrderButtons}
            onSelectSample={(sample) => handleSelectSample(sample, 'preview')}
            onOrderSimilar={handleOrderSimilarSample}
            savedIds={savedIds}
            onToggleSave={toggleSaveStyle}
            onOpenSavedModal={() => setSavedModalOpen(true)}
          />
          <div className="sd-defer-section">
            <CaseStudiesSection
              lang={lang}
              onSelectSample={handleSelectSample}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <BeforeAfterSliderSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <BrandDnaSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <PaletteFontStudioSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <FormatGuideSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <MultiSizePreviewerSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <PrintSpecsCalculatorSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <FlyerPreviewerSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <BrandMockupBuilderSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <ClientQrMakerSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <EventInvitePreviewerSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <CountdownBannerSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <TicketPassPreviewerSection
              displayCurrency={displayCurrency}
              currencyRates={currencyRates}
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <CertificatePreviewerSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <MenuPriceListSection
              displayCurrency={displayCurrency}
              currencyRates={currencyRates}
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <AboutSection studioProfile={studioProfile} lang={lang} />
          </div>
          <div className="sd-defer-section">
            <ServicesSection lang={lang} onStartBriefWithContext={handleStartBriefWithContext} />
          </div>
          <div className="sd-defer-section">
            <TrustGuaranteeSection
              lang={lang}
              onOpenPolicy={() => setPolicyOpen(true)}
              onOpenBrief={() => setAssistantOpen(true)}
            />
          </div>
          <div className="sd-defer-section">
            <PricingSection
              prices={activePrices}
              promoDeals={promoDeals}
              promoBanner={promoBanner}
              customPromoCodes={customPromoCodes}
              paystackEnabled={
                paystackApiEnabled ||
                Boolean(paystackSetting?.enabled && paystackSetting.checkoutUrl)
              }
              displayCurrency={displayCurrency}
              currencyRates={currencyRates}
              lang={lang}
              onChangeDisplayCurrency={handleChangeDisplayCurrency}
              onStartBriefWithContext={handleStartBriefWithContext}
              onPayWithPaystack={handlePayWithPaystack}
              onOpenCorporateQuote={openCorporateQuote}
            />
          </div>
          <div className="sd-defer-section">
            <RetainerPackagesSection
              displayCurrency={displayCurrency}
              currencyRates={currencyRates}
              lang={lang}
              paystackEnabled={
                paystackApiEnabled ||
                Boolean(paystackSetting?.enabled && paystackSetting.checkoutUrl)
              }
              onPayWithPaystack={(amount, label) => handlePayWithPaystack(amount, label)}
              onOpenCorporateQuote={openCorporateQuote}
            />
          </div>
          <div className="sd-defer-section">
            <PaymentSection
              prices={activePrices}
              promoDeals={promoDeals}
              customPromoCodes={customPromoCodes}
              displayCurrency={displayCurrency}
              currencyRates={currencyRates}
              internationalSetting={internationalSetting}
              lang={lang}
              paystackSetting={paystackSetting}
              paystackApiEnabled={paystackApiEnabled}
              quickPayPreset={quickPayPreset}
              onOpenPolicy={() => setPolicyOpen(true)}
            />
          </div>
          <div className="sd-defer-section">
            <DeliveryTimezoneSection
              lang={lang}
              onStartBriefWithContext={handleStartBriefWithContext}
            />
          </div>
          <div className="sd-defer-section">
            <ProcessSection lang={lang} />
          </div>
          <div className="sd-defer-section">
            <OrderTrackerSection
              latestCode={latestTrackingCode}
              lang={lang}
              syncedCodes={clientProfile?.trackingCodes}
              syncedVipCode={clientProfile?.vipCode}
              clientDisplayName={clientDisplayName}
              prices={activePrices}
              promoDeals={promoDeals}
              customPromoCodes={customPromoCodes}
              paystackSetting={paystackSetting}
              paystackApiEnabled={paystackApiEnabled}
              onOpenClientAccount={() => setClientModalOpen(true)}
              onReorderDesign={handleReorderDesign}
            />
          </div>
          <div className="sd-defer-section">
            <ReviewsSection approvedReviews={approvedReviews} lang={lang} />
          </div>
          <div className="sd-defer-section">
            <FaqSection lang={lang} />
          </div>
          <ContactAndFooter
            theme={theme}
            lang={lang}
            onToggleTheme={toggleTheme}
            onOpenStudioManager={() => setStudioModalOpen(true)}
            onOpenClientAccount={() => setClientModalOpen(true)}
            onOpenPolicy={() => setPolicyOpen(true)}
            onOpenShareQr={() => setShareQrOpen(true)}
          />
        </main>

        {lightboxIndex !== null && (
          <Suspense fallback={null}>
            <LightboxModal
              samples={allSamples}
              activeIndex={lightboxIndex}
              initialMode={lightboxMode}
              defaultMockup={clientSettings.defaultMockup}
              savedIds={savedIds}
              defaultClientName={clientDisplayName}
              defaultBusinessName={clientSettings.defaultBusinessName}
              defaultClientPhone={clientSettings.defaultPhone}
              defaultDeadline={clientSettings.defaultDeadline}
              defaultFormatUse={clientSettings.defaultFormatUse}
              defaultIncludeBrandDna={clientSettings.autoIncludeBrandDna}
              savedBrandDna={savedBrandDna}
              lang={lang}
              onToggleSave={toggleSaveStyle}
              onClose={() => setActiveSampleId(null)}
              onChangeIndex={(nextIdx) => {
                const target = allSamples[nextIdx];
                if (target) setActiveSampleId(target.id);
              }}
              onStartBriefFromSample={(sample) =>
                handleStartBriefWithContext(`${sample.title} (${sample.cat})`)
              }
              onOrderSubmitted={handleOrderTracked}
            />
          </Suspense>
        )}

        {settingsOpen && (
          <Suspense fallback={null}>
            <ClientSettingsModal
              isOpen={settingsOpen}
              onClose={() => setSettingsOpen(false)}
              theme={theme}
              onToggleTheme={toggleTheme}
              lang={lang}
              settings={clientSettings}
              onUpdateSettings={(patch) =>
                setClientSettings((prev) => ({ ...prev, ...patch }))
              }
              onResetSettings={() => setClientSettings(DEFAULT_CLIENT_SETTINGS)}
              savedStylesCount={savedIds.length}
              onClearSavedStyles={() => {
                setSavedIds([]);
                if (user) {
                  void syncClientProfileToCloud(user.uid, { savedStyleIds: [] }).catch(() => {});
                }
              }}
              onOpenClientAccount={() => setClientModalOpen(true)}
            />
          </Suspense>
        )}

        {savedModalOpen && (
          <Suspense fallback={null}>
            <SavedStylesModal
              isOpen={savedModalOpen}
              savedSamples={savedSamples}
              lang={lang}
              onClose={() => setSavedModalOpen(false)}
              onRemoveSample={(id) =>
                setSavedIds((prev) => {
                  const next = prev.filter((item) => item !== id);
                  if (user) {
                    void syncClientProfileToCloud(user.uid, { savedStyleIds: next }).catch(() => {});
                  }
                  return next;
                })
              }
              onClearAll={() => {
                setSavedIds([]);
                if (user) {
                  void syncClientProfileToCloud(user.uid, { savedStyleIds: [] }).catch(() => {});
                }
              }}
              onPreviewSample={handleSelectSample}
              onStartBriefWithSaved={handleStartBriefWithContext}
            />
          </Suspense>
        )}

        {clientModalOpen && (
          <Suspense fallback={null}>
            <ClientAccountModal
              isOpen={clientModalOpen}
              onClose={() => setClientModalOpen(false)}
              user={user}
              authReady={authReady}
              clientProfile={clientProfile}
              profileLoading={profileLoading}
              savedCount={savedIds.length}
              lang={lang}
              onRefreshProfile={loadClientCloudProfile}
              onSelectTrackingCode={(code) => {
                setLatestTrackingCode(code);
                document.getElementById('track-order')?.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenSavedStyles={() => setSavedModalOpen(true)}
              onStartBriefWithBrandDna={handleStartBriefWithContext}
              onReorderDesign={handleReorderDesign}
            />
          </Suspense>
        )}

        {studioModalOpen && (
          <Suspense fallback={null}>
            <StudioDashboardModal
              isOpen={studioModalOpen}
              onClose={() => setStudioModalOpen(false)}
              user={user}
              authReady={authReady}
              customPortfolio={customPortfolio}
              customPricing={customPricing}
              promoDeals={promoDeals}
              promoBanner={promoBanner}
              availability={availability}
              paystackSetting={paystackSetting}
              paystackApiEnabled={paystackApiEnabled}
              studioProfile={studioProfile}
              internationalSetting={internationalSetting}
              onRefreshCatalog={refreshPublicCatalog}
            />
          </Suspense>
        )}

        <DesignAssistant
          isOpen={assistantOpen}
          onOpen={() => setAssistantOpen(true)}
          onClose={() => setAssistantOpen(false)}
          initialContext={briefContext}
          prices={activePrices}
          promoDeals={promoDeals}
          lang={lang}
          onOrderTracked={handleOrderTracked}
        />

        {policyOpen && (
          <Suspense fallback={null}>
            <StudioPolicyModal
              isOpen={policyOpen}
              onClose={() => setPolicyOpen(false)}
              lang={lang}
            />
          </Suspense>
        )}

        {shareQrOpen && (
          <Suspense fallback={null}>
            <ShareStudioModal
              isOpen={shareQrOpen}
              onClose={() => setShareQrOpen(false)}
              lang={lang}
            />
          </Suspense>
        )}

        {corporateQuoteOpen && (
          <Suspense fallback={null}>
            <CorporateQuoteModal
              isOpen={corporateQuoteOpen}
              onClose={() => setCorporateQuoteOpen(false)}
              preset={corporateQuotePreset}
              displayCurrency={displayCurrency}
              currencyRates={currencyRates}
              lang={lang}
            />
          </Suspense>
        )}

        {autoApprovedToast && (
          <div
            role="status"
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom,0px))] left-[max(1rem,env(safe-area-inset-left,0px))] right-[max(1rem,env(safe-area-inset-right,0px))] sm:left-auto sm:right-[max(1.5rem,env(safe-area-inset-right,0px))] z-50 sm:max-w-sm rounded-2xl bg-[#14123a] text-white border border-[#1faa59] shadow-2xl px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="font-display text-xs font-extrabold text-[#7ef0a8]">
                {autoApprovedToast.paymentPlan === 'deposit'
                  ? 'Paystack 50% Deposit Received'
                  : 'Paystack Payment Auto-Approved'}
              </p>
              <p className="text-xs text-[#e6e3ff] truncate">
                {autoApprovedToast.trackingCode} ·{' '}
                {formatTxCurrencyAmount(autoApprovedToast.amount, autoApprovedToast.currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutoApprovedToast(null)}
              className="text-xs font-bold text-[#cfcbff] hover:text-white cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
