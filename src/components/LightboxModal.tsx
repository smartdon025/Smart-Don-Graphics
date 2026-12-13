import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  MessageCircle,
  FileText,
  Bookmark,
  Share2,
  Check,
} from 'lucide-react';
import { PortfolioSample, SITE, buildWhatsAppUrl } from '../data/siteData';

interface LightboxModalProps {
  samples: PortfolioSample[];
  activeIndex: number | null;
  savedIds: number[];
  onToggleSave: (id: number) => void;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onStartBriefFromSample: (sample: PortfolioSample) => void;
}

export function LightboxModal({
  samples,
  activeIndex,
  savedIds,
  onToggleSave,
  onClose,
  onChangeIndex,
  onStartBriefFromSample,
}: LightboxModalProps) {
  const touchStartX = useRef<number | null>(null);
  const [imageError, setImageError] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const sample = activeIndex !== null ? samples[activeIndex] : null;

  useEffect(() => {
    setImageError(false);
    setLinkCopied(false);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + samples.length) % samples.length);
      } else if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % samples.length);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, samples.length, onClose, onChangeIndex]);

  if (activeIndex === null || !sample) return null;

  const isSaved = savedIds.includes(sample.id);
  const prev = () => onChangeIndex((activeIndex - 1 + samples.length) % samples.length);
  const next = () => onChangeIndex((activeIndex + 1) % samples.length);

  const whatsappUrl = buildWhatsAppUrl(
    SITE.messages.sample.replace('{title}', sample.title),
  );

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?design=${sample.id + 1}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Design preview: ${sample.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (delta > 50) prev();
        else if (delta < -50) next();
      }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div className="relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 sm:p-6 shadow-2xl">
        {/* Top bar inside modal */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="min-w-0 text-left">
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#14123a] dark:text-white truncate">
              {sample.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
              {sample.cat} · {activeIndex + 1} of {samples.length}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(sample.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? 'Remove from saved styles' : 'Save style'}
              className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#ff3d81] text-white'
                  : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#14123a] dark:text-white hover:bg-[#ff3d81] hover:text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-label="Copy share link to this design"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#14123a] dark:text-white hover:bg-[#3a36ff] hover:text-white transition-colors cursor-pointer"
            >
              {linkCopied ? <Check className="w-4 h-4 text-[#1faa59]" /> : <Share2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close design preview"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#14123a] dark:text-white hover:bg-[#ff3d81] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Image Viewer with Prev/Next controls */}
        <div className="relative flex items-center justify-center gap-2 sm:gap-3 bg-[#f4f1ff] dark:bg-[#0e0d28] rounded-xl p-2 sm:p-4">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous design"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-[#ffb400] hover:bg-[#ff3d81] text-[#14123a] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <div className="flex-1 flex items-center justify-center min-w-0">
            {!imageError ? (
              <img
                src={sample.image}
                alt={`${sample.title} by Smart Don Graphics`}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="max-h-[52dvh] w-auto max-w-full rounded-lg object-contain block"
              />
            ) : (
              <div className="w-full h-64 flex flex-col items-center justify-center rounded-lg bg-[#14123a] text-white p-6 text-center">
                <span className="font-display font-bold text-lg">{sample.title}</span>
                <span className="text-sm text-[#ffb400] mt-1">{sample.cat}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next design"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-[#ffb400] hover:bg-[#ff3d81] text-[#14123a] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {linkCopied && (
          <p className="mt-2.5 text-center text-xs font-semibold text-[#1faa59]">
            Direct link copied to clipboard
          </p>
        )}

        {/* Action Footer */}
        <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Chat on WhatsApp about this design</span>
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onStartBriefFromSample(sample);
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#ff3d81] text-[#14123a] dark:text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Use style in brief</span>
          </button>
        </div>
      </div>
    </div>
  );
}
