import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import { SITE, buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface ShareStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: AppLang;
}

const SHARE_COPY = {
  en: {
    eyebrow: 'Scan or share anywhere',
    title: 'Smart Don Studio QR Code',
    subtitle: 'Print this QR card on flyers, banners, or shop counters, or share the link straight to WhatsApp.',
    closeLabel: 'Close share modal',
    scanNote: 'Point any iPhone or Android camera to open our portfolio & booking studio instantly.',
    downloadBtn: 'Download printable QR card',
    downloaded: 'QR card saved!',
    copyBtn: 'Copy link',
    copied: 'Link copied',
    shareBtn: 'Share app',
    whatsappBtn: 'Send on WhatsApp',
    shareText: 'Check out Smart Don Graphics — custom flyers, logos, business cards & banners delivered worldwide in 24 hrs:',
  },
  fr: {
    eyebrow: 'Scanner ou partager partout',
    title: 'Code QR Smart Don Studio',
    subtitle: 'Imprimez cette carte QR sur vos flyers, bannières ou comptoir, ou envoyez le lien sur WhatsApp.',
    closeLabel: 'Fermer le partage',
    scanNote: 'Scannez avec la caméra d’un iPhone ou Android pour ouvrir notre portfolio et commander.',
    downloadBtn: 'Télécharger la carte QR',
    downloaded: 'Carte QR enregistrée !',
    copyBtn: 'Copier le lien',
    copied: 'Lien copié',
    shareBtn: 'Partager l’app',
    whatsappBtn: 'Envoyer sur WhatsApp',
    shareText: 'Découvrez Smart Don Graphics — flyers, logos, cartes de visite et bannières livrés partout en 24 h :',
  },
};

export function ShareStudioModal({
  isOpen,
  onClose,
  lang = 'en',
}: ShareStudioModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://smartdongraphics.studio';
    return `${window.location.origin}${window.location.pathname}`;
  }, []);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    setDownloaded(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    void QRCode.toCanvas(canvasRef.current, shareUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#14123a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    }).catch(() => {});
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const copy = SHARE_COPY[lang];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: SITE.fullName,
        text: copy.shareText,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleDownloadQrCard = async () => {
    try {
      const card = document.createElement('canvas');
      card.width = 900;
      card.height = 1140;
      const ctx = card.getContext('2d');
      if (!ctx) return;

      // Deep studio indigo background
      const grad = ctx.createLinearGradient(0, 0, 900, 1140);
      grad.addColorStop(0, '#0e0c2b');
      grad.addColorStop(0.55, '#14123a');
      grad.addColorStop(1, '#262163');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 900, 1140);

      // Gold accent bar at top
      ctx.fillStyle = '#ffb400';
      ctx.fillRect(0, 0, 900, 18);

      // Studio headline
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb400';
      ctx.font = '700 24px sans-serif';
      ctx.fillText('WORLDWIDE GRAPHIC DESIGN STUDIO', 450, 108);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 58px sans-serif';
      ctx.fillText(SITE.fullName, 450, 182);

      ctx.fillStyle = '#d4d0ff';
      ctx.font = '500 26px sans-serif';
      ctx.fillText('Flyers · Logos · Business Cards · Banners', 450, 232);

      // Rounded white QR container (universal Safari/iOS compatibility)
      ctx.fillStyle = '#ffffff';
      const qrBoxX = 165;
      const qrBoxY = 285;
      const qrBoxSize = 570;
      const qrRadius = 36;
      ctx.beginPath();
      ctx.moveTo(qrBoxX + qrRadius, qrBoxY);
      ctx.lineTo(qrBoxX + qrBoxSize - qrRadius, qrBoxY);
      ctx.quadraticCurveTo(qrBoxX + qrBoxSize, qrBoxY, qrBoxX + qrBoxSize, qrBoxY + qrRadius);
      ctx.lineTo(qrBoxX + qrBoxSize, qrBoxY + qrBoxSize - qrRadius);
      ctx.quadraticCurveTo(qrBoxX + qrBoxSize, qrBoxY + qrBoxSize, qrBoxX + qrBoxSize - qrRadius, qrBoxY + qrBoxSize);
      ctx.lineTo(qrBoxX + qrRadius, qrBoxY + qrBoxSize);
      ctx.quadraticCurveTo(qrBoxX, qrBoxY + qrBoxSize, qrBoxX, qrBoxY + qrBoxSize - qrRadius);
      ctx.lineTo(qrBoxX, qrBoxY + qrRadius);
      ctx.quadraticCurveTo(qrBoxX, qrBoxY, qrBoxX + qrRadius, qrBoxY);
      ctx.closePath();
      ctx.fill();

      // Render high-res QR code onto offscreen canvas
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, shareUrl, {
        width: 500,
        margin: 1,
        color: { dark: '#14123a', light: '#ffffff' },
        errorCorrectionLevel: 'H',
      });
      ctx.drawImage(qrCanvas, qrBoxX + 35, qrBoxY + 35, 500, 500);

      // Callout footer
      ctx.fillStyle = '#ffb400';
      ctx.font = '800 32px sans-serif';
      ctx.fillText('Scan to view portfolio & order', 450, 932);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 28px sans-serif';
      ctx.fillText(`WhatsApp: ${SITE.whatsappFormatted}`, 450, 990);

      ctx.fillStyle = '#b9b4f0';
      ctx.font = '500 21px sans-serif';
      ctx.fillText('Tamale, Ghana · 24-Hour Global Delivery', 450, 1044);

      // Pink bottom accent line
      ctx.fillStyle = '#ff3d81';
      ctx.fillRect(0, 1122, 900, 18);

      const link = document.createElement('a');
      link.download = 'smart-don-graphics-qr-card.png';
      link.href = card.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2500);
    } catch {
      // Ignore canvas error
    }
  };

  const whatsappUrl = buildWhatsAppUrl(`${copy.shareText}\n${shareUrl}`);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top,0px))] px-0 pb-0 sm:p-4 overscroll-contain"
    >
      <div className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 text-[#ffb400] shrink-0">
              <QrCode className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ffb400]">
                {copy.eyebrow}
              </p>
              <h3 className="font-display text-lg font-extrabold truncate leading-tight">
                {copy.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-full hover:bg-white/10 text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:pb-6 space-y-4 text-center">
          <p className="text-xs sm:text-sm text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
            {copy.subtitle}
          </p>

          {/* Branded QR Preview */}
          <div className="rounded-2xl bg-gradient-to-br from-[#14123a] via-[#1f1c59] to-[#3a36ff] p-5 text-white shadow-lg flex flex-col items-center gap-3">
            <div className="bg-white p-2.5 rounded-2xl shadow-md">
              <canvas
                ref={canvasRef}
                aria-label="Scannable QR code for Smart Don Graphics"
                className="block w-[196px] h-[196px]"
              />
            </div>
            <div>
              <p className="font-display text-base font-extrabold text-white">
                {SITE.fullName}
              </p>
              <p className="text-xs text-[#dcd9ff] mt-0.5 tabular-nums">
                WhatsApp: {SITE.whatsappFormatted}
              </p>
            </div>
            <p className="text-[11px] text-[#ffb400] max-w-[32ch] leading-snug">
              {copy.scanNote}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void handleDownloadQrCard()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#14123a] hover:bg-[#3a36ff] dark:bg-[#ffb400] dark:hover:bg-[#ff3d81] text-white dark:text-[#14123a] dark:hover:text-white font-bold text-sm transition-colors cursor-pointer"
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.downloaded}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.downloadBtn}</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#ff3d81] text-xs sm:text-sm font-semibold text-[#14123a] dark:text-white cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#1faa59] shrink-0" aria-hidden="true" />
                    <span>{copy.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{copy.copyBtn}</span>
                  </>
                )}
              </button>

              {canNativeShare ? (
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.shareBtn}</span>
                </button>
              ) : (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{copy.whatsappBtn}</span>
                </a>
              )}
            </div>

            {canNativeShare && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.whatsappBtn}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
