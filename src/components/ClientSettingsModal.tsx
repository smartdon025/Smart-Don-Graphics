import { useEffect, useState } from 'react';
import {
  X,
  Sun,
  Moon,
  LayoutGrid,
  Smartphone,
  SlidersHorizontal,
  RotateCcw,
  Lock,
  Palette,
  UserCircle2,
  Contact,
  PackageSearch,
  Check,
} from 'lucide-react';
import {
  ClientAppSettings,
  DEFAULT_CLIENT_SETTINGS,
  DefaultMockupMode,
  OutputFormatPreference,
  PortfolioDensity,
  TurnaroundPreference,
  downloadStudioVCard,
} from '../utils/clientSettings';
import { PWAInstallButton } from './PWAInstallButton';
import { AppLang } from '../utils/i18n';

interface ClientSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  lang?: AppLang;
  settings: ClientAppSettings;
  onUpdateSettings: (patch: Partial<ClientAppSettings>) => void;
  onResetSettings: () => void;
  savedStylesCount: number;
  onClearSavedStyles: () => void;
  onOpenClientAccount: () => void;
}

const DENSITY_OPTIONS: Array<{ id: PortfolioDensity; label: string }> = [
  { id: 'compact', label: 'Compact (4)' },
  { id: 'balanced', label: 'Balanced (3)' },
  { id: 'large', label: 'Large (2)' },
];

const MOCKUP_OPTIONS: Array<{ id: DefaultMockupMode; label: string }> = [
  { id: 'flat', label: 'Flat' },
  { id: 'phone', label: 'Phone' },
  { id: 'billboard', label: 'Billboard' },
  { id: 'print', label: 'Framed' },
];

const TURNAROUND_OPTIONS: TurnaroundPreference[] = [
  'Within 24 hours',
  'Same-day rush',
  'In 2–3 days',
];

const FORMAT_OPTIONS: OutputFormatPreference[] = [
  'Social media',
  'Print (A4 / A5)',
  'Banner / roll-up',
  'Social + Print',
];

function SettingSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#14123a] dark:text-white leading-snug">
          {label}
        </p>
        <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] mt-0.5 leading-snug">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb400] ${
          checked
            ? 'bg-[#ff3d81]'
            : 'bg-[#d8d3f5] dark:bg-[#2d2a6b]'
        }`}
      >
        <span
          className={`inline-block w-4.5 h-4.5 rounded-full bg-white shadow-xs transform transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function ClientSettingsModal({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  lang = 'en',
  settings,
  onUpdateSettings,
  onResetSettings,
  savedStylesCount,
  onClearSavedStyles,
  onOpenClientAccount,
}: ClientSettingsModalProps) {
  const isFr = lang === 'fr';
  const [vcardSaved, setVcardSaved] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setVcardSaved(false);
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

  const isDefault =
    JSON.stringify(settings) === JSON.stringify(DEFAULT_CLIENT_SETTINGS);

  const handleSaveVCard = () => {
    downloadStudioVCard();
    setVcardSaved(true);
    window.setTimeout(() => setVcardSaved(false), 3000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Client app settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top,0px))] px-0 pb-0 sm:p-4 overscroll-contain"
    >
      <div className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 text-[#ffb400] shrink-0">
              <SlidersHorizontal className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-extrabold truncate leading-tight">
                {isFr ? 'Paramètres' : 'App settings'}
              </h3>
              <p className="text-xs text-[#cfcbff] truncate mt-0.5">
                {isFr
                  ? 'Affichage, aperçus et préférences WhatsApp'
                  : 'Customize display, previews & your WhatsApp request defaults'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer les paramètres' : 'Close settings'}
            className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-full hover:bg-white/10 text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain pt-5 px-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:pb-6 space-y-6">
          {/* Section 1: Display & Comfort */}
          <section className="space-y-1">
            <h4 className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-[#ff3d81] mb-2 flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isFr ? 'Affichage & confort' : 'Display & comfort'}</span>
            </h4>

            <div className="divide-y divide-[#e8e5f9] dark:divide-[#2d2a6b]">
              {/* Theme Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14123a] dark:text-white leading-snug">
                    {isFr ? 'Thème visuel' : 'Colour theme'}
                  </p>
                  <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] mt-0.5">
                    {isFr ? 'Basculer entre le mode clair et sombre' : 'Switch between light and dark mode'}
                  </p>
                </div>
                <div className="inline-flex items-center self-start sm:self-center p-1 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (theme !== 'light') onToggleTheme();
                    }}
                    aria-pressed={theme === 'light'}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] min-w-[78px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      theme === 'light'
                        ? 'bg-white text-[#14123a] shadow-xs'
                        : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{isFr ? 'Clair' : 'Light'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (theme !== 'dark') onToggleTheme();
                    }}
                    aria-pressed={theme === 'dark'}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] min-w-[78px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      theme === 'dark'
                        ? 'bg-[#ffb400] text-[#14123a] shadow-xs'
                        : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{isFr ? 'Sombre' : 'Dark'}</span>
                  </button>
                </div>
              </div>

              {/* Text Scale Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14123a] dark:text-white leading-snug">
                    {isFr ? 'Taille du texte' : 'Text size'}
                  </p>
                  <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] mt-0.5">
                    {isFr ? 'Agrandir le texte pour plus de confort' : 'Increase text scale for easier reading'}
                  </p>
                </div>
                <div className="inline-flex items-center self-start sm:self-center p-1 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] shrink-0">
                  <button
                    type="button"
                    aria-pressed={settings.textScale === 'standard'}
                    onClick={() => onUpdateSettings({ textScale: 'standard' })}
                    className={`inline-flex items-center justify-center min-h-[34px] min-w-[78px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      settings.textScale === 'standard'
                        ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a] shadow-xs'
                        : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                    }`}
                  >
                    Standard
                  </button>
                  <button
                    type="button"
                    aria-pressed={settings.textScale === 'large'}
                    onClick={() => onUpdateSettings({ textScale: 'large' })}
                    className={`inline-flex items-center justify-center min-h-[34px] min-w-[78px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      settings.textScale === 'large'
                        ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a] shadow-xs'
                        : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                    }`}
                  >
                    Large
                  </button>
                </div>
              </div>

              {/* Reduce Animations */}
              <SettingSwitch
                checked={settings.reduceMotion}
                onChange={(next) => onUpdateSettings({ reduceMotion: next })}
                label={isFr ? 'Réduire les animations' : 'Reduce animations'}
                description={isFr ? 'Transitions plus douces et calmes' : 'Keep page transitions gentle and calm'}
              />
            </div>
          </section>

          {/* Section 2: Portfolio & Mockup Preferences */}
          <section className="space-y-4 pt-5 border-t border-[#e8e5f9] dark:border-[#2d2a6b]">
            <h4 className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-[#3a36ff] dark:text-[#ffb400] flex items-center gap-2">
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isFr ? 'Portfolio & galerie' : 'Portfolio & preview gallery'}</span>
            </h4>

            <div>
              <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-2">
                {isFr ? 'Densité de la grille (ordinateur & tablette)' : 'Grid density (desktop & tablet)'}
              </p>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b]">
                {DENSITY_OPTIONS.map((opt) => {
                  const active = settings.portfolioDensity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ portfolioDensity: opt.id })}
                      className={`min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        active
                          ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a] shadow-xs'
                          : 'text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-2">
                {isFr ? 'Cadre par défaut à l’ouverture' : 'Default frame when opening any design'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {MOCKUP_OPTIONS.map((opt) => {
                  const active = settings.defaultMockup === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ defaultMockup: opt.id })}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-1 border-t border-[#e8e5f9] dark:border-[#2d2a6b]">
              <SettingSwitch
                checked={settings.showCardOrderButtons}
                onChange={(next) => onUpdateSettings({ showCardOrderButtons: next })}
                label={isFr ? 'Afficher « Commander » sur chaque carte' : 'Show quick “Order design” button on cards'}
                description={isFr ? 'Désactiver pour une galerie épurée' : 'Turn off for clean gallery artwork (tap any card to order)'}
              />
            </div>
          </section>

          {/* Section 3: Personal Order & WhatsApp Defaults */}
          <section className="space-y-4 pt-5 border-t border-[#e8e5f9] dark:border-[#2d2a6b]">
            <h4 className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-[#1faa59] flex items-center gap-2">
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isFr ? 'Vos préférences WhatsApp' : 'Your WhatsApp request defaults'}</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="settings-default-brand"
                  className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1.5"
                >
                  {isFr ? 'Nom d’entreprise / événement' : 'Saved business / event name'}
                </label>
                <input
                  id="settings-default-brand"
                  type="text"
                  value={settings.defaultBusinessName}
                  onChange={(e) =>
                    onUpdateSettings({ defaultBusinessName: e.target.value.slice(0, 80) })
                  }
                  placeholder={isFr ? 'ex. Cuisine Fatou' : 'e.g. Hajia’s Kitchen'}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-default-phone"
                  className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1.5"
                >
                  {isFr ? 'Votre WhatsApp / téléphone' : 'Your WhatsApp / phone'}
                </label>
                <input
                  id="settings-default-phone"
                  type="tel"
                  value={settings.defaultPhone}
                  onChange={(e) =>
                    onUpdateSettings({ defaultPhone: e.target.value.slice(0, 40) })
                  }
                  placeholder="e.g. 053 771 4873"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm text-[#1c1a3d] dark:text-[#f1eeff] placeholder:text-[#5b5880] dark:placeholder:text-[#b3afdd] focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-2">
                {isFr ? 'Délai souhaité' : 'Preferred delivery speed'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {TURNAROUND_OPTIONS.map((opt) => {
                  const active = settings.defaultDeadline === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ defaultDeadline: opt })}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-2">
                {isFr ? 'Format habituel' : 'Where you mostly post or print'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {FORMAT_OPTIONS.map((opt) => {
                  const active = settings.defaultFormatUse === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ defaultFormatUse: opt })}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                          : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#1c1a3d] dark:text-[#f1eeff] border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-1 border-t border-[#e8e5f9] dark:border-[#2d2a6b]">
              <SettingSwitch
                checked={settings.autoIncludeBrandDna}
                onChange={(next) => onUpdateSettings({ autoIncludeBrandDna: next })}
                label={isFr ? 'Joindre mon ADN de marque' : 'Auto-attach saved Brand DNA'}
                description={isFr ? 'Inclure vos couleurs sur les demandes WhatsApp' : 'Include your chosen colours & tone on WhatsApp requests'}
              />
            </div>
          </section>

          {/* Section 4: Quick Studio Tools & Shortcuts */}
          <section className="space-y-3 pt-5 border-t border-[#e8e5f9] dark:border-[#2d2a6b]">
            <h4 className="font-display text-xs font-extrabold uppercase tracking-[0.12em] text-[#5b5880] dark:text-[#b3afdd]">
              {isFr ? 'Outils rapides & raccourcis' : 'Quick tools & shortcuts'}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSaveVCard}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#1faa59] text-xs font-semibold text-[#14123a] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {vcardSaved ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1faa59] shrink-0" aria-hidden="true" />
                    <span>Contact card saved</span>
                  </>
                ) : (
                  <>
                    <Contact className="w-3.5 h-3.5 text-[#1faa59] shrink-0" aria-hidden="true" />
                    <span>{isFr ? 'Enregistrer le contact (.vcf)' : 'Save Smart Don contact (.vcf)'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenClientAccount();
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#ffb400] text-xs font-semibold text-[#14123a] dark:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserCircle2 className="w-3.5 h-3.5 text-[#ffb400] shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Profil & avatar' : 'Profile & avatar'}</span>
              </button>

              <a
                href="#brand-dna"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#ff3d81] text-xs font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5 text-[#ff3d81] shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Studio ADN' : 'Brand DNA studio'}</span>
              </a>

              <a
                href="#track-order"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#3a36ff] text-xs font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap"
              >
                <PackageSearch className="w-3.5 h-3.5 text-[#3a36ff] dark:text-[#ffb400] shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Suivre ma commande' : 'Track my order'}</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <PWAInstallButton variant="settings" />
            </div>

            {(savedStylesCount > 0 || !isDefault) && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {savedStylesCount > 0 ? (
                  <button
                    type="button"
                    onClick={onClearSavedStyles}
                    className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] hover:text-[#ff3d81] cursor-pointer"
                  >
                    {isFr
                      ? `Effacer les favoris (${savedStylesCount})`
                      : `Clear saved styles (${savedStylesCount})`}
                  </button>
                ) : (
                  <span />
                )}

                {!isDefault && (
                  <button
                    type="button"
                    onClick={onResetSettings}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] hover:text-[#14123a] dark:hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isFr ? 'Réinitialiser' : 'Reset preferences'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[#5b5880] dark:text-[#b3afdd] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                {isFr
                  ? 'Les tarifs, offres promo, créations du portfolio et comptes de paiement sont vérifiés par Smart Don Graphics.'
                  : 'Service prices, promo bundles, portfolio items, and payment accounts are verified by Smart Don Graphics and stay locked for everyone.'}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
