import { useState } from 'react';
import { Check, CreditCard, FileSpreadsheet, MessageCircle, Sparkles } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { CurrencyRates, DisplayCurrency, formatPrimaryPrice } from '../utils/currencyPreview';
import { AppLang } from '../utils/i18n';

interface RetainerPack {
  id: string;
  name: string;
  nameFr: string;
  badge?: string;
  badgeFr?: string;
  monthlyGhs: number;
  summary: string;
  summaryFr: string;
  perks: string[];
  perksFr: string[];
  featured?: boolean;
}

const RETAINER_PACKS: RetainerPack[] = [
  {
    id: 'starter-social',
    name: 'Starter Social Pack',
    nameFr: 'Pack Social Essentiel',
    monthlyGhs: 450,
    summary: 'Ideal for small shops, food vendors & growing pages needing steady weekly visuals.',
    summaryFr: 'Idéal pour boutiques, restaurants et créateurs qui veulent des visuels réguliers.',
    perks: [
      '4 custom social flyers / month',
      'WhatsApp Status & Instagram sizes',
      '48-hour standard delivery',
      '2 revision rounds per design',
    ],
    perksFr: [
      '4 flyers réseaux sociaux / mois',
      'Formats WhatsApp & Instagram inclus',
      'Livraison standard sous 48 h',
      '2 séries de révisions par visuel',
    ],
  },
  {
    id: 'business-growth',
    name: 'Business Growth Pack',
    nameFr: 'Pack Croissance Pro',
    badge: 'Most popular',
    badgeFr: 'Le plus choisi',
    monthlyGhs: 950,
    summary: 'Built for active brands, boutiques, churches & salons running weekly promos.',
    summaryFr: 'Pensé pour marques actives, boutiques et églises avec des promos chaque semaine.',
    featured: true,
    perks: [
      '10 custom designs / month (flyers, promos, stories)',
      'Priority 24-hour design queue',
      'Saved Brand DNA & matching templates',
      'Print-ready + web files included',
    ],
    perksFr: [
      '10 créations / mois (flyers, promos, stories)',
      'File prioritaire livraison 24 h',
      'ADN de marque & modèles cohérents',
      'Fichiers web + prêts à imprimer',
    ],
  },
  {
    id: 'event-pro',
    name: 'Event & Brand Pro',
    nameFr: 'Pack Événement & Marque',
    badge: 'VIP Priority',
    badgeFr: 'Priorité VIP',
    monthlyGhs: 1800,
    summary: 'For event promoters, agencies & NGOs needing nonstop high-impact design support.',
    summaryFr: 'Pour organisateurs, agences et ONG ayant un besoin continu à fort impact.',
    perks: [
      '20 custom designs / month',
      'Same-day Express Rush priority slots',
      'Banners, tickets, invitations & carousels',
      'Editable source files on request',
    ],
    perksFr: [
      '20 créations / mois',
      'Créneaux prioritaires Express le jour même',
      'Bannières, billets, invitations & carrousels',
      'Fichiers sources modifiables sur demande',
    ],
  },
];

interface RetainerPackagesSectionProps {
  displayCurrency?: DisplayCurrency;
  currencyRates?: CurrencyRates;
  lang?: AppLang;
  paystackEnabled?: boolean;
  onPayWithPaystack?: (amount: string, label: string) => void;
  onOpenCorporateQuote?: (preset: { service: string; amountGhs: number }) => void;
}

export function RetainerPackagesSection({
  displayCurrency = 'GHS',
  currencyRates,
  lang = 'en',
  paystackEnabled = false,
  onPayWithPaystack,
  onOpenCorporateQuote,
}: RetainerPackagesSectionProps) {
  const isFr = lang === 'fr';
  const [billing, setBilling] = useState<'monthly' | 'quarterly'>('monthly');

  return (
    <section id="retainers" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              {isFr ? 'Abonnements mensuels · Studio dédié' : 'Monthly design retainers'}
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Un designer dédié chaque mois'
                : 'Keep your brand fresh every single month'}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch]">
              {isFr
                ? 'Un forfait simple pour ne plus courir après des flyers à la dernière minute. Sans engagement long.'
                : 'Lock in predictable monthly flyers, promos, and event posters at better value than single orders — cancel or pause anytime.'}
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] self-start md:self-auto shrink-0">
            <button
              type="button"
              aria-pressed={billing === 'monthly'}
              onClick={() => setBilling('monthly')}
              className={`min-h-[36px] px-4 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                billing === 'monthly'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd]'
              }`}
            >
              {isFr ? 'Mensuel' : 'Monthly'}
            </button>
            <button
              type="button"
              aria-pressed={billing === 'quarterly'}
              onClick={() => setBilling('quarterly')}
              className={`min-h-[36px] px-4 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                billing === 'quarterly'
                  ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                  : 'text-[#5b5880] dark:text-[#b3afdd]'
              }`}
            >
              {isFr ? 'Trimestriel (−10 %)' : 'Quarterly (Save 10%)'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {RETAINER_PACKS.map((pack) => {
            const totalGhs =
              billing === 'monthly'
                ? pack.monthlyGhs
                : Math.round(pack.monthlyGhs * 3 * 0.9);
            const priceInfo = formatPrimaryPrice(totalGhs, displayCurrency, currencyRates);
            const periodLabel =
              billing === 'monthly' ? (isFr ? '/ mois' : '/ mo') : isFr ? '/ trimestre' : '/ 3 mos';
            const title = isFr ? pack.nameFr : pack.name;
            const badge = isFr ? pack.badgeFr : pack.badge;

            const waUrl = buildWhatsAppUrl(
              `Hello Smart Don! I’m interested in the ${pack.name} (${billing === 'monthly' ? 'Monthly' : 'Quarterly -10%'} · GH₵${totalGhs}). Let’s get started!`,
            );

            return (
              <div
                key={pack.id}
                className={`rounded-3xl p-6 flex flex-col justify-between gap-6 border transition-all sd-card-hover ${
                  pack.featured
                    ? 'bg-[#14123a] text-white border-[#ffb400] shadow-xl'
                    : 'bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={`font-display text-xl font-extrabold leading-tight ${
                        pack.featured ? 'text-white' : 'text-[#14123a] dark:text-white'
                      }`}
                    >
                      {title}
                    </h3>
                    {badge && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0 whitespace-nowrap ${
                          pack.featured
                            ? 'bg-[#ffb400] text-[#14123a]'
                            : 'bg-[#ff3d81]/15 text-[#ff3d81]'
                        }`}
                      >
                        {pack.featured && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                        <span>{badge}</span>
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span
                        className={`font-display text-3xl sm:text-[2.15rem] font-extrabold tabular-nums tracking-tight ${
                          pack.featured ? 'text-[#ffb400]' : 'text-[#14123a] dark:text-[#ffb400]'
                        }`}
                      >
                        {priceInfo}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          pack.featured ? 'text-[#cfcbff]' : 'text-[#5b5880] dark:text-[#b3afdd]'
                        }`}
                      >
                        {periodLabel}
                      </span>
                    </div>
                    {displayCurrency !== 'GHS' && (
                      <p
                        className={`text-xs mt-1 tabular-nums ${
                          pack.featured ? 'text-[#cfcbff]' : 'text-[#5b5880] dark:text-[#b3afdd]'
                        }`}
                      >
                        {isFr
                          ? `Facturé GH₵${totalGhs.toLocaleString()} au paiement`
                          : `Billed as GH₵${totalGhs.toLocaleString()} at checkout`}
                      </p>
                    )}
                  </div>

                  <p
                    className={`text-sm leading-relaxed ${
                      pack.featured ? 'text-[#dcd9ff]' : 'text-[#5b5880] dark:text-[#b3afdd]'
                    }`}
                  >
                    {isFr ? pack.summaryFr : pack.summary}
                  </p>

                  <ul className="space-y-2.5 pt-2 border-t border-current/10">
                    {(isFr ? pack.perksFr : pack.perks).map((perk) => (
                      <li key={perk} className="flex items-start gap-2.5 text-sm">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            pack.featured ? 'text-[#7ef0a8]' : 'text-[#1faa59]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  {paystackEnabled && onPayWithPaystack && (
                    <button
                      type="button"
                      onClick={() =>
                        onPayWithPaystack(
                          String(totalGhs),
                          `${pack.name} (${billing === 'monthly' ? 'Monthly' : 'Quarterly'})`,
                        )
                      }
                      className={`w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full text-sm font-bold cursor-pointer transition-colors ${
                        pack.featured
                          ? 'bg-[#ffb400] hover:bg-[#ff3d81] text-[#14123a] hover:text-white'
                          : 'bg-[#09A5DB] hover:bg-[#0789b7] text-white'
                      }`}
                    >
                      <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{isFr ? 'Souscrire via Paystack' : 'Subscribe via Paystack'}</span>
                    </button>
                  )}

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                      pack.featured && !paystackEnabled
                        ? 'bg-[#1faa59] hover:bg-[#17893f] text-white'
                        : pack.featured
                          ? 'bg-white/10 hover:bg-white/20 text-white'
                          : 'bg-[#1faa59] hover:bg-[#17893f] text-white'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{isFr ? 'Démarrer sur WhatsApp' : 'Start on WhatsApp'}</span>
                  </a>

                  {onOpenCorporateQuote && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCorporateQuote({
                          service: `${pack.name} (${billing === 'monthly' ? 'Monthly Retainer' : 'Quarterly Retainer -10%'})`,
                          amountGhs: totalGhs,
                        })
                      }
                      className={`w-full inline-flex items-center justify-center gap-1.5 min-h-[36px] text-xs font-semibold cursor-pointer hover:underline ${
                        pack.featured ? 'text-[#cfcbff]' : 'text-[#5b5880] dark:text-[#b3afdd]'
                      }`}
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isFr ? 'Devis PDF entreprise' : 'Need a corporate PDF quote?'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
