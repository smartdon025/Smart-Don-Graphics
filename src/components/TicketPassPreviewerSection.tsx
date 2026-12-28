import { useState } from 'react';
import {
  Calendar,
  Check,
  Download,
  FileText,
  MapPin,
  MessageCircle,
  Ticket,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { CurrencyRates, DisplayCurrency, formatPrimaryPrice } from '../utils/currencyPreview';
import { AppLang } from '../utils/i18n';

interface TicketTier {
  id: 'regular' | 'vip' | 'early';
  label: string;
  labelFr: string;
  defaultPriceGhs: number;
  bgClass: string;
  bgHex: string;
  accentHex: string;
  textHex: string;
}

const TICKET_TIERS: TicketTier[] = [
  {
    id: 'vip',
    label: 'VIP Access',
    labelFr: 'Accès VIP',
    defaultPriceGhs: 250,
    bgClass: 'from-[#14123a] via-[#272063] to-[#0f0d2b]',
    bgHex: '#14123a',
    accentHex: '#ffb400',
    textHex: '#ffffff',
  },
  {
    id: 'regular',
    label: 'Regular Pass',
    labelFr: 'Billet Standard',
    defaultPriceGhs: 100,
    bgClass: 'from-[#3a36ff] via-[#5a29c7] to-[#ff3d81]',
    bgHex: '#3a36ff',
    accentHex: '#ffe07d',
    textHex: '#ffffff',
  },
  {
    id: 'early',
    label: 'Early Bird',
    labelFr: 'Tarif Anticipé',
    defaultPriceGhs: 75,
    bgClass: 'from-[#0d3b2e] via-[#135c47] to-[#0a291f]',
    bgHex: '#0d3b2e',
    accentHex: '#7ef0a8',
    textHex: '#ffffff',
  },
];

const BARCODE_WIDTHS = [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1];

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

interface TicketPassPreviewerSectionProps {
  displayCurrency?: DisplayCurrency;
  currencyRates?: CurrencyRates;
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function TicketPassPreviewerSection({
  displayCurrency = 'GHS',
  currencyRates,
  lang = 'en',
  onStartBriefWithContext,
}: TicketPassPreviewerSectionProps) {
  const isFr = lang === 'fr';
  const [tierId, setTierId] = useState<'regular' | 'vip' | 'early'>('vip');
  const [eventName, setEventName] = useState('Tamale Glow Festival');
  const [dateLabel, setDateLabel] = useState('SAT 28 NOV · 7:00 PM');
  const [venue, setVenue] = useState('Alieu Mahama Sports Stadium');
  const [priceGhs, setPriceGhs] = useState('250');
  const [gateSeat, setGateSeat] = useState('GATE A · ROW 2');
  const [serialCode, setSerialCode] = useState('SDG-2026-0419');
  const [downloaded, setDownloaded] = useState(false);

  const tier = TICKET_TIERS.find((t) => t.id === tierId) ?? TICKET_TIERS[0];
  const numericPrice = Math.max(0, Number(priceGhs) || 0);
  const formattedPrice =
    numericPrice > 0
      ? formatPrimaryPrice(numericPrice, displayCurrency, currencyRates)
      : isFr
        ? 'ENTRÉE LIBRE'
        : 'FREE ENTRY';

  const handleSelectTier = (next: TicketTier) => {
    setTierId(next.id);
    setPriceGhs(String(next.defaultPriceGhs));
  };

  const handleDownloadTicket = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 460;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#f4f1ff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Main ticket body
      ctx.fillStyle = tier.bgHex;
      drawRoundedRect(ctx, 40, 40, 1000, 380, 32);
      ctx.fill();

      // Perforation divider line
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(770, 56);
      ctx.lineTo(770, 404);
      ctx.stroke();
      ctx.setLineDash([]);

      // Left content
      ctx.textAlign = 'left';
      ctx.fillStyle = tier.accentHex;
      ctx.font = '800 22px sans-serif';
      ctx.fillText((isFr ? tier.labelFr : tier.label).toUpperCase(), 86, 118);

      ctx.fillStyle = tier.textHex;
      ctx.font = '800 50px sans-serif';
      ctx.fillText((eventName.trim() || 'YOUR EVENT').slice(0, 26), 86, 200);

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '700 24px sans-serif';
      ctx.fillText((dateLabel || '').slice(0, 34), 86, 268);
      ctx.font = '500 22px sans-serif';
      ctx.fillText((venue || '').slice(0, 42), 86, 310);

      ctx.fillStyle = tier.accentHex;
      ctx.font = '800 32px sans-serif';
      ctx.fillText(formattedPrice, 86, 376);

      // Right stub
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '700 18px sans-serif';
      ctx.fillText((gateSeat || 'GENERAL').toUpperCase().slice(0, 18), 905, 118);

      // Simulated barcode block
      ctx.fillStyle = '#ffffff';
      drawRoundedRect(ctx, 815, 146, 180, 180, 18);
      ctx.fill();
      let bx = 832;
      ctx.fillStyle = '#14123a';
      for (const w of BARCODE_WIDTHS) {
        const barW = w * 3;
        ctx.fillRect(bx, 174, barW, 120);
        bx += barW + 3;
        if (bx > 978) break;
      }

      ctx.fillStyle = tier.accentHex;
      ctx.font = '700 18px monospace';
      ctx.fillText((serialCode || 'SDG-0001').slice(0, 16), 905, 368);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartdon-ticket-${tier.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2200);
    } catch {
      // Ignore canvas error
    }
  };

  const summary = `Event Ticket / VIP Pass (${tier.label}): ${eventName} · ${dateLabel} · ${venue} · Price: ${formattedPrice} · ${gateSeat}`;
  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I previewed my ${tier.label} event ticket and want you to design the final print & digital numbered tickets:\n- Event: ${eventName}\n- Date: ${dateLabel}\n- Venue: ${venue}\n- Ticket Price: ${formattedPrice}\n- Gate/Seat: ${gateSeat}`,
  );

  return (
    <section id="ticket-maker" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#3a36ff] dark:text-[#ffb400] mb-2 inline-flex items-center gap-1.5">
              <Ticket className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Billetterie & Pass VIP' : 'Event Ticket & VIP Pass Maker'}</span>
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Créez un aperçu de vos billets avant impression'
                : 'Preview tear-off tickets & VIP event passes'}
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] self-start md:self-auto">
            {TICKET_TIERS.map((t) => {
              const active = t.id === tierId;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectTier(t)}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                      : 'text-[#5b5880] dark:text-[#b3afdd]'
                  }`}
                >
                  {isFr ? t.labelFr : t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Tear-Off Ticket Visual */}
        <div
          className={`rounded-3xl bg-gradient-to-br ${tier.bgClass} text-white shadow-2xl border border-white/15 overflow-hidden mb-6`}
        >
          <div className="grid grid-cols-1 md:grid-cols-[1fr_240px]">
            <div className="p-6 sm:p-8 flex flex-col justify-between gap-5 relative">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.14em]"
                  style={{ backgroundColor: tier.accentHex, color: '#14123a' }}
                >
                  {isFr ? tier.labelFr : tier.label}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-widest text-white/75">
                  {isFr ? 'Billet numéroté' : 'Admit One'}
                </span>
              </div>

              <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.04] break-words">
                {eventName.trim() || 'Your Event Name'}
              </h3>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/20">
                <div className="space-y-1 text-xs sm:text-sm text-white/90">
                  <p className="inline-flex items-center gap-1.5 font-bold">
                    <Calendar className="w-4 h-4 shrink-0" style={{ color: tier.accentHex }} aria-hidden="true" />
                    <span>{dateLabel || 'Date TBD'}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 shrink-0" style={{ color: tier.accentHex }} aria-hidden="true" />
                    <span>{venue || 'Venue TBD'}</span>
                  </p>
                </div>
                <p
                  className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums"
                  style={{ color: tier.accentHex }}
                >
                  {formattedPrice}
                </p>
              </div>
            </div>

            {/* Perforated Right Stub */}
            <div className="border-t-2 md:border-t-0 md:border-l-2 border-dashed border-white/35 bg-black/20 p-6 flex flex-col items-center justify-center gap-3 text-center">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/85">
                {gateSeat || 'GENERAL ENTRY'}
              </p>
              <div className="bg-white rounded-xl p-3 flex items-stretch gap-[2px] h-16">
                {BARCODE_WIDTHS.map((w, i) => (
                  <span
                    key={i}
                    className="bg-[#14123a] inline-block h-full"
                    style={{ width: `${w * 2}px` }}
                  />
                ))}
              </div>
              <p className="font-mono text-xs font-bold tracking-wider tabular-nums" style={{ color: tier.accentHex }}>
                {serialCode || 'SDG-0001'}
              </p>
            </div>
          </div>
        </div>

        {/* Inputs + Actions */}
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Nom de l’événement' : 'Event name'}
              </label>
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                maxLength={40}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Date & heure' : 'Date & time'}
              </label>
              <input
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                maxLength={36}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Lieu' : 'Venue'}
              </label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                maxLength={48}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Prix billet (GH₵)' : 'Ticket price (GH₵)'}
              </label>
              <input
                type="number"
                min={0}
                value={priceGhs}
                onChange={(e) => setPriceGhs(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Porte / Place' : 'Gate / Seat label'}
              </label>
              <input
                type="text"
                value={gateSeat}
                onChange={(e) => setGateSeat(e.target.value)}
                maxLength={24}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Code série' : 'Serial prefix'}
              </label>
              <input
                type="text"
                value={serialCode}
                onChange={(e) => setSerialCode(e.target.value.toUpperCase())}
                maxLength={18}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] font-mono text-sm text-[#14123a] dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] text-xs sm:text-sm font-bold text-[#14123a] dark:text-white hover:border-[#ff3d81] cursor-pointer"
            >
              {downloaded ? <Check className="w-4 h-4 text-[#1faa59]" /> : <Download className="w-4 h-4" />}
              <span>{downloaded ? (isFr ? 'Enregistré !' : 'Saved PNG!') : isFr ? 'Sauvegarder aperçu' : 'Save ticket PNG'}</span>
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Commander ces billets' : 'Order final tickets'}</span>
            </a>
            <button
              type="button"
              onClick={() => onStartBriefWithContext(summary)}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:opacity-90 text-white dark:text-[#14123a] text-xs sm:text-sm font-bold transition-opacity cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Envoyer au brief' : 'Attach to brief'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
