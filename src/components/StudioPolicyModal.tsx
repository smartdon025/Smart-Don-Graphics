import { useEffect } from 'react';
import {
  Clock,
  FileCheck2,
  Lock,
  MessageCircle,
  RefreshCcw,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface StudioPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: AppLang;
}

const POLICIES = {
  en: {
    eyebrow: 'Clear studio terms · Worldwide clients',
    title: 'Terms, Revisions & Refund Policy',
    subtitle: 'Simple, transparent rules so every local and international order feels safe from day one.',
    closeLabel: 'Close policy',
    updated: 'Applies to all WhatsApp, MoMo, Paystack, and international orders.',
    askBtn: 'Ask a question on WhatsApp',
    doneBtn: 'Got it',
    items: [
      {
        icon: Wallet,
        heading: '50% Deposit & Full Payment',
        body: 'You can start any design with a 50% deposit via Paystack (card / international), Mobile Money, or bank transfer. Once the project is approved, the remaining 50% unlocks your clean, high-resolution final files.',
      },
      {
        icon: RefreshCcw,
        heading: 'Revision Rounds Included',
        body: 'Every order includes up to 2–3 focused revision rounds (text updates, colour tweaks, or layout adjustments) on the Order Tracker proof board. Extra redesign concepts or new directions after approval are quoted separately.',
      },
      {
        icon: Clock,
        heading: 'Delivery Timelines & Rush Orders',
        body: 'Standard turnaround is within 24 hours of receiving your complete brief, text, photos, and deposit. Same-day Express Rush orders (3–4 hrs) are prioritised first when slots are open.',
      },
      {
        icon: ShieldCheck,
        heading: 'Refunds & Cancellations',
        body: 'If you cancel before drafting begins, you receive a full refund of your deposit. Once concept drafting starts, the 50% deposit covers studio time and creative work and is non-refundable — instead, we refine the design with you until it fits your brief.',
      },
      {
        icon: FileCheck2,
        heading: 'File Ownership & Print Ready Specs',
        body: 'Upon full payment, you own the final approved artwork for digital and print use (300 DPI PDF/PNG/JPG with proper bleed). Editable source files (PSD/AI/Canva) can be added during quoting.',
      },
      {
        icon: Lock,
        heading: 'Privacy & Client Photos',
        body: 'Your reference photos, logos, and contact details are used strictly to complete your project. We never share private contact info or unpublished event details without your permission.',
      },
    ],
  },
  fr: {
    eyebrow: 'Conditions claires · Clients internationaux',
    title: 'Conditions, Révisions & Politique de remboursement',
    subtitle: 'Des règles simples et transparentes pour commander en toute confiance depuis n’importe quel pays.',
    closeLabel: 'Fermer la politique',
    updated: 'Valable pour toutes les commandes WhatsApp, MoMo, Paystack et internationales.',
    askBtn: 'Poser une question sur WhatsApp',
    doneBtn: 'Compris',
    items: [
      {
        icon: Wallet,
        heading: 'Acompte de 50 % & paiement intégral',
        body: 'Vous pouvez démarrer tout design avec un acompte de 50 % via Paystack (carte internationale), Mobile Money ou virement. Une fois le design validé, les 50 % restants débloquent les fichiers finaux en haute résolution.',
      },
      {
        icon: RefreshCcw,
        heading: 'Révisions incluses',
        body: 'Chaque commande inclut 2 à 3 séries de révisions ciblées (textes, couleurs, mise en page) directement sur l’outil de suivi. Les changements complets de concept après validation font l’objet d’un devis séparé.',
      },
      {
        icon: Clock,
        heading: 'Délais de livraison & urgences',
        body: 'Le délai standard est de 24 h après réception du brief complet, des photos et de l’acompte. Les commandes Express le jour même (3–4 h) sont traitées en priorité selon les créneaux disponibles.',
      },
      {
        icon: ShieldCheck,
        heading: 'Remboursements & annulations',
        body: 'En cas d’annulation avant le début de la création, l’acompte est intégralement remboursé. Une fois le travail graphique commencé, l’acompte couvre le temps de création et n’est plus remboursable — nous retravaillons alors le visuel jusqu’à satisfaction.',
      },
      {
        icon: FileCheck2,
        heading: 'Droits d’utilisation & fichiers impression',
        body: 'Après paiement intégral, vous disposez des fichiers finaux prêts pour le web et l’impression (300 DPI PDF/PNG/JPG avec fonds perdus). Les fichiers sources modifiables peuvent être ajoutés sur demande.',
      },
      {
        icon: Lock,
        heading: 'Confidentialité & photos clients',
        body: 'Vos photos, logos et coordonnées servent uniquement à réaliser votre commande. Nous ne publions aucune information privée ni aucun événement confidentiel sans votre accord.',
      },
    ],
  },
};

export function StudioPolicyModal({
  isOpen,
  onClose,
  lang = 'en',
}: StudioPolicyModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const copy = POLICIES[lang];
  const whatsappUrl = buildWhatsAppUrl(
    lang === 'fr'
      ? 'Bonjour Smart Don, j’ai une question sur vos conditions, révisions ou paiements.'
      : 'Hello Smart Don, I have a quick question about your terms, revisions, or payment policy.',
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top,0px))] px-0 pb-0 sm:p-4 overscroll-contain"
    >
      <div className="w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ffb400]">
              {copy.eyebrow}
            </p>
            <h3 className="font-display text-lg sm:text-xl font-extrabold leading-tight mt-0.5 truncate">
              {copy.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeLabel}
            className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-full hover:bg-white/10 text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-4">
          <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
            {copy.subtitle}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {copy.items.map(({ icon: Icon, heading, body }) => (
              <div
                key={heading}
                className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-[#14123a] dark:text-white">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-[#ff3d81] shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <h4 className="font-display text-sm font-extrabold leading-snug">
                    {heading}
                  </h4>
                </div>
                <p className="text-xs sm:text-[13px] text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                  {body}
                </p>
              </div>
            ))}
          </div>

          <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] pt-1">
            {copy.updated}
          </p>
        </div>

        {/* Footer */}
        <div className="pt-3.5 px-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:p-4 border-t border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{copy.askBtn}</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {copy.doneBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
