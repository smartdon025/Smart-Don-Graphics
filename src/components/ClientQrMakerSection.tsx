import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Download,
  FileText,
  Globe,
  MessageCircle,
  QrCode,
  Type,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

type QrMode = 'whatsapp' | 'url' | 'text';

const QR_COLORS = [
  { id: 'indigo', label: 'Royal Indigo', hex: '#14123a', swatch: 'bg-[#14123a]' },
  { id: 'pink', label: 'Studio Pink', hex: '#c81e5d', swatch: 'bg-[#c81e5d]' },
  { id: 'emerald', label: 'Deep Emerald', hex: '#0d4a34', swatch: 'bg-[#0d4a34]' },
  { id: 'blue', label: 'Electric Blue', hex: '#2623a8', swatch: 'bg-[#2623a8]' },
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

function normalizeSafeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://example.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

interface ClientQrMakerSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function ClientQrMakerSection({
  lang = 'en',
  onStartBriefWithContext,
}: ClientQrMakerSectionProps) {
  const isFr = lang === 'fr';
  const [mode, setMode] = useState<QrMode>('whatsapp');
  const [phone, setPhone] = useState('+233 53 771 4873');
  const [waMessage, setWaMessage] = useState('Hello! I scanned your QR code.');
  const [websiteUrl, setWebsiteUrl] = useState('instagram.com/smartdon025');
  const [plainText, setPlainText] = useState('Welcome to our shop — ask for today’s specials!');
  const [caption, setCaption] = useState('SCAN TO CHAT');
  const [colorHex, setColorHex] = useState(QR_COLORS[0].hex);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloaded, setDownloaded] = useState(false);

  const payload = useMemo(() => {
    if (mode === 'whatsapp') {
      const digits = phone.replace(/\D+/g, '') || '233537714873';
      const msg = waMessage.trim();
      return msg
        ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/${digits}`;
    }
    if (mode === 'url') {
      return normalizeSafeUrl(websiteUrl);
    }
    return plainText.trim() || 'Smart Don Graphics';
  }, [mode, phone, waMessage, websiteUrl, plainText]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: colorHex, light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [payload, colorHex]);

  const handleDownloadCard = () => {
    if (!qrDataUrl) return;
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 760;
        canvas.height = 920;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = colorHex;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#ffffff';
        drawRoundedRect(ctx, 70, 70, 620, 660, 40);
        ctx.fill();

        ctx.drawImage(img, 120, 110, 520, 520);

        ctx.textAlign = 'center';
        ctx.fillStyle = colorHex;
        ctx.font = '800 34px sans-serif';
        ctx.fillText((caption.trim() || 'SCAN ME').toUpperCase().slice(0, 22), 380, 690);

        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.font = '600 22px sans-serif';
        ctx.fillText(
          mode === 'whatsapp'
            ? phone.trim().slice(0, 26)
            : mode === 'url'
              ? websiteUrl.trim().slice(0, 34)
              : 'Custom QR Code',
          380,
          815,
        );

        ctx.fillStyle = 'rgba(255,255,255,0.58)';
        ctx.font = '600 18px sans-serif';
        ctx.fillText('Created with Smart Don Graphics', 380, 862);

        const url = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = 'smartdon-client-qr.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setDownloaded(true);
        window.setTimeout(() => setDownloaded(false), 2200);
      } catch {
        // Ignore canvas error
      }
    };
    img.src = qrDataUrl;
  };

  const summary = `Custom QR Code (${mode}): "${caption || 'SCAN ME'}" · Target: ${payload.slice(0, 80)} — add to my flyer or business card`;
  const waShareUrl = buildWhatsAppUrl(
    `Hello Smart Don! I generated a custom QR code using your studio tool (${caption || 'SCAN ME'}). Please include it in my next flyer/business card design!`,
  );

  return (
    <section id="qr-maker" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-[65ch] mb-7">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#3a36ff] dark:text-[#ffb400] mb-2 inline-flex items-center gap-1.5">
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Générateur de QR Code client' : 'Client QR Code Maker'}</span>
          </p>
          <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
            {isFr
              ? 'Créez un QR Code gratuit pour vos flyers et cartes'
              : 'Create a free scannable QR code for your business'}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd]">
            {isFr
              ? 'Reliez vos clients directement à votre WhatsApp, menu, site web ou page Instagram en un scan.'
              : 'Send customers straight to your WhatsApp chat, menu, website, or Instagram page — ready to print on any flyer or card.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 lg:gap-8 items-center">
          <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-7 space-y-5">
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
                { id: 'url', label: isFr ? 'Lien / Menu' : 'Link / Menu', icon: Globe },
                { id: 'text', label: isFr ? 'Texte' : 'Text note', icon: Type },
              ] as const).map(({ id, label, icon: Icon }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setMode(id);
                      if (id === 'whatsapp') setCaption(isFr ? 'SCANNER WHATSAPP' : 'SCAN TO CHAT');
                      if (id === 'url') setCaption(isFr ? 'VOIR LE LIEN' : 'SCAN FOR MENU');
                      if (id === 'text') setCaption(isFr ? 'LIRE LA NOTE' : 'SCAN TO READ');
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            {mode === 'whatsapp' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Numéro WhatsApp (avec indicatif)' : 'WhatsApp number (with country code)'}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={24}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                    {isFr ? 'Message pré-rempli' : 'Pre-filled chat message'}
                  </label>
                  <input
                    type="text"
                    value={waMessage}
                    onChange={(e) => setWaMessage(e.target.value)}
                    maxLength={100}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                  />
                </div>
              </div>
            )}

            {mode === 'url' && (
              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Site web, Instagram ou lien menu' : 'Website, Instagram, or menu URL'}
                </label>
                <input
                  type="text"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  maxLength={160}
                  placeholder="https://yourbusiness.com"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white"
                />
              </div>
            )}

            {mode === 'text' && (
              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Texte court à afficher au scan' : 'Short message shown when scanned'}
                </label>
                <textarea
                  value={plainText}
                  onChange={(e) => setPlainText(e.target.value)}
                  maxLength={220}
                  rows={2}
                  className="w-full p-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#14123a] dark:text-white resize-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Texte sous le QR Code' : 'Sticker caption'}
                </label>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value.toUpperCase())}
                  maxLength={22}
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold text-[#14123a] dark:text-white"
                />
              </div>

              <div className="flex items-center gap-2 pb-0.5">
                {QR_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    aria-pressed={colorHex === c.hex}
                    onClick={() => setColorHex(c.hex)}
                    className={`w-9 h-9 rounded-full ${c.swatch} border-2 cursor-pointer transition-transform ${
                      colorHex === c.hex ? 'border-[#ffb400] scale-110' : 'border-white/70'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadCard}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs sm:text-sm font-bold cursor-pointer hover:opacity-90"
              >
                {downloaded ? <Check className="w-4 h-4 text-[#1faa59]" /> : <Download className="w-4 h-4" />}
                <span>{downloaded ? (isFr ? 'Téléchargé !' : 'Saved PNG!') : isFr ? 'Télécharger PNG' : 'Download QR PNG'}</span>
              </button>
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Utiliser sur un flyer' : 'Put on my flyer'}</span>
              </a>
              <button
                type="button"
                onClick={() => onStartBriefWithContext(summary)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm font-semibold text-[#14123a] dark:text-white hover:border-[#ff3d81] cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Envoyer au brief' : 'Attach to brief'}</span>
              </button>
            </div>
          </div>

          {/* Live Sticker Preview */}
          <div className="flex justify-center">
            <div
              className="w-full max-w-[300px] rounded-3xl p-6 text-center shadow-2xl space-y-4"
              style={{ backgroundColor: colorHex }}
            >
              <div className="bg-white rounded-2xl p-4 shadow-md space-y-2.5">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Generated scannable QR code preview"
                    className="w-full aspect-square object-contain rounded-lg"
                  />
                ) : (
                  <div className="w-full aspect-square rounded-lg bg-[#f4f1ff] animate-pulse" />
                )}
                <p
                  className="font-display text-lg font-extrabold tracking-wide truncate"
                  style={{ color: colorHex }}
                >
                  {caption.trim() || 'SCAN ME'}
                </p>
              </div>
              <p className="text-xs font-semibold text-white/90 truncate">
                {mode === 'whatsapp'
                  ? phone
                  : mode === 'url'
                    ? websiteUrl
                    : isFr
                      ? 'Note prête à scanner'
                      : 'Ready to scan'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
