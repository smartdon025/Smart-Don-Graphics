import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, MessageCircle, Receipt } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';

export function OwnerQuickQuoteCard() {
  const [open, setOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [service, setService] = useState('Event Flyer Design (HD + Print PDF)');
  const [totalGhs, setTotalGhs] = useState('120');
  const [turnaround, setTurnaround] = useState('24 hours after deposit');
  const [plan, setPlan] = useState<'deposit' | 'full'>('deposit');
  const [copied, setCopied] = useState(false);

  const total = Math.max(0, Number(totalGhs) || 0);
  const deposit = Math.round(total * 0.5);
  const balance = Math.max(0, total - deposit);

  const quoteMessage = [
    `Hello${clientName.trim() ? ` ${clientName.trim()}` : ''}! Here is your official quote from Smart Don Graphics:`,
    '',
    `• Service: ${service.trim() || 'Graphic Design Package'}`,
    `• Included: HD Social Version + 300 DPI Print PDF + 2–3 revisions`,
    `• Turnaround: ${turnaround.trim() || '24 hours'}`,
    `• Total Price: GH₵${total}`,
    plan === 'deposit'
      ? `• To start now (50% deposit): GH₵${deposit}\n• Balance after draft approval: GH₵${balance}`
      : `• Payment due (Full): GH₵${total}`,
    '',
    'You will review & approve the watermarked draft before final clean files are sent. Reply “CONFIRMED” to lock your spot!',
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(quoteMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#3a36ff]/30 dark:border-[#ffb400]/30 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/60 dark:hover:bg-white/5 transition-colors"
      >
        <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#14123a] dark:text-white">
          <Receipt className="w-4 h-4 text-[#3a36ff] dark:text-[#ffb400] shrink-0" aria-hidden="true" />
          <span>1-Tap WhatsApp Quote Builder</span>
          <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd] hidden sm:inline">
            (auto 50% deposit math)
          </span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#5b5880] dark:text-[#b3afdd] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#5b5880] dark:text-[#b3afdd] shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-2 border-t border-[#d8d3f5]/70 dark:border-[#2d2a6b] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Client name"
              className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm"
            />
            <input
              type="text"
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="Design service"
              className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm"
            />
            <input
              type="number"
              min={0}
              value={totalGhs}
              onChange={(e) => setTotalGhs(e.target.value)}
              placeholder="Total GH₵"
              aria-label="Total quote amount in GH₵"
              className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm font-bold tabular-nums"
            />
            <input
              type="text"
              value={turnaround}
              onChange={(e) => setTurnaround(e.target.value)}
              placeholder="Turnaround"
              className="w-full min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={plan === 'deposit'}
                onClick={() => setPlan('deposit')}
                className={`min-h-[32px] px-3 rounded-full text-[11px] font-bold cursor-pointer border ${
                  plan === 'deposit'
                    ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                    : 'bg-white dark:bg-[#1a1850] text-[#5b5880] dark:text-[#b3afdd] border-[#d8d3f5] dark:border-[#2d2a6b]'
                }`}
              >
                50% Deposit (GH₵{deposit})
              </button>
              <button
                type="button"
                aria-pressed={plan === 'full'}
                onClick={() => setPlan('full')}
                className={`min-h-[32px] px-3 rounded-full text-[11px] font-bold cursor-pointer border ${
                  plan === 'full'
                    ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                    : 'bg-white dark:bg-[#1a1850] text-[#5b5880] dark:text-[#b3afdd] border-[#d8d3f5] dark:border-[#2d2a6b]'
                }`}
              >
                Full Payment (GH₵{total})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#7ef0a8] dark:text-[#0d4a34]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Quote copied!' : 'Copy quote'}</span>
              </button>
              <a
                href={buildWhatsAppUrl(quoteMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs font-bold"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Send on WhatsApp</span>
              </a>
            </div>
          </div>

          <pre className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3 text-[11px] font-sans text-[#1c1a3d] dark:text-[#e6e3ff] whitespace-pre-wrap leading-relaxed">
            {quoteMessage}
          </pre>
        </div>
      )}
    </div>
  );
}
