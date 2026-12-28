import { X, MessageCircle, Trash2, Eye, FileText } from 'lucide-react';
import { PortfolioSample, buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface SavedStylesModalProps {
  isOpen: boolean;
  savedSamples: PortfolioSample[];
  lang?: AppLang;
  onClose: () => void;
  onRemoveSample: (id: number) => void;
  onClearAll: () => void;
  onPreviewSample: (sample: PortfolioSample) => void;
  onStartBriefWithSaved: (summaryLabel: string) => void;
}

export function SavedStylesModal({
  isOpen,
  savedSamples,
  lang = 'en',
  onClose,
  onRemoveSample,
  onClearAll,
  onPreviewSample,
  onStartBriefWithSaved,
}: SavedStylesModalProps) {
  if (!isOpen) return null;
  const isFr = lang === 'fr';

  const listSummary = savedSamples
    .map((s, idx) => `${idx + 1}. ${s.title} (${s.cat})`)
    .join('\n');

  const whatsappUrl = buildWhatsAppUrl(
    `Hello Smart Don, I shortlisted these design styles from your portfolio and would like to order:\n${listSummary}`,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved design styles"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top,0px))] px-0 pb-0 sm:p-4 overscroll-contain"
    >
      <div className="w-full sm:max-w-xl max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden">
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h3 className="font-display text-lg font-extrabold">
              {isFr ? 'Styles enregistrés' : 'Saved design styles'}
            </h3>
            <p className="text-xs text-[#cfcbff] tabular-nums">
              {isFr
                ? `${savedSamples.length} référence${savedSamples.length === 1 ? '' : 's'} sélectionnée${savedSamples.length === 1 ? '' : 's'}`
                : `${savedSamples.length} shortlisted reference${savedSamples.length === 1 ? '' : 's'}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer les styles enregistrés' : 'Close saved styles'}
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={`flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3 ${savedSamples.length === 0 ? 'pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:pb-5' : ''}`}>
          {savedSamples.length === 0 ? (
            <div className="text-center py-10 px-4">
              <p className="font-display text-lg font-bold text-[#14123a] dark:text-white">
                {isFr ? 'Aucun style enregistré' : 'No styles saved yet'}
              </p>
              <p className="text-sm text-[#5b5880] dark:text-[#b3afdd] mt-1.5 max-w-[38ch] mx-auto">
                {isFr
                  ? 'Touchez le signet sur un design du portfolio pour créer une sélection à envoyer sur WhatsApp.'
                  : 'Tap the bookmark icon on any portfolio design to build a shortlist you can send to Smart Don on WhatsApp.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedSamples.map((sample) => (
                <div
                  key={sample.id}
                  className="flex items-center gap-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-2.5"
                >
                  <img
                    src={sample.image}
                    alt={sample.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-20 object-cover rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#14123a] dark:text-white truncate">
                      {sample.title}
                    </p>
                    <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] truncate">
                      {sample.cat}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onPreviewSample(sample);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Voir' : 'View'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSample(sample.id)}
                        aria-label={`Remove ${sample.title}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#5b5880] hover:text-[#ff3d81] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Retirer' : 'Remove'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {savedSamples.length > 0 && (
          <div className="pt-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:p-4 border-t border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Envoyer sur WhatsApp' : 'Send shortlist on WhatsApp'}</span>
            </a>

            <button
              type="button"
              onClick={() => {
                onClose();
                onStartBriefWithSaved(
                  savedSamples.map((s) => s.title).join(', '),
                );
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-semibold hover:border-[#ff3d81] whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Dans le brief' : 'Use in brief'}</span>
            </button>

            <button
              type="button"
              onClick={onClearAll}
              className="min-h-[40px] px-3 text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] hover:text-[#ff3d81] whitespace-nowrap cursor-pointer"
            >
              {isFr ? 'Tout effacer' : 'Clear all'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
