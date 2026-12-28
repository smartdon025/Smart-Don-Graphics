import { ArrowRight, Tag, X } from 'lucide-react';
import { PromoBannerSetting } from '../services/studioStore';

interface PromoBannerBarProps {
  banner: PromoBannerSetting | null;
  dismissed: boolean;
  onDismiss: () => void;
  onClaimOffer?: (banner: PromoBannerSetting) => void;
}

export function PromoBannerBar({
  banner,
  dismissed,
  onDismiss,
  onClaimOffer,
}: PromoBannerBarProps) {
  if (!banner || !banner.enabled || !banner.headline.trim() || dismissed) {
    return null;
  }

  const targetHref = (banner.targetHref || '#promo-bundles').trim();

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!targetHref.startsWith('#')) return;
    e.preventDefault();
    const targetId = targetHref.slice(1);

    if (targetId === 'claim-offer') {
      onClaimOffer?.(banner);
      return;
    }

    const targetEl = targetId ? document.getElementById(targetId) : null;
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const pricingEl = document.getElementById('pricing');
    if (pricingEl) {
      pricingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    onClaimOffer?.(banner);
  };

  return (
    <div className="bg-[#ffb400] text-[#14123a] border-b border-[#e09e00]">
      <div className="max-w-[1200px] mx-auto pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:px-6 py-2 flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
          <Tag className="w-4 h-4 shrink-0 text-[#14123a] mt-0.5 sm:mt-0" aria-hidden="true" />
          <p className="text-xs sm:text-sm font-bold leading-snug line-clamp-2 sm:truncate">{banner.headline}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={targetHref === '#claim-offer' ? '#pricing' : targetHref}
            onClick={handleCtaClick}
            className="inline-flex items-center gap-1 min-h-[32px] px-3 py-1 rounded-full bg-[#14123a] text-white hover:bg-[#ff3d81] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
