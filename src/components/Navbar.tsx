import { useEffect, useState } from 'react';
import { Menu, X, Moon, Sun, MessageCircle, UserCircle2, Settings, Globe, QrCode } from 'lucide-react';
import { SITE, buildWhatsAppUrl } from '../data/siteData';
import { AppLang, COPY } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  theme: 'light' | 'dark';
  lang?: AppLang;
  onChangeLang?: (next: AppLang) => void;
  onToggleTheme: () => void;
  onOpenBrief: () => void;
  onOpenClientAccount: () => void;
  onOpenSettings: () => void;
  onOpenShareQr?: () => void;
  clientDisplayName?: string | null;
  clientPhotoUrl?: string | null;
}

export function Navbar({
  theme,
  lang = 'en',
  onChangeLang,
  onToggleTheme,
  onOpenBrief,
  onOpenClientAccount,
  onOpenSettings,
  onOpenShareQr,
  clientDisplayName,
  clientPhotoUrl,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const labels = COPY[lang];

  const NAV_LINKS = [
    { label: labels.navPortfolio, href: '#work' },
    { label: labels.navAbout, href: '#about' },
    { label: labels.navServices, href: '#services' },
    { label: labels.navPricing, href: '#pricing' },
    { label: labels.navContact, href: '#contact' },
  ];

  useEffect(() => {
    setAvatarError(false);
  }, [clientPhotoUrl]);

  const avatarInitial = clientDisplayName?.trim().charAt(0).toUpperCase() || null;
  const whatsappUrl = buildWhatsAppUrl(SITE.messages.general);

  return (
    <header className="sticky top-0 z-40 bg-[#14123a]/95 backdrop-blur-md text-white border-b border-white/10 pt-[env(safe-area-inset-top,0px)]">
      <div className="max-w-[1200px] mx-auto pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-6">
        {/* Zone 1: Single-line transparent vector logo lockup */}
        <a
          href="#top"
          aria-label="Smart Don Graphics, home"
          className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3d81] rounded-lg"
        >
          <svg
            viewBox="0 0 48 44"
            fill="none"
            className="w-8 h-7 sm:w-9 sm:h-8 shrink-0"
            aria-hidden="true"
          >
            <path
              d="M6 16C6 13.7909 7.79086 12 10 12H14.2L17.1 7.6C17.84 6.48 19.09 5.8 20.43 5.8H29.57C30.91 5.8 32.16 6.48 32.9 7.6L35.8 12H40C42.2091 12 44 13.7909 44 16V18.5M44 33.5V34C44 36.2091 42.2091 38 40 38H10C7.79086 38 6 36.2091 6 34V16"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="25" cy="25" r="8.5" stroke="#FFB400" strokeWidth="3.2" />
            <circle cx="25" cy="25" r="4" fill="#FF3D81" />
          </svg>
          <span className="font-display text-base sm:text-xl font-extrabold tracking-tight text-white">
            SD <span className="text-[#ffb400]">Graphics</span>
          </span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-semibold text-[#e6e3ff] hover:text-white underline-offset-8 hover:underline decoration-[#ffb400] decoration-2 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary action + Language + Profile Avatar + Settings (desktop) + mobile drawer button */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onChangeLang && (
            <button
              type="button"
              onClick={() => onChangeLang(lang === 'en' ? 'fr' : 'en')}
              aria-label={lang === 'en' ? 'Switch language to French' : 'Switch language to English'}
              title={lang === 'en' ? 'Passer en Français' : 'Switch to English'}
              className="inline-flex items-center gap-1 min-h-[34px] sm:min-h-[36px] px-2 sm:px-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 hover:border-[#ffb400] text-[11px] sm:text-xs font-bold text-[#ffb400] transition-colors shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{lang === 'en' ? 'EN' : 'FR'}</span>
            </button>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{labels.navWhatsapp}</span>
          </a>

          <button
            type="button"
            onClick={onOpenClientAccount}
            aria-label={
              clientDisplayName
                ? `${clientDisplayName} account & profile picture`
                : 'Open client account & add profile picture'
            }
            className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden border-2 border-[#ffb400]/80 hover:border-[#ff3d81] bg-white/10 text-white transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb400]"
          >
            {clientPhotoUrl && !avatarError ? (
              <img
                src={clientPhotoUrl}
                alt={clientDisplayName ? `${clientDisplayName} profile` : 'Client profile'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover"
              />
            ) : avatarInitial ? (
              <span className="font-display text-sm font-extrabold text-[#ffb400]">
                {avatarInitial}
              </span>
            ) : (
              <UserCircle2 className="w-5 h-5 text-[#e6e3ff]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open app settings"
            title="App settings"
            className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 hover:border-[#ffb400] text-[#e6e3ff] hover:text-[#ffb400] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb400]"
          >
            <Settings className="w-4.5 h-4.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden bg-[#14123a] border-t border-white/10 max-h-[calc(100dvh-4rem-env(safe-area-inset-top,0px))] overflow-y-auto overscroll-contain pt-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] space-y-2"
        >
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#process"
              onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white transition-colors"
            >
              {labels.navHowItWorks}
            </a>
            <a
              href="#track-order"
              onClick={() => setMobileOpen(false)}
              className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white transition-colors"
            >
              {labels.navTrackOrder}
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenClientAccount();
              }}
              className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-[#ffb400] transition-colors text-left cursor-pointer"
            >
              {clientDisplayName
                ? `${lang === 'fr' ? 'Compte' : 'Account'} (${clientDisplayName})`
                : lang === 'fr'
                  ? 'Compte client'
                  : 'Client account'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenSettings();
              }}
              className="flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-white transition-colors text-left cursor-pointer"
            >
              <Settings className="w-4 h-4 text-[#ffb400]" aria-hidden="true" />
              <span>{lang === 'fr' ? 'Paramètres' : 'App settings'}</span>
            </button>
            {onOpenShareQr && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenShareQr();
                }}
                className="col-span-2 flex items-center justify-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-semibold text-[#ffb400] transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{lang === 'fr' ? 'Partager le code QR du studio' : 'Share Studio QR Code'}</span>
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>{labels.heroCtaWhatsapp}</span>
            </a>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenBrief();
                }}
                className="flex-1 min-h-[44px] px-4 rounded-full border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                {labels.heroCtaBrief}
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full border border-white/25 text-white hover:bg-white/10 transition-colors"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
            <PWAInstallButton variant="drawer" />
          </div>
        </div>
      )}
    </header>
  );
}
