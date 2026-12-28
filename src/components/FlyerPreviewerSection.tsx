import { useState } from 'react';
import { FileText, MessageCircle, RotateCcw } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface FlyerPreviewerSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (label: string) => void;
}

type FlyerTemplateId = 'birthday' | 'promo' | 'event';

interface FlyerTheme {
  id: string;
  name: string;
  bgClass: string;
  swatchClass: string;
  accentClass: string;
  accentHex: string;
  highlightHex: string;
  textClass: string;
  subTextClass: string;
  badgeBgClass: string;
}

const FLYER_THEMES: FlyerTheme[] = [
  {
    id: 'royal',
    name: 'Royal Indigo',
    bgClass: 'bg-[#14123a] bg-gradient-to-br from-[#14123a] via-[#221f66] to-[#3a36ff]',
    swatchClass: 'bg-[#3a36ff]',
    accentClass: 'text-[#ffb400]',
    accentHex: '#ffb400',
    highlightHex: '#ff3d81',
    textClass: 'text-white',
    subTextClass: 'text-[#dcd9ff]',
    badgeBgClass: 'bg-[#ffb400] text-[#14123a]',
  },
  {
    id: 'vibrant',
    name: 'Hot Pink Pop',
    bgClass: 'bg-[#7b1548] bg-gradient-to-br from-[#3b092c] via-[#9e1658] to-[#ff3d81]',
    swatchClass: 'bg-[#ff3d81]',
    accentClass: 'text-[#ffb400]',
    accentHex: '#ffb400',
    highlightHex: '#ffffff',
    textClass: 'text-white',
    subTextClass: 'text-[#ffe4ee]',
    badgeBgClass: 'bg-white text-[#2a0a24]',
  },
  {
    id: 'obsidian',
    name: 'Luxury Gold',
    bgClass: 'bg-[#1f1a0d] bg-gradient-to-br from-[#0e0c07] via-[#2a220e] to-[#7a5c14]',
    swatchClass: 'bg-[#f5b82e]',
    accentClass: 'text-[#f5b82e]',
    accentHex: '#f5b82e',
    highlightHex: '#ffffff',
    textClass: 'text-white',
    subTextClass: 'text-[#f3e7c3]',
    badgeBgClass: 'bg-[#f5b82e] text-[#0b0b12]',
  },
  {
    id: 'fresh',
    name: 'Tamale Fresh',
    bgClass: 'bg-[#0d4d32] bg-gradient-to-br from-[#06291b] via-[#0d5c3a] to-[#1faa59]',
    swatchClass: 'bg-[#1faa59]',
    accentClass: 'text-[#ffb400]',
    accentHex: '#ffb400',
    highlightHex: '#ffffff',
    textClass: 'text-white',
    subTextClass: 'text-[#d8f7e5]',
    badgeBgClass: 'bg-[#ffb400] text-[#06291b]',
  },
];

const TEMPLATE_DEFAULTS: Record<
  FlyerTemplateId,
  {
    label: string;
    kicker: string;
    headline: string;
    dateLine: string;
    venueOrOffer: string;
    contactLine: string;
  }
> = {
  birthday: {
    label: 'Birthday Flyer',
    kicker: 'Birthday Celebration',
    headline: 'HALIMA AT 25',
    dateLine: 'SAT 20 DEC · 7:00 PM',
    venueOrOffer: 'Radach Lodge, Tamale · Dress Code: White & Gold',
    contactLine: 'RSVP: 053 771 4873',
  },
  promo: {
    label: 'Business Promo',
    kicker: 'Weekend Special',
    headline: 'FRESH SOBOLO & CHIPS',
    dateLine: 'GH₵25 COMBO DEAL',
    venueOrOffer: 'Free delivery around Tamale Central · Order before 6 PM',
    contactLine: 'Call / WhatsApp: 053 771 4873',
  },
  event: {
    label: 'Event / Programme',
    kicker: 'Live In Tamale',
    headline: 'NORTHERN CREATIVE SUMMIT',
    dateLine: 'FRI 26 DEC · 9:00 AM',
    venueOrOffer: 'Jubilee Park Auditorium · Free Entry for Students',
    contactLine: 'Info: 053 771 4873',
  },
};

export function FlyerPreviewerSection({
  lang = 'en',
  onStartBriefWithContext,
}: FlyerPreviewerSectionProps) {
  const isFr = lang === 'fr';
  const [templateId, setTemplateId] = useState<FlyerTemplateId>('birthday');
  const [themeId, setThemeId] = useState<string>(FLYER_THEMES[0].id);
  const [ratio, setRatio] = useState<'4:5' | '1:1'>('4:5');

  const [kicker, setKicker] = useState(TEMPLATE_DEFAULTS.birthday.kicker);
  const [headline, setHeadline] = useState(TEMPLATE_DEFAULTS.birthday.headline);
  const [dateLine, setDateLine] = useState(TEMPLATE_DEFAULTS.birthday.dateLine);
  const [venueOrOffer, setVenueOrOffer] = useState(TEMPLATE_DEFAULTS.birthday.venueOrOffer);
  const [contactLine, setContactLine] = useState(TEMPLATE_DEFAULTS.birthday.contactLine);

  const activeTheme = FLYER_THEMES.find((t) => t.id === themeId) ?? FLYER_THEMES[0];

  const applyTemplate = (nextId: FlyerTemplateId) => {
    setTemplateId(nextId);
    const preset = TEMPLATE_DEFAULTS[nextId];
    setKicker(preset.kicker);
    setHeadline(preset.headline);
    setDateLine(preset.dateLine);
    setVenueOrOffer(preset.venueOrOffer);
    setContactLine(preset.contactLine);
  };

  const conceptSummary = `${TEMPLATE_DEFAULTS[templateId].label} · ${activeTheme.name} theme · ${ratio} format · Headline: "${headline || 'Custom Title'}" (${dateLine || 'TBD'})`;

  const whatsappConceptMessage = `Hello Smart Don, I tested a flyer layout on your website and want you to design it professionally:\n- Type: ${TEMPLATE_DEFAULTS[templateId].label} (${ratio})\n- Colour mood: ${activeTheme.name}\n- Top line: ${kicker}\n- Main headline: ${headline}\n- Date / Price: ${dateLine}\n- Details: ${venueOrOffer}\n- Contact line: ${contactLine}`;

  return (
    <section id="flyer-previewer" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-x-8 gap-y-6 items-start">
            {/* Top-Left Controls: Heading, Template Switcher & Colour Mood */}
            <div className="lg:col-start-1">
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
                {isFr ? 'Prévisualiseur interactif' : 'Interactive layout previewer'}
              </p>
              <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.08]">
                {isFr ? 'Testez le texte de votre flyer avant de commander' : 'Test your flyer text before ordering'}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[54ch]">
                {isFr
                  ? 'Saisissez votre titre, date ou offre promo pour voir l’équilibre du message, puis envoyez le concept exact à Smart Don.'
                  : 'Type your event title, date, or promo offer to preview how your message stacks up, then send the exact concept to Smart Don.'}
              </p>

              {/* Template switcher */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {(['birthday', 'promo', 'event'] as FlyerTemplateId[]).map((id) => {
                  const selected = templateId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => applyTemplate(id)}
                      className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                      }`}
                    >
                      {TEMPLATE_DEFAULTS[id].label}
                    </button>
                  );
                })}

                <div className="flex items-center gap-1 p-1 rounded-full bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] ml-auto">
                  {(['4:5', '1:1'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={ratio === fmt}
                      onClick={() => setRatio(fmt)}
                      className={`min-h-[32px] px-3 rounded-full text-xs font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                        ratio === fmt
                          ? 'bg-[#ff3d81] text-white'
                          : 'text-[#5b5880] dark:text-[#b3afdd]'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colour mood selector — placed directly above preview on mobile */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mr-1">
                  {isFr ? 'Ambiance :' : 'Colour mood:'}
                </span>
                {FLYER_THEMES.map((theme) => {
                  const active = theme.id === activeTheme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setThemeId(theme.id)}
                      className={`inline-flex items-center gap-2 min-h-[36px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400] shadow-xs'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81]'
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full ${theme.swatchClass} border border-white/60 shrink-0`}
                        aria-hidden="true"
                      />
                      <span>{theme.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Column (and immediately below Colour mood on mobile): Live Poster Canvas */}
            <div className="lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center flex flex-col items-center justify-center rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-7">
              <div
                className={`relative w-full max-w-[330px] ${
                  ratio === '4:5' ? 'aspect-[4/5]' : 'aspect-square'
                } ${activeTheme.bgClass} rounded-2xl p-6 sm:p-7 flex flex-col justify-between overflow-hidden shadow-2xl transition-all duration-200`}
              >
                {/* Decorative Graphic Corner Geometry */}
                <svg
                  viewBox="0 0 200 200"
                  fill="none"
                  aria-hidden="true"
                  className="absolute -top-10 -right-10 w-44 h-44 opacity-25 pointer-events-none"
                >
                  <circle cx="120" cy="80" r="64" stroke={activeTheme.accentHex} strokeWidth="10" />
                  <circle cx="120" cy="80" r="34" fill={activeTheme.highlightHex} />
                </svg>

                {/* Top Kicker */}
                <div className="relative z-10 flex items-center justify-between gap-2 text-xs font-bold tracking-[0.14em] uppercase">
                  <span className={activeTheme.accentClass}>
                    {kicker || 'Smart Don Graphics'}
                  </span>
                  <span className="text-white/75 tabular-nums">{ratio}</span>
                </div>

                {/* Main Center Focal Copy */}
                <div className="relative z-10 my-auto py-3">
                  <h3
                    className={`font-display text-2xl sm:text-3xl font-extrabold leading-[1.06] tracking-tight break-words [text-wrap:balance] ${activeTheme.textClass}`}
                  >
                    {headline || 'YOUR HEADLINE HERE'}
                  </h3>

                  {dateLine && (
                    <div className="mt-4">
                      <span
                        className={`inline-block px-3.5 py-1.5 rounded-lg font-display text-xs sm:text-sm font-extrabold tracking-wide tabular-nums ${activeTheme.badgeBgClass}`}
                      >
                        {dateLine}
                      </span>
                    </div>
                  )}

                  {venueOrOffer && (
                    <p
                      className={`mt-4 text-xs sm:text-sm leading-relaxed break-words ${activeTheme.subTextClass}`}
                    >
                      {venueOrOffer}
                    </p>
                  )}
                </div>

                {/* Bottom Footer Strip */}
                <div className="relative z-10 pt-3 border-t border-white/20 flex items-center justify-between gap-2 text-xs">
                  <span className={`font-semibold truncate tabular-nums ${activeTheme.textClass}`}>
                    {contactLine || '053 771 4873'}
                  </span>
                  <span className={`font-display font-bold shrink-0 ${activeTheme.accentClass}`}>
                    SD Graphics
                  </span>
                </div>
              </div>

              <p className="mt-4 text-xs text-[#5b5880] dark:text-[#b3afdd] text-center">
                {isFr
                  ? `Aperçu du concept · ${activeTheme.name} · Smart Don ajoute photos, lumières et finition professionnelle.`
                  : `Concept layout preview · ${activeTheme.name} mood · Smart Don adds custom photography, lighting & print finishing.`}
              </p>
            </div>

            {/* Bottom-Left Controls: Text Fields & CTA Buttons */}
            <div className="lg:col-start-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="preview-kicker"
                    className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1"
                  >
                    {isFr ? 'Ligne supérieure' : 'Top label'}
                  </label>
                  <input
                    id="preview-kicker"
                    type="text"
                    maxLength={40}
                    value={kicker}
                    onChange={(e) => setKicker(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="preview-date"
                    className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1"
                  >
                    {isFr ? 'Date, heure ou prix' : 'Date, time or price highlight'}
                  </label>
                  <input
                    id="preview-date"
                    type="text"
                    maxLength={40}
                    value={dateLine}
                    onChange={(e) => setDateLine(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="preview-headline"
                    className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1"
                  >
                    {isFr ? 'Titre principal / Nom ou entreprise' : 'Main headline / Celebrant or Business name'}
                  </label>
                  <input
                    id="preview-headline"
                    type="text"
                    maxLength={60}
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-semibold text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="preview-venue"
                    className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1"
                  >
                    {isFr ? 'Lieu, offre ou détails clés' : 'Venue, offer or key details'}
                  </label>
                  <input
                    id="preview-venue"
                    type="text"
                    maxLength={100}
                    value={venueOrOffer}
                    onChange={(e) => setVenueOrOffer(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="preview-contact"
                    className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1"
                  >
                    {isFr ? 'Téléphone / RSVP' : 'Phone / RSVP footer line'}
                  </label>
                  <input
                    id="preview-contact"
                    type="text"
                    maxLength={50}
                    value={contactLine}
                    onChange={(e) => setContactLine(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={buildWhatsAppUrl(whatsappConceptMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Créer ce design pour moi' : 'Design this for me'}</span>
                </a>

                <button
                  type="button"
                  onClick={() => onStartBriefWithContext(conceptSummary)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#3a36ff] hover:bg-[#ff3d81] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Utiliser dans le brief' : 'Use in brief builder'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyTemplate(templateId)}
                  aria-label={isFr ? 'Réinitialiser le texte' : 'Reset sample text'}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isFr ? 'Réinitialiser' : 'Reset'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
