import { useState } from 'react';
import { Check, Copy, FileText, Palette, Shuffle } from 'lucide-react';
import { AppLang } from '../utils/i18n';

interface PaletteVibe {
  id: string;
  name: string;
  nameFr: string;
  bestFor: string;
  bestForFr: string;
  colors: { hex: string; role: string; roleFr: string }[];
  fontStyleName: string;
  headlineClass: string;
  bodyClass: string;
}

const PALETTE_VIBES: PaletteVibe[] = [
  {
    id: 'luxury-gold',
    name: 'Luxury Gold',
    nameFr: 'Or de luxe',
    bestFor: 'Weddings, skincare, salons & VIP galas',
    bestForFr: 'Mariages, cosmétiques, salons & galas VIP',
    colors: [
      { hex: '#14123A', role: 'Primary', roleFr: 'Principal' },
      { hex: '#FFB400', role: 'Accent', roleFr: 'Accent' },
      { hex: '#FFF6E0', role: 'Surface', roleFr: 'Fond' },
      { hex: '#3A345C', role: 'Body text', roleFr: 'Texte' },
    ],
    fontStyleName: 'Bold Geometric + Clean Sans',
    headlineClass: 'font-display font-extrabold tracking-tight',
    bodyClass: 'font-sans font-normal',
  },
  {
    id: 'afro-modern',
    name: 'Afro-Modern',
    nameFr: 'Afro-Moderne',
    bestFor: 'Fashion, music events, food & creative brands',
    bestForFr: 'Mode, concerts, restauration & marques créatives',
    colors: [
      { hex: '#6B2118', role: 'Primary', roleFr: 'Principal' },
      { hex: '#F2A900', role: 'Accent', roleFr: 'Accent' },
      { hex: '#1B5E4A', role: 'Secondary', roleFr: 'Secondaire' },
      { hex: '#FFF4E6', role: 'Surface', roleFr: 'Fond' },
    ],
    fontStyleName: 'Expressive Display + Warm Sans',
    headlineClass: 'font-display font-black tracking-normal uppercase',
    bodyClass: 'font-sans font-medium',
  },
  {
    id: 'bold-event',
    name: 'Bold Event',
    nameFr: 'Événementiel vif',
    bestFor: 'Concerts, promos, youth summits & nightlife',
    bestForFr: 'Concerts, promos, forums jeunes & soirées',
    colors: [
      { hex: '#110F33', role: 'Primary', roleFr: 'Principal' },
      { hex: '#FF3D81', role: 'Accent', roleFr: 'Accent' },
      { hex: '#3A36FF', role: 'Electric', roleFr: 'Électrique' },
      { hex: '#F4F1FF', role: 'Surface', roleFr: 'Fond' },
    ],
    fontStyleName: 'High-Impact Tight Display',
    headlineClass: 'font-display font-extrabold italic tracking-tight',
    bodyClass: 'font-sans font-normal',
  },
  {
    id: 'clean-corporate',
    name: 'Clean Corporate',
    nameFr: 'Corporate épuré',
    bestFor: 'NGOs, clinics, schools, fintech & offices',
    bestForFr: 'ONG, cliniques, écoles, fintech & cabinets',
    colors: [
      { hex: '#0F2A44', role: 'Primary', roleFr: 'Principal' },
      { hex: '#09A5DB', role: 'Accent', roleFr: 'Accent' },
      { hex: '#EEF6FB', role: 'Surface', roleFr: 'Fond' },
      { hex: '#334E68', role: 'Body text', roleFr: 'Texte' },
    ],
    fontStyleName: 'Balanced Modern Editorial',
    headlineClass: 'font-display font-bold tracking-tight',
    bodyClass: 'font-sans font-normal',
  },
  {
    id: 'fresh-organic',
    name: 'Fresh Organic',
    nameFr: 'Nature & Bio',
    bestFor: 'Restaurants, agriculture, wellness & eco shops',
    bestForFr: 'Restaurants, agro, bien-être & boutiques bio',
    colors: [
      { hex: '#174A38', role: 'Primary', roleFr: 'Principal' },
      { hex: '#E07A5F', role: 'Accent', roleFr: 'Accent' },
      { hex: '#F5F7F2', role: 'Surface', roleFr: 'Fond' },
      { hex: '#2F3E37', role: 'Body text', roleFr: 'Texte' },
    ],
    fontStyleName: 'Friendly Rounded + Crisp Sans',
    headlineClass: 'font-display font-extrabold tracking-tight',
    bodyClass: 'font-sans font-medium',
  },
];

interface PaletteFontStudioSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function PaletteFontStudioSection({
  lang = 'en',
  onStartBriefWithContext,
}: PaletteFontStudioSectionProps) {
  const isFr = lang === 'fr';
  const [selectedId, setSelectedId] = useState(PALETTE_VIBES[0].id);
  const [previewBrand, setPreviewBrand] = useState('Northern Star Hub');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const vibe = PALETTE_VIBES.find((v) => v.id === selectedId) ?? PALETTE_VIBES[0];

  const handleShuffle = () => {
    const others = PALETTE_VIBES.filter((v) => v.id !== selectedId);
    const next = others[Math.floor(Math.random() * others.length)] ?? PALETTE_VIBES[0];
    setSelectedId(next.id);
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const paletteSummary = `Brand Palette: ${vibe.name} (${vibe.colors.map((c) => c.hex).join(', ')}) · Font style: ${vibe.fontStyleName}${previewBrand.trim() ? ` · Brand: ${previewBrand.trim()}` : ''}`;

  return (
    <section id="palette-studio" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#3a36ff] dark:text-[#ffb400] mb-2">
              {isFr ? 'Studio couleurs & typographie' : 'Brand Color & Font Studio'}
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Trouvez l’ambiance parfaite pour votre marque'
                : 'Pick your brand mood and copy exact colors'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-xs sm:text-sm font-bold text-[#14123a] dark:text-white cursor-pointer self-start md:self-auto"
          >
            <Shuffle className="w-4 h-4 text-[#ff3d81]" aria-hidden="true" />
            <span>{isFr ? 'Autre ambiance' : 'Shuffle vibe'}</span>
          </button>
        </div>

        {/* Vibe Selector */}
        <div className="flex flex-wrap gap-2 mb-6">
          {PALETTE_VIBES.map((v) => {
            const active = v.id === selectedId;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(v.id)}
                className={`inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                    : 'bg-white dark:bg-[#1a1850] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81]'
                }`}
              >
                <span className="inline-flex -space-x-1">
                  {v.colors.slice(0, 3).map((c) => (
                    <span
                      key={c.hex}
                      className="w-3 h-3 rounded-full border border-white"
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </span>
                <span>{isFr ? v.nameFr : v.name}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-6 items-stretch">
          {/* Swatches + Brief CTA */}
          <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-4">
                <Palette className="w-4 h-4 text-[#ff3d81]" aria-hidden="true" />
                <span>{isFr ? vibe.bestForFr : vibe.bestFor}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {vibe.colors.map((c) => {
                  const isCopied = copiedHex === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => void handleCopyHex(c.hex)}
                      className="group rounded-2xl border border-[#d8d3f5] dark:border-[#2d2a6b] overflow-hidden text-left bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#ff3d81] transition-colors cursor-pointer"
                    >
                      <div className="h-20 sm:h-24 w-full" style={{ backgroundColor: c.hex }} />
                      <div className="p-2.5 flex items-center justify-between gap-1">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd] truncate">
                            {isFr ? c.roleFr : c.role}
                          </p>
                          <p className="font-mono text-xs font-bold text-[#14123a] dark:text-white tabular-nums">
                            {c.hex}
                          </p>
                        </div>
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-[#1faa59] shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#5b5880] group-hover:text-[#ff3d81] shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Tester avec le nom de votre marque' : 'Preview with your brand name'}
                </label>
                <input
                  type="text"
                  value={previewBrand}
                  onChange={(e) => setPreviewBrand(e.target.value)}
                  maxLength={36}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>

              <button
                type="button"
                onClick={() => onStartBriefWithContext(paletteSummary)}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:opacity-90 text-white dark:text-[#14123a] text-sm font-bold transition-opacity cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isFr ? 'Utiliser cette palette dans mon brief' : 'Send this palette to my brief'}
                </span>
              </button>
            </div>
          </div>

          {/* Live Typography & Brand Preview */}
          <div
            className="rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-6 border border-[#d8d3f5] shadow-lg"
            style={{ backgroundColor: vibe.colors[2].hex, color: vibe.colors[0].hex }}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-widest opacity-80">
              <span>{isFr ? vibe.nameFr : vibe.name}</span>
              <span>{vibe.fontStyleName}</span>
            </div>

            <div className="space-y-3 my-auto">
              <p className={`text-3xl sm:text-5xl leading-[1.02] break-words ${vibe.headlineClass}`}>
                {previewBrand.trim() || 'Your Brand'}
              </p>
              <p className={`text-sm sm:text-base leading-relaxed opacity-85 max-w-[40ch] ${vibe.bodyClass}`}>
                {isFr
                  ? 'Une identité cohérente rend vos flyers, cartes de visite et publications immédiatement reconnaissables.'
                  : 'Consistent colors and clean typography make every flyer, business card, and social post instantly recognizable.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className="inline-flex items-center px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider"
                style={{ backgroundColor: vibe.colors[0].hex, color: '#ffffff' }}
              >
                {isFr ? 'Bouton principal' : 'Primary CTA'}
              </span>
              <span
                className="inline-flex items-center px-5 py-2.5 rounded-full text-xs font-extrabold uppercase tracking-wider"
                style={{ backgroundColor: vibe.colors[1].hex, color: '#14123a' }}
              >
                {isFr ? 'Accent promo' : 'Offer Badge'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
