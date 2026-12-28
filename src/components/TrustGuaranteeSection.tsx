import {
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  Layers,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SITE, buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';
import { FileDeliverablesComparison } from './FileDeliverablesComparison';
import { PreOrderChecklistCard } from './PreOrderChecklistCard';

interface TrustGuaranteeSectionProps {
  lang?: AppLang;
  onOpenPolicy: () => void;
  onOpenBrief: () => void;
}

export function TrustGuaranteeSection({
  lang = 'en',
  onOpenPolicy,
  onOpenBrief,
}: TrustGuaranteeSectionProps) {
  const isFr = lang === 'fr';

  const promises = [
    {
      icon: ShieldCheck,
      title: isFr ? 'Acompte 50 % sécurisé' : '50% Deposit Protection',
      desc: isFr
        ? 'Payez seulement la moitié pour démarrer. Le solde n’est dû qu’après validation de votre aperçu avec filigrane.'
        : 'Pay only half to begin. Your remaining balance is only due after you review and approve the watermarked draft.',
    },
    {
      icon: FileCheck2,
      title: isFr ? 'Validation avant livraison' : 'Proof Approval First',
      desc: isFr
        ? 'Vérifiez chaque nom, date, numéro et couleur directement sur votre suivi de commande avant l’envoi final.'
        : 'Double-check every name, date, phone number, and color on your live Order Tracker before final files are released.',
    },
    {
      icon: Layers,
      title: isFr ? 'Pack double : Mobile & Impression' : 'Two-File Quality Promise',
      desc: isFr
        ? 'Recevez chaque design en HD pour WhatsApp/Instagram et en PDF haute qualité pour les imprimeurs.'
        : 'Every completed design comes ready in two versions: crisp HD for WhatsApp/Instagram and high-res Print PDF.',
    },
    {
      icon: Clock,
      title: isFr ? 'Délais clairs & révisions incluses' : 'Clear Timing & Revisions',
      desc: isFr
        ? 'Livraison standard sous 24 h avec 2 à 3 retouches ciblées incluses, sans frais cachés.'
        : 'Standard 24-hour delivery window with 2–3 focused revision rounds included — zero surprise charges.',
    },
  ];

  const protectionSteps = [
    {
      num: '01',
      title: isFr ? 'Discutez d’abord gratuitement' : 'Chat before paying',
      desc: isFr
        ? 'Posez vos questions sur WhatsApp et validez le prix exact avant tout paiement.'
        : 'Ask questions on WhatsApp and lock in the exact price before sending a single pesewa.',
    },
    {
      num: '02',
      title: isFr ? 'Suivez votre projet en direct' : 'Track & approve your proof',
      desc: isFr
        ? 'Recevez un code SD-... pour suivre l’avancement et annoter vos corrections.'
        : 'Get a live tracking code to follow progress and request exact edits directly on your draft.',
    },
    {
      num: '03',
      title: isFr ? 'Recevez vos fichiers + reçu' : 'Unlock HD files & receipt',
      desc: isFr
        ? 'Dès validation finale, vos fichiers HD, PDF d’impression et reçu officiel sont prêts.'
        : 'Once approved, receive clean HD social files, Print PDF, and an official payment receipt.',
    },
  ];

  const deliverables = [
    isFr ? 'Image HD nette pour WhatsApp, Instagram & Facebook' : 'Crisp HD file sized for WhatsApp, Instagram & Facebook',
    isFr ? 'PDF haute résolution prêt pour imprimeur (300 DPI)' : 'High-resolution Print-Ready PDF (300 DPI)',
    isFr ? 'Reçu officiel de paiement & code de suivi' : 'Official payment receipt & live tracking code',
    isFr ? 'Corrections rapides avant la livraison finale' : 'Friendly revision checks before final handoff',
  ];

  const waTrustUrl = buildWhatsAppUrl(
    isFr
      ? 'Bonjour Smart Don ! J’aimerais discuter d’un projet avant de commander.'
      : 'Hello Smart Don! I’d like to ask a quick question about my design before placing an order.',
  );

  return (
    <section
      id="trust-guarantee"
      className="py-12 sm:py-16 lg:py-20 bg-white/75 dark:bg-[#121034]/80 border-y border-[#d8d3f5]/70 dark:border-[#2d2a6b]/70"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-10">
        {/* Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-[64ch]">
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#1faa59] mb-2 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Commandez en toute confiance' : 'Book with full confidence'}</span>
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.4vw,3rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Comment Smart Don protège chaque commande'
                : 'Clear rules that protect your money and your design'}
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
              {isFr
                ? 'Que vous soyez à Tamale, Accra, Londres, Paris ou New York, vous savez exactement ce que vous payez, quand vous l’approuvez et ce que vous recevez.'
                : 'Whether you are ordering from Tamale, Accra, London, New York, or Paris, you always know what you pay, when you approve the draft, and exactly which files you receive.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenPolicy}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-xs sm:text-sm font-bold text-[#14123a] dark:text-white transition-colors self-start lg:self-auto cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4 text-[#ff3d81] shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Lire nos conditions & garanties' : 'Read full terms & refund policy'}</span>
          </button>
        </div>

        {/* 4 Promise Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {promises.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="sd-card-hover rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-6 space-y-3"
            >
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#3a36ff] dark:text-[#ffb400]">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white leading-snug">
                {title}
              </h3>
              <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                {desc}
              </p>
            </div>
          ))}
        </div>

        {/* 3-Step Protection Flow + What You Receive Box */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-stretch">
          <div className="rounded-3xl bg-[#14123a] text-white border border-[#2d2a6b] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffb400]">
                {isFr ? 'Processus transparent' : 'Zero-risk workflow'}
              </p>
              <h3 className="font-display text-2xl font-extrabold leading-tight">
                {isFr
                  ? 'Trois étapes simples, zéro mauvaise surprise'
                  : 'Three clear steps from idea to final files'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {protectionSteps.map((step) => (
                <div key={step.num} className="space-y-2 border-t border-white/15 pt-4">
                  <span className="font-mono text-xs font-extrabold text-[#ffb400] tracking-wider">
                    {step.num}
                  </span>
                  <h4 className="font-display text-base font-extrabold text-white leading-snug">
                    {step.title}
                  </h4>
                  <p className="text-xs text-[#cfcbff] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-white/15 text-xs text-[#e6e3ff]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#ffb400] shrink-0" aria-hidden="true" />
                <span>{SITE.address}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#7ef0a8] shrink-0" aria-hidden="true" />
                <span>{SITE.whatsappFormatted}</span>
              </span>
            </div>
          </div>

          <div className="rounded-3xl bg-[#f4f1ff] dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#14123a] dark:text-white leading-tight">
                {isFr
                  ? 'Ce que vous recevez avec chaque commande'
                  : 'What is included in every order'}
              </h3>
              <ul className="space-y-3">
                {deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#1c1a3d] dark:text-[#f1eeff]">
                    <CheckCircle2 className="w-4 h-4 text-[#1faa59] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={waTrustUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Parler sur WhatsApp' : 'Ask us anything'}</span>
              </a>
              <button
                type="button"
                onClick={onOpenBrief}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:opacity-90 text-white dark:text-[#14123a] text-xs sm:text-sm font-bold transition-opacity cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Démarrer un brief' : 'Start safe brief'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Visual File Quality Guide */}
        <FileDeliverablesComparison lang={lang} />

        {/* 30-Second Pre-Order Readiness Checklist */}
        <PreOrderChecklistCard lang={lang} onOpenBrief={onOpenBrief} />
      </div>
    </section>
  );
}
