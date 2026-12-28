import {
  ArrowLeftRight,
  Award,
  Clock,
  CreditCard,
  Layers,
  ListChecks,
  Mail,
  Palette,
  QrCode,
  Repeat,
  Ruler,
  ShieldCheck,
  Ticket,
  Timer,
} from 'lucide-react';
import { AppLang } from '../utils/i18n';

interface ToolShortcut {
  id: string;
  label: string;
  labelFr: string;
  icon: typeof Palette;
}

const TOOL_SHORTCUTS: ToolShortcut[] = [
  { id: 'before-after', label: 'Makeovers', labelFr: 'Avant/Après', icon: ArrowLeftRight },
  { id: 'palette-studio', label: 'Colors & Fonts', labelFr: 'Couleurs', icon: Palette },
  { id: 'size-previewer', label: 'Social Sizes', labelFr: 'Réseaux', icon: Layers },
  { id: 'brand-mockup', label: 'Business Card', labelFr: 'Carte visite', icon: CreditCard },
  { id: 'qr-maker', label: 'QR Maker', labelFr: 'QR Code', icon: QrCode },
  { id: 'event-invite', label: 'Event Invite', labelFr: 'Invitation', icon: Mail },
  { id: 'countdown-maker', label: 'Countdown', labelFr: 'J-3 / Statut', icon: Timer },
  { id: 'ticket-maker', label: 'VIP Tickets', labelFr: 'Billets VIP', icon: Ticket },
  { id: 'certificate-maker', label: 'Certificates', labelFr: 'Certificats', icon: Award },
  { id: 'menu-builder', label: 'Menu & Prices', labelFr: 'Menu / Prix', icon: ListChecks },
  { id: 'print-specs', label: 'Print Guide', labelFr: 'Impression', icon: Ruler },
  { id: 'retainers', label: 'Monthly Plans', labelFr: 'Forfaits', icon: Repeat },
  { id: 'trust-guarantee', label: 'Our Guarantee', labelFr: 'Garanties', icon: ShieldCheck },
  { id: 'delivery-time', label: 'Ready Time', labelFr: 'Délais', icon: Clock },
];

export function StudioToolsNav({ lang = 'en' }: { lang?: AppLang }) {
  const isFr = lang === 'fr';

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      aria-label={isFr ? 'Raccourcis des outils studio' : 'Interactive studio tool shortcuts'}
      className="bg-white/85 dark:bg-[#121034]/90 border-b border-[#d8d3f5] dark:border-[#2d2a6b] backdrop-blur-sm"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 [-webkit-overflow-scrolling:touch]">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#ff3d81] shrink-0 pr-1">
            {isFr ? 'Outils :' : 'Try tools:'}
          </span>
          {TOOL_SHORTCUTS.map(({ id, label, labelFr, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-[#f4f1ff] dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-xs font-semibold text-[#14123a] dark:text-[#f1eeff] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-[#3a36ff] dark:text-[#ffb400] shrink-0" aria-hidden="true" />
              <span>{isFr ? labelFr : label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
