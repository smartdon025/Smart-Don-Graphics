import { useState } from 'react';
import { ArrowUpRight, FileText } from 'lucide-react';
import { PORTFOLIO_SAMPLES, PortfolioSample } from '../data/siteData';

interface ShowcaseAndFormatsProps {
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
    bestFor: 'Handouts, shop posters, menus, and local Tamale print-shop production.',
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
  onSelectSample,
  onStartBriefWithContext,
}: ShowcaseAndFormatsProps) {
  return (
    <section id="case-studies" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
          Brand suites
        </p>
        <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
          Cohesive brand showcases
        </h2>
        <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[60ch] mb-8">
          See how flyers, business cards, menus, and banners come together as a complete visual package.
        </p>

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
                          className="w-full h-full object-cover block"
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
                  <span>Request a brand bundle</span>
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

export function FormatGuideSection({
  onStartBriefWithContext,
}: {
  onStartBriefWithContext: (label: string) => void;
}) {
  const [activeId, setActiveId] = useState<string>(FORMAT_SPECS[1].id);
  const activeSpec = FORMAT_SPECS.find((f) => f.id === activeId) ?? FORMAT_SPECS[0];

  return (
    <section id="formats" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 items-center">
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
                Size &amp; format guide
              </p>
              <h2 className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.08]">
                Not sure what size to pick?
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[54ch]">
                Tap a format below to compare proportions and exact dimensions for social media or print.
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
                  <span>Start brief in this format</span>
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
        </div>
      </div>
    </section>
  );
}
