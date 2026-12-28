import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'hero' | 'footer' | 'drawer' | 'settings';
}

export function PWAInstallButton({ variant = 'hero' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const baseClass =
    variant === 'hero'
      ? 'inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white/90 hover:text-[#ffb400] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : variant === 'drawer'
        ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-full border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer'
        : variant === 'settings'
          ? 'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] hover:border-[#ff3d81] text-xs font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap cursor-pointer'
          : 'inline-flex items-center gap-1.5 text-white hover:text-[#ffb400] font-semibold cursor-pointer whitespace-nowrap';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowIOSGuide(true);
          }
        }}
        className={baseClass}
      >
        {isInstallable ? (
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{isInstallable ? 'Install phone app' : 'Add to home screen'}</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install Smart Don Graphics on iPhone or iPad"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIOSGuide(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] pt-[max(1rem,env(safe-area-inset-top,0px))]"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white">
                Add to Home Screen
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] rounded-full hover:bg-[#f4f1ff] dark:hover:bg-[#0e0d28] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-sm text-[#5b5880] dark:text-[#b3afdd] list-decimal list-inside">
              <li>
                Open this page in <strong className="text-[#14123a] dark:text-white">Safari</strong> and tap the <strong className="text-[#14123a] dark:text-white">Share</strong> button.
              </li>
              <li>
                Scroll down and tap <strong className="text-[#14123a] dark:text-white">Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong className="text-[#14123a] dark:text-white">Add</strong> to open SD Graphics like a native iPhone app.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed left-[max(0.75rem,env(safe-area-inset-left,0px))] bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] sm:left-4 sm:bottom-4 z-40 pointer-events-none"
    >
      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#14123a] text-[#ffb400] border border-[#ffb400]/40 text-xs font-semibold shadow-lg">
        <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Offline mode — cached portfolio &amp; prices ready</span>
      </div>
    </div>
  );
}
