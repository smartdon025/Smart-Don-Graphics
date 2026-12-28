import { useState } from 'react';
import { Eye, EyeOff, FileText, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

const SIZE_THEMES = [
  { id: 'indigo', label: 'Midnight', bg: 'from-[#14123a] via-[#2b2780] to-[#3a36ff]', accent: '#ffb400' },
  { id: 'pink', label: 'Vibrant', bg: 'from-[#540b35] via-[#a31656] to-[#ff3d81]', accent: '#ffd166' },
  { id: 'emerald', label: 'Fresh', bg: 'from-[#0a3023] via-[#135c44] to-[#1faa59]', accent: '#f6d365' },
];

interface MultiSizePreviewerSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function MultiSizePreviewerSection({
  lang = 'en',
  onStartBriefWithContext,
}: MultiSizePreviewerSectionProps) {
  const isFr = lang === 'fr';
  const [headline, setHeadline] = useState('GRAND LAUNCH SALE');
  const [subline, setSubline] = useState('Up to 30% Off · This Saturday · Tamale');
  const [cta, setCta] = useState('ORDER NOW');
  const [themeId, setThemeId] = useState(SIZE_THEMES[0].id);
  const [showSafeZones, setShowSafeZones] = useState(true);

  const theme = SIZE_THEMES.find((t) => t.id === themeId) ?? SIZE_THEMES[0];
  const titleText = headline.trim() || 'YOUR HEADLINE';
  const subText = subline.trim() || 'Date · Offer · Contact';
  const ctaText = cta.trim() || 'LEARN MORE';

  const bundleSummary = `Multi-Size Social Bundle (WhatsApp Status 9:16 + IG Post 4:5 + Facebook Cover + YouTube Thumbnail) — "${titleText}" · ${subText}`;
  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I tested the Multi-Platform Size Previewer and want to order a multi-size social pack for:\n- Headline: ${titleText}\n- Details: ${subText}\n- Button: ${ctaText}`,
  );

  return (
    <section id="size-previewer" className="py-12 sm:py-16 bg-white/60 dark:bg-[#121034]/60 border-y border-[#d8d3f5]/60 dark:border-[#2d2a6b]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              {isFr ? 'Formats réseaux sociaux' : 'Multi-Platform Safe-Zone Previewer'}
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Un seul message, adapté à chaque réseau'
                : 'See your promo across 4 social sizes at once'}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[60ch]">
              {isFr
                ? 'Vérifiez les zones de sécurité pour éviter qu’un bouton WhatsApp, une photo de profil ou un compteur coupe votre texte.'
                : 'Check real safe zones so reply bars, profile circles, and video timestamps never cover your headline.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSafeZones((v) => !v)}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-bold text-[#14123a] dark:text-white cursor-pointer self-start md:self-auto"
          >
            {showSafeZones ? <EyeOff className="w-3.5 h-3.5 text-[#ff3d81]" /> : <Eye className="w-3.5 h-3.5 text-[#1faa59]" />}
            <span>
              {showSafeZones
                ? isFr
                  ? 'Masquer les zones'
                  : 'Hide safe zones'
                : isFr
                  ? 'Afficher les zones'
                  : 'Show safe zones'}
            </span>
          </button>
        </div>

        {/* Inputs */}
        <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 sm:p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.4fr_0.8fr_auto] gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
              {isFr ? 'Titre principal' : 'Headline'}
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              maxLength={34}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
              {isFr ? 'Sous-titre / Date' : 'Details / Date'}
            </label>
            <input
              type="text"
              value={subline}
              onChange={(e) => setSubline(e.target.value)}
              maxLength={48}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
              {isFr ? 'Bouton' : 'Badge / CTA'}
            </label>
            <input
              type="text"
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              maxLength={18}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {SIZE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-label={t.label}
                aria-pressed={themeId === t.id}
                onClick={() => setThemeId(t.id)}
                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${t.bg} border-2 cursor-pointer transition-transform ${
                  themeId === t.id ? 'border-[#ffb400] scale-105' : 'border-transparent opacity-80'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 4 Platform Mockups */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          {/* WhatsApp Status / IG Story (9:16) */}
          <div className="md:col-span-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#14123a] dark:text-white">
              <span>WhatsApp / Story</span>
              <span className="text-[#5b5880] dark:text-[#b3afdd] tabular-nums">1080×1920</span>
            </div>
            <div className={`relative aspect-[9/16] max-w-[260px] mx-auto md:max-w-none rounded-2xl bg-gradient-to-b ${theme.bg} text-white overflow-hidden shadow-lg p-4 flex flex-col justify-center items-center text-center`}>
              {showSafeZones && (
                <>
                  <div className="pointer-events-none absolute top-0 left-0 right-0 h-[14%] bg-black/35 border-b border-dashed border-[#ffb400] flex items-center justify-center text-[11px] font-bold text-[#ffb400]">
                    {isFr ? 'Nom / barre haut' : 'Profile header'}
                  </div>
                  <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[16%] bg-black/35 border-t border-dashed border-[#ffb400] flex items-center justify-center text-[11px] font-bold text-[#ffb400]">
                    {isFr ? 'Barre réponse' : 'Reply bar'}
                  </div>
                </>
              )}
              <div className="space-y-2.5 px-2">
                <p className="font-display text-lg font-extrabold leading-tight break-words">
                  {titleText}
                </p>
                <p className="text-[11px] text-white/85">{subText}</p>
                <span
                  className="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold text-[#14123a]"
                  style={{ backgroundColor: theme.accent }}
                >
                  {ctaText}
                </span>
              </div>
            </div>
          </div>

          {/* Instagram Post (4:5) */}
          <div className="md:col-span-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#14123a] dark:text-white">
              <span>Instagram Feed</span>
              <span className="text-[#5b5880] dark:text-[#b3afdd] tabular-nums">1080×1350</span>
            </div>
            <div className={`relative aspect-[4/5] rounded-2xl bg-gradient-to-br ${theme.bg} text-white overflow-hidden shadow-lg p-5 flex flex-col justify-center items-center text-center`}>
              {showSafeZones && (
                <div className="pointer-events-none absolute inset-x-0 top-[10%] bottom-[10%] border-y border-dashed border-[#ffb400]/80 flex items-start justify-end p-1.5">
                  <span className="text-[11px] font-bold text-[#ffb400] bg-black/40 px-1.5 py-0.5 rounded">
                    1:1 grid crop
                  </span>
                </div>
              )}
              <div className="space-y-3">
                <p className="font-display text-2xl font-extrabold leading-tight break-words">
                  {titleText}
                </p>
                <p className="text-xs text-white/90">{subText}</p>
                <span
                  className="inline-block px-4 py-1.5 rounded-full text-xs font-extrabold text-[#14123a]"
                  style={{ backgroundColor: theme.accent }}
                >
                  {ctaText}
                </span>
              </div>
            </div>
          </div>

          {/* Right stack: Facebook Cover + YouTube Thumbnail */}
          <div className="md:col-span-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#14123a] dark:text-white">
                <span>Facebook Cover</span>
                <span className="text-[#5b5880] dark:text-[#b3afdd] tabular-nums">820×312</span>
              </div>
              <div className={`relative aspect-[820/312] rounded-2xl bg-gradient-to-r ${theme.bg} text-white overflow-hidden shadow-lg px-5 flex items-center justify-end text-right`}>
                {showSafeZones && (
                  <div className="pointer-events-none absolute left-4 bottom-0 translate-y-1/3 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/45 border-2 border-dashed border-[#ffb400] flex items-center justify-center pb-3 text-[11px] font-bold text-[#ffb400]">
                    Avatar
                  </div>
                )}
                <div className="max-w-[70%] space-y-1">
                  <p className="font-display text-base sm:text-xl font-extrabold leading-tight truncate">
                    {titleText}
                  </p>
                  <p className="text-[11px] text-white/85 truncate">{subText}</p>
                  <span
                    className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-[#14123a]"
                    style={{ backgroundColor: theme.accent }}
                  >
                    {ctaText}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#14123a] dark:text-white">
                <span>YouTube Thumbnail</span>
                <span className="text-[#5b5880] dark:text-[#b3afdd] tabular-nums">1280×720</span>
              </div>
              <div className={`relative aspect-video rounded-2xl bg-gradient-to-br ${theme.bg} text-white overflow-hidden shadow-lg p-5 flex flex-col justify-center items-start`}>
                {showSafeZones && (
                  <div className="pointer-events-none absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/80 border border-dashed border-[#ffb400] text-[11px] font-mono font-bold text-[#ffb400]">
                    12:45
                  </div>
                )}
                <div className="space-y-2 max-w-[82%]">
                  <p className="font-display text-xl sm:text-2xl font-extrabold leading-tight break-words">
                    {titleText}
                  </p>
                  <p className="text-xs text-white/85">{subText}</p>
                  <span
                    className="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold text-[#14123a]"
                    style={{ backgroundColor: theme.accent }}
                  >
                    {ctaText}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Commander le pack multi-formats' : 'Order multi-size bundle'}</span>
          </a>
          <button
            type="button"
            onClick={() => onStartBriefWithContext(bundleSummary)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:opacity-90 text-white dark:text-[#14123a] text-sm font-bold transition-opacity cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Envoyer dans mon brief' : 'Attach sizes to brief'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
