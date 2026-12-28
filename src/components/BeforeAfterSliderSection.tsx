import { useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  FileText,
  MapPin,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface MakeoverExample {
  id: string;
  tab: string;
  tabFr: string;
  title: string;
  titleFr: string;
  subtitle: string;
  subtitleFr: string;
  beforeHeadline: string;
  beforeLines: string[];
  afterEyebrow: string;
  afterHeadline: string;
  afterHighlight: string;
  afterMeta: string;
  afterLocation: string;
  afterCta: string;
  afterBg: string;
  afterAccent: string;
  afterBadgeBg: string;
  afterBadgeText: string;
  note: string;
  noteFr: string;
}

const MAKEOVERS: MakeoverExample[] = [
  {
    id: 'event',
    tab: 'Event Flyer',
    tabFr: 'Flyer événement',
    title: 'Clear hierarchy turns scrolls into ticket sales',
    titleFr: 'Une hiérarchie claire transforme les vues en billets vendus',
    subtitle: 'Same event details — transformed with bold contrast, focal points, and scannable info.',
    subtitleFr: 'Les mêmes informations, sublimées par un contraste net et une lecture immédiate.',
    beforeHeadline: 'TAMALE NIGHT OF WORSHIP',
    beforeLines: [
      'Come and join us this Friday night',
      'Time: 6pm prompt at Jubilee Park',
      'Guest artists will be performing live',
      'Free entry for everyone bring a friend',
      'Call 053 771 4873 for info',
    ],
    afterEyebrow: 'LIVE IN TAMALE · FREE ENTRY',
    afterHeadline: 'Night of',
    afterHighlight: 'Worship',
    afterMeta: 'FRI · 6:00 PM PROMPT',
    afterLocation: 'Jubilee Park Grounds',
    afterCta: 'RSVP · +233 53 771 4873',
    afterBg: 'from-[#14123a] via-[#2b1f75] to-[#ff3d81]',
    afterAccent: 'text-[#ffb400]',
    afterBadgeBg: 'bg-[#ffb400]',
    afterBadgeText: 'text-[#14123a]',
    note: 'Event flyer makeover',
    noteFr: 'Refonte flyer événement',
  },
  {
    id: 'promo',
    tab: 'Business Promo',
    tabFr: 'Promo entreprise',
    title: 'Premium polish makes your offer look trustworthy',
    titleFr: 'Un rendu premium renforce la confiance de vos clients',
    subtitle: 'Strong pricing callouts and clean branding help customers message you faster.',
    subtitleFr: 'Des prix lisibles et une image soignée incitent à commander plus vite.',
    beforeHeadline: 'WEEKEND SALE!!',
    beforeLines: [
      'We sell quality shea butter and soaps',
      '20% discount this weekend only',
      'Located at Tamale Central Market',
      'Delivery available anywhere',
      'DM or WhatsApp us now',
    ],
    afterEyebrow: 'SAVANNAH GLOW · 48H OFFER',
    afterHeadline: 'Pure Shea',
    afterHighlight: '20% OFF',
    afterMeta: 'THIS WEEKEND ONLY',
    afterLocation: 'Central Market · Worldwide Delivery',
    afterCta: 'ORDER ON WHATSAPP',
    afterBg: 'from-[#0d2e24] via-[#134e3e] to-[#0a231c]',
    afterAccent: 'text-[#f6d365]',
    afterBadgeBg: 'bg-[#f6d365]',
    afterBadgeText: 'text-[#0d2e24]',
    note: 'Business promo makeover',
    noteFr: 'Refonte visuel promo',
  },
  {
    id: 'birthday',
    tab: 'Birthday Poster',
    tabFr: 'Affiche anniversaire',
    title: 'Celebration graphics people love to repost',
    titleFr: 'Des visuels festifs que vos proches adorent partager',
    subtitle: 'Clean framing, warm highlights, and memorable typography ready for WhatsApp Status.',
    subtitleFr: 'Un cadrage soigné et une typographie mémorable prêts pour les statuts WhatsApp.',
    beforeHeadline: 'HAPPY BIRTHDAY AMINA',
    beforeLines: [
      'Wishing you long life and prosperity',
      'May all your dreams come true',
      'Turning 25 years old today',
      'Join the dinner party at 7pm',
      'From family and friends',
    ],
    afterEyebrow: 'SILVER JUBILEE · CHAPTER 25',
    afterHeadline: 'Happy Birthday',
    afterHighlight: 'Amina',
    afterMeta: 'CELEBRATION DINNER · 7:00 PM',
    afterLocation: 'Grace, Joy & Endless Glow',
    afterCta: 'SAVE THE DATE',
    afterBg: 'from-[#2e0c25] via-[#6e1a4a] to-[#ff3d81]',
    afterAccent: 'text-[#ffd873]',
    afterBadgeBg: 'bg-white',
    afterBadgeText: 'text-[#2e0c25]',
    note: 'Birthday poster makeover',
    noteFr: 'Refonte affiche anniversaire',
  },
];

interface BeforeAfterSliderSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function BeforeAfterSliderSection({
  lang = 'en',
  onStartBriefWithContext,
}: BeforeAfterSliderSectionProps) {
  const isFr = lang === 'fr';
  const [activeId, setActiveId] = useState<string>(MAKEOVERS[0].id);
  const [position, setPosition] = useState<number>(52);

  const item = MAKEOVERS.find((m) => m.id === activeId) ?? MAKEOVERS[0];
  const briefContext = `${item.note} — upgrade my current flyer/design with Smart Don professional layout and visual hierarchy`;
  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I tried your Before & After slider and would love a professional makeover for my ${item.tab}.`,
  );

  return (
    <section id="before-after" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              {isFr ? 'Comparatif avant / après' : 'Before & After Makeover'}
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Glissez pour voir la différence studio'
                : 'Drag to see the studio difference'}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch]">
              {isFr
                ? 'Comparez un texte simple avec une création Smart Don pensée pour attirer le regard sur téléphone et à l’impression.'
                : 'Compare a plain DIY draft with a finished Smart Don layout built to grab attention on phones and in print.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={isFr ? 'Types de refonte' : 'Makeover examples'}
            className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] self-start md:self-auto"
          >
            {MAKEOVERS.map((m) => {
              const selected = m.id === activeId;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveId(m.id);
                    setPosition(52);
                  }}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                      : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                  }`}
                >
                  {isFr ? m.tabFr : m.tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 lg:gap-8 items-center">
          {/* Draggable Comparison Frame */}
          <div className="relative rounded-3xl overflow-hidden border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-xl bg-[#e9e8e3] select-none aspect-[4/3] sm:aspect-[16/10]">
            {/* BEFORE Layer (Plain DIY Draft) */}
            <div className="absolute inset-0 bg-[#f2f1ed] text-[#222222] p-5 sm:p-10 flex flex-col justify-center font-sans">
              <div className="max-w-[82%] space-y-2.5 sm:space-y-3 border-2 border-dashed border-[#a6a69d] p-4 sm:p-6 bg-white/80">
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#6b6b64]">
                  {isFr ? 'Brouillon simple' : 'Plain DIY draft'}
                </p>
                <p className="text-lg sm:text-2xl font-bold tracking-tight text-[#2b2b2b] leading-snug">
                  {item.beforeHeadline}
                </p>
                <div className="space-y-1 text-xs sm:text-sm text-[#4a4a45] leading-relaxed">
                  {item.beforeLines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
            </div>

            {/* AFTER Layer (Finished Smart Don Makeover) */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${item.afterBg} text-white p-5 sm:p-10 flex flex-col justify-between overflow-hidden`}
              style={{ clipPath: `inset(0 0 0 ${position}%)` }}
            >
              {/* Subtle geometric studio rings */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 w-52 h-52 sm:w-72 sm:h-72 rounded-full border-[22px] border-white/10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-8 bottom-10 w-24 h-24 rounded-full bg-white/10 blur-xl"
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] uppercase text-white/90">
                  <Sparkles className="w-3.5 h-3.5 text-[#ffb400] shrink-0" aria-hidden="true" />
                  <span>{item.afterEyebrow}</span>
                </span>
              </div>

              <div className="relative z-10 my-auto py-2">
                <p className="font-display text-[clamp(1.65rem,4.5vw,3.3rem)] font-extrabold leading-[0.98] tracking-tight drop-shadow-sm">
                  <span className="block">{item.afterHeadline}</span>
                  <span className={`block ${item.afterAccent}`}>{item.afterHighlight}</span>
                </p>
                <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm font-semibold text-white/90">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.afterMeta}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.afterLocation}</span>
                  </span>
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wide ${item.afterBadgeBg} ${item.afterBadgeText}`}
                >
                  {item.afterCta}
                </span>
                <span className="text-[11px] font-bold tracking-wider uppercase text-white/75 hidden sm:inline">
                  Smart Don Graphics
                </span>
              </div>
            </div>

            {/* Corner Labels */}
            <span className="pointer-events-none absolute top-3 left-3 z-20 px-2.5 py-1 rounded-full bg-[#14123a]/85 text-white text-[11px] font-bold">
              {isFr ? 'Avant' : 'Before'}
            </span>
            <span className="pointer-events-none absolute top-3 right-3 z-20 px-2.5 py-1 rounded-full bg-[#ff3d81] text-white text-[11px] font-bold">
              {isFr ? 'Après' : 'After'}
            </span>

            {/* Vertical Divider & Handle */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 z-20 w-[3px] bg-white shadow-[0_0_12px_rgba(0,0,0,0.45)]"
              style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white text-[#14123a] shadow-xl border-2 border-[#ff3d81] flex items-center justify-center">
                <ArrowLeftRight className="w-5 h-5" />
              </div>
            </div>

            {/* Native Range Input Overlay for smooth iOS Safari touch, mouse drag & keyboard */}
            <input
              type="range"
              min={5}
              max={95}
              value={position}
              onChange={(e) => setPosition(Number(e.target.value))}
              aria-label={
                isFr
                  ? 'Glisser pour comparer avant et après'
                  : 'Slide to compare before and after design'
              }
              className="absolute inset-0 z-30 w-full h-full opacity-0 cursor-ew-resize m-0 touch-pan-y"
            />
          </div>

          {/* Caption & Actions */}
          <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-7 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#3a36ff] dark:text-[#ffb400]">
                {isFr ? item.tabFr : item.tab}
              </p>
              <h3 className="font-display text-2xl font-extrabold text-[#14123a] dark:text-white leading-tight">
                {isFr ? item.titleFr : item.title}
              </h3>
              <p className="text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                {isFr ? item.subtitleFr : item.subtitle}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                <span>{isFr ? 'Position du curseur' : 'Reveal position'}</span>
                <span className="tabular-nums font-bold text-[#14123a] dark:text-white">
                  {position}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[15, 50, 85].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPosition(preset)}
                    className={`flex-1 min-h-[36px] rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      Math.abs(position - preset) < 8
                        ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b]'
                    }`}
                  >
                    {preset === 15
                      ? isFr
                        ? 'Voir Après'
                        : 'Show After'
                      : preset === 50
                        ? '50 / 50'
                        : isFr
                          ? 'Voir Avant'
                          : 'Show Before'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Améliorer mon flyer' : 'Upgrade my flyer'}</span>
              </a>
              <button
                type="button"
                onClick={() => onStartBriefWithContext(briefContext)}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:opacity-90 text-white dark:text-[#14123a] text-sm font-bold transition-opacity cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Envoyer un brief' : 'Start makeover brief'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
