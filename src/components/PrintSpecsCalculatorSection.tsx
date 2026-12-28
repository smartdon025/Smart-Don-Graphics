import { useState } from 'react';
import { FileText, MessageCircle, Ruler } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface PrintSpec {
  id: string;
  name: string;
  nameFr: string;
  mm: string;
  inches: string;
  pixels300: string;
  useCase: string;
  useCaseFr: string;
  aspectClass: string;
}

const PRINT_SPECS: PrintSpec[] = [
  {
    id: 'card',
    name: 'Business Card',
    nameFr: 'Carte de visite',
    mm: '90 × 54 mm',
    inches: '3.5 × 2.1 in',
    pixels300: '1063 × 638 px',
    useCase: '350gsm matte or glossy card stock',
    useCaseFr: 'Carton 350 g mat ou brillant',
    aspectClass: 'aspect-[90/54] max-w-[260px]',
  },
  {
    id: 'a6',
    name: 'A6 Handbill',
    nameFr: 'Flyer A6',
    mm: '105 × 148 mm',
    inches: '4.1 × 5.8 in',
    pixels300: '1240 × 1748 px',
    useCase: 'Street handouts, pocket invites & promos',
    useCaseFr: 'Distribution de rue & invitations compactes',
    aspectClass: 'aspect-[105/148] max-w-[190px]',
  },
  {
    id: 'a5',
    name: 'A5 Standard Flyer',
    nameFr: 'Flyer A5',
    mm: '148 × 210 mm',
    inches: '5.8 × 8.3 in',
    pixels300: '1748 × 2480 px',
    useCase: 'Most popular for events, churches & restaurants',
    useCaseFr: 'Le format favori pour événements & restaurants',
    aspectClass: 'aspect-[148/210] max-w-[210px]',
  },
  {
    id: 'a4',
    name: 'A4 Poster / Menu',
    nameFr: 'Affiche / Menu A4',
    mm: '210 × 297 mm',
    inches: '8.3 × 11.7 in',
    pixels300: '2480 × 3508 px',
    useCase: 'Menus, certificates, letterheads & noticeboards',
    useCaseFr: 'Menus, certificats, en-têtes & affichages',
    aspectClass: 'aspect-[210/297] max-w-[225px]',
  },
  {
    id: 'a3',
    name: 'A3 Wall Poster',
    nameFr: 'Affiche murale A3',
    mm: '297 × 420 mm',
    inches: '11.7 × 16.5 in',
    pixels300: '3508 × 4961 px',
    useCase: 'Shop windows, salons & conference walls',
    useCaseFr: 'Vitrines, salons & salles de conférence',
    aspectClass: 'aspect-[297/420] max-w-[240px]',
  },
  {
    id: 'rollup',
    name: 'Roll-Up Banner',
    nameFr: 'Kakemono / Roll-up',
    mm: '850 × 2000 mm',
    inches: '33.5 × 78.7 in',
    pixels300: '2500 × 5880 px (150 DPI)',
    useCase: 'Exhibitions, church stages & trade booths',
    useCaseFr: 'Expositions, scènes & stands professionnels',
    aspectClass: 'aspect-[85/200] max-w-[140px]',
  },
];

const FINISH_OPTIONS = [
  { id: 'matte', label: 'Matte Finish', labelFr: 'Finition Mate' },
  { id: 'gloss', label: 'Glossy Shine', labelFr: 'Brillant' },
  { id: 'laminated', label: 'Laminated', labelFr: 'Pelliculé' },
];

interface PrintSpecsCalculatorSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function PrintSpecsCalculatorSection({
  lang = 'en',
  onStartBriefWithContext,
}: PrintSpecsCalculatorSectionProps) {
  const isFr = lang === 'fr';
  const [specId, setSpecId] = useState('a5');
  const [finishId, setFinishId] = useState('matte');
  const [showBleed, setShowBleed] = useState(true);

  const spec = PRINT_SPECS.find((s) => s.id === specId) ?? PRINT_SPECS[2];
  const finish = FINISH_OPTIONS.find((f) => f.id === finishId) ?? FINISH_OPTIONS[0];

  const summary = `Print-Ready Spec: ${spec.name} (${spec.mm} / ${spec.inches} · ${spec.pixels300}) · Finish: ${finish.label} · Includes 3mm CMYK bleed marks`;
  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I used your Print Guide and need a print-ready CMYK file:\n- Format: ${spec.name} (${spec.mm} / ${spec.inches})\n- Suggested finish: ${finish.label}\n- Resolution: ${spec.pixels300} + 3mm bleed`,
  );

  return (
    <section id="print-specs" className="py-12 sm:py-16 bg-white/60 dark:bg-[#121034]/60 border-y border-[#d8d3f5]/60 dark:border-[#2d2a6b]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="max-w-[65ch] mb-7">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2 inline-flex items-center gap-1.5">
            <Ruler className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Guide impression & fond perdu' : 'Print Size & Bleed Guide'}</span>
          </p>
          <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
            {isFr
              ? 'Choisissez le bon format d’impression avant de commander'
              : 'Pick the exact print size with zero cut-off text'}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 items-center">
          <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-7 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {PRINT_SPECS.map((s) => {
                const active = s.id === specId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSpecId(s.id)}
                    className={`min-h-[56px] px-3 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81]'
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-extrabold leading-tight">
                      {isFr ? s.nameFr : s.name}
                    </span>
                    <span className={`block text-[11px] tabular-nums mt-0.5 ${active ? 'opacity-85' : 'text-[#5b5880] dark:text-[#b3afdd]'}`}>
                      {s.mm}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                  {isFr ? 'Métrique' : 'Metric'}
                </p>
                <p className="font-display text-sm sm:text-base font-extrabold text-[#14123a] dark:text-white tabular-nums mt-0.5">
                  {spec.mm}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                  {isFr ? 'Pouces' : 'Imperial'}
                </p>
                <p className="font-display text-sm sm:text-base font-extrabold text-[#14123a] dark:text-white tabular-nums mt-0.5">
                  {spec.inches}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5b5880] dark:text-[#b3afdd]">
                  300 DPI
                </p>
                <p className="font-display text-sm sm:text-base font-extrabold text-[#ff3d81] tabular-nums mt-0.5">
                  {spec.pixels300}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {FINISH_OPTIONS.map((f) => {
                  const active = finishId === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFinishId(f.id)}
                      className={`min-h-[34px] px-3 rounded-full text-xs font-bold border cursor-pointer ${
                        active
                          ? 'bg-[#3a36ff] text-white border-[#3a36ff]'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#5b5880] dark:text-[#b3afdd] border-[#d8d3f5] dark:border-[#2d2a6b]'
                      }`}
                    >
                      {isFr ? f.labelFr : f.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-pressed={showBleed}
                onClick={() => setShowBleed((v) => !v)}
                className="text-xs font-bold text-[#ff3d81] hover:underline underline-offset-4 cursor-pointer"
              >
                {showBleed
                  ? isFr
                    ? 'Masquer repères de coupe'
                    : 'Hide 3mm bleed guide'
                  : isFr
                    ? 'Afficher repères de coupe'
                    : 'Show 3mm bleed guide'}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Demander devis impression' : 'Ask for print quote'}</span>
              </a>
              <button
                type="button"
                onClick={() => onStartBriefWithContext(summary)}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:opacity-90 text-white dark:text-[#14123a] text-sm font-bold transition-opacity cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Envoyer ce format' : 'Use in my brief'}</span>
              </button>
            </div>
          </div>

          {/* Visual Bleed & Trim Diagram */}
          <div className="rounded-3xl bg-[#14123a] text-white p-7 sm:p-9 flex flex-col items-center justify-center gap-5 min-h-[320px]">
            <div
              className={`w-full mx-auto ${spec.aspectClass} rounded-md transition-all relative flex items-center justify-center ${
                showBleed ? 'p-3 bg-[#ff3d81]/30 border border-dashed border-[#ff3d81]' : 'p-0'
              }`}
            >
              <div className="w-full h-full bg-white text-[#14123a] rounded-sm p-3 flex flex-col items-center justify-center text-center shadow-lg relative">
                {showBleed && (
                  <div className="absolute inset-2.5 border border-dashed border-[#1faa59] pointer-events-none" />
                )}
                <p className="font-display text-sm sm:text-base font-extrabold">
                  {isFr ? spec.nameFr : spec.name}
                </p>
                <p className="text-[11px] font-mono text-[#5b5880] tabular-nums mt-0.5">
                  {spec.mm}
                </p>
                <p className="text-[11px] font-bold text-[#3a36ff] mt-1">
                  {isFr ? finish.labelFr : finish.label}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-[#e6e3ff]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#ff3d81]/50 border border-[#ff3d81]" />
                <span>{isFr ? 'Fond perdu 3 mm' : '3mm Bleed edge'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm border border-dashed border-[#1faa59]" />
                <span>{isFr ? 'Zone texte sûre' : 'Safe text margin'}</span>
              </span>
            </div>
            <p className="text-xs text-[#cfcbff] text-center max-w-[36ch]">
              {isFr ? spec.useCaseFr : spec.useCase}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
