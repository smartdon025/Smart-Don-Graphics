import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  CustomPortfolioDoc,
  CustomPricingDoc,
  PromoBannerSetting,
  PromoDealDoc,
  fetchCustomPortfolioItems,
  fetchCustomPricingItems,
  fetchPromoBannerSetting,
  fetchPromoDeals,
} from './services/studioStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PortfolioSection } from './components/PortfolioSection';
import { LightboxModal } from './components/LightboxModal';
import { SavedStylesModal } from './components/SavedStylesModal';
import { StudioDashboardModal } from './components/StudioDashboardModal';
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
import { FlyerPreviewerSection } from './components/FlyerPreviewerSection';
import { OrderTrackerSection } from './components/OrderTrackerSection';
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

function getInitialLightboxIndex(): number | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const designParam = params.get('design');
    if (designParam) {
      const idx = Number(designParam) - 1;
      if (Number.isInteger(idx) && idx >= 0 && idx < PORTFOLIO_SAMPLES.length) {
        return idx;
      }
    }
  } catch {
    // Ignore
  }
  return null;
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getInitialTheme());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(() =>
    getInitialLightboxIndex(),
  );
  const [savedIds, setSavedIds] = useState<number[]>(() => getInitialSavedIds());
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [studioModalOpen, setStudioModalOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [briefContext, setBriefContext] = useState<{ label: string; nonce: number } | null>(null);
  const [latestTrackingCode, setLatestTrackingCode] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [customPortfolio, setCustomPortfolio] = useState<CustomPortfolioDoc[]>([]);
  const [customPricing, setCustomPricing] = useState<CustomPricingDoc[]>([]);
  const [promoDeals, setPromoDeals] = useState<PromoDealDoc[]>([]);
  const [promoBanner, setPromoBanner] = useState<PromoBannerSetting | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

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
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const savedSamples = useMemo(
    () =>
      savedIds
        .map((id) => allSamples.find((s) => s.id === id))
        .filter((s): s is PortfolioSample => Boolean(s)),
    [savedIds, allSamples],
  );

  const handleSelectSample = (sample: PortfolioSample) => {
    const idx = allSamples.findIndex((s) => s.id === sample.id);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const handleStartBriefWithContext = (label: string) => {
    setBriefContext({ label, nonce: Date.now() });
    setAssistantOpen(true);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col">
        <Navbar
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenBrief={() => setAssistantOpen(true)}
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
          />
          <PerksBand />
          <PortfolioSection
            samples={allSamples}
            onSelectSample={handleSelectSample}
            savedIds={savedIds}
            onToggleSave={toggleSaveStyle}
            onOpenSavedModal={() => setSavedModalOpen(true)}
          />
          <CaseStudiesSection
            onSelectSample={handleSelectSample}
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
          <OrderTrackerSection latestCode={latestTrackingCode} />
          <ReviewsSection />
          <FaqSection />
          <ContactAndFooter
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenStudioManager={() => setStudioModalOpen(true)}
          />
        </main>

        <LightboxModal
          samples={allSamples}
          activeIndex={lightboxIndex}
          savedIds={savedIds}
          onToggleSave={toggleSaveStyle}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
          onStartBriefFromSample={(sample) =>
            handleStartBriefWithContext(`${sample.title} (${sample.cat})`)
          }
        />

        <SavedStylesModal
          isOpen={savedModalOpen}
          savedSamples={savedSamples}
          onClose={() => setSavedModalOpen(false)}
          onRemoveSample={(id) =>
            setSavedIds((prev) => prev.filter((item) => item !== id))
          }
          onClearAll={() => setSavedIds([])}
          onPreviewSample={handleSelectSample}
          onStartBriefWithSaved={handleStartBriefWithContext}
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
          onOrderTracked={(code) => setLatestTrackingCode(code)}
        />

        <OfflineIndicator />
      </div>
    </ErrorBoundary>
  );
}
