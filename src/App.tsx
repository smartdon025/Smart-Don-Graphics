import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  ClientProfileDoc,
  CustomPortfolioDoc,
  CustomPricingDoc,
  PromoBannerSetting,
  PromoDealDoc,
  fetchCustomPortfolioItems,
  fetchCustomPricingItems,
  fetchOrCreateClientProfile,
  fetchPromoBannerSetting,
  fetchPromoDeals,
  syncClientProfileToCloud,
} from './services/studioStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PortfolioSection } from './components/PortfolioSection';
import { LightboxModal, LightboxViewMode } from './components/LightboxModal';
import { SavedStylesModal } from './components/SavedStylesModal';
import { StudioDashboardModal } from './components/StudioDashboardModal';
import { ClientAccountModal } from './components/ClientAccountModal';
import { ClientSettingsModal } from './components/ClientSettingsModal';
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
  const [clientSettings, setClientSettings] = useState<ClientAppSettings>(() =>
    loadClientSettings(),
  );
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
  const [promoBanner, setPromoBanner] = useState<PromoBannerSetting | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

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
    try {
      const [portDocs, priceDocs, dealDocs, bannerDoc] = await Promise.all([
        fetchCustomPortfolioItems(),
        fetchCustomPricingItems(),
        fetchPromoDeals(),
        fetchPromoBannerSetting(),
      ]);
      setCustomPortfolio(portDocs);
      setCustomPricing(priceDocs);
      setPromoDeals(dealDocs);
      setPromoBanner(bannerDoc);
    } catch {
      // Fall back silently to bundled static catalog when offline
    }
  }, []);

  useEffect(() => {
    void refreshPublicCatalog();
  }, [refreshPublicCatalog]);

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
      return customPricing.map((p) => ({
        service: p.service,
        price: p.price,
        isNumeric: p.isNumeric,
        description: p.description,
      }));
    }
    return SITE.prices;
  }, [customPricing]);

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

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col">
        <Navbar
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenBrief={() => setAssistantOpen(true)}
          onOpenClientAccount={() => setClientModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          clientDisplayName={clientDisplayName}
          clientPhotoUrl={clientPhotoUrl}
        />

        <main className="flex-1">
          <PromoBannerBar
            banner={promoBanner}
            dismissed={bannerDismissed}
            onDismiss={() => setBannerDismissed(true)}
          />
          <HeroSection
            onSelectSample={handleSelectSample}
            onOpenBrief={() => setAssistantOpen(true)}
            onOpenClientAccount={() => setClientModalOpen(true)}
            clientDisplayName={clientDisplayName}
          />
          <PerksBand />
          <PortfolioSection
            samples={allSamples}
            density={clientSettings.portfolioDensity}
            showCardOrderButtons={clientSettings.showCardOrderButtons}
            onSelectSample={(sample) => handleSelectSample(sample, 'preview')}
            onOrderSimilar={handleOrderSimilarSample}
            savedIds={savedIds}
            onToggleSave={toggleSaveStyle}
            onOpenSavedModal={() => setSavedModalOpen(true)}
          />
          <CaseStudiesSection
            onSelectSample={handleSelectSample}
            onStartBriefWithContext={handleStartBriefWithContext}
          />
          <BrandDnaSection
            onStartBriefWithContext={handleStartBriefWithContext}
          />
          <FormatGuideSection
            onStartBriefWithContext={handleStartBriefWithContext}
          />
          <FlyerPreviewerSection
            onStartBriefWithContext={handleStartBriefWithContext}
          />
          <AboutSection />
          <ServicesSection onStartBriefWithContext={handleStartBriefWithContext} />
          <PricingSection
            prices={activePrices}
            promoDeals={promoDeals}
            onStartBriefWithContext={handleStartBriefWithContext}
          />
          <PaymentSection />
          <ProcessSection />
          <OrderTrackerSection
            latestCode={latestTrackingCode}
            syncedCodes={clientProfile?.trackingCodes}
            syncedVipCode={clientProfile?.vipCode}
            clientDisplayName={clientDisplayName}
            onOpenClientAccount={() => setClientModalOpen(true)}
          />
          <ReviewsSection />
          <FaqSection />
          <ContactAndFooter
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenStudioManager={() => setStudioModalOpen(true)}
            onOpenClientAccount={() => setClientModalOpen(true)}
          />
        </main>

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

        <ClientSettingsModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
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

        <SavedStylesModal
          isOpen={savedModalOpen}
          savedSamples={savedSamples}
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

        <ClientAccountModal
          isOpen={clientModalOpen}
          onClose={() => setClientModalOpen(false)}
          user={user}
          authReady={authReady}
          clientProfile={clientProfile}
          profileLoading={profileLoading}
          savedCount={savedIds.length}
          onRefreshProfile={loadClientCloudProfile}
          onSelectTrackingCode={(code) => {
            setLatestTrackingCode(code);
            document.getElementById('track-order')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onOpenSavedStyles={() => setSavedModalOpen(true)}
          onStartBriefWithBrandDna={handleStartBriefWithContext}
        />

        <StudioDashboardModal
          isOpen={studioModalOpen}
          onClose={() => setStudioModalOpen(false)}
          user={user}
          authReady={authReady}
          customPortfolio={customPortfolio}
          customPricing={customPricing}
          promoDeals={promoDeals}
          promoBanner={promoBanner}
          onRefreshCatalog={refreshPublicCatalog}
        />

        <DesignAssistant
          isOpen={assistantOpen}
          onOpen={() => setAssistantOpen(true)}
          onClose={() => setAssistantOpen(false)}
          initialContext={briefContext}
          onOrderTracked={handleOrderTracked}
        />

        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
