import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  MessageCircle,
  FileText,
  Bookmark,
  Share2,
  Check,
  Smartphone,
  Monitor,
  Frame,
  ShieldCheck,
  Layers,
  Copy,
  Download,
  ArrowLeft,
  Image as ImageIcon,
  ImagePlus,
} from 'lucide-react';
import { BriefData, PortfolioSample, SITE, buildWhatsAppUrl } from '../data/siteData';
import { generateTrackingCode, submitInquiryToStudio } from '../services/studioStore';
import { optimizePortfolioImage } from '../utils/imageOptimizer';
import { rememberTrackingCode } from './OrderTrackerSection';
import {
  canShareReferenceFiles,
  copyReferencePictureToClipboard,
  downloadReferencePicture,
  shareReferencePicture,
} from '../utils/referenceCard';
import { AppLang } from '../utils/i18n';

type MockupMode = 'flat' | 'phone' | 'billboard' | 'print';
export type LightboxViewMode = 'preview' | 'order';

const MOCKUP_OPTIONS: Array<{
  id: MockupMode;
  label: string;
  icon: typeof Layers;
}> = [
  { id: 'flat', label: 'Flat', icon: Layers },
  { id: 'phone', label: 'Phone', icon: Smartphone },
  { id: 'billboard', label: 'Billboard', icon: Monitor },
  { id: 'print', label: 'Framed', icon: Frame },
];

const DEADLINE_OPTIONS = [
  'Within 24 hours',
  'Same-day rush',
  'In 2–3 days',
] as const;

interface LightboxModalProps {
  samples: PortfolioSample[];
  activeIndex: number | null;
  initialMode?: LightboxViewMode;
  defaultMockup?: MockupMode;
  savedIds: number[];
  defaultClientName?: string | null;
  defaultBusinessName?: string;
  defaultClientPhone?: string;
  defaultDeadline?: (typeof DEADLINE_OPTIONS)[number];
  defaultFormatUse?: string;
  defaultIncludeBrandDna?: boolean;
  savedBrandDna?: string | null;
  lang?: AppLang;
  onToggleSave: (id: number) => void;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onStartBriefFromSample: (sample: PortfolioSample) => void;
  onOrderSubmitted?: (trackingCode: string) => void;
}

export function LightboxModal({
  samples,
  activeIndex,
  initialMode = 'preview',
  defaultMockup = 'flat',
  savedIds,
  defaultClientName,
  defaultBusinessName = '',
  defaultClientPhone = '',
  defaultDeadline = 'Within 24 hours',
  defaultFormatUse = 'Social media',
  defaultIncludeBrandDna = true,
  savedBrandDna,
  lang = 'en',
  onToggleSave,
  onClose,
  onChangeIndex,
  onStartBriefFromSample,
  onOrderSubmitted,
}: LightboxModalProps) {
  const isFr = lang === 'fr';
  const touchStartX = useRef<number | null>(null);
  const [imageError, setImageError] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [mockupMode, setMockupMode] = useState<MockupMode>(defaultMockup);
  const [viewMode, setViewMode] = useState<LightboxViewMode>(initialMode);

  // "Order Similar Design" form state
  const [clientName, setClientName] = useState(defaultClientName || '');
  const [clientPhone, setClientPhone] = useState(defaultClientPhone);
  const [occasionTitle, setOccasionTitle] = useState(defaultBusinessName);
  const [detailsText, setDetailsText] = useState('');
  const [deadline, setDeadline] = useState<(typeof DEADLINE_OPTIONS)[number]>(defaultDeadline);
  const [includeBrandDna, setIncludeBrandDna] = useState(defaultIncludeBrandDna);
  const [clientPhotoUrl, setClientPhotoUrl] = useState('');
  const [attachingPhoto, setAttachingPhoto] = useState(false);
  const [photoAttachError, setPhotoAttachError] = useState<string | null>(null);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);

  const [trackingCode, setTrackingCode] = useState(() => generateTrackingCode());
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [pictureStatus, setPictureStatus] = useState<string | null>(null);
  const [pictureBusy, setPictureBusy] = useState(false);
  const [pictureCopied, setPictureCopied] = useState(false);
  const [messageCopied, setMessageCopied] = useState(false);

  const canShareFiles = useMemo(() => canShareReferenceFiles(), []);
  const sample = activeIndex !== null ? samples[activeIndex] : null;

  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode, activeIndex]);

  useEffect(() => {
    setMockupMode(defaultMockup);
  }, [defaultMockup, activeIndex]);

  useEffect(() => {
    if (activeIndex !== null && defaultClientName) {
      setClientName((curr) => (curr.trim() ? curr : defaultClientName));
    }
  }, [activeIndex, defaultClientName]);

  useEffect(() => {
    if (activeIndex !== null && defaultClientPhone) {
      setClientPhone((curr) => (curr.trim() ? curr : defaultClientPhone));
    }
  }, [activeIndex, defaultClientPhone]);

  useEffect(() => {
    if (activeIndex !== null && defaultBusinessName) {
      setOccasionTitle((curr) => (curr.trim() ? curr : defaultBusinessName));
    }
  }, [activeIndex, defaultBusinessName]);

  useEffect(() => {
    setDeadline(defaultDeadline);
  }, [defaultDeadline]);

  useEffect(() => {
    setIncludeBrandDna(defaultIncludeBrandDna);
  }, [defaultIncludeBrandDna]);

  useEffect(() => {
    setImageError(false);
    setLinkCopied(false);
    setPictureStatus(null);
    setPictureCopied(false);
    setMessageCopied(false);
    setSubmittedCode(null);
    setClientPhotoUrl('');
    setPhotoAttachError(null);
    setTrackingCode(generateTrackingCode());
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (viewMode === 'preview' && e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + samples.length) % samples.length);
      } else if (viewMode === 'preview' && e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % samples.length);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, samples.length, viewMode, onClose, onChangeIndex]);

  if (activeIndex === null || !sample) return null;

  const isSaved = savedIds.includes(sample.id);
  const prev = () => onChangeIndex((activeIndex - 1 + samples.length) % samples.length);
  const next = () => onChangeIndex((activeIndex + 1) % samples.length);

  const shareUrl = `${window.location.origin}${window.location.pathname}?design=${encodeURIComponent(String(sample.id + 1))}`;
  const directImageUrl = sample.image.startsWith('https://')
    ? sample.image
    : sample.image.startsWith('/assets/')
      ? `${window.location.origin}${sample.image}`
      : null;

  const quickWhatsAppUrl = buildWhatsAppUrl(
    `${SITE.messages.sample.replace('{title}', sample.title)}\nDesign link: ${shareUrl}`,
  );

  const resolvedBrandDna =
    includeBrandDna && savedBrandDna?.trim() ? savedBrandDna.trim() : '';

  const buildOrderMessage = () => {
    const lines: string[] = [
      'Hello Smart Don, I’d like to order this design from your website:',
      '',
      `Design Reference: ${sample.title} (${sample.cat})`,
      `Design Preview Link: ${shareUrl}`,
    ];
    if (directImageUrl) {
      lines.push(`Reference Image: ${directImageUrl}`);
    }
    lines.push(
      `Tracking Code: ${trackingCode}`,
      '',
      'My Details:',
      `• Name: ${clientName.trim() || 'Not specified'}`,
      `• Phone / WhatsApp: ${clientPhone.trim() || 'Same WhatsApp chat'}`,
      `• Event / Business Title: ${occasionTitle.trim() || 'To be confirmed in chat'}`,
      `• Wording & Changes: ${detailsText.trim() || 'I will send my text/photos next in this chat'}`,
      `• Format Use: ${defaultFormatUse}`,
      `• Needed By: ${deadline}`,
    );
    if (resolvedBrandDna) {
      lines.push(`• Brand DNA: ${resolvedBrandDna}`);
    }
    return lines.join('\n');
  };

  const orderMessage = buildOrderMessage();
  const orderWhatsAppUrl = buildWhatsAppUrl(orderMessage);

  const recordOrderIfNeeded = () => {
    if (submittedCode === trackingCode) return;
    const requestedProduct = occasionTitle.trim() || sample.cat;
    const briefData: BriefData = {
      name: clientName.trim() || 'Website Client',
      type: requestedProduct,
      occasion: occasionTitle.trim() || sample.cat,
      text: detailsText.trim() || requestedProduct,
      style: resolvedBrandDna
        ? `${sample.title} (${sample.cat}) · ${resolvedBrandDna}`
        : `Reference #${sample.id + 1}: ${sample.title} (${sample.cat})`,
      assets: clientPhotoUrl
        ? 'Client photo/logo attached in Studio Inbox'
        : 'Client sending reference & assets on WhatsApp',
      size: sample.cat === 'Logos' ? 'Logo / Brand kit' : defaultFormatUse,
      deadline,
      phone: clientPhone.trim() || 'WhatsApp chat',
      clientPhotoUrl: clientPhotoUrl || undefined,
    };

    setSubmittedCode(trackingCode);
    rememberTrackingCode(trackingCode);
    onOrderSubmitted?.(trackingCode);
    void submitInquiryToStudio(briefData, trackingCode).catch(() => {});
  };

  const handlePickClientPhoto = async (file: File | null) => {
    if (!file) return;
    setPhotoAttachError(null);
    setAttachingPhoto(true);
    try {
      const optimized = await optimizePortfolioImage(file);
      setClientPhotoUrl(optimized.dataUrl);
    } catch (err) {
      setPhotoAttachError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      setAttachingPhoto(false);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyOrderMessage = async () => {
    try {
      await navigator.clipboard.writeText(orderMessage);
      setMessageCopied(true);
      setTimeout(() => setMessageCopied(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSharePictureWithDetails = async () => {
    setPictureBusy(true);
    setPictureStatus(null);
    recordOrderIfNeeded();
    try {
      const result = await shareReferencePicture(sample, orderMessage, clientName);
      if (result === 'shared') {
        setPictureStatus('Shared! Pick WhatsApp -> Smart Don to send picture & details.');
      } else if (result === 'unsupported') {
        const copied = await copyReferencePictureToClipboard(sample, clientName);
        if (copied) {
          setPictureCopied(true);
          setPictureStatus('Flyer picture copied! Tap "Send Details on WhatsApp" and paste it in chat.');
        } else {
          await downloadReferencePicture(sample, clientName);
          setPictureStatus('Reference picture saved! Attach it inside Smart Don’s WhatsApp chat.');
        }
      }
    } catch {
      setPictureStatus('Use "Send Details on WhatsApp" below — the design preview link is already attached.');
    } finally {
      setPictureBusy(false);
    }
  };

  const handleCopyPicture = async () => {
    setPictureBusy(true);
    setPictureStatus(null);
    try {
      const ok = await copyReferencePictureToClipboard(sample, clientName);
      if (ok) {
        setPictureCopied(true);
        setPictureStatus('Flyer picture copied! Open WhatsApp below and paste (Ctrl+V / Hold & Paste) in chat.');
        setTimeout(() => setPictureCopied(false), 3000);
      } else {
        await downloadReferencePicture(sample, clientName);
        setPictureStatus('Clipboard blocked here — reference picture saved to your device to attach in WhatsApp.');
      }
    } catch {
      setPictureStatus('Could not copy picture on this browser. Tap Save Ref Card or Send Details on WhatsApp.');
    } finally {
      setPictureBusy(false);
    }
  };

  const handleSaveReferenceCard = async () => {
    setPictureBusy(true);
    setPictureStatus(null);
    try {
      await downloadReferencePicture(sample, clientName);
      setPictureStatus('Watermarked reference picture saved! Attach it from your Gallery inside WhatsApp.');
    } catch {
      setPictureStatus('Could not export image on this browser — use the WhatsApp button with link preview.');
    } finally {
      setPictureBusy(false);
    }
  };

  const renderProtectedArtwork = (imgClassName: string, fillContainer = false) => {
    if (imageError) {
      return (
        <div className="w-full h-64 flex flex-col items-center justify-center rounded-lg bg-[#14123a] text-white p-6 text-center">
          <span className="font-display font-bold text-lg">{sample.title}</span>
          <span className="text-sm text-[#ffb400] mt-1">{sample.cat}</span>
        </div>
      );
    }

    return (
      <div
        className={`relative inline-flex items-center justify-center overflow-hidden select-none ${
          fillContainer ? 'w-full h-full' : ''
        }`}
        onContextMenu={(e) => e.preventDefault()}
      >
        <img
          src={sample.image}
          alt={`${sample.title} by Smart Don Graphics`}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImageError(true)}
          className={imgClassName}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded bg-[#14123a]/75 text-[11px] font-semibold tracking-wide uppercase text-[#ffb400] backdrop-blur-xs"
        >
          Smart Don Graphics
        </span>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        viewMode === 'order'
          ? `Order ${sample.title}`
          : `Design preview: ${sample.title}`
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        if (viewMode === 'preview') {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }
      }}
      onTouchEnd={(e) => {
        if (viewMode !== 'preview' || touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (delta > 50) prev();
        else if (delta < -50) next();
      }}
      className={`fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center overscroll-contain ${
        viewMode === 'preview'
          ? 'p-0 sm:p-4'
          : 'pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:p-6'
      }`}
    >
      <div
        className={
          viewMode === 'preview'
            ? 'relative w-full h-[100dvh] sm:h-[94dvh] sm:max-w-4xl sm:rounded-2xl flex flex-col bg-white dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] sm:border sm:border-[#d8d3f5] sm:dark:border-[#2d2a6b] shadow-2xl overflow-hidden'
            : 'relative w-full max-w-3xl max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 sm:p-6 shadow-2xl'
        }
      >
        {/* Top bar inside modal */}
        <div
          className={`flex items-center justify-between gap-2.5 shrink-0 ${
            viewMode === 'preview'
              ? 'pt-[max(0.625rem,env(safe-area-inset-top,0px))] pb-2.5 pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:px-5 sm:py-3 border-b border-[#ece8fa] dark:border-[#221f57]'
              : 'mb-4'
          }`}
        >
          <div className="min-w-0 flex items-center gap-2 text-left">
            <button
              type="button"
              onClick={viewMode === 'order' ? () => setViewMode('preview') : onClose}
              aria-label={viewMode === 'order' ? 'Back to full design preview' : 'Back to gallery'}
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full bg-[#f4f1ff] dark:bg-[#1a1850] text-[#14123a] dark:text-white hover:bg-[#3a36ff] hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-xl font-extrabold text-[#14123a] dark:text-white truncate">
                {viewMode === 'order'
                  ? isFr
                    ? `Commander « ${sample.title} »`
                    : `Order "${sample.title}"`
                  : sample.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
                {sample.cat} · {activeIndex + 1} {isFr ? 'sur' : 'of'} {samples.length}
                {viewMode === 'order' ? ` · ${isFr ? 'Réf' : 'Ref'} #${sample.id + 1}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(sample.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? 'Remove from saved styles' : 'Save style'}
              className={`inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#ff3d81] text-white'
                  : 'bg-[#f4f1ff] dark:bg-[#1a1850] text-[#14123a] dark:text-white hover:bg-[#ff3d81] hover:text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-label="Copy share link to this design"
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full bg-[#f4f1ff] dark:bg-[#1a1850] text-[#14123a] dark:text-white hover:bg-[#3a36ff] hover:text-white transition-colors cursor-pointer"
            >
              {linkCopied ? <Check className="w-4 h-4 text-[#1faa59]" /> : <Share2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close design preview"
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full bg-[#f4f1ff] dark:bg-[#1a1850] text-[#14123a] dark:text-white hover:bg-[#ff3d81] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {viewMode === 'preview' ? (
          <>
            {/* Compact Mockup Mode Switcher */}
            <div className="px-3 py-2 sm:px-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#ece8fa]/70 dark:border-[#221f57]/70 shrink-0">
              <div
                role="group"
                aria-label="Mockup view mode"
                className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#f4f1ff] dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b]"
              >
                {MOCKUP_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = mockupMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMockupMode(option.id)}
                      className={`inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a] shadow-xs'
                          : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {isFr
                          ? option.id === 'flat'
                            ? 'À plat'
                            : option.id === 'phone'
                              ? 'Téléphone'
                              : option.id === 'billboard'
                                ? 'Panneau'
                                : 'Encadré'
                          : option.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#5b5880] dark:text-[#b3afdd]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1faa59] shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Aperçu studio protégé' : 'Protected studio preview'}</span>
              </p>
            </div>

            {/* Full-screen Edge-to-Edge Artwork Stage */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center bg-white dark:bg-[#09081c] overflow-hidden">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous design"
                className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#14123a]/55 hover:bg-[#ff3d81] text-white backdrop-blur-xs transition-colors cursor-pointer z-10 shadow-md"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              <div className="w-full h-full flex items-center justify-center p-0 sm:p-3">
                {mockupMode === 'flat' &&
                  renderProtectedArtwork(
                    'w-full h-full max-w-full max-h-full object-contain block',
                    true,
                  )}

                {mockupMode === 'phone' && (
                  <div className="w-[260px] sm:w-[290px] rounded-[2rem] bg-[#100e28] p-2.5 shadow-2xl border-2 border-[#39357a]">
                    <div className="w-16 h-1.5 rounded-full bg-[#2e2a63] mx-auto mb-2" />
                    <div className="rounded-[1.35rem] bg-white dark:bg-[#16143d] overflow-hidden">
                      <div className="px-3 py-2 flex items-center justify-between border-b border-[#e8e5f9] dark:border-[#2d2a6b]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-[#ffb400] text-[#14123a] font-display font-extrabold text-[11px] inline-flex items-center justify-center shrink-0">
                            SD
                          </span>
                          <span className="text-[11px] font-bold text-[#14123a] dark:text-white truncate">
                            smartdon025
                          </span>
                        </div>
                        <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">Feed</span>
                      </div>
                      <div className="bg-[#0e0d28] flex items-center justify-center">
                        {renderProtectedArtwork(
                          'max-h-[46dvh] w-full object-cover block',
                        )}
                      </div>
                      <div className="px-3 py-2 text-left">
                        <p className="text-xs font-semibold text-[#14123a] dark:text-white truncate">
                          {sample.title}
                        </p>
                        <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd]">
                          {isFr ? 'Créé à Tamale · Livré en 24 h' : 'Designed in Tamale · Ready in 24 hrs'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {mockupMode === 'billboard' && (
                  <div className="w-full max-w-md px-4 flex flex-col items-center">
                    <div className="w-full rounded-xl bg-gradient-to-b from-[#14123a] via-[#211d5c] to-[#2f2b74] p-4 sm:p-6 shadow-xl border border-[#3d3886]">
                      <div className="rounded-lg bg-[#0b0a1f] p-2.5 shadow-inner border-4 border-[#1b184a] flex items-center justify-center">
                        {renderProtectedArtwork(
                          'max-h-[44dvh] w-auto max-w-full rounded object-contain block',
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#cfcbff]">
                        <span>Outdoor &amp; Street Display</span>
                        <span className="text-[#ffb400] font-semibold">300 DPI Print Ready</span>
                      </div>
                    </div>
                    <div className="w-8 h-6 bg-[#27245e]" />
                    <div className="w-24 h-2 rounded-full bg-[#1b184a]" />
                  </div>
                )}

                {mockupMode === 'print' && (
                  <div className="p-4 sm:p-6 rounded-xl bg-gradient-to-br from-[#e7e2f8] to-[#d6cff3] dark:from-[#161442] dark:to-[#0d0c24] shadow-inner flex items-center justify-center">
                    <div className="bg-white p-3 sm:p-4 rounded-sm shadow-[0_20px_40px_rgba(20,18,58,0.28)] border-[6px] border-[#14123a] dark:border-[#2e2a6c]">
                      {renderProtectedArtwork(
                        'max-h-[52dvh] w-auto max-w-full object-contain block',
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={next}
                aria-label="Next design"
                className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#14123a]/55 hover:bg-[#ff3d81] text-white backdrop-blur-xs transition-colors cursor-pointer z-10 shadow-md"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            {linkCopied && (
              <p className="py-1.5 text-center text-xs font-semibold text-[#1faa59] bg-white dark:bg-[#14123a] shrink-0">
                Direct link copied to clipboard
              </p>
            )}

            {/* Action Footer */}
            <div className="pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:px-5 sm:py-3 border-t border-[#ece8fa] dark:border-[#221f57] bg-white dark:bg-[#14123a] flex flex-wrap items-center justify-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('order')}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Commander sur WhatsApp' : 'Order on WhatsApp'}</span>
              </button>

              <a
                href={quickWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#1faa59] text-[#14123a] dark:text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#1faa59] shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Chat rapide' : 'Quick chat'}</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartBriefFromSample(sample);
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Assistant complet' : 'Full assistant'}</span>
              </button>
            </div>
          </>
        ) : (
          /* Order Similar Design Form + Picture-to-WhatsApp Toolkit */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Left column: Reference flyer & Picture sharing */}
            <div className="md:col-span-5 space-y-3">
              <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3 text-center">
                {renderProtectedArtwork(
                  'max-h-[240px] w-auto max-w-full rounded-lg object-contain mx-auto shadow-sm',
                )}
                <p className="mt-2.5 font-display text-sm font-bold text-[#14123a] dark:text-white truncate">
                  {sample.title}
                </p>
                <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
                  {sample.cat} · Tracking code {trackingCode}
                </p>
              </div>

              <div className="rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff]/60 dark:bg-[#0e0d28]/70 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2">
                  <ImageIcon className="w-4 h-4 text-[#ff3d81] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-[#1c1a3d] dark:text-[#f1eeff]">
                    Send this exact flyer picture with your details so Smart Don matches the layout right away.
                  </p>
                </div>

                {canShareFiles && (
                  <button
                    type="button"
                    disabled={pictureBusy}
                    onClick={handleSharePictureWithDetails}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] hover:opacity-95 text-xs font-bold transition-opacity disabled:opacity-50 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Share picture + details to WhatsApp</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pictureBusy}
                    onClick={handleCopyPicture}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#3a36ff] text-xs font-semibold text-[#14123a] dark:text-white transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {pictureCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#1faa59] shrink-0" />
                        <span>Picture copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Copy picture</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={pictureBusy}
                    onClick={handleSaveReferenceCard}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-xs font-semibold text-[#14123a] dark:text-white transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Save ref card</span>
                  </button>
                </div>

                {pictureStatus && (
                  <p className="text-xs font-medium text-[#1faa59] dark:text-[#ffb400] leading-snug">
                    {pictureStatus}
                  </p>
                )}
              </div>
            </div>

            {/* Right column: Client's custom details */}
            <div className="md:col-span-7 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="order-similar-name"
                    className="block text-xs font-semibold text-[#14123a] dark:text-white mb-1"
                  >
                    Your name
                  </label>
                  <input
                    id="order-similar-name"
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. Amina / Kofi"
                    maxLength={80}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-similar-phone"
                    className="block text-xs font-semibold text-[#14123a] dark:text-white mb-1"
                  >
                    Your WhatsApp / phone
                  </label>
                  <input
                    id="order-similar-phone"
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="e.g. 053 771 4873"
                    maxLength={40}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="order-similar-title"
                  className="block text-xs font-semibold text-[#14123a] dark:text-white mb-1"
                >
                  Title / what your design is for
                </label>
                <input
                  id="order-similar-title"
                  type="text"
                  value={occasionTitle}
                  onChange={(e) => setOccasionTitle(e.target.value)}
                  placeholder="e.g. Hajia’s 50th Birthday, Fresh Zobo Promo, Grand Opening..."
                  maxLength={140}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                />
              </div>

              <div>
                <label
                  htmlFor="order-similar-details"
                  className="block text-xs font-semibold text-[#14123a] dark:text-white mb-1"
                >
                  Wording, dates, venue, prices &amp; colour changes
                </label>
                <textarea
                  id="order-similar-details"
                  rows={4}
                  value={detailsText}
                  onChange={(e) => setDetailsText(e.target.value)}
                  placeholder="Write the exact text you want on your flyer (names, date, venue, phone numbers, prices) or what colours to change..."
                  maxLength={900}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81] resize-y"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#14123a] dark:text-white mb-1.5">
                  When do you need it?
                </span>
                <div className="flex flex-wrap gap-2">
                  {DEADLINE_OPTIONS.map((opt) => {
                    const active = deadline === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDeadline(opt)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                            : 'bg-white dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Client Photo / Logo Upload */}
              <div>
                <span className="block text-xs font-semibold text-[#14123a] dark:text-white mb-1.5">
                  Attach your photo or logo (optional — arrives in Studio Inbox)
                </span>
                <input
                  ref={photoFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handlePickClientPhoto(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={attachingPhoto}
                    onClick={() => photoFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl border border-dashed border-[#3a36ff] dark:border-[#ffb400] bg-[#f4f1ff] dark:bg-[#0e0d28] text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] cursor-pointer disabled:opacity-60"
                  >
                    <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {attachingPhoto
                        ? 'Preparing photo...'
                        : clientPhotoUrl
                          ? 'Change photo / logo'
                          : 'Choose photo or logo'}
                    </span>
                  </button>

                  {clientPhotoUrl && (
                    <div className="flex items-center gap-2">
                      <img
                        src={clientPhotoUrl}
                        alt="Attached client asset"
                        className="w-10 h-10 rounded-lg object-cover border border-[#1faa59]"
                      />
                      <button
                        type="button"
                        onClick={() => setClientPhotoUrl('')}
                        className="text-xs font-semibold text-[#ff3d81] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
                {photoAttachError && (
                  <p className="mt-1 text-xs font-semibold text-[#ff3d81]">{photoAttachError}</p>
                )}
              </div>

              {savedBrandDna && savedBrandDna.trim() && (
                <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeBrandDna}
                    onChange={(e) => setIncludeBrandDna(e.target.checked)}
                    className="mt-0.5 rounded accent-[#ff3d81]"
                  />
                  <span className="text-[#1c1a3d] dark:text-[#f1eeff]">
                    Include my saved Brand DNA ({savedBrandDna.replace(/^Brand DNA:\s*/i, '').slice(0, 70)})
                  </span>
                </label>
              )}

              <div className="pt-1 space-y-2">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <a
                    href={orderWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={recordOrderIfNeeded}
                    className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-sm shadow-md transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Send details on WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyOrderMessage}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#3a36ff] text-xs font-semibold text-[#14123a] dark:text-white whitespace-nowrap cursor-pointer"
                  >
                    {messageCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#1faa59] shrink-0" />
                        <span>Details copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Copy details</span>
                      </>
                    )}
                  </button>
                </div>

                {submittedCode === trackingCode ? (
                  <p className="text-center text-xs font-semibold text-[#1faa59]">
                    Saved in Studio Inbox · Track your order anytime with code {trackingCode}
                  </p>
                ) : (
                  <p className="text-center text-xs text-[#5b5880] dark:text-[#b3afdd]">
                    Opens WhatsApp chat with Smart Don ({SITE.whatsappFormatted}) with design link &amp; your details attached.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
