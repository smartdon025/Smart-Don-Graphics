import { useEffect, useState } from 'react';
import { Clock, Globe, Printer, ShieldCheck, MessageSquareMore } from 'lucide-react';
import { AppLang, COPY } from '../utils/i18n';

export interface GlobalPrintSize {
  id: string;
  region: 'UK / EU' | 'US / Canada' | 'Social';
  label: string;
  dims: string;
}

export const GLOBAL_PRINT_SIZES: GlobalPrintSize[] = [
  { id: 'social-square', region: 'Social', label: 'Square Post', dims: '1080×1080 px' },
  { id: 'social-story', region: 'Social', label: 'Story / Reel / Status', dims: '1080×1920 px' },
  { id: 'eu-a4', region: 'UK / EU', label: 'A4 Flyer / Poster', dims: '210×297 mm' },
  { id: 'eu-a5', region: 'UK / EU', label: 'A5 Flyer / Invite', dims: '148×210 mm' },
  { id: 'eu-a3', region: 'UK / EU', label: 'A3 Large Poster', dims: '297×420 mm' },
  { id: 'us-letter', region: 'US / Canada', label: 'US Letter', dims: '8.5×11 in' },
  { id: 'us-4x6', region: 'US / Canada', label: '4×6 Postcard', dims: '4×6 in' },
  { id: 'us-tabloid', region: 'US / Canada', label: 'Tabloid / Event', dims: '11×17 in' },
];

function formatClock(date: Date, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
}

function formatDeliveryEta(baseDate: Date, hoursAhead: number): string {
  const target = new Date(baseDate.getTime() + hoursAhead * 3600 * 1000);
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(target);
  } catch {
    return target.toLocaleString();
  }
}

function getLocalZoneLabel(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const city = tz.split('/').pop()?.replace(/_/g, ' ');
    return city || tz || 'Local';
  } catch {
    return 'Local';
  }
}

export function TimezoneDeliveryBar({
  lang = 'en',
  variant = 'dark',
}: {
  lang?: AppLang;
  variant?: 'dark' | 'card';
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const labels = COPY[lang];
  const ghanaTime = formatClock(now, 'Africa/Accra');
  const localTime = formatClock(now);
  const localZone = getLocalZoneLabel();
  const isGhanaLocal = localZone.toLowerCase() === 'accra';
  const standardEta = formatDeliveryEta(now, 24);
  const expressEta = formatDeliveryEta(now, 4);

  const wrapperClass =
    variant === 'dark'
      ? 'mt-6 rounded-2xl bg-white/5 border border-white/15 px-4 py-3 text-xs sm:text-sm'
      : 'mt-8 rounded-2xl bg-white/10 border border-white/20 px-4 py-3.5 text-xs sm:text-sm';

  return (
    <div className={wrapperClass}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex items-center gap-2 text-[#ffb400] font-bold">
          <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{labels.tzHeading}</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[#e6e3ff] tabular-nums">
          <span>
            <span className="text-[#cfcbff]">{labels.tzGhanaLabel}: </span>
            <strong className="text-white font-bold">{ghanaTime}</strong>
          </span>

          {!isGhanaLocal && (
            <span>
              <span className="text-[#cfcbff]">
                {labels.tzLocalLabel} ({localZone}):{' '}
              </span>
              <strong className="text-white font-bold">{localTime}</strong>
            </span>
          )}

          <span>
            <span className="text-[#cfcbff]">{labels.tzStandardLabel}: </span>
            <strong className="text-[#7ef0a8] font-bold">{standardEta}</strong>
          </span>

          <span>
            <span className="text-[#cfcbff]">{labels.tzExpressLabel}: </span>
            <strong className="text-[#ffb400] font-bold">{expressEta}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

const WORKFLOW_ICONS = [Globe, ShieldCheck, Printer, MessageSquareMore];

export function InternationalWorkflowStrip({ lang = 'en' }: { lang?: AppLang }) {
  const labels = COPY[lang];

  return (
    <div className="mt-10 pt-8 border-t border-white/15">
      <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#ffb400] mb-1.5">
        {labels.remoteEyebrow}
      </p>
      <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white mb-5">
        {labels.remoteTitle}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {labels.remoteItems.map((item, idx) => {
          const Icon = WORKFLOW_ICONS[idx % WORKFLOW_ICONS.length];
          return (
            <div
              key={item.title}
              className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2"
            >
              <div className="w-9 h-9 rounded-xl bg-[#ffb400]/20 text-[#ffb400] flex items-center justify-center">
                <Icon className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <h4 className="font-display text-base font-bold text-white">{item.title}</h4>
              <p className="text-xs sm:text-sm text-[#cfcbff] leading-relaxed">{item.body}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
