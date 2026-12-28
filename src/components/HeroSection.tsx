import { useState } from 'react';
import { MessageCircle, ArrowRight, FileText, UserCircle2 } from 'lucide-react';
import { HERO_STACK_SAMPLES, PortfolioSample, SITE, buildWhatsAppUrl } from '../data/siteData';
import { AVAILABILITY_PRESETS, StudioAvailabilitySetting } from '../services/studioStore';
import { PWAInstallButton } from './PWAInstallButton';
import { AppLang, COPY } from '../utils/i18n';
import { TimezoneDeliveryBar } from './InternationalWidgets';

interface HeroSectionProps {
  onSelectSample: (sample: PortfolioSample) => void;
  onOpenBrief: () => void;
  onOpenClientAccount: () => void;
  clientDisplayName?: string | null;
  availability?: StudioAvailabilitySetting | null;
  lang?: AppLang;
}

export function HeroSection({
  onSelectSample,
  onOpenBrief,
  onOpenClientAccount,
  clientDisplayName,
  availability,
  lang = 'en',
}: HeroSectionProps) {
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const labels = COPY[lang];
  const whatsappUrl = buildWhatsAppUrl(SITE.messages.general);
  const activeAvail = availability ?? {
    mode: 'open_rush' as const,
    message: AVAILABILITY_PRESETS.open_rush.defaultMessage,
  };
  const availDotColor = AVAILABILITY_PRESETS[activeAvail.mode]?.dotColor ?? '#1faa59';

  const stackStyles = [
    'left-[4%] sm:left-0 top-[10%] -rotate-6 z-10',
    'left-[22%] top-0 rotate-3 z-20',
    'right-[4%] sm:right-0 top-[16%] rotate-6 z-10',
  ];

  return (
    <section id="top" className="bg-[#14123a] text-white overflow-hidden pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-10 lg:gap-12 items-center">
          {/* Left Column: Typography & Primary Actions */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-3">
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ffb400]">
                {labels.heroEyebrow}
              </p>
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#e6e3ff]">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0 animate-pulse"
                  style={{ backgroundColor: availDotColor }}
                />
                <span>{activeAvail.message}</span>
              </span>
            </div>
            <h1 className="font-display text-[clamp(2.35rem,6.5vw,4.75rem)] font-extrabold leading-[1.02] tracking-[-0.03em] [text-wrap:balance] text-white">
              {labels.heroTitleStart}
              <em className="not-italic text-[#ffb400]">{labels.heroTitleAccent}</em>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#cfcbff] max-w-[54ch] leading-relaxed">
              {labels.heroSubtitle} {SITE.tagline}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-base transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{labels.heroCtaWhatsapp}</span>
              </a>

              <a
                href="#work"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full border-2 border-white/40 hover:bg-white/10 text-white font-semibold text-base transition-colors duration-150 whitespace-nowrap shrink-0"
              >
                <span>{labels.heroCtaWork}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={onOpenBrief}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#ffb400] hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{labels.heroCtaBrief}</span>
              </button>

              <button
                type="button"
                onClick={onOpenClientAccount}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#e6e3ff] hover:text-[#ffb400] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{clientDisplayName ? `Account · ${clientDisplayName}` : 'Client account'}</span>
              </button>

              <PWAInstallButton variant="hero" />
            </div>
          </div>

          {/* Right Column: Interactive 3-Card Showcase Stack */}
          <div className="relative h-[300px] sm:h-[390px] lg:h-[460px] w-full max-w-[460px] mx-auto lg:max-w-none">
            {HERO_STACK_SAMPLES.map((sample, idx) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample)}
                aria-label={`Preview ${sample.title}`}
                className={`group absolute w-[54%] sm:w-[55%] aspect-[4/5] rounded-2xl overflow-hidden shadow-[0_22px_50px_rgba(0,0,0,0.55)] border-4 border-white bg-[#1a1850] transition-transform duration-200 hover:scale-[1.03] hover:z-30 focus-visible:z-30 cursor-pointer ${stackStyles[idx]}`}
              >
                {!failedImages[sample.id] ? (
                  <img
                    src={sample.image}
                    alt={`${sample.title} by Smart Don Graphics`}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    className="w-full h-full object-cover block"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [sample.id]: true }))
                    }
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#3a36ff]/40 to-[#ff3d81]/40 text-center">
                    <span className="font-display font-bold text-sm text-white">
                      {sample.title}
                    </span>
                    <span className="text-xs text-[#ffb400] mt-1">{sample.cat}</span>
                  </div>
                )}
                <span className="sr-only">Preview {sample.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Full-Width Key Metrics Row Below Hero Split */}
        <div className="mt-10 sm:mt-12 pt-6 border-t border-white/15 grid grid-cols-3 gap-4 sm:gap-8">
          {SITE.stats.map((stat) => (
            <div key={stat.label} className="min-w-0">
              <strong className="block font-display text-2xl sm:text-3xl font-extrabold text-[#ffb400] tabular-nums leading-tight">
                {stat.value}
              </strong>
              <span className="block text-xs sm:text-sm text-[#cfcbff] mt-1">
                {stat.label}
              </span>
            </div>
          ))}
        </div>

        <TimezoneDeliveryBar lang={lang} variant="dark" />
      </div>
    </section>
  );
}
