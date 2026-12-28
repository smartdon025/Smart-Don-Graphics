import { useState } from 'react';
import { Check, CheckCircle2, FileText, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface CheckItem {
  id: string;
  label: string;
  labelFr: string;
  hint: string;
  hintFr: string;
}

const CHECK_ITEMS: CheckItem[] = [
  {
    id: 'wording',
    label: 'Exact headline & wording',
    labelFr: 'Texte et titre exacts',
    hint: 'Double-check names & spelling',
    hintFr: 'Vérifiez l’orthographe des noms',
  },
  {
    id: 'details',
    label: 'Date, time, venue & phone',
    labelFr: 'Date, heure, lieu & contact',
    hint: 'Include country code if international',
    hintFr: 'Avec indicatif si international',
  },
  {
    id: 'media',
    label: 'Clear photo or logo ready',
    labelFr: 'Photo nette ou logo prêt',
    hint: 'Bright, unblurred image works best',
    hintFr: 'Une image lumineuse et nette',
  },
  {
    id: 'size',
    label: 'Preferred size or platform',
    labelFr: 'Format ou réseau souhaité',
    hint: 'e.g. WhatsApp Status, IG, A5 Print',
    hintFr: 'ex. Statut WhatsApp, IG, Flyer A5',
  },
  {
    id: 'deadline',
    label: 'Target delivery date',
    labelFr: 'Date limite de livraison',
    hint: 'Standard 24h or Express Rush',
    hintFr: 'Standard 24 h ou Express',
  },
];

interface PreOrderChecklistCardProps {
  lang?: AppLang;
  onOpenBrief: () => void;
}

export function PreOrderChecklistCard({
  lang = 'en',
  onOpenBrief,
}: PreOrderChecklistCardProps) {
  const isFr = lang === 'fr';
  const [checked, setChecked] = useState<string[]>(['wording']);

  const toggle = (id: string) => {
    setChecked((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const count = checked.length;
  const total = CHECK_ITEMS.length;
  const pct = Math.round((count / total) * 100);
  const allReady = count === total;

  const readyLabels = CHECK_ITEMS.filter((i) => checked.includes(i.id))
    .map((i) => `✓ ${isFr ? i.labelFr : i.label}`)
    .join('\n');

  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I used your pre-order checklist (${count}/${total} ready):\n${readyLabels}\nLet’s start my design!`,
  );

  return (
    <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#3a36ff] dark:text-[#ffb400]">
            {isFr ? 'Préparez votre commande en 30 s' : '30-second readiness checklist'}
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#14123a] dark:text-white mt-0.5">
            {isFr
              ? 'Avez-vous tout ce qu’il faut pour démarrer ?'
              : 'Have these ready for the fastest delivery'}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold tabular-nums ${
            allReady
              ? 'bg-[#1faa59] text-white'
              : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#14123a] dark:text-[#ffb400]'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {allReady
              ? isFr
                ? 'Prêt à envoyer !'
                : 'Ready to send!'
              : `${count}/${total}`}
          </span>
        </span>
      </div>

      {/* Progress Bar */}
      <div className="h-2 rounded-full bg-[#f4f1ff] dark:bg-[#0e0d28] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#3a36ff] via-[#ff3d81] to-[#1faa59] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {CHECK_ITEMS.map((item) => {
          const active = checked.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="checkbox"
              aria-checked={active}
              onClick={() => toggle(item.id)}
              className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                active
                  ? 'bg-[#1faa59]/10 border-[#1faa59] text-[#14123a] dark:text-white'
                  : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81]'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                    active
                      ? 'bg-[#1faa59] border-[#1faa59] text-white'
                      : 'border-[#5b5880]/40 bg-white dark:bg-[#1a1850]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </span>
              </span>
              <span className="text-xs font-extrabold leading-snug">
                {isFr ? item.labelFr : item.label}
              </span>
              <span className="text-[11px] text-[#5b5880] dark:text-[#b3afdd] leading-snug">
                {isFr ? item.hintFr : item.hint}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
          {allReady
            ? isFr
              ? 'Parfait ! Votre commande peut démarrer immédiatement.'
              : 'Awesome — your order has everything needed to start fast.'
            : isFr
              ? 'Pas encore tout ? Envoyez un message, Smart Don vous guide.'
              : 'Missing one item? No problem — message us and we’ll help you finalize it.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs font-bold"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Envoyer sur WhatsApp' : 'Send on WhatsApp'}</span>
          </a>
          <button
            type="button"
            onClick={onOpenBrief}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-bold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Ouvrir le brief' : 'Open brief'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
