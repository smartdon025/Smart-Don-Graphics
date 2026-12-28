import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  FileText,
  MapPin,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface InviteTheme {
  id: string;
  label: string;
  labelFr: string;
  bgClass: string;
  accentHex: string;
  surfaceHex: string;
  borderHex: string;
  textHex: string;
  swatch: string;
}

const INVITE_THEMES: InviteTheme[] = [
  {
    id: 'royal-gold',
    label: 'Royal Gold',
    labelFr: 'Or royal',
    bgClass: 'from-[#14123a] via-[#1f1c58] to-[#0d0b26]',
    accentHex: '#ffb400',
    surfaceHex: '#14123a',
    borderHex: '#ffb400',
    textHex: '#ffffff',
    swatch: 'bg-[#ffb400]',
  },
  {
    id: 'rose-velvet',
    label: 'Rose Velvet',
    labelFr: 'Velours rose',
    bgClass: 'from-[#450d2a] via-[#6b1640] to-[#2a0718]',
    accentHex: '#ffd166',
    surfaceHex: '#450d2a',
    borderHex: '#ff70a6',
    textHex: '#ffffff',
    swatch: 'bg-[#ff3d81]',
  },
  {
    id: 'emerald',
    label: 'Emerald Grace',
    labelFr: 'Émeraude',
    bgClass: 'from-[#0d3326] via-[#13523d] to-[#082118]',
    accentHex: '#f5d07a',
    surfaceHex: '#0d3326',
    borderHex: '#7ef0a8',
    textHex: '#ffffff',
    swatch: 'bg-[#1faa59]',
  },
  {
    id: 'ivory-classic',
    label: 'Ivory Classic',
    labelFr: 'Ivoire classique',
    bgClass: 'from-[#fffdf7] via-[#f7f0e2] to-[#efe5cf]',
    accentHex: '#b47a14',
    surfaceHex: '#fbf6eb',
    borderHex: '#c99738',
    textHex: '#1c1a3d',
    swatch: 'bg-[#e6d5b8]',
  },
];

const EVENT_PRESETS = [
  {
    id: 'wedding',
    label: 'Wedding',
    labelFr: 'Mariage',
    eyebrow: 'TOGETHER WITH THEIR FAMILIES',
    eyebrowFr: 'AVEC LA BÉNÉDICTION DE LEURS FAMILLES',
    title: 'Kwame & Mariam',
    note: 'Traditional & White Wedding · Dress code: Champagne & Gold',
    noteFr: 'Mariage traditionnel & civil · Tenue : Champagne & Or',
  },
  {
    id: 'birthday',
    label: 'Birthday',
    labelFr: 'Anniversaire',
    eyebrow: 'YOU ARE INVITED TO CELEBRATE',
    eyebrowFr: 'VOUS ÊTES INVITÉ À CÉLÉBRER',
    title: 'Amina’s 30th Dinner',
    note: 'Cocktails, live music & unforgettable memories',
    noteFr: 'Cocktail, musique live et souvenirs inoubliables',
  },
  {
    id: 'naming',
    label: 'Naming / Outdooring',
    labelFr: 'Baptême',
    eyebrow: 'CELEBRATING A NEW BLESSING',
    eyebrowFr: 'CÉLÉBRATION D’UNE NOUVELLE VIE',
    title: 'Baby Ibrahim Naming',
    note: 'Morning prayers followed by refreshments for family & friends',
    noteFr: 'Prière matinale suivie d’une réception conviviale',
  },
  {
    id: 'church',
    label: 'Church / Conference',
    labelFr: 'Conférence / Église',
    eyebrow: 'ANNUAL SUMMIT & PRAISE',
    eyebrowFr: 'CONFÉRENCE & LOUANGE',
    title: 'Rising Leaders 2027',
    note: 'Worship, keynote sessions & networking · Free entry',
    noteFr: 'Louange, conférences et réseautage · Entrée libre',
  },
];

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

function getDefaultFutureDate(): string {
  const d = new Date(Date.now() + 28 * 24 * 60 * 60 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface EventInvitePreviewerSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function EventInvitePreviewerSection({
  lang = 'en',
  onStartBriefWithContext,
}: EventInvitePreviewerSectionProps) {
  const isFr = lang === 'fr';
  const [presetId, setPresetId] = useState(EVENT_PRESETS[0].id);
  const [themeId, setThemeId] = useState(INVITE_THEMES[0].id);
  const [eventTitle, setEventTitle] = useState(EVENT_PRESETS[0].title);
  const [eventDate, setEventDate] = useState<string>(() => getDefaultFutureDate());
  const [eventTime, setEventTime] = useState('14:00');
  const [venue, setVenue] = useState('Radach Lodge & Conference Centre, Tamale');
  const [dressNote, setDressNote] = useState(EVENT_PRESETS[0].note);
  const [rsvpPhone, setRsvpPhone] = useState('+233 53 771 4873');
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const preset = EVENT_PRESETS.find((p) => p.id === presetId) ?? EVENT_PRESETS[0];
  const theme = INVITE_THEMES.find((t) => t.id === themeId) ?? INVITE_THEMES[0];
  const isLightTheme = theme.id === 'ivory-classic';

  const { formattedDate, countdownLabel } = useMemo(() => {
    if (!eventDate) {
      return { formattedDate: isFr ? 'Date à confirmer' : 'Date TBD', countdownLabel: '' };
    }
    const [y, m, d] = eventDate.split('-').map(Number);
    const target = new Date(y, (m || 1) - 1, d || 1);
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffDays = Math.round((target.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
    const dateStr = target.toLocaleDateString(isFr ? 'fr-FR' : 'en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    let cd = '';
    if (diffDays > 0) {
      cd = isFr ? `Dans ${diffDays} jour${diffDays > 1 ? 's' : ''}` : `${diffDays} day${diffDays > 1 ? 's' : ''} to go`;
    } else if (diffDays === 0) {
      cd = isFr ? 'C’est aujourd’hui !' : 'Happening today!';
    }
    return { formattedDate: dateStr, countdownLabel: cd };
  }, [eventDate, isFr]);

  const selectPreset = (nextId: string) => {
    const next = EVENT_PRESETS.find((p) => p.id === nextId);
    if (!next) return;
    setPresetId(next.id);
    setEventTitle(next.title);
    setDressNote(isFr ? next.noteFr : next.note);
  };

  const rsvpMessage = [
    eventTitle || preset.title,
    `${isFr ? 'Date' : 'Date'}: ${formattedDate}${eventTime ? ` · ${eventTime}` : ''}`,
    `${isFr ? 'Lieu' : 'Venue'}: ${venue || 'TBD'}`,
    dressNote ? dressNote : '',
    rsvpPhone ? `RSVP: ${rsvpPhone}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopyRsvp = async () => {
    try {
      await navigator.clipboard.writeText(rsvpMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadPreview = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1120;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = theme.surfaceHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Decorative border frame
      ctx.strokeStyle = theme.borderHex;
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, 42, 42, canvas.width - 84, canvas.height - 84, 34);
      ctx.stroke();

      ctx.strokeStyle = isLightTheme ? 'rgba(180,122,20,0.35)' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 64, 64, canvas.width - 128, canvas.height - 128, 24);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accentHex;
      ctx.font = '700 22px sans-serif';
      ctx.fillText((isFr ? preset.eyebrowFr : preset.eyebrow).toUpperCase(), 450, 210);

      ctx.fillStyle = theme.textHex;
      ctx.font = '800 62px sans-serif';
      ctx.fillText((eventTitle || preset.title).slice(0, 28), 450, 390);

      if (countdownLabel) {
        ctx.fillStyle = theme.accentHex;
        drawRoundedRect(ctx, 310, 445, 280, 52, 26);
        ctx.fill();
        ctx.fillStyle = isLightTheme ? '#ffffff' : '#14123a';
        ctx.font = '800 22px sans-serif';
        ctx.fillText(countdownLabel, 450, 479);
      }

      ctx.fillStyle = theme.textHex;
      ctx.font = '700 32px sans-serif';
      ctx.fillText(`${formattedDate}${eventTime ? `  ·  ${eventTime}` : ''}`, 450, 610);

      ctx.fillStyle = isLightTheme ? '#4a4770' : '#dcd9ff';
      ctx.font = '600 26px sans-serif';
      ctx.fillText((venue || '').slice(0, 46), 450, 680);

      if (dressNote) {
        ctx.font = '500 23px sans-serif';
        ctx.fillText(dressNote.slice(0, 58), 450, 770);
      }

      ctx.fillStyle = theme.accentHex;
      ctx.font = '800 26px sans-serif';
      ctx.fillText(`RSVP: ${rsvpPhone || '+233 53 771 4873'}`, 450, 910);

      ctx.fillStyle = isLightTheme ? '#6d6891' : 'rgba(255,255,255,0.6)';
      ctx.font = '600 18px sans-serif';
      ctx.fillText('Preview draft · Designed by Smart Don Graphics', 450, 1020);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartdon-invite-preview-${preset.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2200);
    } catch {
      // Ignore canvas error
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    `Hello Smart Don! I previewed my ${preset.label} digital invitation and would love you to design the final HD card & RSVP poster:\n${rsvpMessage}\nTheme: ${theme.label}`,
  );

  return (
    <section id="event-invite" className="py-12 sm:py-16 bg-white/60 dark:bg-[#121034]/60 border-y border-[#d8d3f5]/60 dark:border-[#2d2a6b]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-[68ch] mb-8">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
            {isFr ? 'Cartes d’invitation numériques' : 'Digital Invite & RSVP Previewer'}
          </p>
          <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
            {isFr
              ? 'Aperçu instantané de votre invitation'
              : 'Preview your event invite before we design it'}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd]">
            {isFr
              ? 'Testez votre titre, la date, le lieu et le thème pour mariages, anniversaires, baptêmes et conférences.'
              : 'Try your event title, date, venue, and countdown style for weddings, birthdays, naming ceremonies, or church programs.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-6 lg:gap-8 items-start">
          {/* Controls */}
          <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-7 space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd] mb-2">
                {isFr ? 'Type d’événement' : 'Event type'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {EVENT_PRESETS.map((p) => {
                  const active = presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectPreset(p.id)}
                      className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff]'
                      }`}
                    >
                      {isFr ? p.labelFr : p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Titre / Noms' : 'Event Title / Names'}
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  maxLength={50}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Date' : 'Event date'}
                </label>
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Heure' : 'Start time'}
                </label>
                <input
                  type="time"
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Lieu / Adresse' : 'Venue / Location'}
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  maxLength={70}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Note / Tenue' : 'Dress code / Short note'}
                </label>
                <input
                  type="text"
                  value={dressNote}
                  onChange={(e) => setDressNote(e.target.value)}
                  maxLength={80}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Contact RSVP' : 'RSVP Phone / WhatsApp'}
                </label>
                <input
                  type="text"
                  value={rsvpPhone}
                  onChange={(e) => setRsvpPhone(e.target.value)}
                  maxLength={32}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd] mb-2">
                {isFr ? 'Style de carte' : 'Invitation theme'}
              </p>
              <div className="flex flex-wrap gap-2">
                {INVITE_THEMES.map((t) => {
                  const active = themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setThemeId(t.id)}
                      className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-full border text-xs font-bold cursor-pointer ${
                        active
                          ? 'border-[#ff3d81] bg-[#ff3d81]/10 text-[#14123a] dark:text-white'
                          : 'border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#5b5880] dark:text-[#b3afdd]'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full border border-black/15 ${t.swatch}`} />
                      <span>{isFr ? t.labelFr : t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadPreview}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] text-xs font-bold text-[#14123a] dark:text-white hover:border-[#ff3d81] cursor-pointer"
              >
                {downloaded ? <Check className="w-3.5 h-3.5 text-[#1faa59]" /> : <Download className="w-3.5 h-3.5" />}
                <span>
                  {downloaded
                    ? isFr
                      ? 'Enregistré !'
                      : 'Saved PNG!'
                    : isFr
                      ? 'Télécharger aperçu'
                      : 'Save Preview PNG'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyRsvp()}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] text-xs font-bold text-[#14123a] dark:text-white hover:border-[#ff3d81] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#1faa59]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isFr ? 'Texte copié' : 'Copied RSVP') : isFr ? 'Copier le texte' : 'Copy RSVP text'}</span>
              </button>
            </div>
          </div>

          {/* Live Invitation Card Preview */}
          <div className="space-y-4">
            <div
              className={`rounded-3xl bg-gradient-to-br ${theme.bgClass} p-6 sm:p-8 shadow-2xl border border-[#d8d3f5]/40 relative overflow-hidden`}
              style={{ color: theme.textHex }}
            >
              <div
                className="rounded-2xl border p-6 sm:p-8 text-center space-y-5"
                style={{ borderColor: `${theme.borderHex}66` }}
              >
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase" style={{ color: theme.accentHex }}>
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isFr ? preset.eyebrowFr : preset.eyebrow}</span>
                </div>

                <h3 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.08] tracking-tight break-words">
                  {eventTitle.trim() || preset.title}
                </h3>

                {countdownLabel && (
                  <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold tabular-nums" style={{ backgroundColor: theme.accentHex, color: isLightTheme ? '#ffffff' : '#14123a' }}>
                    <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{countdownLabel}</span>
                  </div>
                )}

                <div className={`space-y-2 text-sm sm:text-base pt-2 border-t border-current/15 ${isLightTheme ? 'text-[#3b3766]' : 'text-white/90'}`}>
                  <p className="inline-flex items-center justify-center gap-2 font-bold">
                    <Calendar className="w-4 h-4 shrink-0" style={{ color: theme.accentHex }} aria-hidden="true" />
                    <span>
                      {formattedDate}
                      {eventTime ? ` · ${eventTime}` : ''}
                    </span>
                  </p>
                  <p className="flex items-center justify-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 shrink-0" style={{ color: theme.accentHex }} aria-hidden="true" />
                    <span>{venue || (isFr ? 'Lieu à confirmer' : 'Venue TBD')}</span>
                  </p>
                </div>

                {dressNote.trim() && (
                  <p className={`text-xs sm:text-sm italic leading-relaxed max-w-[38ch] mx-auto ${isLightTheme ? 'text-[#5b5880]' : 'text-white/80'}`}>
                    {dressNote}
                  </p>
                )}

                <div className="pt-3 border-t border-current/15">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: theme.accentHex }}>
                    RSVP · {rsvpPhone || '+233 53 771 4873'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Commander cette carte' : 'Order final HD invite'}</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  onStartBriefWithContext(
                    `Digital Event Invite (${preset.label}): ${eventTitle} · ${formattedDate}${eventTime ? ` ${eventTime}` : ''} · ${venue} · Theme: ${theme.label}`,
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:opacity-90 text-white dark:text-[#14123a] text-sm font-bold transition-opacity cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Envoyer au brief' : 'Attach to brief'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
