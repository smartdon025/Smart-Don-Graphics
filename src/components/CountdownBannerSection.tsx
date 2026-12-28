import { useState } from 'react';
import {
  Check,
  Clock,
  Download,
  FileText,
  MessageCircle,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

const COUNTDOWN_CHIPS = [
  { id: '7', num: '7', label: 'DAYS TO GO', labelFr: 'JOURS RESTANTS' },
  { id: '3', num: '3', label: 'DAYS TO GO', labelFr: 'JOURS RESTANTS' },
  { id: '1', num: '1', label: 'DAY · TOMORROW!', labelFr: 'DEMAIN !' },
  { id: '0', num: 'TODAY', label: 'IT’S FINALLY HERE!', labelFr: 'C’EST AUJOURD’HUI !' },
];

const STATUS_THEMES = [
  { id: 'royal', label: 'Midnight Gold', bg: 'from-[#14123a] via-[#2b1f75] to-[#110f33]', hex: '#14123a', accent: '#ffb400' },
  { id: 'pink', label: 'Hot Pink', bg: 'from-[#3d0a27] via-[#8c1650] to-[#ff3d81]', hex: '#6e1441', accent: '#ffd166' },
  { id: 'teal', label: 'Emerald', bg: 'from-[#092b21] via-[#125440] to-[#1faa59]', hex: '#0d3e30', accent: '#f6d365' },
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

interface CountdownBannerSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function CountdownBannerSection({
  lang = 'en',
  onStartBriefWithContext,
}: CountdownBannerSectionProps) {
  const isFr = lang === 'fr';
  const [chipId, setChipId] = useState('3');
  const [eventTitle, setEventTitle] = useState('Tamale Glow Concert');
  const [subtitle, setSubtitle] = useState('Sat 28 Nov · 7:00 PM · Jubilee Park');
  const [ctaText, setCtaText] = useState('GET TICKETS NOW');
  const [themeId, setThemeId] = useState(STATUS_THEMES[0].id);
  const [downloaded, setDownloaded] = useState(false);

  const chip = COUNTDOWN_CHIPS.find((c) => c.id === chipId) ?? COUNTDOWN_CHIPS[1];
  const theme = STATUS_THEMES.find((t) => t.id === themeId) ?? STATUS_THEMES[0];

  const handleDownloadStatus = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 1280;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = theme.hex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Decorative ring
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(360, 480, 220, 0, Math.PI * 2);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accent;
      ctx.font = '800 24px sans-serif';
      ctx.fillText(isFr ? 'COMPTE À REBOURS' : 'COUNTDOWN', 360, 260);

      ctx.fillStyle = '#ffffff';
      ctx.font = chip.num.length > 2 ? '800 108px sans-serif' : '800 210px sans-serif';
      ctx.fillText(chip.num, 360, chip.num.length > 2 ? 515 : 548);

      ctx.fillStyle = theme.accent;
      ctx.font = '800 32px sans-serif';
      ctx.fillText(isFr ? chip.labelFr : chip.label, 360, 628);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 50px sans-serif';
      ctx.fillText((eventTitle.trim() || 'YOUR EVENT').slice(0, 22), 360, 810);

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '600 24px sans-serif';
      ctx.fillText((subtitle.trim() || '').slice(0, 38), 360, 875);

      ctx.fillStyle = theme.accent;
      drawRoundedRect(ctx, 180, 960, 360, 68, 34);
      ctx.fill();
      ctx.fillStyle = '#14123a';
      ctx.font = '800 24px sans-serif';
      ctx.fillText((ctaText.trim() || 'JOIN US').toUpperCase().slice(0, 22), 360, 1003);

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '600 18px sans-serif';
      ctx.fillText('Smart Don Graphics', 360, 1185);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartdon-countdown-${chip.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2200);
    } catch {
      // Ignore canvas error
    }
  };

  const summary = `Event Countdown Status Pack (7/3/1/Today): ${eventTitle} · ${subtitle} — WhatsApp Status & IG Story sizes`;
  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I’d like a custom Countdown Status Pack (7 days, 3 days, Tomorrow & Today) for "${eventTitle}" (${subtitle}).`,
  );

  return (
    <section id="countdown-maker" className="py-12 sm:py-16 bg-white/60 dark:bg-[#121034]/60 border-y border-[#d8d3f5]/60 dark:border-[#2d2a6b]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 items-center">
          <div className="space-y-5">
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2 inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Statuts compte à rebours' : 'Event Countdown Status Maker'}</span>
              </p>
              <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
                {isFr
                  ? 'Créez vos visuels “J-3”, “Demain” et “Aujourd’hui”'
                  : 'Create instant hype graphics for WhatsApp Status'}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {COUNTDOWN_CHIPS.map((c) => {
                const active = c.id === chipId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setChipId(c.id)}
                    className={`min-h-[40px] px-4 rounded-full border text-xs font-extrabold cursor-pointer ${
                      active
                        ? 'bg-[#ff3d81] text-white border-[#ff3d81]'
                        : 'bg-white dark:bg-[#1a1850] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#14123a] dark:text-white'
                    }`}
                  >
                    {c.num === 'TODAY'
                      ? isFr
                        ? 'Aujourd’hui'
                        : 'Today!'
                      : c.num === '1'
                        ? isFr
                          ? 'Demain'
                          : 'Tomorrow'
                        : isFr
                          ? `J-${c.num}`
                          : `${c.num} Days Left`}
                  </button>
                );
              })}
            </div>

            <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 space-y-3">
              <input
                type="text"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                maxLength={32}
                placeholder={isFr ? 'Nom de l’événement' : 'Event name'}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
              />
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                maxLength={44}
                placeholder={isFr ? 'Date, heure et lieu' : 'Date, time & venue'}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
              />
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  maxLength={22}
                  placeholder={isFr ? 'Appel à l’action' : 'Call to action'}
                  className="flex-1 min-w-[160px] min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
                />
                <div className="flex items-center gap-1.5">
                  {STATUS_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-label={t.label}
                      aria-pressed={themeId === t.id}
                      onClick={() => setThemeId(t.id)}
                      className={`w-9 h-9 rounded-full bg-gradient-to-br ${t.bg} border-2 cursor-pointer ${
                        themeId === t.id ? 'border-[#ffb400] scale-110' : 'border-white/70'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadStatus}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs sm:text-sm font-bold cursor-pointer"
              >
                {downloaded ? <Check className="w-4 h-4 text-[#1faa59]" /> : <Download className="w-4 h-4" />}
                <span>{downloaded ? (isFr ? 'Enregistré !' : 'Saved Status!') : isFr ? 'Télécharger 9:16 PNG' : 'Save Status PNG'}</span>
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Pack compte à rebours' : 'Order full countdown pack'}</span>
              </a>
              <button
                type="button"
                onClick={() => onStartBriefWithContext(summary)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm font-semibold text-[#14123a] dark:text-white cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Brief' : 'Attach to brief'}</span>
              </button>
            </div>
          </div>

          {/* 9:16 Status Preview */}
          <div className="flex justify-center">
            <div
              className={`w-full max-w-[270px] aspect-[9/16] rounded-[2rem] bg-gradient-to-b ${theme.bg} text-white shadow-2xl border-4 border-white/20 p-6 flex flex-col items-center justify-center text-center gap-4 relative overflow-hidden`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full border-[12px] border-white/10"
              />
              <p className="text-[11px] font-extrabold uppercase tracking-[0.22em]" style={{ color: theme.accent }}>
                {isFr ? 'COMPTE À REBOURS' : 'COUNTDOWN'}
              </p>
              <p
                className={`font-display font-extrabold leading-none tracking-tight ${
                  chip.num.length > 2 ? 'text-5xl' : 'text-8xl'
                }`}
              >
                {chip.num}
              </p>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em]" style={{ color: theme.accent }}>
                {isFr ? chip.labelFr : chip.label}
              </p>
              <div className="space-y-1.5 pt-3 border-t border-white/15 w-full">
                <p className="font-display text-2xl font-extrabold leading-tight break-words">
                  {eventTitle.trim() || 'Your Event'}
                </p>
                <p className="text-xs text-white/85">{subtitle}</p>
              </div>
              <span
                className="mt-1 inline-flex px-5 py-2 rounded-full text-xs font-extrabold text-[#14123a]"
                style={{ backgroundColor: theme.accent }}
              >
                {ctaText.trim() || 'JOIN US'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
