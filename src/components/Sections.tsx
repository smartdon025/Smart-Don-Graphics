import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Download,
  Globe,
  MessageCircle,
  Moon,
  Printer,
  QrCode,
  ShieldCheck,
  Star,
  Sun,
  Zap,
} from 'lucide-react';
import { PriceItem, SITE, STUDIO_FAQS, buildWhatsAppUrl } from '../data/siteData';
import {
  ClientReviewDoc,
  PaystackSetting,
  PromoBannerSetting,
  PromoCodeDoc,
  PromoDealDoc,
  StudioInternationalSetting,
  StudioProfileSetting,
  sanitizePaystackUrl,
  sanitizeTrackingCode,
  submitClientPaymentClaim,
} from '../services/studioStore';
import { QuoteEstimator } from './QuoteEstimator';
import { PWAInstallButton } from './PWAInstallButton';
import {
  CheckoutPaymentPlan,
  EXPRESS_RUSH_FEE,
  calculateCheckoutTotals,
  normalizePromoCode,
} from '../utils/promoCodes';
import {
  CURRENCY_META,
  CurrencyRates,
  DisplayCurrency,
  formatConvertedEstimate,
  formatPrimaryPrice,
} from '../utils/currencyPreview';
import { AppLang, COPY } from '../utils/i18n';
import { InternationalWorkflowStrip, TimezoneDeliveryBar } from './InternationalWidgets';
import { downloadBrandedReceiptCard } from '../utils/receiptGenerator';

interface SectionsProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartBriefWithContext: (designType: string) => void;
  onOpenStudioManager: () => void;
  onOpenClientAccount: () => void;
}

export function PerksBand({ lang = 'en' }: { lang?: AppLang }) {
  const labels = COPY[lang];
  return (
    <section aria-label="Studio guarantees" className="pt-8 pb-4">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {labels.perks.map((perk) => (
            <div
              key={perk.title}
              className="sd-card-hover rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] border-t-4 border-t-[#ffb400] px-5 py-4"
            >
              <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white">
                {perk.title}
              </h3>
              <p className="mt-1 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd]">
                {perk.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection({
  studioProfile,
  lang = 'en',
}: {
  studioProfile?: StudioProfileSetting | null;
  lang?: AppLang;
}) {
  const labels = COPY[lang];
  const [imgFailed, setImgFailed] = useState(false);
  const photoSrc = studioProfile?.photoUrl?.trim() || '/assets/smartdon/portrait.jpg';

  useEffect(() => {
    setImgFailed(false);
  }, [photoSrc]);

  return (
    <section id="about" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-6 lg:gap-12 items-center">
          <div className="max-w-[190px] sm:max-w-[230px] lg:max-w-[290px] mx-auto lg:mx-0 w-full">
            {!imgFailed ? (
              <img
                src={photoSrc}
                alt="Smart Don, graphic designer in Tamale"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full aspect-[5/6] lg:aspect-[4/5] object-cover object-top rounded-2xl sm:rounded-3xl border-[3px] sm:border-[4px] border-[#ffb400] shadow-[6px_6px_0_#ff3d81] sm:shadow-[8px_8px_0_#ff3d81]"
              />
            ) : (
              <div className="w-full aspect-[5/6] lg:aspect-[4/5] rounded-2xl sm:rounded-3xl border-[3px] sm:border-[4px] border-[#ffb400] shadow-[6px_6px_0_#ff3d81] sm:shadow-[8px_8px_0_#ff3d81] bg-[#14123a] text-white flex flex-col items-center justify-center p-5 text-center">
                <span className="font-display text-xl font-extrabold">Smart Don</span>
                <span className="text-xs text-[#ffb400] mt-1">Tamale, Ghana</span>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              {labels.aboutEyebrow}
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {studioProfile?.headline?.trim() || labels.aboutDefaultHeadline}
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[60ch] leading-relaxed">
              {studioProfile?.bio?.trim() || labels.aboutDefaultBio}
            </p>
            <p className="mt-4 text-base text-[#1c1a3d] dark:text-[#e6e3ff] max-w-[60ch] leading-relaxed">
              {labels.aboutBody2}
            </p>
            <div className="mt-6">
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-base transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{labels.aboutCta}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection({
  onStartBriefWithContext,
  lang = 'en',
}: {
  onStartBriefWithContext: (designType: string) => void;
  lang?: AppLang;
}) {
  const labels = COPY[lang];
  const accentTopMap = {
    pink: 'border-t-[#ff3d81]',
    saffron: 'border-t-[#ffb400]',
    blue: 'border-t-[#3a36ff]',
  };

  return (
    <section id="services" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
          {labels.servicesEyebrow}
        </p>
        <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
          {labels.servicesTitle}
        </h2>
        <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch] mb-8">
          {labels.servicesSubtitle}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {SITE.services.map((svc) => (
            <div
              key={svc.title}
              className={`sd-card-hover rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] border-t-[6px] ${accentTopMap[svc.accent]} p-6 flex flex-col justify-between`}
            >
              <div>
                <h3 className="font-display text-xl font-extrabold text-[#14123a] dark:text-white">
                  {svc.title}
                </h3>
                <p className="mt-2 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                  {svc.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b] flex items-center justify-between gap-3">
                <a
                  href={buildWhatsAppUrl(
                    SITE.messages.service.replace('{service}', svc.serviceQuery),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#ff3d81] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  <span>{labels.servicesAskWhatsapp}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => onStartBriefWithContext(svc.title)}
                  className="text-xs font-semibold text-[#14123a] dark:text-[#ffb400] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  {labels.servicesStartBrief}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PricingSection({
  prices,
  promoDeals = [],
  promoBanner = null,
  customPromoCodes = [],
  paystackEnabled = false,
  displayCurrency = 'GHS',
  currencyRates,
  lang = 'en',
  onChangeDisplayCurrency,
  onStartBriefWithContext,
  onPayWithPaystack,
  onOpenCorporateQuote,
}: {
  prices: PriceItem[];
  promoDeals?: PromoDealDoc[];
  promoBanner?: PromoBannerSetting | null;
  customPromoCodes?: PromoCodeDoc[];
  paystackEnabled?: boolean;
  displayCurrency?: DisplayCurrency;
  currencyRates?: CurrencyRates;
  lang?: AppLang;
  onChangeDisplayCurrency?: (next: DisplayCurrency) => void;
  onStartBriefWithContext: (designType: string) => void;
  onPayWithPaystack?: (
    amount: string,
    label: string,
    promoCode?: string,
    expressRush?: boolean,
  ) => void;
  onOpenCorporateQuote?: (preset: {
    service: string;
    amountGhs: number;
    qty?: number;
  }) => void;
}) {
  const labels = COPY[lang];
  const activeBundles = promoDeals.filter((d) => d.active);
  const hasBannerOffer = Boolean(promoBanner?.enabled && promoBanner.headline.trim());

  return (
    <section id="pricing" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              {labels.pricingEyebrow}
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
              {labels.pricingTitle}
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[60ch]">
              {labels.pricingSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onChangeDisplayCurrency && (
              <div
                role="group"
                aria-label="Preview prices in currency"
                className="inline-flex items-center p-1 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850]"
              >
                {(['GHS', 'USD', 'EUR', 'GBP'] as DisplayCurrency[]).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => onChangeDisplayCurrency(curr)}
                    className={`min-h-[34px] px-3 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      displayCurrency === curr
                        ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                        : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                    }`}
                  >
                    {CURRENCY_META[curr].symbol} {curr}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-sm font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{labels.pricingPrintBtn}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {prices.map((item, idx) => {
            const numericPrice = item.isNumeric ? Number(item.price) : 0;
            const primaryPriceLabel = item.isNumeric
              ? formatPrimaryPrice(numericPrice, displayCurrency, currencyRates)
              : item.price;
            const orderPriceText =
              item.isNumeric && displayCurrency !== 'GHS'
                ? `${primaryPriceLabel} (GH₵${item.price})`
                : `GH₵${item.price}`;
            const url = buildWhatsAppUrl(
              (item.isNumeric ? SITE.messages.order : SITE.messages.quote)
                .replace('{service}', item.service)
                .replace('{price}', item.price)
                .replace(`(GH₵${item.price})`, `(${orderPriceText})`),
            );
            return (
              <div
                key={`${item.id ?? item.service}-${idx}`}
                className="sd-card-hover rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 flex flex-col justify-between hover:border-[#ff3d81]"
              >
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#14123a] dark:text-white">
                    {item.service}
                  </h3>
                  <div className="mt-2 font-display font-extrabold text-[#ff3d81] tabular-nums">
                    {item.isNumeric ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-4xl leading-none">{primaryPriceLabel}</span>
                        {displayCurrency !== 'GHS' && (
                          <span className="font-sans text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                            {lang === 'fr'
                              ? `Facturé GH₵${item.price} au paiement`
                              : `Billed as GH₵${item.price} at checkout`}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-2xl">{item.price}</span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b] flex flex-wrap items-center justify-between gap-2.5">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#ff3d81] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    <span>{lang === 'fr' ? 'Commander sur WhatsApp' : 'Order on WhatsApp'}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>

                  <div className="flex items-center gap-3">
                    {paystackEnabled && onPayWithPaystack && item.isNumeric && numericPrice > 0 && (
                      <button
                        type="button"
                        onClick={() => onPayWithPaystack(String(numericPrice), item.service)}
                        className="text-xs font-bold text-[#09A5DB] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'fr' ? `Payer ${primaryPriceLabel}` : `Pay ${primaryPriceLabel}`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onStartBriefWithContext(item.service)}
                      className="text-xs font-semibold text-[#14123a] dark:text-[#ffb400] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      {lang === 'fr' ? 'Brief' : 'Build brief'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {(activeBundles.length > 0 || hasBannerOffer) && (
          <div id="promo-bundles" className="mt-10 pt-8 border-t border-[#d8d3f5] dark:border-[#2d2a6b]">
            <div className="mb-5">
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-1">
                Special bundles
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14123a] dark:text-white tracking-tight">
                Combo packages & promo deals
              </h3>
            </div>

            {activeBundles.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {activeBundles.map((deal) => {
                  const bundleNum = Number(deal.bundlePrice);
                  const regNum = Number(deal.regularPrice);
                  const bundlePrimary =
                    Number.isFinite(bundleNum) && bundleNum > 0
                      ? formatPrimaryPrice(bundleNum, displayCurrency, currencyRates)
                      : `GH₵${deal.bundlePrice}`;
                  const regularPrimary =
                    deal.regularPrice && Number.isFinite(regNum) && regNum > 0
                      ? formatPrimaryPrice(regNum, displayCurrency, currencyRates)
                      : deal.regularPrice
                        ? `GH₵${deal.regularPrice}`
                        : '';
                  const dealWhatsApp = buildWhatsAppUrl(
                    displayCurrency !== 'GHS'
                      ? `Hello Smart Don, I want to book the "${deal.title}" promo bundle for ${bundlePrimary} (GH₵${deal.bundlePrice}).`
                      : `Hello Smart Don, I want to book the "${deal.title}" promo bundle for GH₵${deal.bundlePrice}.`,
                  );
                  return (
                    <div
                      key={deal.id}
                      className="rounded-2xl bg-[#14123a] text-white border border-[#2d2a6b] p-6 flex flex-col justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#ffb400] tracking-wide">
                          {[deal.savingsLabel, regularPrimary ? `Regular ${regularPrimary}` : '']
                            .filter(Boolean)
                            .join(' · ') || 'Studio combo offer'}
                        </p>
                        <h4 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
                          {deal.title}
                        </h4>
                        <div className="mt-2 tabular-nums">
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#ffb400]">
                              {bundlePrimary}
                            </span>
                            {regularPrimary && (
                              <span className="text-sm text-[#cfcbff] line-through">
                                {regularPrimary}
                              </span>
                            )}
                          </div>
                          {displayCurrency !== 'GHS' && (
                            <p className="text-xs text-[#cfcbff] mt-0.5">
                              {lang === 'fr'
                                ? `Facturé GH₵${deal.bundlePrice} au paiement`
                                : `Billed as GH₵${deal.bundlePrice} at checkout`}
                            </p>
                          )}
                        </div>
                        <p className="mt-2.5 text-sm text-[#e6e3ff] leading-relaxed">
                          {deal.description}
                        </p>
                      </div>

                      <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2.5">
                        <a
                          href={dealWhatsApp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[#ffb400] hover:underline underline-offset-4 whitespace-nowrap"
                        >
                          <span>{lang === 'fr' ? 'Commander' : 'Order bundle'}</span>
                          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                        <div className="flex items-center gap-3">
                          {paystackEnabled && onPayWithPaystack && bundleNum > 0 && (
                            <button
                              type="button"
                              onClick={() => onPayWithPaystack(String(bundleNum), deal.title)}
                              className="text-xs font-bold text-[#6fd9ff] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                            >
                              {lang === 'fr' ? `Payer ${bundlePrimary}` : `Pay ${bundlePrimary}`}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onStartBriefWithContext(`${deal.title} (Promo GH₵${deal.bundlePrice})`)
                            }
                            className="text-xs font-semibold text-white hover:text-[#ff3d81] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                          >
                            {lang === 'fr' ? 'Brief' : 'Build brief'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              promoBanner && (
                <div className="rounded-2xl bg-[#14123a] text-white border border-[#ffb400]/50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb400]">
                      Featured Studio Offer
                    </p>
                    <h4 className="font-display text-lg sm:text-xl font-extrabold text-white">
                      {promoBanner.headline}
                    </h4>
                    <p className="text-sm text-[#e6e3ff]">
                      Tap below to claim this promo on WhatsApp or start your design brief right away.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <a
                      href={buildWhatsAppUrl(
                        `Hello Smart Don, I want to claim your promo offer: "${promoBanner.headline}".`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                    >
                      <span>Claim on WhatsApp</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onStartBriefWithContext(`Promo Offer: ${promoBanner.headline}`)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-[#ffb400] hover:bg-[#e5a200] text-[#14123a] text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
                    >
                      Build brief
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        <QuoteEstimator
          prices={prices}
          customPromoCodes={customPromoCodes}
          paystackEnabled={paystackEnabled}
          displayCurrency={displayCurrency}
          currencyRates={currencyRates}
          lang={lang}
          onStartBriefWithEstimate={onStartBriefWithContext}
          onPayWithPaystack={onPayWithPaystack}
          onOpenCorporateQuote={onOpenCorporateQuote}
        />
      </div>
    </section>
  );
}

export function PaymentSection({
  prices = [],
  promoDeals = [],
  customPromoCodes = [],
  displayCurrency = 'GHS',
  currencyRates,
  internationalSetting,
  lang = 'en',
  paystackSetting,
  paystackApiEnabled = false,
  quickPayPreset = null,
  onOpenPolicy,
}: {
  prices?: PriceItem[];
  promoDeals?: PromoDealDoc[];
  customPromoCodes?: PromoCodeDoc[];
  displayCurrency?: DisplayCurrency;
  currencyRates?: CurrencyRates;
  internationalSetting?: StudioInternationalSetting | null;
  lang?: AppLang;
  paystackSetting?: PaystackSetting | null;
  paystackApiEnabled?: boolean;
  quickPayPreset?: {
    amount: string;
    label?: string;
    promoCode?: string;
    expressRush?: boolean;
    nonce: number;
  } | null;
  onOpenPolicy?: () => void;
}) {
  const labels = COPY[lang];
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyBackupText = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };
  const quickAmountOptions = [
    ...prices
      .filter((p) => p.isNumeric && Number(p.price) > 0)
      .map((p, i) => ({
        key: `price-${p.id || p.service}-${i}`,
        val: String(Number(p.price)),
        label: `${p.service} · GH₵${p.price}`,
      })),
    ...promoDeals
      .filter((d) => d.active && Number(d.bundlePrice) > 0)
      .map((d) => ({
        key: `deal-${d.id}`,
        val: String(Number(d.bundlePrice)),
        label: `${d.title} · GH₵${d.bundlePrice}`,
      })),
  ].slice(0, 8);

  const [payAmount, setPayAmount] = useState('');
  const [selectedPresetKey, setSelectedPresetKey] = useState('');
  const [selectedServiceLabel, setSelectedServiceLabel] = useState('');
  const [hasManualAmountEdit, setHasManualAmountEdit] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState<'full' | 'deposit'>('full');
  const [expressRush, setExpressRush] = useState(false);
  const [payOrderCode, setPayOrderCode] = useState('');
  const [payEmail, setPayEmail] = useState('');
  const [payPromoCode, setPayPromoCode] = useState('');
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [preparingCheckout, setPreparingCheckout] = useState(false);
  const [verifyingDirect, setVerifyingDirect] = useState(false);
  const [checkoutData, setCheckoutData] = useState<{
    url: string;
    reference: string;
    amount: number;
  } | null>(null);
  const [verifiedQuickReceipt, setVerifiedQuickReceipt] = useState<{
    reference: string;
    amount: number;
    orderTotal: number;
    paymentPlan: CheckoutPaymentPlan;
    expressRush: boolean;
    currency: string;
    label: string;
    trackingCode: string;
    channel: string;
    promoCode?: string;
  } | null>(null);
  const [payMsg, setPayMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const checkoutTotals = calculateCheckoutTotals({
    rawAmount: Number(payAmount),
    promoCode: payPromoCode,
    customPromoCodes,
    expressRush,
    paymentPlan,
    paystackSetting,
  });
  const promoSummary = checkoutTotals.promo;
  const subtotalPayAmount = checkoutTotals.planDueAmount;
  const feeSummary = checkoutTotals.fee;
  const finalPayAmount = checkoutTotals.paystackTotal;

  const rawDirectUrl = paystackSetting?.enabled ? paystackSetting.checkoutUrl : '';
  const hasPaystackLink = Boolean(sanitizePaystackUrl(rawDirectUrl));
  const showPaystackCard = hasPaystackLink || paystackApiEnabled;

  const verifyDirectReference = async (
    reference: string,
    orderCodeInput: string,
    silent = false,
  ) => {
    if (!silent) {
      setVerifyingDirect(true);
      setPayMsg(null);
    }
    try {
      const cleanTrack = sanitizeTrackingCode(orderCodeInput);
      const res = await fetch(
        `/api/paystack/verify?reference=${encodeURIComponent(reference)}`,
      );
      const data = (await res.json()) as {
        verified?: boolean;
        reference?: string;
        amount?: number;
        baseAmount?: number;
        processingFee?: number;
        orderTotal?: number;
        paymentPlan?: CheckoutPaymentPlan;
        expressRush?: boolean;
        currency?: string;
        channel?: string;
        error?: string;
      };
      if (!res.ok || !data.verified) {
        if (!silent) {
          setPayMsg({
            type: 'error',
            text: data.error || 'Payment not confirmed yet. Finish paying on the Paystack tab first, then tap Verify.',
          });
        }
        return;
      }
      const verifiedRef = data.reference || reference;
      const verifiedAmount = typeof data.amount === 'number' ? data.amount : finalPayAmount || 0;
      const verifiedReceiptAmount =
        typeof data.baseAmount === 'number' && data.baseAmount > 0
          ? data.baseAmount
          : verifiedAmount;
      const verifiedPlan: CheckoutPaymentPlan =
        data.paymentPlan === 'deposit' || data.paymentPlan === 'balance'
          ? data.paymentPlan
          : paymentPlan;
      const verifiedOrderTotal =
        typeof data.orderTotal === 'number' && data.orderTotal > 0
          ? data.orderTotal
          : checkoutTotals.orderTotal || verifiedReceiptAmount;
      const verifiedRush = data.expressRush ?? expressRush;
      const verifiedCurrency = data.currency || 'GHS';
      const verifiedChannel = data.channel || 'Paystack';
      const planTag = verifiedPlan === 'deposit' ? ' [50% Deposit]' : '';
      const rushTag = verifiedRush ? ' [Express]' : '';
      const refText = `PAYSTACK-VERIFIED: ${verifiedRef} (${verifiedCurrency} ${verifiedAmount})${planTag}${rushTag}`.slice(0, 120);
      if (cleanTrack.length >= 4) {
        await submitClientPaymentClaim({
          trackingCode: cleanTrack,
          paymentRef: refText,
        }).catch(() => {});
      }
      setCheckoutData(null);
      setVerifiedQuickReceipt({
        reference: verifiedRef,
        amount: verifiedReceiptAmount,
        orderTotal: verifiedOrderTotal,
        paymentPlan: verifiedPlan,
        expressRush: verifiedRush,
        currency: verifiedCurrency,
        label: selectedServiceLabel || 'Smart Don Design Package',
        trackingCode: cleanTrack.length >= 4 ? cleanTrack : verifiedRef.slice(-8).toUpperCase(),
        channel: verifiedChannel,
        promoCode: promoSummary.valid ? promoSummary.code : undefined,
      });
      setPayMsg({
        type: 'success',
        text: `${verifiedPlan === 'deposit' ? '50% deposit confirmed' : 'Payment confirmed & auto-approved'} (${verifiedCurrency} ${verifiedAmount})!${cleanTrack.length >= 4 ? ` · Linked to order ${cleanTrack}` : ''}`,
      });
    } catch {
      if (!silent) {
        setPayMsg({
          type: 'error',
          text: 'Could not verify payment right now. Try again shortly.',
        });
      }
    } finally {
      if (!silent) {
        setVerifyingDirect(false);
      }
    }
  };

  useEffect(() => {
    if (!hasManualAmountEdit && quickAmountOptions.length > 0) {
      setPayAmount(quickAmountOptions[0].val);
      setSelectedPresetKey(quickAmountOptions[0].key);
      setSelectedServiceLabel(quickAmountOptions[0].label.split(' · ')[0] || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prices, promoDeals]);

  useEffect(() => {
    if (!quickPayPreset) return;
    setPayAmount(quickPayPreset.amount);
    setSelectedServiceLabel(quickPayPreset.label || '');
    setHasManualAmountEdit(true);
    setExpressRush(Boolean(quickPayPreset.expressRush));
    setPaymentPlan('full');
    setCheckoutData(null);
    setVerifiedQuickReceipt(null);
    if (quickPayPreset.promoCode) {
      setPayPromoCode(normalizePromoCode(quickPayPreset.promoCode));
      setShowOptionalFields(true);
    }
    setPayMsg(
      quickPayPreset.label
        ? {
            type: 'success',
            text: `Selected ${quickPayPreset.label}${quickPayPreset.expressRush ? ' + Express Same-Day' : ''}${quickPayPreset.promoCode ? ` · code ${quickPayPreset.promoCode} applied` : ''}. Choose Full or 50% Deposit and tap Pay below.`,
          }
        : null,
    );
    const matchingOption = quickAmountOptions.find(
      (opt) => opt.val === quickPayPreset.amount && (!quickPayPreset.label || opt.label.startsWith(quickPayPreset.label)),
    );
    setSelectedPresetKey(matchingOption?.key || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quickPayPreset]);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = params.get('trxref') || params.get('reference');
      const trackParam = params.get('track');
      if (refParam && !trackParam) {
        void verifyDirectReference(refParam, '');
        params.delete('trxref');
        params.delete('reference');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!checkoutData) return;
    let cancelled = false;
    let attempts = 0;

    const pollOnce = () => {
      if (cancelled || attempts >= 45) return;
      attempts += 1;
      void verifyDirectReference(checkoutData.reference, payOrderCode, true);
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        pollOnce();
      }
    }, 4000);

    window.addEventListener('focus', pollOnce);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', pollOnce);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkoutData?.reference, payOrderCode]);

  const handlePrepareDirectCheckout = async (e: FormEvent) => {
    e.preventDefault();
    const numeric = checkoutTotals.planDueAmount;
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setPayMsg({ type: 'error', text: 'Select a Rate Card package or enter the agreed GH₵ amount.' });
      return;
    }
    setPreparingCheckout(true);
    setPayMsg(null);
    setCheckoutData(null);
    setVerifiedQuickReceipt(null);
    try {
      const cleanTrack = sanitizeTrackingCode(payOrderCode);
      const res = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingCode: cleanTrack.length >= 4 ? cleanTrack : 'DIRECT-PAY',
          email: payEmail.trim(),
          amount: checkoutTotals.paystackTotal,
          baseAmount: checkoutTotals.planDueAmount,
          processingFee: checkoutTotals.fee.feeAmount,
          orderTotal: checkoutTotals.orderTotal,
          paymentPlan,
          expressRush,
          currency: 'GHS',
          returnTarget: cleanTrack.length >= 4 ? 'track' : 'pay',
          ...(promoSummary.valid ? { promoCode: promoSummary.code } : {}),
        }),
      });
      const data = (await res.json()) as {
        authorizationUrl?: string;
        reference?: string;
        error?: string;
      };
      if (!res.ok || !data.authorizationUrl || !data.reference) {
        setPayMsg({
          type: 'error',
          text: data.error || 'Could not start Paystack checkout right now.',
        });
        return;
      }
      setCheckoutData({
        url: data.authorizationUrl,
        reference: data.reference,
        amount: checkoutTotals.paystackTotal,
      });
    } catch {
      setPayMsg({
        type: 'error',
        text: 'Network error connecting to Paystack. Please try again.',
      });
    } finally {
      setPreparingCheckout(false);
    }
  };

  return (
    <section id="pay" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              {labels.payEyebrow}
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {labels.payTitle}
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[62ch]">
              {labels.paySubtitle}
            </p>
          </div>

          <a
            href={buildWhatsAppUrl(
              'Hello Smart Don, I need assistance with payment or an international transfer (Remitly / WorldRemit).',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#1faa59] text-sm font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4 text-[#1faa59] shrink-0" aria-hidden="true" />
            <span>{labels.payHelpBtn}</span>
          </a>
        </div>

        <div className={`grid grid-cols-1 ${showPaystackCard ? 'lg:grid-cols-[1.2fr_0.8fr]' : ''} gap-5 items-stretch`}>
          {showPaystackCard && (
            <div className="rounded-2xl bg-[#14123a] text-white border border-[#3a36ff] p-6 sm:p-7 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#ffb400] shrink-0" aria-hidden="true" />
                    <h3 className="font-display text-lg font-extrabold text-white">
                      {labels.payCheckoutTitle}
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#09A5DB]/20 text-[#6fd9ff]">
                    MoMo · Card · Bank
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#cfcbff]">
                  Choose your package or amount, pick Full Payment or 50% Deposit, and pay seamlessly via MoMo, Card, Apple Pay, or Bank.
                </p>

                {paystackApiEnabled && (
                  <form onSubmit={handlePrepareDirectCheckout} className="mt-4 space-y-3">
                    {quickAmountOptions.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-[#cfcbff]">
                          Quick-select from live Rate Card (or enter agreed amount):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {quickAmountOptions.map((preset) => {
                            const active =
                              selectedPresetKey === preset.key && payAmount === preset.val;
                            return (
                              <button
                                key={preset.key}
                                type="button"
                                onClick={() => {
                                  setPayAmount(preset.val);
                                  setSelectedPresetKey(preset.key);
                                  setSelectedServiceLabel(preset.label.split(' · ')[0] || '');
                                  setHasManualAmountEdit(true);
                                  setCheckoutData(null);
                                  setVerifiedQuickReceipt(null);
                                  setPayMsg(null);
                                }}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors text-left ${
                                  active
                                    ? 'bg-[#ffb400] text-[#14123a]'
                                    : 'bg-white/10 text-white hover:bg-white/20'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#ffb400]">GH₵</span>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        step="0.01"
                        required
                        value={payAmount}
                        onChange={(e) => {
                          setPayAmount(e.target.value);
                          setSelectedPresetKey('');
                          setHasManualAmountEdit(true);
                          setCheckoutData(null);
                          setVerifiedQuickReceipt(null);
                        }}
                        aria-label="Amount to pay in Ghana cedis"
                        placeholder="Enter agreed amount (GH₵)"
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white/10 border border-white/20 text-sm font-bold text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-[#ffb400]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Payment plan">
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentPlan('full');
                          setCheckoutData(null);
                        }}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          paymentPlan === 'full'
                            ? 'bg-[#ffb400] text-[#14123a]'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        {labels.payFullPlan}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentPlan('deposit');
                          setCheckoutData(null);
                        }}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          paymentPlan === 'deposit'
                            ? 'bg-[#ffb400] text-[#14123a]'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        50% Deposit (Start Today)
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-pressed={expressRush}
                      onClick={() => {
                        setExpressRush((prev) => !prev);
                        setCheckoutData(null);
                      }}
                      className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        expressRush
                          ? 'bg-[#ff3d81]/25 border-[#ff3d81] text-white'
                          : 'bg-white/5 border-white/15 text-[#e6e3ff] hover:border-white/40'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-[#ffb400] shrink-0" aria-hidden="true" />
                        <span>Same-day Express Rush (3–4 hrs)</span>
                      </span>
                      <span className="font-bold tabular-nums text-[#ffb400]">
                        {expressRush ? `Added (+GH₵${EXPRESS_RUSH_FEE})` : `+GH₵${EXPRESS_RUSH_FEE}`}
                      </span>
                    </button>

                    {promoSummary.valid && promoSummary.discountAmount > 0 && (
                      <div className="rounded-xl bg-[#1faa59]/20 border border-[#7ef0a8]/40 px-3 py-2 text-xs text-[#e8fff0] flex items-center justify-between gap-2 tabular-nums">
                        <span>
                          Promo <strong className="font-mono">{promoSummary.code}</strong> applied ({promoSummary.discountSummary})
                        </span>
                        <span className="font-extrabold">
                          Save GH₵{promoSummary.discountAmount} · Design GH₵{checkoutTotals.baseAfterPromo}
                        </span>
                      </div>
                    )}

                    {checkoutTotals.orderTotal > 0 &&
                      (feeSummary.feeEnabled || expressRush || paymentPlan === 'deposit') && (
                        <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-[11px] text-[#e6e3ff] space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-2">
                            <span>Design fee</span>
                            <span className="font-semibold text-white">GH₵{checkoutTotals.baseAfterPromo}</span>
                          </div>
                          {checkoutTotals.rushFee > 0 && (
                            <div className="flex items-center justify-between gap-2">
                              <span>Same-day Express Rush</span>
                              <span className="font-semibold text-[#ffb400]">+GH₵{checkoutTotals.rushFee}</span>
                            </div>
                          )}
                          {paymentPlan === 'deposit' && (
                            <div className="flex items-center justify-between gap-2">
                              <span>50% deposit due now (of GH₵{checkoutTotals.orderTotal})</span>
                              <span className="font-semibold text-[#7ef0a8]">GH₵{subtotalPayAmount}</span>
                            </div>
                          )}
                          {feeSummary.feeEnabled && feeSummary.feeAmount > 0 && (
                            <div className="flex items-center justify-between gap-2">
                              <span>Paystack processing fee ({feeSummary.feeLabel})</span>
                              <span className="font-semibold text-[#ffb400]">+GH₵{feeSummary.feeAmount}</span>
                            </div>
                          )}
                          <div className="pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-xs font-extrabold text-white">
                            <span>Total via Paystack</span>
                            <span>
                              GH₵{finalPayAmount}
                              {formatConvertedEstimate(finalPayAmount, displayCurrency, currencyRates)
                                ? ` (${formatConvertedEstimate(finalPayAmount, displayCurrency, currencyRates)})`
                                : ''}
                            </span>
                          </div>
                          {paymentPlan === 'deposit' && (
                            <p className="text-[11px] text-[#7ef0a8] leading-snug">
                              Pay 50% now to start designing; pay the remaining 50% on your Order Tracker before final file unlock.
                            </p>
                          )}
                        </div>
                      )}

                    <button
                      type="button"
                      onClick={() => setShowOptionalFields((prev) => !prev)}
                      className="text-[11px] font-semibold text-[#cfcbff] hover:text-white underline underline-offset-2 cursor-pointer"
                    >
                      {showOptionalFields
                        ? 'Hide optional promo / order code / email'
                        : '+ Add promo code, order code, or receipt email'}
                    </button>

                    {showOptionalFields && (
                      <div className="space-y-2">
                        <div>
                          <input
                            type="text"
                            maxLength={24}
                            value={payPromoCode}
                            onChange={(e) => {
                              setPayPromoCode(normalizePromoCode(e.target.value));
                              setCheckoutData(null);
                            }}
                            placeholder="Promo or VIP code (e.g. SMARTDON10)"
                            aria-label="Promo or VIP code (optional)"
                            className="w-full min-h-[38px] px-3 rounded-xl bg-white/10 border border-white/20 font-mono text-xs uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-white/50"
                          />
                          {payPromoCode && !promoSummary.valid && (
                            <p className="text-[11px] text-[#ffb400] mt-1">
                              {promoSummary.expired
                                ? `Promo code ${promoSummary.code} has expired.`
                                : 'Try SMARTDON10, VIP10, LAUNCH10, an SDG-VIP code, or an active studio promo code.'}
                            </p>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            maxLength={32}
                            value={payOrderCode}
                            onChange={(e) => {
                              setPayOrderCode(e.target.value.toUpperCase());
                              setCheckoutData(null);
                            }}
                            placeholder="Order code (e.g. SD-7K4M2)"
                            aria-label="Order tracking code (optional)"
                            className="min-h-[38px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50"
                          />
                          <input
                            type="email"
                            maxLength={160}
                            value={payEmail}
                            onChange={(e) => {
                              setPayEmail(e.target.value);
                              setCheckoutData(null);
                            }}
                            placeholder="Receipt email (optional)"
                            aria-label="Email for Paystack receipt (optional)"
                            className="min-h-[38px] px-3 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50"
                          />
                        </div>
                      </div>
                    )}

                    {!checkoutData ? (
                      <button
                        type="submit"
                        disabled={preparingCheckout}
                        className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-sm font-bold cursor-pointer disabled:opacity-60 tabular-nums"
                      >
                        <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {preparingCheckout
                            ? 'Opening Paystack...'
                            : paymentPlan === 'deposit'
                              ? `Pay 50% Deposit (GH₵${finalPayAmount || '0'})`
                              : `Pay GH₵${finalPayAmount || payAmount || '0'} with Paystack`}
                        </span>
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <a
                          href={checkoutData.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-bold shadow-lg tabular-nums"
                        >
                          <span>Tap to Pay GH₵{checkoutData.amount} Now</span>
                          <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          disabled={verifyingDirect}
                          onClick={() =>
                            void verifyDirectReference(checkoutData.reference, payOrderCode)
                          }
                          className="w-full min-h-[36px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                        >
                          {verifyingDirect ? 'Checking Paystack...' : 'I completed payment — Verify'}
                        </button>
                      </div>
                    )}
                  </form>
                )}

                {verifiedQuickReceipt && (
                  <div className="mt-3 rounded-xl bg-[#1faa59]/20 border border-[#7ef0a8]/50 p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#7ef0a8]">
                          {verifiedQuickReceipt.paymentPlan === 'deposit'
                            ? '50% Deposit Verified & Receipt Ready'
                            : 'Payment Verified & Official Receipt Ready'}
                        </p>
                        <p className="text-xs text-white tabular-nums mt-0.5">
                          {verifiedQuickReceipt.currency} {verifiedQuickReceipt.amount} paid · {verifiedQuickReceipt.label}
                        </p>
                        <p className="font-mono text-[11px] text-[#cfcbff] mt-0.5">
                          Ref: {verifiedQuickReceipt.reference}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadBrandedReceiptCard({
                          trackingCode: verifiedQuickReceipt.trackingCode,
                          clientName: 'Paystack Client',
                          designType: verifiedQuickReceipt.label,
                          amount: `${verifiedQuickReceipt.currency} ${verifiedQuickReceipt.orderTotal || verifiedQuickReceipt.amount}`,
                          paymentStatus:
                            verifiedQuickReceipt.paymentPlan === 'deposit' ? 'deposit_paid' : 'paid',
                          paymentMethod: `Paystack (${verifiedQuickReceipt.channel})`,
                          paymentRef: verifiedQuickReceipt.reference,
                          discountNote: [
                            verifiedQuickReceipt.paymentPlan === 'deposit'
                              ? `50% Deposit (${verifiedQuickReceipt.currency} ${verifiedQuickReceipt.amount} paid)`
                              : '',
                            verifiedQuickReceipt.expressRush ? 'Express Same-Day' : '',
                            verifiedQuickReceipt.promoCode
                              ? `Promo ${verifiedQuickReceipt.promoCode} (-10%)`
                              : '',
                          ]
                            .filter(Boolean)
                            .join(' · ') || undefined,
                          eta: verifiedQuickReceipt.expressRush
                            ? 'Same-day Express (3–4 hrs)'
                            : 'Within 24 hours',
                        })
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-full bg-white text-[#14123a] hover:bg-[#ffb400] text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Download Official Receipt PNG</span>
                    </button>
                  </div>
                )}

                {payMsg && (
                  <p
                    className={`mt-2 text-xs font-semibold ${
                      payMsg.type === 'success' ? 'text-[#7ef0a8]' : 'text-[#ff7aa8]'
                    }`}
                  >
                    {payMsg.text}
                  </p>
                )}
              </div>

              {hasPaystackLink && paystackSetting && (
                <div className="pt-2 border-t border-white/10">
                  <a
                    href={sanitizePaystackUrl(paystackSetting.checkoutUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-full bg-[#ffb400] text-[#14123a] text-xs sm:text-sm font-bold hover:opacity-90"
                  >
                    <span>{paystackSetting.label || 'Open Paystack Payment Page'}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#1faa59] shrink-0" aria-hidden="true" />
                <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white">
                  Instant Payment Options
                </h3>
              </div>

              <div className="space-y-3 text-sm text-[#5b5880] dark:text-[#b3afdd]">
                <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] p-3.5">
                  <p className="font-display font-bold text-[#14123a] dark:text-white">
                    Mobile Money &amp; Ghana Banks
                  </p>
                  <p className="mt-0.5 text-xs sm:text-sm">
                    Pay with MTN MoMo, Telecel Cash, AirtelTigo Money, or Bank Transfer inside Paystack—your order confirms and unlocks files automatically.
                  </p>
                </div>

                <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] p-3.5 space-y-2.5">
                  <p className="font-display font-bold text-[#14123a] dark:text-white flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#3a36ff] dark:text-[#ffb400] shrink-0" aria-hidden="true" />
                    <span>{internationalSetting?.backupMethodsTitle?.trim() || labels.backupTitleDefault}</span>
                  </p>
                  <p className="text-xs sm:text-sm">
                    {internationalSetting?.backupMethodsNote?.trim() ||
                      'Visa, Mastercard & Apple Pay work globally through Paystack (cards auto-convert from GH₵). Prefer Wise, Remitly, WorldRemit, or Western Union? Message Smart Don on WhatsApp.'}
                  </p>
                  {(internationalSetting?.wiseEmail ||
                    internationalSetting?.remitlyName ||
                    internationalSetting?.bankDetails) && (
                    <div className="space-y-2 pt-2 border-t border-[#d8d3f5]/70 dark:border-[#2d2a6b] text-xs">
                      {internationalSetting.wiseEmail && (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#1a1850] px-2.5 py-1.5 border border-[#d8d3f5]/70 dark:border-[#2d2a6b]">
                          <div className="min-w-0">
                            <span className="font-bold text-[#14123a] dark:text-white">Wise: </span>
                            <span className="font-mono break-all">{internationalSetting.wiseEmail}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void copyBackupText('wise', internationalSetting.wiseEmail)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#3a36ff]/10 text-[#3a36ff] dark:text-[#ffb400] font-bold shrink-0 cursor-pointer"
                          >
                            {copiedKey === 'wise' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKey === 'wise' ? labels.copiedBtn : labels.copyBtn}</span>
                          </button>
                        </div>
                      )}
                      {internationalSetting.remitlyName && (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#1a1850] px-2.5 py-1.5 border border-[#d8d3f5]/70 dark:border-[#2d2a6b]">
                          <div className="min-w-0">
                            <span className="font-bold text-[#14123a] dark:text-white">Remitly / WorldRemit: </span>
                            <span className="break-words">{internationalSetting.remitlyName}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void copyBackupText('remitly', internationalSetting.remitlyName)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#3a36ff]/10 text-[#3a36ff] dark:text-[#ffb400] font-bold shrink-0 cursor-pointer"
                          >
                            {copiedKey === 'remitly' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKey === 'remitly' ? labels.copiedBtn : labels.copyBtn}</span>
                          </button>
                        </div>
                      )}
                      {internationalSetting.bankDetails && (
                        <div className="flex items-start justify-between gap-2 rounded-lg bg-white dark:bg-[#1a1850] px-2.5 py-1.5 border border-[#d8d3f5]/70 dark:border-[#2d2a6b]">
                          <div className="min-w-0 whitespace-pre-wrap">
                            <span className="font-bold text-[#14123a] dark:text-white">Bank / Wire: </span>
                            <span>{internationalSetting.bankDetails}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => void copyBackupText('bank', internationalSetting.bankDetails)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#3a36ff]/10 text-[#3a36ff] dark:text-[#ffb400] font-bold shrink-0 cursor-pointer"
                          >
                            {copiedKey === 'bank' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedKey === 'bank' ? labels.copiedBtn : labels.copyBtn}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b] flex flex-col gap-2.5">
              <a
                href={buildWhatsAppUrl(
                  'Hello Smart Don, I would like help completing payment or using Wise / Remitly / WorldRemit.',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{lang === 'fr' ? 'Aide Wise, Remitly ou paiement ?' : 'Need Wise, Remitly or Payment Help?'}</span>
              </a>

              {onOpenPolicy && (
                <button
                  type="button"
                  onClick={onOpenPolicy}
                  className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] hover:text-[#ff3d81] underline underline-offset-4 cursor-pointer self-center"
                >
                  {lang === 'fr'
                    ? 'Conditions, révisions & remboursements'
                    : 'Terms, revisions & refund policy'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProcessSection({ lang = 'en' }: { lang?: AppLang }) {
  const labels = COPY[lang];
  return (
    <section id="process" className="bg-[#14123a] text-white py-14 sm:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ffb400] mb-2">
          {labels.processEyebrow}
        </p>
        <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-white leading-[1.06]">
          {labels.processTitle}
        </h2>
        <p className="mt-3 text-base sm:text-lg text-[#cfcbff] max-w-[54ch] mb-10">
          {labels.processSubtitle}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SITE.processSteps.map((step) => (
            <div key={step.number} className="border-t-[3px] border-[#ffb400] pt-4">
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#ff3d81] tabular-nums block leading-none">
                {step.number}
              </span>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white mt-3">
                {step.title}
              </h3>
              <p className="mt-2 text-sm sm:text-base text-[#cfcbff] leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        <InternationalWorkflowStrip lang={lang} />
        <TimezoneDeliveryBar lang={lang} variant="card" />
      </div>
    </section>
  );
}

const CURATED_CLIENT_REVIEWS: Array<{
  id: string;
  clientName: string;
  designType: string;
  rating: number;
  comment: string;
  location?: string;
}> = [
  {
    id: 'curated-1',
    clientName: 'Alhassan M.',
    designType: 'Birthday Flyer Design',
    rating: 5,
    comment:
      'The birthday flyer was ready in less than 12 hours! Crisp high-resolution, vibrant colours, and my guests loved it.',
    location: 'Tamale, Ghana',
  },
  {
    id: 'curated-2',
    clientName: 'Pastor David E.',
    designType: 'Church Logo & Mega Banner',
    rating: 5,
    comment:
      'Smart Don designed our church annual convention crest and stage banner. Understood the vision instantly. Outstanding quality.',
    location: 'Accra / Tamale',
  },
  {
    id: 'curated-3',
    clientName: 'Kwame B.',
    designType: 'Afrobeats Single Cover Art',
    rating: 5,
    comment:
      'Ordered from the UK for Spotify and Apple Music distribution. Within 24 hours the artwork was approved and delivered with zero hassle.',
    location: 'London, UK',
  },
  {
    id: 'curated-4',
    clientName: 'Fatima Z.',
    designType: 'Brand Logo & Double-Sided Call Cards',
    rating: 5,
    comment:
      'Clean typography and modern layout. The print-ready PDF made local printing so smooth. Highly recommend Smart Don!',
    location: 'Kumasi, Ghana',
  },
];

export function ReviewsSection({
  approvedReviews = [],
  lang = 'en',
}: {
  approvedReviews?: ClientReviewDoc[];
  lang?: AppLang;
}) {
  const labels = COPY[lang];
  const [imgFailed, setImgFailed] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const allReviews = [
    ...approvedReviews.map((r) => ({
      id: r.id,
      clientName: r.clientName,
      designType: r.designType,
      rating: r.rating,
      comment: r.comment,
      location: labels.reviewsVerifiedOrder,
      isLive: true,
    })),
    ...CURATED_CLIENT_REVIEWS.map((r) => ({ ...r, isLive: false })),
  ];

  const filteredReviews =
    activeCategory === 'all'
      ? allReviews
      : allReviews.filter((r) => {
          const text = `${r.designType} ${r.comment}`.toLowerCase();
          if (activeCategory === 'flyers') return text.includes('flyer') || text.includes('banner');
          if (activeCategory === 'logos') return text.includes('logo') || text.includes('brand') || text.includes('card');
          if (activeCategory === 'events') return text.includes('birthday') || text.includes('event') || text.includes('music') || text.includes('church');
          return true;
        });

  return (
    <section id="reviews" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Header & WhatsApp Screenshot Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 lg:gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ffb400]/15 dark:bg-[#ffb400]/20 text-[#14123a] dark:text-[#ffb400] text-xs font-bold mb-3">
              <div className="flex items-center gap-0.5 text-[#ffb400]" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-3.5 h-3.5 fill-[#ffb400]" />
                ))}
              </div>
              <span>{labels.reviewsBadge}</span>
            </div>

            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {labels.reviewsTitle}
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[50ch]">
              {labels.reviewsSubtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-base transition-colors whitespace-nowrap shadow-sm"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{labels.reviewsCtaStart}</span>
              </a>
              <a
                href="#track-order"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-[#14123a] dark:text-white text-sm font-semibold transition-colors"
              >
                <span>{labels.reviewsCtaTrack}</span>
              </a>
            </div>
          </div>

          <div className="max-w-[420px] mx-auto lg:mx-0 w-full">
            {!imgFailed ? (
              <img
                src="/assets/smartdon/review-whatsapp.jpg"
                alt="WhatsApp messages from a client praising Smart Don’s branding work"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-auto rounded-3xl shadow-[0_18px_40px_rgba(20,18,58,0.28)] border border-[#d8d3f5] dark:border-[#2d2a6b]"
              />
            ) : (
              <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6">
                <p className="text-sm text-[#5b5880] dark:text-[#b3afdd]">
                  Client WhatsApp feedback on branding and flyer delivery.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Client Reviews Cards Grid */}
        <div className="mt-12 pt-8 border-t border-[#d8d3f5] dark:border-[#2d2a6b]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#14123a] dark:text-white">
                {labels.reviewsGridTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#5b5880] dark:text-[#b3afdd] mt-0.5">
                {labels.reviewsGridSub}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850]">
              {[
                { id: 'all', label: labels.reviewsFilterAll },
                { id: 'flyers', label: labels.reviewsFilterFlyers },
                { id: 'logos', label: labels.reviewsFilterLogos },
                { id: 'events', label: labels.reviewsFilterEvents },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setActiveCategory(pill.id)}
                  className={`min-h-[32px] px-3 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    activeCategory === pill.id
                      ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                      : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredReviews.map((rev) => (
              <article
                key={rev.id}
                className="sd-card-hover rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 flex flex-col justify-between gap-4 hover:border-[#ff3d81]/50 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= rev.rating
                              ? 'fill-[#ffb400] text-[#ffb400]'
                              : 'text-[#d8d3f5] dark:text-[#2d2a6b]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#17893f] dark:text-[#7ef0a8]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{rev.isLive ? labels.reviewsVerifiedOrder : labels.reviewsVerifiedClient}</span>
                    </span>
                  </div>
                  <p className="text-sm text-[#1c1a3d] dark:text-[#f1eeff] leading-relaxed">
                    “{rev.comment}”
                  </p>
                </div>

                <div className="pt-3 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b] flex flex-col gap-0.5 text-xs">
                  <span className="font-display font-bold text-[#14123a] dark:text-white truncate">
                    {rev.clientName}
                  </span>
                  <div className="flex items-center justify-between gap-1 text-[#5b5880] dark:text-[#b3afdd]">
                    <span className="truncate">{rev.designType}</span>
                    {rev.location && <span className="shrink-0 text-[11px]">· {rev.location}</span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ lang = 'en' }: { lang?: AppLang }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const labels = COPY[lang];
  const activeFaqs = lang === 'fr' && labels.faqsFr.length > 0 ? labels.faqsFr : STUDIO_FAQS;

  return (
    <section id="faq" className="py-10 sm:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 lg:gap-12 items-start">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              FAQ
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4vw,2.8rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.08] [text-wrap:balance]">
              {labels.faqTitle}
            </h2>
            <p className="mt-3 text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[44ch]">
              {labels.faqSubtitle}
            </p>
          </div>

          <div className="space-y-3">
            {activeFaqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full min-h-[54px] px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-display text-base sm:text-lg font-bold text-[#14123a] dark:text-white">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#ff3d81] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] leading-relaxed border-t border-[#d8d3f5]/50 dark:border-[#2d2a6b] pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactAndFooter({
  theme,
  lang = 'en',
  onToggleTheme,
  onOpenStudioManager,
  onOpenClientAccount,
  onOpenPolicy,
  onOpenShareQr,
}: Pick<SectionsProps, 'theme' | 'onToggleTheme' | 'onOpenStudioManager' | 'onOpenClientAccount'> & {
  lang?: AppLang;
  onOpenPolicy?: () => void;
  onOpenShareQr?: () => void;
}) {
  const labels = COPY[lang];
  const currentYear = new Date().getFullYear();

  return (
    <>
      <section className="py-6 sm:py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-gradient-to-br from-[#ff3d81] to-[#3a36ff] text-white px-6 py-12 sm:py-14 text-center">
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,3rem)] font-extrabold tracking-tight text-white [text-wrap:balance]">
              {labels.ctaBandTitle}
            </h2>
            <p className="mt-3 text-base sm:text-lg text-white/95 max-w-[48ch] mx-auto">
              {labels.ctaBandSub}
            </p>
            <div className="mt-6">
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 py-3 rounded-full bg-white hover:bg-[#ffb400] text-[#14123a] font-semibold text-base transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{labels.ctaBandBtn}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="py-12 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
            {labels.contactEyebrow}
          </p>
          <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
            {labels.contactTitle}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch] mb-8">
            {labels.contactSubtitle}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                WhatsApp
              </h3>
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block font-semibold text-[#1faa59] hover:underline underline-offset-4 tabular-nums"
              >
                {SITE.whatsappFormatted}
              </a>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                {lang === 'fr' ? 'Appeler' : 'Call'}
              </h3>
              <div className="mt-2 flex flex-col gap-1">
                {SITE.phones.map((phone) => (
                  <a
                    key={phone}
                    href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                    className="font-semibold text-[#1c1a3d] dark:text-[#f1eeff] hover:text-[#ff3d81] tabular-nums"
                  >
                    {phone}
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                {labels.contactHoursTitle}
              </h3>
              <p className="mt-2 text-sm text-[#5b5880] dark:text-[#b3afdd]">
                {labels.contactHoursBody}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                {labels.contactStudioTitle}
              </h3>
              <p className="mt-2 text-sm text-[#5b5880] dark:text-[#b3afdd]">
                {SITE.address} · {labels.contactStudioSuffix}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {Object.entries(SITE.links).map(([platform, url]) => (
              <a
                key={platform}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[42px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] text-sm font-semibold text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81] hover:text-[#ff3d81] capitalize transition-colors"
              >
                {platform}
              </a>
            ))}
            {onOpenShareQr && (
              <button
                type="button"
                onClick={onOpenShareQr}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] hover:bg-[#ff3d81] dark:hover:bg-[#ff3d81] dark:hover:text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{lang === 'fr' ? 'Code QR & partager' : 'QR code & share'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <footer className="bg-[#14123a] text-[#cfcbff] pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:pb-[max(2.5rem,env(safe-area-inset-bottom,0px))] text-sm">
        <div className="max-w-[1200px] mx-auto pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <span>
            © <span className="tabular-nums">{currentYear}</span> {SITE.fullName} · Tamale, Ghana · {labels.contactStudioSuffix}
          </span>

          <div className="flex flex-wrap items-center gap-4">
            <span>{SITE.tagline}</span>
            <span aria-hidden="true">·</span>
            <PWAInstallButton variant="footer" />
            <a href="#track-order" className="text-white hover:text-[#ffb400] font-semibold">
              {labels.navTrackOrder}
            </a>
            {onOpenPolicy && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenPolicy}
                  className="text-white hover:text-[#ffb400] font-semibold cursor-pointer"
                >
                  {lang === 'fr' ? 'Conditions' : 'Terms & refunds'}
                </button>
              </>
            )}
            {onOpenShareQr && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenShareQr}
                  className="inline-flex items-center gap-1.5 text-white hover:text-[#ffb400] font-semibold cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{lang === 'fr' ? 'Partager QR' : 'Share QR'}</span>
                </button>
              </>
            )}
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenClientAccount}
              className="text-white hover:text-[#ffb400] font-semibold cursor-pointer"
            >
              {labels.footerAccount}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenStudioManager}
              className="text-white hover:text-[#ffb400] font-semibold cursor-pointer"
            >
              {labels.footerOwner}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 text-white hover:text-[#ffb400] font-semibold cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>{labels.footerLightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>{labels.footerDarkMode}</span>
                </>
              )}
            </button>
            <span aria-hidden="true">·</span>
            <a href="#top" className="text-white hover:text-[#ffb400] font-semibold">
              {labels.footerBackToTop}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
