import { useState } from 'react';
import {
  Check,
  CreditCard,
  Download,
  FileText,
  Globe,
  Mail,
  MessageCircle,
  Phone,
  RotateCw,
  UserCircle2,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

type MockupTab = 'card' | 'social' | 'letterhead';

interface MockupTheme {
  id: string;
  label: string;
  labelFr: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  textHex: string;
  mutedHex: string;
  swatchClass: string;
  cardFrontStyle: string;
  cardBackStyle: string;
}

const MOCKUP_THEMES: MockupTheme[] = [
  {
    id: 'royal-gold',
    label: 'Royal Gold',
    labelFr: 'Or Royal',
    primaryHex: '#14123a',
    secondaryHex: '#231f5c',
    accentHex: '#ffb400',
    textHex: '#ffffff',
    mutedHex: '#dcd9ff',
    swatchClass: 'bg-[#ffb400]',
    cardFrontStyle: 'bg-gradient-to-br from-[#0e0c2b] via-[#14123a] to-[#262163] text-white',
    cardBackStyle: 'bg-white text-[#14123a] border border-[#d8d3f5]',
  },
  {
    id: 'midnight-pink',
    label: 'Midnight Pop',
    labelFr: 'Pop Nocturne',
    primaryHex: '#1c0b24',
    secondaryHex: '#591042',
    accentHex: '#ff3d81',
    textHex: '#ffffff',
    mutedHex: '#ffd8e8',
    swatchClass: 'bg-[#ff3d81]',
    cardFrontStyle: 'bg-gradient-to-br from-[#1c0b24] via-[#4a1038] to-[#b81d62] text-white',
    cardBackStyle: 'bg-[#fff7fa] text-[#1c0b24] border border-[#f5c8dc]',
  },
  {
    id: 'cobalt',
    label: 'Executive Blue',
    labelFr: 'Bleu Exécutif',
    primaryHex: '#0b1636',
    secondaryHex: '#1d3680',
    accentHex: '#3a36ff',
    textHex: '#ffffff',
    mutedHex: '#dce5ff',
    swatchClass: 'bg-[#3a36ff]',
    cardFrontStyle: 'bg-gradient-to-br from-[#0b1636] via-[#182c66] to-[#3a36ff] text-white',
    cardBackStyle: 'bg-white text-[#0b1636] border border-[#cdd7f7]',
  },
  {
    id: 'emerald',
    label: 'Emerald Craft',
    labelFr: 'Émeraude',
    primaryHex: '#072418',
    secondaryHex: '#0f5236',
    accentHex: '#f5b82e',
    textHex: '#ffffff',
    mutedHex: '#d5f5e5',
    swatchClass: 'bg-[#1faa59]',
    cardFrontStyle: 'bg-gradient-to-br from-[#072418] via-[#0d472e] to-[#1faa59] text-white',
    cardBackStyle: 'bg-[#f6fcf9] text-[#072418] border border-[#bde6cf]',
  },
];

interface BrandMockupBuilderSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function BrandMockupBuilderSection({
  lang = 'en',
  onStartBriefWithContext,
}: BrandMockupBuilderSectionProps) {
  const isFr = lang === 'fr';
  const [tab, setTab] = useState<MockupTab>('card');
  const [themeId, setThemeId] = useState<string>(MOCKUP_THEMES[0].id);
  const [flipped, setFlipped] = useState(false);

  const [bizName, setBizName] = useState('Savannah Glow');
  const [tagline, setTagline] = useState('Natural Shea & Skincare');
  const [personName, setPersonName] = useState('Amina Yakubu');
  const [roleTitle, setRoleTitle] = useState('Founder & CEO');
  const [phone, setPhone] = useState('+233 53 771 4873');
  const [website, setWebsite] = useState('hello@savannahglow.com');
  const [downloaded, setDownloaded] = useState(false);

  const activeTheme = MOCKUP_THEMES.find((t) => t.id === themeId) ?? MOCKUP_THEMES[0];
  const displayBiz = bizName.trim() || 'Your Brand Name';
  const initials = displayBiz
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || 'SD';

  const summary = `Brand Mockup Kit: ${displayBiz} — "${tagline || 'Custom Tagline'}" · ${personName} (${roleTitle}) · Theme: ${activeTheme.label}`;
  const whatsappUrl = buildWhatsAppUrl(
    `Hello Smart Don! I previewed my business card & brand mockup on your studio app and would love you to design the real kit:\n- Brand: ${displayBiz}\n- Tagline: ${tagline}\n- Name / Title: ${personName} (${roleTitle})\n- Contact: ${phone} | ${website}\n- Colour Theme: ${activeTheme.label}`,
  );

  const handleDownloadConcept = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Soft studio backdrop
      ctx.fillStyle = '#f4f1ff';
      ctx.fillRect(0, 0, 1080, 760);

      // Header text
      ctx.fillStyle = '#14123a';
      ctx.font = '800 30px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Smart Don Graphics · Live Brand Concept', 60, 68);
      ctx.fillStyle = '#5b5880';
      ctx.font = '500 18px sans-serif';
      ctx.fillText(`${displayBiz} · ${activeTheme.label} Theme`, 60, 98);

      // Front Card
      const fGrad = ctx.createLinearGradient(60, 140, 520, 410);
      fGrad.addColorStop(0, activeTheme.primaryHex);
      fGrad.addColorStop(1, activeTheme.secondaryHex);
      drawRoundedRect(ctx, 60, 140, 460, 270, 22);
      ctx.fillStyle = fGrad;
      ctx.fill();

      // Accent stripe
      drawRoundedRect(ctx, 60, 140, 16, 270, 8);
      ctx.fillStyle = activeTheme.accentHex;
      ctx.fill();

      // Emblem circle
      ctx.beginPath();
      ctx.arc(146, 240, 38, 0, Math.PI * 2);
      ctx.fillStyle = activeTheme.accentHex;
      ctx.fill();
      ctx.fillStyle = activeTheme.primaryHex;
      ctx.font = '800 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initials, 146, 250);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 32px sans-serif';
      ctx.fillText(displayBiz.slice(0, 22), 204, 242);
      ctx.fillStyle = activeTheme.mutedHex;
      ctx.font = '500 18px sans-serif';
      ctx.fillText((tagline || '').slice(0, 32), 204, 272);

      // Back Card
      drawRoundedRect(ctx, 560, 140, 460, 270, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#d8d3f5';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = activeTheme.primaryHex;
      ctx.font = '800 26px sans-serif';
      ctx.fillText((personName || 'Contact Name').slice(0, 26), 598, 210);
      ctx.fillStyle = activeTheme.accentHex === '#ffb400' ? '#d98c00' : activeTheme.accentHex;
      ctx.font = '700 16px sans-serif';
      ctx.fillText((roleTitle || 'Title').toUpperCase().slice(0, 28), 598, 236);

      ctx.fillStyle = '#363358';
      ctx.font = '600 18px sans-serif';
      ctx.fillText(phone.slice(0, 30), 598, 294);
      ctx.fillText(website.slice(0, 34), 598, 326);
      ctx.fillStyle = '#7e7aa6';
      ctx.font = '500 15px sans-serif';
      ctx.fillText(displayBiz.slice(0, 34), 598, 366);

      // Bottom studio banner
      drawRoundedRect(ctx, 60, 460, 960, 220, 24);
      ctx.fillStyle = '#14123a';
      ctx.fill();

      ctx.fillStyle = '#ffb400';
      ctx.font = '700 16px sans-serif';
      ctx.fillText('CONCEPT PREVIEW · READY FOR FULL PROFESSIONAL FINISHING', 100, 520);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 32px sans-serif';
      ctx.fillText('Want this brand kit designed for print & social?', 100, 570);
      ctx.fillStyle = '#cfcbff';
      ctx.font = '500 20px sans-serif';
      ctx.fillText('Send this concept on WhatsApp: +233 53 771 4873 · 24h Worldwide Delivery', 100, 616);

      const link = document.createElement('a');
      link.download = `${displayBiz.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-brand-concept.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2400);
    } catch {
      // Ignore canvas error
    }
  };

  return (
    <section id="brand-mockup" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
                {isFr ? 'Studio interactif · Aperçu en direct' : 'Interactive brand mockup builder'}
              </p>
              <h2 className="font-display text-[clamp(1.85rem,4vw,2.75rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
                {isFr
                  ? 'Visualisez votre carte de visite & identité'
                  : 'See your brand on a card, profile & letterhead'}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch]">
                {isFr
                  ? 'Tapez le nom de votre entreprise, votre slogan et vos coordonnées pour découvrir un aperçu réaliste avant de commander.'
                  : 'Type your business name, tagline, and phone to preview a live front & back business card, social avatar, and letterhead — then send it straight to Smart Don.'}
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] self-start lg:self-auto shrink-0 overflow-x-auto max-w-full">
              {([
                { id: 'card', icon: CreditCard, label: isFr ? 'Carte' : 'Business Card' },
                { id: 'social', icon: UserCircle2, label: isFr ? 'Profil' : 'Social Avatar' },
                { id: 'letterhead', icon: FileText, label: isFr ? 'En-tête' : 'Letterhead' },
              ] as const).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a] shadow-xs'
                        : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-8 items-start">
            {/* Left Form */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="mockup-biz" className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Nom de l’entreprise' : 'Business / Brand name'}
                  </label>
                  <input
                    id="mockup-biz"
                    type="text"
                    maxLength={32}
                    value={bizName}
                    onChange={(e) => setBizName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-semibold text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="mockup-tag" className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Slogan ou activité' : 'Tagline / what you do'}
                  </label>
                  <input
                    id="mockup-tag"
                    type="text"
                    maxLength={44}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>

                <div>
                  <label htmlFor="mockup-person" className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Votre nom' : 'Your name'}
                  </label>
                  <input
                    id="mockup-person"
                    type="text"
                    maxLength={32}
                    value={personName}
                    onChange={(e) => setPersonName(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>

                <div>
                  <label htmlFor="mockup-role" className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Titre / fonction' : 'Role / Title'}
                  </label>
                  <input
                    id="mockup-role"
                    type="text"
                    maxLength={32}
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>

                <div>
                  <label htmlFor="mockup-phone" className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Téléphone / WhatsApp' : 'Phone / WhatsApp'}
                  </label>
                  <input
                    id="mockup-phone"
                    type="tel"
                    maxLength={28}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>

                <div>
                  <label htmlFor="mockup-web" className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Email ou site web' : 'Email or website'}
                  </label>
                  <input
                    id="mockup-web"
                    type="text"
                    maxLength={40}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-2">
                  {isFr ? 'Palette de marque' : 'Brand colour theme'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {MOCKUP_THEMES.map((t) => {
                    const active = t.id === activeTheme.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setThemeId(t.id)}
                        className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                            : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81]'
                        }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full ${t.swatchClass} border border-white/60 shrink-0`} aria-hidden="true" />
                        <span>{isFr ? t.labelFr : t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Commander ce kit' : 'Order this brand kit'}</span>
                </a>

                <button
                  type="button"
                  onClick={() => onStartBriefWithContext(summary)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-full bg-[#3a36ff] hover:bg-[#ff3d81] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Dans le brief' : 'Use in brief'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadConcept}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#ffb400] text-[#14123a] dark:text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  {downloaded ? (
                    <>
                      <Check className="w-4 h-4 text-[#1faa59] shrink-0" aria-hidden="true" />
                      <span>{isFr ? 'Enregistré !' : 'Saved!'}</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{isFr ? 'Concept PNG' : 'Download PNG'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Live Preview Stage */}
            <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-7 flex flex-col items-center justify-center min-h-[360px] gap-4">
              {tab === 'card' && (
                <>
                  <div className="w-full max-w-[420px] space-y-4">
                    {/* Interactive Front or Back card on mobile with flip, side-by-side preview */}
                    <div
                      className={`relative aspect-[1.72/1] w-full rounded-2xl p-6 shadow-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 ${
                        flipped ? activeTheme.cardBackStyle : activeTheme.cardFrontStyle
                      }`}
                    >
                      {!flipped ? (
                        <>
                          <div
                            className="absolute top-0 bottom-0 left-0 w-2.5"
                            style={{ backgroundColor: activeTheme.accentHex }}
                            aria-hidden="true"
                          />
                          <div className="flex items-center justify-between gap-2 pl-2">
                            <span className="text-[11px] font-bold uppercase tracking-[0.16em] opacity-80">
                              {isFr ? 'RECTO · CARTE DE VISITE' : 'FRONT · BUSINESS CARD'}
                            </span>
                            <span
                              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-display font-extrabold"
                              style={{ backgroundColor: activeTheme.accentHex, color: activeTheme.primaryHex }}
                            >
                              {initials}
                            </span>
                          </div>
                          <div className="pl-2">
                            <h3 className="font-display text-2xl sm:text-[1.75rem] font-extrabold leading-tight tracking-tight truncate">
                              {displayBiz}
                            </h3>
                            <p className="text-xs sm:text-sm opacity-85 mt-1 truncate">
                              {tagline || (isFr ? 'Votre slogan ici' : 'Your tagline here')}
                            </p>
                          </div>
                          <div className="pl-2 flex items-center justify-between text-[11px] opacity-75">
                            <span>{website || 'www.yourbrand.com'}</span>
                            <span>{isFr ? 'Finition 300 DPI' : '300 DPI Print'}</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="font-display text-lg sm:text-xl font-extrabold truncate">
                                {personName || 'Your Name'}
                              </h3>
                              <p
                                className="text-xs font-bold uppercase tracking-wider mt-0.5 truncate"
                                style={{
                                  color: activeTheme.accentHex === '#ffb400' ? '#b87800' : activeTheme.accentHex,
                                }}
                              >
                                {roleTitle || 'Role'}
                              </p>
                            </div>
                            <span
                              className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-display font-extrabold shrink-0"
                              style={{ backgroundColor: activeTheme.primaryHex, color: activeTheme.accentHex }}
                            >
                              {initials}
                            </span>
                          </div>
                          <div className="space-y-1.5 text-xs sm:text-[13px] font-semibold">
                            <p className="flex items-center gap-2 truncate tabular-nums">
                              <Phone className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
                              <span>{phone || '+233 00 000 0000'}</span>
                            </p>
                            <p className="flex items-center gap-2 truncate">
                              <Mail className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
                              <span>{website || 'hello@brand.com'}</span>
                            </p>
                            <p className="flex items-center gap-2 truncate opacity-75 font-medium">
                              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{displayBiz}</span>
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => setFlipped((f) => !f)}
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-xs font-bold text-[#14123a] dark:text-white shadow-xs cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5 text-[#ff3d81]" aria-hidden="true" />
                        <span>
                          {flipped
                            ? isFr
                              ? 'Voir le recto'
                              : 'Flip to front side'
                            : isFr
                              ? 'Voir le verso (coordonnées)'
                              : 'Flip to back side (contact)'}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {tab === 'social' && (
                <div className="w-full max-w-[340px] rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-xl overflow-hidden">
                  <div
                    className="h-24 w-full relative"
                    style={{
                      background: `linear-gradient(135deg, ${activeTheme.primaryHex}, ${activeTheme.secondaryHex})`,
                    }}
                  >
                    <div
                      className="w-20 h-20 rounded-full border-4 border-white dark:border-[#1a1850] flex items-center justify-center font-display text-2xl font-extrabold shadow-lg absolute -bottom-10 left-5"
                      style={{ backgroundColor: activeTheme.accentHex, color: activeTheme.primaryHex }}
                    >
                      {initials}
                    </div>
                  </div>
                  <div className="pt-12 pb-5 px-5 text-left space-y-1.5">
                    <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white truncate">
                      {displayBiz}
                    </h3>
                    <p className="text-xs font-semibold text-[#ff3d81] truncate">
                      @{displayBiz.toLowerCase().replace(/[^a-z0-9]/g, '') || 'yourbrand'}
                    </p>
                    <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                      {tagline || (isFr ? 'Votre slogan ici' : 'Your tagline here')} · {phone}
                    </p>
                    <p className="pt-2 text-[11px] font-semibold text-[#1faa59]">
                      {isFr ? 'Prêt pour WhatsApp, Instagram & TikTok' : 'Ready for WhatsApp, Instagram & TikTok'}
                    </p>
                  </div>
                </div>
              )}

              {tab === 'letterhead' && (
                <div className="w-full max-w-[340px] aspect-[1/1.28] rounded-xl bg-white text-[#14123a] shadow-2xl border border-[#d8d3f5] overflow-hidden flex flex-col">
                  <div
                    className="px-5 py-4 flex items-center justify-between gap-2 text-white"
                    style={{ backgroundColor: activeTheme.primaryHex }}
                  >
                    <div className="min-w-0">
                      <p className="font-display text-base font-extrabold truncate">{displayBiz}</p>
                      <p className="text-[11px] opacity-80 truncate">{tagline}</p>
                    </div>
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-display text-xs font-extrabold shrink-0"
                      style={{ backgroundColor: activeTheme.accentHex, color: activeTheme.primaryHex }}
                    >
                      {initials}
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full"
                    style={{ backgroundColor: activeTheme.accentHex }}
                    aria-hidden="true"
                  />
                  <div className="flex-1 p-5 space-y-3 text-left">
                    <div className="flex items-center justify-between text-[11px] text-[#5b5880]">
                      <span>{isFr ? 'DEVIS / COURRIER OFFICIEL' : 'OFFICIAL LETTERHEAD'}</span>
                      <span className="tabular-nums">2026</span>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className="h-2.5 w-2/3 rounded bg-[#ece8fa]" />
                      <div className="h-2 w-full rounded bg-[#f4f1ff]" />
                      <div className="h-2 w-11/12 rounded bg-[#f4f1ff]" />
                      <div className="h-2 w-4/5 rounded bg-[#f4f1ff]" />
                      <div className="h-2 w-3/4 rounded bg-[#f4f1ff] mt-3" />
                      <div className="h-2 w-full rounded bg-[#f4f1ff]" />
                      <div className="h-2 w-2/3 rounded bg-[#f4f1ff]" />
                    </div>
                    <div className="pt-4">
                      <p className="text-xs font-bold text-[#14123a]">{personName}</p>
                      <p className="text-[11px] text-[#5b5880]">{roleTitle}</p>
                    </div>
                  </div>
                  <div className="px-5 py-2.5 border-t border-[#ece8fa] text-[11px] text-[#5b5880] flex items-center justify-between gap-2">
                    <span className="truncate">{phone}</span>
                    <span className="truncate">{website}</span>
                  </div>
                </div>
              )}

              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] text-center max-w-[44ch]">
                {isFr
                  ? 'Concept instantané — Smart Don peaufine votre logo vectoriel, les typographies et les fichiers d’impression CMJN.'
                  : 'Live concept preview — Smart Don crafts your final vector logo, typography, and press-ready CMYK print files.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
