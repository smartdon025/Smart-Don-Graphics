import { useState } from 'react';
import { Check, Copy, FileText, MessageCircle, Palette } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface BrandPreset {
  id: string;
  name: string;
  vibe: string;
  bestFor: string;
  bgClass: string;
  cardClass: string;
  accentBgClass: string;
  accentTextClass: string;
  titleTextClass: string;
  mutedTextClass: string;
  swatchClasses: [string, string, string];
  hexCodes: [string, string, string];
}

const BRAND_PRESETS: BrandPreset[] = [
  {
    id: 'royal-gold',
    name: 'Royal Tamale Gold',
    vibe: 'Luxury Celebration & VIP Prestige',
    bestFor: 'Milestone birthdays, awards, VIP events & luxury brands',
    bgClass: 'bg-gradient-to-br from-[#0e0c2b] via-[#14123a] to-[#28215c]',
    cardClass: 'border-[#ffb400]/40 bg-[#1a1747]',
    accentBgClass: 'bg-[#ffb400] text-[#14123a]',
    accentTextClass: 'text-[#ffb400]',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-[#dcd9ff]',
    swatchClasses: ['bg-[#14123a]', 'bg-[#ffb400]', 'bg-white'],
    hexCodes: ['#14123A', '#FFB400', '#FFFFFF'],
  },
  {
    id: 'afro-pop',
    name: 'Afro-Pop Energy',
    vibe: 'High-Impact Street & Youth Culture',
    bestFor: 'Concerts, food & drinks, gadget promos & sales',
    bgClass: 'bg-gradient-to-br from-[#2b0922] via-[#5e1142] to-[#ff3d81]',
    cardClass: 'border-white/25 bg-[#360b29]/85',
    accentBgClass: 'bg-[#ffb400] text-[#14123a]',
    accentTextClass: 'text-[#ffb400]',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-[#ffe1ee]',
    swatchClasses: ['bg-[#5e1142]', 'bg-[#ff3d81]', 'bg-[#ffb400]'],
    hexCodes: ['#5E1142', '#FF3D81', '#FFB400'],
  },
  {
    id: 'executive-cobalt',
    name: 'Executive Cobalt',
    vibe: 'Crisp Corporate & Modern Trust',
    bestFor: 'Business cards, tech logos, company profiles & clinics',
    bgClass: 'bg-gradient-to-br from-[#0b132b] via-[#1b2b5e] to-[#3a36ff]',
    cardClass: 'border-[#7c8cff]/35 bg-[#121c3d]',
    accentBgClass: 'bg-white text-[#0b132b]',
    accentTextClass: 'text-[#9cb4ff]',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-[#dce5ff]',
    swatchClasses: ['bg-[#0b132b]', 'bg-[#3a36ff]', 'bg-[#f8fafc]'],
    hexCodes: ['#0B132B', '#3A36FF', '#F8FAFC'],
  },
  {
    id: 'emerald-craft',
    name: 'Emerald Organic',
    vibe: 'Fresh Market & Natural Craft',
    bestFor: 'Restaurants, shea & beauty packaging, agro brands',
    bgClass: 'bg-gradient-to-br from-[#062418] via-[#0c452e] to-[#1faa59]',
    cardClass: 'border-[#f5b82e]/35 bg-[#0a3624]',
    accentBgClass: 'bg-[#f5b82e] text-[#062418]',
    accentTextClass: 'text-[#f5b82e]',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-[#d6f5e3]',
    swatchClasses: ['bg-[#062418]', 'bg-[#1faa59]', 'bg-[#f5b82e]'],
    hexCodes: ['#062418', '#1FAA59', '#F5B82E'],
  },
];

interface TypeStyleOption {
  id: string;
  label: string;
  previewClass: string;
  sampleLine: string;
  spec: string;
}

const TYPE_STYLES: TypeStyleOption[] = [
  {
    id: 'bold-display',
    label: 'Bold Display',
    previewClass: 'font-display font-extrabold tracking-tight uppercase',
    sampleLine: 'BOLD & UNMISSABLE',
    spec: 'Thick geometric headlines built to pop on mobile feeds',
  },
  {
    id: 'editorial-luxury',
    label: 'Editorial Luxury',
    previewClass: 'font-serif font-bold tracking-wide',
    sampleLine: 'Timeless & Refined',
    spec: 'High-contrast serif elegance for VIP celebrations & brands',
  },
  {
    id: 'clean-modern',
    label: 'Clean Modern',
    previewClass: 'font-sans font-bold tracking-normal',
    sampleLine: 'Crisp Studio Clarity',
    spec: 'Balanced spacing ideal for menus, cards & corporate flyers',
  },
];

const PROJECT_GOALS = [
  'Flyer / Event Promo',
  'Birthday Celebration',
  'Logo & Brand Identity',
  'Business Card & Packaging',
];

interface BrandDnaSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (label: string) => void;
}

export function BrandDnaSection({ lang = 'en', onStartBriefWithContext }: BrandDnaSectionProps) {
  const isFr = lang === 'fr';
  const [presetId, setPresetId] = useState<string>(BRAND_PRESETS[0].id);
  const [typeId, setTypeId] = useState<string>(TYPE_STYLES[0].id);
  const [goal, setGoal] = useState<string>(PROJECT_GOALS[0]);
  const [copiedPalette, setCopiedPalette] = useState(false);

  const preset = BRAND_PRESETS.find((p) => p.id === presetId) ?? BRAND_PRESETS[0];
  const typeStyle = TYPE_STYLES.find((t) => t.id === typeId) ?? TYPE_STYLES[0];

  const dnaSummary = `Brand DNA: ${preset.name} (${preset.hexCodes.join(', ')}) · Typography: ${typeStyle.label} · For: ${goal}`;

  const whatsappUrl = buildWhatsAppUrl(
    `Hello Smart Don, I built my Brand DNA on your website and I’d like a design in this style:\n${dnaSummary}`,
  );

  const handleCopyPalette = async () => {
    try {
      await navigator.clipboard.writeText(dnaSummary);
      setCopiedPalette(true);
      setTimeout(() => setCopiedPalette(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section id="brand-dna" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
                {isFr ? 'Outil de consultation signature' : 'Signature consultation tool'}
              </p>
              <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
                {isFr ? 'Choisissez votre ADN de marque' : 'Pick your Brand DNA before you order'}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch]">
                {isFr
                  ? 'Sélectionnez une palette de couleurs et un style typographique pour prévisualiser votre direction artistique et l’envoyer à Smart Don.'
                  : 'Choose a signature colour system and lettering style below to preview your brand moodboard and send it straight to Smart Don.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyPalette}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-xs sm:text-sm font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
            >
              {copiedPalette ? (
                <>
                  <Check className="w-4 h-4 text-[#1faa59]" aria-hidden="true" />
                  <span>{isFr ? 'ADN copié' : 'Brand DNA copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>{isFr ? 'Copier l’ADN' : 'Copy Brand DNA'}</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-8 items-stretch">
            {/* Left Column: Controls */}
            <div className="flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold tracking-wide uppercase text-[#5b5880] dark:text-[#b3afdd] mb-3">
                  {isFr ? '01. Système de couleurs' : '01. Select colour system'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BRAND_PRESETS.map((item) => {
                    const selected = item.id === preset.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPresetId(item.id)}
                        className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                          selected
                            ? 'border-[#ff3d81] bg-[#f4f1ff] dark:bg-[#0e0d28] ring-2 ring-[#ff3d81]/30'
                            : 'border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#14123a]/60 hover:border-[#3a36ff]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-display text-sm sm:text-base font-extrabold text-[#14123a] dark:text-white">
                            {item.name}
                          </span>
                          <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                            {item.swatchClasses.map((swatch, idx) => (
                              <span
                                key={idx}
                                className={`w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/20 ${swatch}`}
                              />
                            ))}
                          </span>
                        </div>
                        <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] leading-snug">
                          {item.vibe}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wide uppercase text-[#5b5880] dark:text-[#b3afdd] mb-3">
                  {isFr ? '02. Style typographique' : '02. Choose typography mood'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {TYPE_STYLES.map((style) => {
                    const selected = style.id === typeStyle.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setTypeId(style.id)}
                        className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                            : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                        }`}
                      >
                        <span className="block text-sm font-bold whitespace-nowrap">
                          {style.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wide uppercase text-[#5b5880] dark:text-[#b3afdd] mb-3">
                  {isFr ? '03. Objectif du projet' : '03. Project focus'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {PROJECT_GOALS.map((item) => {
                    const selected = item === goal;
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setGoal(item)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'bg-[#3a36ff] text-white border-[#3a36ff]'
                            : 'bg-white dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#3a36ff]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Live Brand DNA Board */}
            <div
              className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 ${preset.bgClass} shadow-xl transition-all duration-200`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-white/80">
                  <Palette className="w-4 h-4 text-[#ffb400]" aria-hidden="true" />
                  <span>Smart Don Brand DNA</span>
                </div>
                <span className="text-xs text-white/75 tabular-nums">
                  {preset.hexCodes.join(' · ')}
                </span>
              </div>

              <div className={`rounded-2xl border p-5 sm:p-6 ${preset.cardClass}`}>
                <p className={`text-xs font-semibold uppercase tracking-[0.14em] ${preset.accentTextClass}`}>
                  {goal}
                </p>
                <h3
                  className={`mt-2 text-2xl sm:text-3xl leading-[1.08] ${typeStyle.previewClass} ${preset.titleTextClass}`}
                >
                  {typeStyle.sampleLine}
                </h3>
                <p className={`mt-2.5 text-sm leading-relaxed ${preset.mutedTextClass}`}>
                  {typeStyle.spec}. Built for {preset.bestFor.toLowerCase()}.
                </p>

                {/* Palette Swatch Strip */}
                <div className="mt-5 pt-4 border-t border-white/15 grid grid-cols-3 gap-2.5">
                  {preset.hexCodes.map((hex, index) => (
                    <div key={hex} className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg border border-white/25 shrink-0 ${preset.swatchClasses[index]}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs text-white/90 tabular-nums truncate">
                        {hex}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onStartBriefWithContext(dnaSummary)}
                  className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full font-semibold text-sm transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer flex-1 ${preset.accentBgClass}`}
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Utiliser dans le brief' : 'Use Brand DNA in brief'}</span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-sm transition-colors whitespace-nowrap flex-1"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Envoyer sur WhatsApp' : 'Send DNA on WhatsApp'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
