import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, MessageCircle, Search, Share2, X } from 'lucide-react';
import {
  PortfolioCategory,
  PortfolioSample,
  SITE,
} from '../data/siteData';
import { PortfolioDensity } from '../utils/clientSettings';
import { AppLang, COPY } from '../utils/i18n';

interface PortfolioSectionProps {
  samples: PortfolioSample[];
  lang?: AppLang;
  density?: PortfolioDensity;
  showCardOrderButtons?: boolean;
  onSelectSample: (sample: PortfolioSample) => void;
  onOrderSimilar: (sample: PortfolioSample) => void;
  savedIds: number[];
  onToggleSave: (id: number) => void;
  onOpenSavedModal: () => void;
}

export function PortfolioSection({
  samples,
  lang = 'en',
  density = 'compact',
  showCardOrderButtons = true,
  onSelectSample,
  onOrderSimilar,
  savedIds,
  onToggleSave,
  onOpenSavedModal,
}: PortfolioSectionProps) {
  const labels = COPY[lang];
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [failedIds, setFailedIds] = useState<Record<number, boolean>>({});
  const [loadedIds, setLoadedIds] = useState<Record<number, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [copiedCategoryLink, setCopiedCategoryLink] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get('category')?.trim();
      if (!catParam) return;
      const matched = SITE.filters.find(
        (cat) => cat.toLowerCase() === catParam.toLowerCase(),
      );
      if (matched) {
        setActiveCategory(matched);
        setTimeout(() => {
          document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      }
    } catch {
      // Ignore invalid search params
    }
  }, []);

  const handleCopyCategoryShareLink = async () => {
    const shareUrl =
      activeCategory === 'All'
        ? `${window.location.origin}/#work`
        : `${window.location.origin}/?category=${encodeURIComponent(activeCategory)}#work`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedCategoryLink(true);
      setTimeout(() => setCopiedCategoryLink(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const categoryCounts = useMemo(() => {
    const counts = {} as Record<PortfolioCategory, number>;
    for (const cat of SITE.filters) {
      counts[cat] = 0;
    }
    counts.All = samples.length;
    for (const s of samples) {
      counts[s.cat] = (counts[s.cat] ?? 0) + 1;
    }
    return counts;
  }, [samples]);

  const filteredSamples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return samples.filter((sample) => {
      const matchesCat = activeCategory === 'All' || sample.cat === activeCategory;
      const matchesQuery =
        !q ||
        sample.title.toLowerCase().includes(q) ||
        sample.cat.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [samples, activeCategory, searchQuery]);

  const isFiltering = activeCategory !== 'All' || searchQuery.trim().length > 0;
  const displayedSamples = isFiltering
    ? filteredSamples
    : filteredSamples.slice(0, visibleCount);
  const remainingCount = isFiltering
    ? 0
    : Math.max(0, filteredSamples.length - displayedSamples.length);

  return (
    <section id="work" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              {labels.portfolioEyebrow}
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
              {labels.portfolioTitle}
            </h2>
            <p className="mt-2.5 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[56ch]">
              {labels.portfolioSubtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto shrink-0">
            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#5b5880] dark:text-[#b3afdd] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={labels.portfolioSearchPlaceholder}
                aria-label={labels.portfolioSearchPlaceholder}
                className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenSavedModal}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-sm font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark
                className={`w-4 h-4 shrink-0 ${
                  savedIds.length > 0 ? 'fill-[#ff3d81] text-[#ff3d81]' : ''
                }`}
                aria-hidden="true"
              />
              <span>{labels.portfolioSavedStyles}</span>
              <span className="tabular-nums text-xs text-[#5b5880] dark:text-[#b3afdd]">
                ({savedIds.length})
              </span>
            </button>
          </div>
        </div>

        {/* Interactive Category Segmented Filter Tabs */}
        <div
          role="group"
          aria-label="Filter designs by category"
          className="flex flex-wrap items-center gap-2 mb-7"
        >
          {SITE.filters
            .filter((cat) => cat === 'All' || (categoryCounts[cat] ?? 0) > 0)
            .map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setActiveCategory(cat);
                  setVisibleCount(12);
                }}
                className={`inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full text-sm font-semibold border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                    : 'bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                }`}
              >
                <span>{cat === 'All' ? labels.portfolioAllFilter : cat}</span>
                <span className={`tabular-nums text-xs ${active ? 'opacity-80' : 'text-[#5b5880] dark:text-[#b3afdd]'}`}>
                  {categoryCounts[cat]}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => void handleCopyCategoryShareLink()}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border border-dashed border-[#3a36ff] dark:border-[#ffb400] text-[#3a36ff] dark:text-[#ffb400] bg-white dark:bg-[#1a1850] hover:bg-[#3a36ff] hover:text-white dark:hover:bg-[#ffb400] dark:hover:text-[#14123a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedCategoryLink ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.portfolioLinkCopied}</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {activeCategory === 'All'
                    ? labels.portfolioShareAll
                    : `${labels.copyBtn} · ${activeCategory}`}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Portfolio Grid / Masonry */}
        {filteredSamples.length > 0 ? (
          <>
          <div
            className={
              density === 'large'
                ? 'columns-1 sm:columns-2 gap-4 sm:gap-5'
                : density === 'balanced'
                  ? 'columns-2 lg:columns-3 gap-3.5 sm:gap-4'
                  : 'columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4'
            }
          >
            {displayedSamples.map((sample, idx) => {
              const isSaved = savedIds.includes(sample.id);
              const isLoaded = Boolean(loadedIds[sample.id]);
              const isPriority = idx < 4;
              return (
                <div
                  key={sample.id}
                  className="group relative mb-3 sm:mb-4 rounded-2xl overflow-hidden break-inside-avoid bg-white dark:bg-[#1a1850] shadow-sm hover:shadow-xl transition-transform duration-200 hover:-translate-y-1"
                >
                  <button
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    aria-label={`${sample.title}: preview and chat on WhatsApp`}
                    className={`block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3d81] cursor-pointer relative ${
                      !isLoaded && !failedIds[sample.id]
                        ? 'aspect-[4/5] bg-[#e9e4fb] dark:bg-[#23205e] animate-pulse'
                        : ''
                    }`}
                  >
                    {!failedIds[sample.id] ? (
                      <img
                        src={sample.image}
                        alt={`${sample.title} by Smart Don Graphics`}
                        loading={isPriority ? 'eager' : 'lazy'}
                        decoding="async"
                        fetchPriority={isPriority ? 'high' : 'auto'}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        onContextMenu={(e) => e.preventDefault()}
                        onLoad={() =>
                          setLoadedIds((prev) =>
                            prev[sample.id] ? prev : { ...prev, [sample.id]: true },
                          )
                        }
                        onError={() =>
                          setFailedIds((prev) => ({ ...prev, [sample.id]: true }))
                        }
                        className={`block w-full h-auto select-none transition-opacity duration-300 ${
                          isLoaded ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    ) : (
                      <div className="aspect-[4/5] w-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#14123a] to-[#3a36ff] text-center">
                        <span className="font-display font-bold text-sm text-white">
                          {sample.title}
                        </span>
                        <span className="text-xs text-[#ffb400] mt-1">{sample.cat}</span>
                      </div>
                    )}

                    <span className="absolute inset-x-0 bottom-0 pt-10 pb-3 px-3 bg-gradient-to-t from-[#14123a]/95 via-[#14123a]/70 to-transparent text-white flex flex-col opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity duration-200">
                      <strong className="font-display text-sm sm:text-base font-bold leading-snug">
                        {sample.title}
                      </strong>
                      <span className="text-xs text-[#ffb400] mt-0.5">
                        {sample.cat} · {labels.portfolioTapToView}
                      </span>
                    </span>
                  </button>

                  {/* Compact 1-tap Order on WhatsApp */}
                  {showCardOrderButtons && (
                    <button
                      type="button"
                      onClick={() => onOrderSimilar(sample)}
                      aria-label={`${labels.portfolioOrderDesign} ${sample.title}`}
                      className="absolute top-2 left-2 inline-flex items-center gap-1 min-h-[30px] px-2.5 py-1 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-[11px] font-semibold shadow-sm opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 transition-all whitespace-nowrap cursor-pointer"
                    >
                      <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{labels.portfolioOrderDesign}</span>
                    </button>
                  )}

                  {/* Bookmark / Save style toggle */}
                  <button
                    type="button"
                    onClick={() => onToggleSave(sample.id)}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `Remove ${sample.title} from saved styles` : `Save ${sample.title} style`}
                    className={`absolute top-2 right-2 inline-flex items-center justify-center w-8 h-8 rounded-full backdrop-blur-sm transition-all cursor-pointer ${
                      isSaved
                        ? 'bg-[#ff3d81] text-white opacity-100 shadow-sm'
                        : 'bg-[#14123a]/75 text-white opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 hover:bg-[#ff3d81]'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${isSaved ? 'fill-white' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              );
            })}
          </div>
          {remainingCount > 0 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="inline-flex items-center justify-center min-h-[46px] px-7 py-2.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:bg-[#ff3d81] dark:hover:bg-[#e5a200] text-white dark:text-[#14123a] text-sm font-bold transition-colors cursor-pointer tabular-nums"
              >
                {lang === 'fr'
                  ? `Afficher plus (${Math.min(12, remainingCount)} sur ${remainingCount} restants)`
                  : `Load more designs (${remainingCount} more)`}
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredSamples.length)}
                className="inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-sm font-semibold text-[#14123a] dark:text-white transition-colors cursor-pointer tabular-nums"
              >
                {lang === 'fr' ? `Tout voir (${filteredSamples.length})` : `Show all (${filteredSamples.length})`}
              </button>
            </div>
          )}
          </>
        ) : (
          <div className="rounded-2xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] p-10 text-center">
            <p className="font-display text-lg font-bold text-[#14123a] dark:text-white">
              {labels.portfolioEmptyTitle}
            </p>
            <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] mt-1">
              {labels.portfolioEmptySub}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setSearchQuery('');
              }}
              className="mt-4 inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-sm font-semibold cursor-pointer"
            >
              {labels.portfolioShowAll}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
