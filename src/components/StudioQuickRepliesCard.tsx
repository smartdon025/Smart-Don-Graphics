import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, MessageCircle, Zap } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';

interface QuickReply {
  id: string;
  label: string;
  text: string;
}

const QUICK_REPLIES: QuickReply[] = [
  {
    id: 'welcome',
    label: 'Welcome & Price Lock',
    text: 'Hello! Thank you for contacting Smart Don Graphics 🙌 Please confirm the exact wording, date, size, and any photos you want included. A 50% deposit locks your spot, and you will approve the watermarked draft before final balance and clean HD delivery.',
  },
  {
    id: 'deposit',
    label: 'Deposit Received',
    text: 'Payment confirmed — thank you! ✅ Your design is now officially in progress. I’ll update your Order Tracker and send your watermarked first draft for review as soon as it is ready. Feel free to message anytime if you remember a detail.',
  },
  {
    id: 'draft',
    label: 'Draft Ready for Proof',
    text: 'Your first draft is ready! ✨ Please check every spelling, date, phone number, and color carefully. Reply with any tweaks (2–3 focused revisions are included free) and once approved I’ll release your clean HD + Print-Ready files.',
  },
  {
    id: 'final',
    label: 'Final Files Sent (2-Pack)',
    text: 'All done! Here are your final files cleanly prepared in two versions:\n1) HD Social Version (for crisp WhatsApp & Instagram posting)\n2) Print-Ready PDF (for sharp printing)\nThank you for trusting Smart Don Graphics!',
  },
  {
    id: 'followup',
    label: '3-Day Check-In + Review',
    text: 'Hi! Checking in to see how your event or promotion is going 😊 If you loved working with Smart Don Graphics, a quick 1-sentence review on your Order Tracker helps our studio grow so much. Ready whenever you need your next design!',
  },
];

export function StudioQuickRepliesCard() {
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (reply: QuickReply) => {
    try {
      await navigator.clipboard.writeText(reply.text);
      setCopiedId(reply.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/60 dark:hover:bg-white/5 transition-colors"
      >
        <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#14123a] dark:text-white">
          <Zap className="w-4 h-4 text-[#ffb400] shrink-0" aria-hidden="true" />
          <span>1-Tap Professional WhatsApp Replies</span>
          <span className="text-[11px] font-semibold text-[#5b5880] dark:text-[#b3afdd] hidden sm:inline">
            (build instant client trust)
          </span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-[#5b5880] dark:text-[#b3afdd] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#5b5880] dark:text-[#b3afdd] shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 grid grid-cols-1 md:grid-cols-2 gap-2.5 border-t border-[#d8d3f5]/70 dark:border-[#2d2a6b]">
          {QUICK_REPLIES.map((reply) => {
            const isCopied = copiedId === reply.id;
            return (
              <div
                key={reply.id}
                className="rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3 flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-[#14123a] dark:text-[#ffb400]">
                    {reply.label}
                  </p>
                  <p className="text-xs text-[#5b5880] dark:text-[#e6e3ff] leading-relaxed whitespace-pre-line">
                    {reply.text}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy(reply)}
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-[11px] font-bold cursor-pointer"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-[#7ef0a8] dark:text-[#0d4a34]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Copied!' : 'Copy text'}</span>
                  </button>
                  <a
                    href={buildWhatsAppUrl(reply.text)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-[11px] font-bold"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Open WhatsApp</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
