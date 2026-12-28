import { ChangeEvent, PointerEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  FileImage,
  FileText,
  AlertTriangle,
  Ruler,
  Upload,
} from 'lucide-react';
import { PORTFOLIO_SAMPLES, PortfolioSample } from '../data/siteData';
import { AppLang, COPY } from '../utils/i18n';

interface ShowcaseAndFormatsProps {
  lang?: AppLang;
  onSelectSample: (sample: PortfolioSample) => void;
  onStartBriefWithContext: (label: string) => void;
}

interface CaseStudy {
  title: string;
  clientType: string;
  deliverables: string;
  outcome: string;
  sampleIndices: [number, number, number];
}

const CASE_STUDIES: CaseStudy[] = [
  {
    title: 'Food & Drink Launch Suite',
    clientType: 'Restaurants & Beverage Sellers',
    deliverables: 'Drink promo flyer · Menu card · Roll-up banner',
    outcome: 'Unified brand look across WhatsApp promos, dine-in menus, and storefront display.',
    sampleIndices: [0, 1, 5],
  },
  {
    title: 'Service Brand Identity Pack',
    clientType: 'Beauty Salons & Caterers',
    deliverables: 'Double-sided business card · Promotional flyer',
    outcome: 'Consistent colours, typography, and QR contact details ready for print and social sharing.',
    sampleIndices: [18, 19, 7],
  },
  {
    title: 'Retail Product Campaign',
    clientType: 'Gadget & Footwear Shops',
    deliverables: 'Product spotlight posters · Sale announcement flyers',
    outcome: 'High-contrast product layouts engineered to stand out in busy WhatsApp Status feeds.',
    sampleIndices: [9, 10, 12],
  },
];

interface MakeoverPair {
  id: string;
  label: string;
  sampleIndex: number;
  beforeHeading: string;
  beforeSubtext: string;
  beforeDetails: string[];
  beforeFooter: string;
  upgradeNote: string;
}

const MAKEOVER_PAIRS: MakeoverPair[] = [
  {
    id: 'event',
    label: 'Event Flyer',
    sampleIndex: 3,
    beforeHeading: 'CHILL OUT',
    beforeSubtext: 'Amanda Signature presents Chill Out night.',
    beforeDetails: [
      'Date: 8th August · 8:00 PM',
      'Venue: 331 Justice Rd (Old Refinery Rd), Elelenwo / Akpajo',
      'Music by: DJ Sportika & Hypeman Felz',
      'Booking: 08060142744',
    ],
    beforeFooter: 'For reservations & table booking call 08060142744.',
    upgradeNote: 'Hierarchy, vibrant orange contrast, editorial portrait cutout, and instant scannability.',
  },
  {
    id: 'drink',
    label: 'Drink Promo',
    sampleIndex: 0,
    beforeHeading: 'TEE’S FRUITY ZOBO',
    beforeSubtext: 'Tee’s Fruity & Treats · 100% Natural Product.',
    beforeDetails: [
      'Ingredients: Hibiscus, Cloves, Cinnamon, Orange',
      'Pineapple, Water, Date & Ginger',
      'Highlights: Zero Sugar · 100% Fruit · Healthy',
      'IG / TikTok: Tee’s fruity and treats',
    ],
    beforeFooter: 'Available now from Tee’s Fruity & Treats.',
    upgradeNote: 'Appetising bottle staging, fruit depth blur, and crisp product callout badges.',
  },
  {
    id: 'birthday',
    label: 'Birthday Design',
    sampleIndex: 14,
    beforeHeading: 'HAPPY BIRTHDAY BEKERE ANGOZIDE',
    beforeSubtext: 'Celebrating March 18, 2024.',
    beforeDetails: [
      'Celebrant: Bekere Angozide',
      'Date: March 18, 2024',
      'Wish: Deeper joy, fresh inspiration & countless blessings',
      'Keep shining and being the light that you are!',
    ],
    beforeFooter: 'Much love and blessings on your special day.',
    upgradeNote: 'Double-portrait composition, script display typography, and warm citrus palette.',
  },
];

interface FormatSpec {
  id: string;
  name: string;
  ratioLabel: string;
  dimensions: string;
  aspectClass: string;
  bestFor: string;
  deliveryNote: string;
}

const FORMAT_SPECS: FormatSpec[] = [
  {
    id: 'square',
    name: 'Square Social Post',
    ratioLabel: '1:1',
    dimensions: '1080 × 1080 px',
    aspectClass: 'aspect-square w-36 sm:w-40',
    bestFor: 'Instagram feed, Facebook posts, and WhatsApp Business catalog thumbnails.',
    deliveryNote: 'Delivered as crisp PNG/JPG.',
  },
  {
    id: 'status',
    name: 'WhatsApp Status / Story',
    ratioLabel: '9:16',
    dimensions: '1080 × 1920 px',
    aspectClass: 'aspect-[9/16] w-24 sm:w-28',
    bestFor: 'Full-screen WhatsApp Status updates, Instagram Stories, and TikTok promos.',
    deliveryNote: 'Safe margins kept clear of top/bottom UI bars.',
  },
  {
    id: 'portrait',
    name: 'Portrait Event Flyer',
    ratioLabel: '4:5',
    dimensions: '1080 × 1350 px',
    aspectClass: 'aspect-[4/5] w-32 sm:w-36',
    bestFor: 'Birthday flyers, church programmes, concerts, and maximum feed screen height.',
    deliveryNote: 'Works seamlessly on both mobile feeds and A5 print.',
  },
  {
    id: 'print-a4',
    name: 'A4 / A5 Print Flyer',
    ratioLabel: '1:1.41',
    dimensions: '210 × 297 mm (300 DPI)',
    aspectClass: 'aspect-[210/297] w-28 sm:w-32',
    bestFor: 'Handouts, shop posters, menus, and print-shop production anywhere in the world.',
    deliveryNote: 'Delivered as print-ready CMYK PDF + digital JPG.',
  },
  {
    id: 'rollup',
    name: 'Roll-Up Stand Banner',
    ratioLabel: 'Tall',
    dimensions: '85 × 200 cm (Print)',
    aspectClass: 'aspect-[85/200] w-20 sm:w-24',
    bestFor: 'Shop entrances, conferences, weddings, and outdoor pop-up stands.',
    deliveryNote: 'Large-format bleed & crisp vector typography included.',
  },
];

export function CaseStudiesSection({
  lang = 'en',
  onSelectSample,
  onStartBriefWithContext,
}: ShowcaseAndFormatsProps) {
  const labels = COPY[lang];
  const [pairId, setPairId] = useState<string>(MAKEOVER_PAIRS[0].id);
  const [splitPos, setSplitPos] = useState<number>(50);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activePair = MAKEOVER_PAIRS.find((p) => p.id === pairId) ?? MAKEOVER_PAIRS[0];
  const afterSample = PORTFOLIO_SAMPLES[activePair.sampleIndex];

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rawPct = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(8, Math.min(92, Math.round(rawPct)));
    setSplitPos(clamped);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateSplitFromClientX(e.clientX);
  };

  return (
    <section id="case-studies" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
          {labels.caseEyebrow}
        </p>
        <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
          {labels.caseTitle}
        </h2>
        <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[60ch] mb-8">
          {labels.caseSubtitle}
        </p>

        {/* Interactive Before & After Redesign Slider */}
        <div className="mb-10 rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-7 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-6 sm:gap-8 items-center">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#3a36ff] dark:text-[#ffb400]">
                {labels.makeoverEyebrow}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14123a] dark:text-white mt-1.5 leading-tight [text-wrap:balance]">
                {labels.makeoverTitle}
              </h3>
              <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                {activePair.upgradeNote}
              </p>

              <div
                role="group"
                aria-label="Choose makeover example"
                className="mt-5 flex flex-wrap gap-2"
              >
                {MAKEOVER_PAIRS.map((pair) => {
                  const active = pair.id === activePair.id;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPairId(pair.id)}
                      className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                      }`}
                    >
                      {pair.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1.5 tabular-nums">
                  {labels.makeoverSlideLabel(splitPos, 100 - splitPos)}
                </label>
                <input
                  type="range"
                  min={8}
                  max={92}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="Compare before and after redesign"
                  className="w-full accent-[#ff3d81] cursor-pointer"
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onStartBriefWithContext(
                      `Flyer Makeover Upgrade (inspired by ${activePair.label})`,
                    )
                  }
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{labels.makeoverCta}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectSample(afterSample)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#14123a] dark:text-[#ffb400] hover:underline underline-offset-4 cursor-pointer"
                >
                  <span>{labels.makeoverInspect}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Interactive Split Stage */}
            <div className="flex flex-col items-center">
              <div
                ref={stageRef}
                tabIndex={0}
                role="slider"
                aria-label="Before and after comparison slider"
                aria-valuemin={8}
                aria-valuemax={92}
                aria-valuenow={splitPos}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') setSplitPos((p) => Math.max(8, p - 4));
                  if (e.key === 'ArrowRight') setSplitPos((p) => Math.min(92, p + 4));
                }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
                onContextMenu={(e) => e.preventDefault()}
                className="relative w-full max-w-[360px] aspect-[4/5] rounded-2xl overflow-hidden border-2 border-[#d8d3f5] dark:border-[#2d2a6b] shadow-lg select-none touch-none cursor-ew-resize bg-[#0e0d28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3d81]"
              >
                {/* AFTER Layer: Finished Smart Don Graphics artwork */}
                <img
                  src={afterSample.image}
                  alt={`After redesign: ${afterSample.title} by Smart Don Graphics`}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover select-none"
                />
                <span className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#14123a]/85 text-[#ffb400] text-[11px] font-bold tracking-wide">
                  {labels.makeoverAfterTag}
                </span>

                {/* BEFORE Layer: Unstyled DIY Draft clipped to splitPos */}
                <div
                  style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                  className="absolute inset-0 bg-[#f0efe9] text-[#222222] p-6 flex flex-col justify-between border-r border-dashed border-[#999999]"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-[#d4d4d4] text-[#333333] text-[11px] font-bold">
                      {labels.makeoverBeforeTag}
                    </span>
                  </div>

                  <div className="text-center space-y-3 my-auto">
                    <p className="font-sans text-xl sm:text-2xl font-bold underline text-[#b91c1c]">
                      {activePair.beforeHeading}
                    </p>
                    <p className="font-sans text-xs sm:text-sm text-[#444444]">
                      {activePair.beforeSubtext}
                    </p>
                    <div className="border border-[#bbbbbb] bg-white p-3 text-left space-y-1 text-xs text-[#333333]">
                      {activePair.beforeDetails.map((line) => (
                        <p key={line}>{line}</p>
                      ))}
                    </div>
                  </div>

                  <p className="text-center text-xs font-semibold text-[#555555]">
                    {activePair.beforeFooter}
                  </p>
                </div>

                {/* Vertical Divider Handle */}
                <div
                  style={{ left: `${splitPos}%` }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -translate-x-1/2 w-0.5 bg-white shadow-[0_0_10px_rgba(0,0,0,0.65)] flex items-center justify-center"
                >
                  <span className="w-9 h-9 rounded-full bg-[#ff3d81] text-white border-2 border-white shadow-lg inline-flex items-center justify-center">
                    <ArrowLeftRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-[#5b5880] dark:text-[#b3afdd]">
                {labels.makeoverDragHint}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CASE_STUDIES.map((study) => {
            const samples = study.sampleIndices.map((idx) => PORTFOLIO_SAMPLES[idx]);
            return (
              <div
                key={study.title}
                className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400]">
                    {study.clientType}
                  </p>
                  <h3 className="font-display text-xl font-extrabold text-[#14123a] dark:text-white mt-1">
                    {study.title}
                  </h3>
                  <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] mt-1">
                    {study.deliverables}
                  </p>

                  <div className="grid grid-cols-3 gap-2 mt-4">
                    {samples.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => onSelectSample(sample)}
                        aria-label={`Preview ${sample.title}`}
                        className="aspect-[4/5] rounded-xl overflow-hidden bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5]/70 dark:border-[#2d2a6b] hover:scale-[1.03] transition-transform cursor-pointer"
                      >
                        <img
                          src={sample.image}
                          alt={sample.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          className="w-full h-full object-cover block select-none"
                        />
                      </button>
                    ))}
                  </div>

                  <p className="mt-4 text-sm text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                    {study.outcome}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onStartBriefWithContext(`${study.title} (${study.deliverables})`)}
                  className="inline-flex items-center justify-between w-full min-h-[42px] px-4 py-2 rounded-full bg-[#f4f1ff] dark:bg-[#0e0d28] hover:bg-[#14123a] hover:text-white dark:hover:bg-[#ffb400] dark:hover:text-[#14123a] text-sm font-semibold text-[#14123a] dark:text-white transition-colors cursor-pointer"
                >
                  <span>{labels.caseBundleCta}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

interface PhotoCheckResult {
  fileName: string;
  width: number;
  height: number;
  sizeKb: number;
  previewUrl: string;
  verdict: 'print-crisp' | 'social-ready' | 'low-res';
}

export function FormatGuideSection({
  lang = 'en',
  onStartBriefWithContext,
}: {
  lang?: AppLang;
  onStartBriefWithContext: (label: string) => void;
}) {
  const labels = COPY[lang];
  const [toolTab, setToolTab] = useState<'formats' | 'photo-check'>('formats');
  const [activeId, setActiveId] = useState<string>(FORMAT_SPECS[1].id);
  const [photoCheck, setPhotoCheck] = useState<PhotoCheckResult | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSpec = FORMAT_SPECS.find((f) => f.id === activeId) ?? FORMAT_SPECS[0];

  useEffect(() => {
    return () => {
      if (photoCheck?.previewUrl) {
        URL.revokeObjectURL(photoCheck.previewUrl);
      }
    };
  }, [photoCheck]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);

    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a valid image file (JPG, PNG, or WebP).');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const minSide = Math.min(img.naturalWidth, img.naturalHeight);
      let verdict: PhotoCheckResult['verdict'] = 'low-res';
      if (minSide >= 1000) verdict = 'print-crisp';
      else if (minSide >= 580) verdict = 'social-ready';

      setPhotoCheck((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return {
          fileName: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
          previewUrl,
          verdict,
        };
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      setPhotoError('Could not read this image. Try another photo from your gallery.');
    };
    img.src = previewUrl;
  };

  return (
    <section id="formats" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8">
          {/* Segmented Studio Tool Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-[#d8d3f5] dark:border-[#2d2a6b]">
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-1">
                {labels.formatEyebrow}
              </p>
              <h2 className="font-display text-[clamp(1.7rem,3.8vw,2.4rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.08]">
                {toolTab === 'formats'
                  ? labels.formatTitleSizes
                  : labels.formatTitlePhoto}
              </h2>
            </div>

            <div
              role="group"
              aria-label="Pre-design prep mode"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b]"
            >
              <button
                type="button"
                aria-pressed={toolTab === 'formats'}
                onClick={() => setToolTab('formats')}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  toolTab === 'formats'
                    ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                    : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                }`}
              >
                <Ruler className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{labels.formatTabSizes}</span>
              </button>

              <button
                type="button"
                aria-pressed={toolTab === 'photo-check'}
                onClick={() => setToolTab('photo-check')}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  toolTab === 'photo-check'
                    ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                    : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                }`}
              >
                <FileImage className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{labels.formatTabPhoto}</span>
              </button>
            </div>
          </div>

          {toolTab === 'formats' ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 items-center">
              <div>
                <p className="text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[54ch]">
                  {labels.formatSubtitle}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {FORMAT_SPECS.map((spec) => {
                    const selected = spec.id === activeSpec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setActiveId(spec.id)}
                        className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                            : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                        }`}
                      >
                        {spec.name}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white">
                      {activeSpec.name}
                    </h3>
                    <span className="font-mono text-xs sm:text-sm font-bold text-[#ff3d81] tabular-nums">
                      {activeSpec.dimensions}
                    </span>
                  </div>
                  <p className="text-sm text-[#5b5880] dark:text-[#b3afdd]">
                    {activeSpec.bestFor}
                  </p>
                  <p className="text-xs font-semibold text-[#1c1a3d] dark:text-[#ffb400]">
                    {activeSpec.deliveryNote}
                  </p>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() =>
                      onStartBriefWithContext(
                        `${activeSpec.name} (${activeSpec.dimensions})`,
                      )
                    }
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#3a36ff] hover:bg-[#ff3d81] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{labels.formatCta}</span>
                  </button>
                </div>
              </div>

              {/* Visual Proportional Frame Preview */}
              <div className="flex flex-col items-center justify-center min-h-[260px] sm:min-h-[300px] rounded-2xl bg-[#14123a] text-white p-6">
                <div
                  className={`${activeSpec.aspectClass} rounded-xl border-2 border-[#ffb400] bg-gradient-to-br from-[#3a36ff]/40 to-[#ff3d81]/40 flex flex-col items-center justify-center p-4 text-center shadow-xl transition-all duration-200`}
                >
                  <span className="font-display text-lg sm:text-xl font-extrabold text-[#ffb400] tabular-nums">
                    {activeSpec.ratioLabel}
                  </span>
                  <span className="text-xs text-white/90 mt-1 tabular-nums">
                    {activeSpec.dimensions}
                  </span>
                </div>
                <p className="mt-4 text-xs text-[#cfcbff]">
                  Proportional frame preview · {activeSpec.name}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 items-center">
              <div>
                <p className="text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[54ch]">
                  {labels.photoSubtitle}
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#14123a] hover:bg-[#3a36ff] dark:bg-[#ffb400] dark:hover:bg-[#ff3d81] text-white dark:text-[#14123a] dark:hover:text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{photoCheck ? labels.photoChooseAnotherBtn : labels.photoChooseBtn}</span>
                  </button>

                  {photoCheck && (
                    <button
                      type="button"
                      onClick={() =>
                        onStartBriefWithContext(
                          `Photo checked (${photoCheck.width}×${photoCheck.height} px · ${photoCheck.verdict === 'print-crisp' ? 'Print crisp' : photoCheck.verdict === 'social-ready' ? 'Social ready' : 'Needs high-res original'})`,
                        )
                      }
                      className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#ff3d81] hover:bg-[#e1286a] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{labels.photoContinueBtn}</span>
                    </button>
                  )}
                </div>

                {photoError && (
                  <p role="alert" className="mt-3 text-sm font-semibold text-[#ff3d81]">
                    {photoError}
                  </p>
                )}

                {photoCheck && (
                  <div className="mt-6 rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#14123a] dark:text-white">
                        {photoCheck.verdict === 'low-res' ? (
                          <AlertTriangle className="w-4 h-4 text-[#ff3d81] shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#1faa59] shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {photoCheck.verdict === 'print-crisp' && 'Print & Banner Crisp'}
                          {photoCheck.verdict === 'social-ready' && 'Social Media Ready'}
                          {photoCheck.verdict === 'low-res' && 'Low Resolution Warning'}
                        </span>
                      </span>
                      <span className="font-mono text-xs text-[#5b5880] dark:text-[#b3afdd] tabular-nums">
                        {photoCheck.width} × {photoCheck.height} px · {photoCheck.sizeKb} KB
                      </span>
                    </div>

                    <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                      {photoCheck.verdict === 'print-crisp' &&
                        'High-resolution photo! Ideal for birthday flyers, roll-up banners, and crisp A4/A5 printing.'}
                      {photoCheck.verdict === 'social-ready' &&
                        'Good clarity for WhatsApp Status, Instagram posts, and standard flyers. Send as a WhatsApp Document so it stays sharp.'}
                      {photoCheck.verdict === 'low-res' &&
                        'This image looks small or compressed (like a screenshot). For the cleanest result, send the original camera photo as a WhatsApp Document.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Photo Clarity Visual Preview */}
              <div className="flex flex-col items-center justify-center min-h-[260px] sm:min-h-[300px] rounded-2xl bg-[#14123a] text-white p-6 text-center">
                {photoCheck ? (
                  <>
                    <img
                      src={photoCheck.previewUrl}
                      alt={photoCheck.fileName}
                      className="max-h-[210px] w-auto max-w-full rounded-xl object-contain border-2 border-[#ffb400] shadow-lg"
                    />
                    <p className="mt-3 text-xs text-[#cfcbff] truncate max-w-full tabular-nums">
                      {photoCheck.fileName} · {photoCheck.width} × {photoCheck.height} px
                    </p>
                  </>
                ) : (
                  <div className="space-y-2 max-w-[260px]">
                    <FileImage className="w-10 h-10 text-[#ffb400] mx-auto" aria-hidden="true" />
                    <p className="font-display font-bold text-base">
                      {labels.photoEmptyTitle}
                    </p>
                    <p className="text-xs text-[#cfcbff] leading-relaxed">
                      {labels.photoEmptySub}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

