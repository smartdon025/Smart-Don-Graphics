import { useMemo, useState } from 'react';
import { Clock, FileText, Globe, MessageCircle, Zap } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface CityOption {
  id: string;
  label: string;
  tz: string;
}

const QUICK_CITIES: CityOption[] = [
  { id: 'gh', label: 'Tamale / Accra', tz: 'Africa/Accra' },
  { id: 'ng', label: 'Lagos', tz: 'Africa/Lagos' },
  { id: 'uk', label: 'London', tz: 'Europe/London' },
  { id: 'fr', label: 'Paris', tz: 'Europe/Paris' },
  { id: 'us', label: 'New York', tz: 'America/New_York' },
  { id: 'ca', label: 'Toronto', tz: 'America/Toronto' },
];

type SpeedId = 'rush' | 'standard' | 'pack';

const SPEED_OPTIONS: {
  id: SpeedId;
  hours: number;
  label: string;
  labelFr: string;
  note: string;
  noteFr: string;
}[] = [
  {
    id: 'rush',
    hours: 6,
    label: 'Same-Day Express',
    labelFr: 'Express le jour même',
    note: 'First draft in ~6 hours',
    noteFr: 'Premier aperçu sous ~6 h',
  },
  {
    id: 'standard',
    hours: 24,
    label: 'Standard 24h',
    labelFr: 'Standard 24 h',
    note: 'Most flyers & promos',
    noteFr: 'Flyers & visuels promos',
  },
  {
    id: 'pack',
    hours: 72,
    label: 'Full Brand Pack',
    labelFr: 'Pack Identité',
    note: '3 days · cards, kit & multi-size',
    noteFr: '3 jours · cartes & kit complet',
  },
];

function getInitialTz(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Accra';
  } catch {
    return 'Africa/Accra';
  }
}

function formatInTimezone(date: Date, timeZone: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toUTCString().slice(0, 22);
  }
}

interface DeliveryTimezoneSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function DeliveryTimezoneSection({
  lang = 'en',
  onStartBriefWithContext,
}: DeliveryTimezoneSectionProps) {
  const isFr = lang === 'fr';
  const locale = isFr ? 'fr-FR' : 'en-GB';
  const [speedId, setSpeedId] = useState<SpeedId>('standard');
  const [selectedTz, setSelectedTz] = useState<string>(() => getInitialTz());

  const speed = SPEED_OPTIONS.find((s) => s.id === speedId) ?? SPEED_OPTIONS[1];

  const estimate = useMemo(() => {
    const now = new Date();
    const gmtHour = now.getUTCHours();
    // Studio operating window: 08:00 - 20:00 GMT
    const isStudioOpen = gmtHour >= 8 && gmtHour < 20;
    const target = new Date(now.getTime() + speed.hours * 60 * 60 * 1000);
    // If ordered late at night and rush is chosen, start window opens at 08:00 GMT next morning
    if (!isStudioOpen && speed.id === 'rush') {
      const nextMorning = new Date(now);
      if (gmtHour >= 20) nextMorning.setUTCDate(nextMorning.getUTCDate() + 1);
      nextMorning.setUTCHours(8 + 6, 0, 0, 0);
      return {
        isStudioOpen,
        localReady: formatInTimezone(nextMorning, selectedTz, locale),
        studioReady: formatInTimezone(nextMorning, 'Africa/Accra', locale),
      };
    }
    return {
      isStudioOpen,
      localReady: formatInTimezone(target, selectedTz, locale),
      studioReady: formatInTimezone(target, 'Africa/Accra', locale),
    };
  }, [speed, selectedTz, locale]);

  const activeCityLabel =
    QUICK_CITIES.find((c) => c.tz === selectedTz)?.label || selectedTz.replace(/_/g, ' ');

  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I checked the delivery calculator for "${speed.label}". Estimated ready time in ${activeCityLabel}: ${estimate.localReady}. Can I book this slot?`,
  );

  return (
    <section id="delivery-time" className="py-10 sm:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-[#14123a] text-white border border-[#2d2a6b] p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center">
            <div className="space-y-5">
              <div>
                <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ffb400] mb-1.5 inline-flex items-center gap-1.5">
                  <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Livraison internationale' : 'Worldwide Delivery Estimator'}</span>
                </p>
                <h2 className="font-display text-[clamp(1.75rem,3.6vw,2.5rem)] font-extrabold tracking-tight leading-[1.08]">
                  {isFr
                    ? 'Quand votre design sera-t-il prêt chez vous ?'
                    : 'See exactly when your design lands in your timezone'}
                </h2>
              </div>

              {/* Speed pills */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SPEED_OPTIONS.map((opt) => {
                  const active = opt.id === speedId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSpeedId(opt.id)}
                      className={`min-h-[54px] px-4 py-2.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ffb400] text-[#14123a] border-[#ffb400]'
                          : 'bg-white/5 text-white border-white/15 hover:border-[#ffb400]/60'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-extrabold">
                        {opt.id === 'rush' && <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                        <span>{isFr ? opt.labelFr : opt.label}</span>
                      </span>
                      <span
                        className={`block text-[11px] mt-0.5 ${
                          active ? 'text-[#14123a]/85 font-semibold' : 'text-[#cfcbff]'
                        }`}
                      >
                        {isFr ? opt.noteFr : opt.note}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* City Selector */}
              <div>
                <p className="text-xs font-semibold text-[#cfcbff] mb-2">
                  {isFr ? 'Choisissez votre ville / fuseau horaire :' : 'Select your city / timezone:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_CITIES.map((city) => {
                    const active = selectedTz === city.tz;
                    return (
                      <button
                        key={city.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedTz(city.tz)}
                        className={`min-h-[34px] px-3.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#ff3d81] text-white border-[#ff3d81]'
                            : 'bg-white/5 text-[#e6e3ff] border-white/15 hover:bg-white/15'
                        }`}
                      >
                        {city.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Output Card */}
            <div className="rounded-2xl bg-white/10 border border-white/15 p-6 space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb400]">
                  {isFr ? `Prêt vers (${activeCityLabel})` : `Estimated ready (${activeCityLabel})`}
                </p>
                <p className="font-display text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                  {estimate.localReady}
                </p>
              </div>

              <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-3 text-xs text-[#cfcbff]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#ffb400] shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Heure studio (Tamale GMT)' : 'Studio time (Tamale GMT)'}</span>
                </span>
                <span className="font-bold text-white tabular-nums text-right">
                  {estimate.studioReady}
                </span>
              </div>

              <p className="text-xs text-[#e6e3ff] leading-relaxed">
                {estimate.isStudioOpen
                  ? isFr
                    ? 'Notre studio est actuellement ouvert (8 h – 20 h GMT) et prend les commandes immédiatement.'
                    : 'Studio hours are active right now (8 AM – 8 PM GMT). New briefs enter the design queue immediately.'
                  : isFr
                    ? 'En dehors des heures (8 h – 20 h GMT). Les commandes express démarrent dès 8 h GMT.'
                    : 'Outside active desk hours (8 AM – 8 PM GMT). Express orders begin first thing at 8 AM GMT.'}
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Réserver ce créneau' : 'Book this slot'}</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    onStartBriefWithContext(
                      `Delivery slot: ${speed.label} — target ready ${estimate.localReady} (${activeCityLabel})`,
                    )
                  }
                  className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-full bg-white text-[#14123a] hover:bg-[#f4f1ff] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isFr ? 'Ouvrir le brief' : 'Start brief'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
