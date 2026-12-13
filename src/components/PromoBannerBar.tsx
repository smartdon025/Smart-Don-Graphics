import { ArrowRight, Tag, X } from 'lucide-react';
import { PromoBannerSetting } from '../services/studioStore';

interface PromoBannerBarProps {
  banner: PromoBannerSetting | null;
  dismissed: boolean;
  onDismiss: () => void;
}

export function PromoBannerBar({
  banner,
  dismissed,
  onDismiss,
}: PromoBannerBarProps) {
  if (!banner || !banner.enabled || !banner.headline.trim() || dismissed) {
    return null;
  }

  return (
    <div className="bg-[#ffb400] text-[#14123a] border-b border-[#e09e00]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Tag className="w-4 h-4 shrink-0 text-[#14123a]" aria-hidden="true" />
          <p className="text-xs sm:text-sm font-bold truncate">{banner.headline}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={banner.targetHref || '#pricing'}
            className="inline-flex items-center gap-1 min-h-[32px] px-3 py-1 rounded-full bg-[#14123a] text-white hover:bg-[#ff3d81] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <span>{banner.ctaLabel || 'View offer'}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss promo banner"
            className="inline-flex items-center justify-center min-w-[32px] min-h-[32px] rounded-full hover:bg-black/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
