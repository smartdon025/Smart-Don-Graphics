import { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, X } from 'lucide-react';
import { SITE } from '../data/siteData';
import { CurrencyRates, DisplayCurrency, formatPrimaryPrice } from '../utils/currencyPreview';
import { AppLang } from '../utils/i18n';

export interface CorporateQuotePreset {
  service: string;
  amountGhs: number;
  qty?: number;
}

interface CorporateQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  preset?: CorporateQuotePreset | null;
  displayCurrency?: DisplayCurrency;
  currencyRates?: CurrencyRates;
  lang?: AppLang;
}

export function CorporateQuoteModal({
  isOpen,
  onClose,
  preset = null,
  displayCurrency = 'GHS',
  currencyRates,
  lang = 'en',
}: CorporateQuoteModalProps) {
  const isFr = lang === 'fr';
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [billingEmail, setBillingEmail] = useState('');
  const [serviceDesc, setServiceDesc] = useState('Graphic Design Package');
  const [quantity, setQuantity] = useState('1');
  const [unitPriceGhs, setUnitPriceGhs] = useState('450');
  const [depositMode, setDepositMode] = useState<'full' | 'deposit'>('deposit');

  const quoteNumber = useMemo(() => {
    const d = new Date();
    const y = String(d.getFullYear()).slice(2);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `SDG-${y}${m}${day}-${Math.floor(100 + Math.random() * 899)}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (preset) {
      setServiceDesc(preset.service);
      setUnitPriceGhs(String(preset.amountGhs || 450));
      setQuantity(String(preset.qty || 1));
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, preset, onClose]);

  if (!isOpen) return null;

  const qtyNum = Math.max(1, parseInt(quantity || '1', 10) || 1);
  const unitNum = Math.max(0, Number(unitPriceGhs) || 0);
  const totalGhs = Math.round(qtyNum * unitNum * 100) / 100;
  const dueNowGhs = depositMode === 'deposit' ? Math.round(totalGhs * 0.5) : totalGhs;

  const totalFmt = formatPrimaryPrice(totalGhs, displayCurrency, currencyRates);
  const unitFmt = formatPrimaryPrice(unitNum, displayCurrency, currencyRates);
  const dueFmt = formatPrimaryPrice(dueNowGhs, displayCurrency, currencyRates);

  const issueDate = new Date().toLocaleDateString(isFr ? 'fr-FR' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const validDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toLocaleDateString(
    isFr ? 'fr-FR' : 'en-GB',
    { day: '2-digit', month: 'short', year: 'numeric' },
  );

  const handlePrint = () => {
    try {
      window.print();
    } catch {
      // Ignore print error
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Devis PDF entreprise' : 'Corporate printable quote & invoice'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top,0px))] px-0 pb-0 sm:p-4 overscroll-contain sd-print-root"
    >
      <div className="w-full sm:max-w-3xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden sd-print-card">
        {/* Top Bar (hidden when printing) */}
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0 sd-no-print">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 text-[#ffb400] shrink-0">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-extrabold truncate leading-tight">
                {isFr ? 'Devis proforma entreprise (PDF)' : 'Corporate Quote & Proforma Invoice'}
              </h3>
              <p className="text-xs text-[#cfcbff] truncate">
                {isFr
                  ? 'Ajoutez vos coordonnées fiscales (TIN) et imprimez / enregistrez en PDF'
                  : 'Add company billing & TIN details, then print or save as PDF'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close quote sheet'}
            className="inline-flex items-center justify-center min-w-[42px] min-h-[42px] rounded-full hover:bg-white/10 text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {/* Input fields (hidden when printing) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sd-no-print rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Société / Organisation / Église' : 'Company / Organization / Church'}
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={isFr ? 'ex. Groupe Horizon SARL' : 'e.g. Northern Youth Foundation'}
                className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Nom du responsable' : 'Contact person'}
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder={isFr ? 'ex. M. Karim' : 'e.g. Finance Manager'}
                className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'N° Fiscal / TIN (optionnel)' : 'Tax ID / TIN (optional)'}
              </label>
              <input
                type="text"
                value={tinNumber}
                onChange={(e) => setTinNumber(e.target.value)}
                placeholder="e.g. C0012345678"
                className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Adresse / Ville / Pays' : 'Billing address / City'}
              </label>
              <input
                type="text"
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                placeholder="e.g. Accra, Ghana / London, UK"
                className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                {isFr ? 'Email de facturation' : 'Billing email'}
              </label>
              <input
                type="email"
                value={billingEmail}
                onChange={(e) => setBillingEmail(e.target.value)}
                placeholder="accounts@company.com"
                className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
              />
            </div>

            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-[1fr_90px_130px] gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Description du service' : 'Service description'}
                </label>
                <input
                  type="text"
                  value={serviceDesc}
                  onChange={(e) => setServiceDesc(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Qté' : 'Qty'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mb-1">
                  {isFr ? 'Prix unit. (GH₵)' : 'Unit (GH₵)'}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={unitPriceGhs}
                  onChange={(e) => setUnitPriceGhs(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                aria-pressed={depositMode === 'deposit'}
                onClick={() => setDepositMode('deposit')}
                className={`min-h-[34px] px-3.5 rounded-full text-xs font-bold cursor-pointer border ${
                  depositMode === 'deposit'
                    ? 'bg-[#14123a] text-white border-[#14123a]'
                    : 'bg-white dark:bg-[#1a1850] text-[#5b5880] dark:text-[#b3afdd] border-[#d8d3f5] dark:border-[#2d2a6b]'
                }`}
              >
                {isFr ? 'Afficher acompte 50 %' : 'Show 50% Deposit Due Now'}
              </button>
              <button
                type="button"
                aria-pressed={depositMode === 'full'}
                onClick={() => setDepositMode('full')}
                className={`min-h-[34px] px-3.5 rounded-full text-xs font-bold cursor-pointer border ${
                  depositMode === 'full'
                    ? 'bg-[#14123a] text-white border-[#14123a]'
                    : 'bg-white dark:bg-[#1a1850] text-[#5b5880] dark:text-[#b3afdd] border-[#d8d3f5] dark:border-[#2d2a6b]'
                }`}
              >
                {isFr ? 'Paiement intégral 100 %' : '100% Full Payment'}
              </button>
            </div>
          </div>

          {/* Printable Formal Invoice Sheet */}
          <div className="rounded-2xl bg-white text-[#14123a] border border-[#d8d3f5] p-6 sm:p-8 shadow-sm sd-print-sheet">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#14123a]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ff3d81]">
                  {isFr ? 'DEVIS PROFORMA OFFICIEL' : 'OFFICIAL PROFORMA INVOICE'}
                </p>
                <h4 className="font-display text-2xl font-extrabold text-[#14123a] mt-0.5">
                  {SITE.fullName}
                </h4>
                <p className="text-xs text-[#5b5880] mt-1">
                  {SITE.address}, Tamale, Ghana · Worldwide Digital Studio
                </p>
                <p className="text-xs text-[#5b5880] tabular-nums">
                  WhatsApp: {SITE.whatsappFormatted}
                </p>
              </div>
              <div className="sm:text-right text-xs space-y-1">
                <p className="font-mono font-extrabold text-sm text-[#14123a] tabular-nums">
                  #{quoteNumber}
                </p>
                <p className="text-[#5b5880]">
                  {isFr ? 'Date :' : 'Issued:'} <span className="font-semibold text-[#14123a]">{issueDate}</span>
                </p>
                <p className="text-[#5b5880]">
                  {isFr ? 'Valable jusqu’au :' : 'Valid until:'} <span className="font-semibold text-[#14123a]">{validDate}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 text-xs">
              <div>
                <p className="uppercase tracking-wider font-bold text-[#5b5880] mb-1">
                  {isFr ? 'Facturer à' : 'Bill To'}
                </p>
                <p className="text-sm font-extrabold text-[#14123a]">
                  {companyName || (isFr ? 'Client / Organisation' : 'Client / Organization')}
                </p>
                {contactName && <p className="text-[#3b3766] mt-0.5">{contactName}</p>}
                {billingAddress && <p className="text-[#5b5880] mt-0.5">{billingAddress}</p>}
                {billingEmail && <p className="text-[#5b5880] mt-0.5">{billingEmail}</p>}
                {tinNumber && (
                  <p className="font-mono font-bold text-[#14123a] mt-1">
                    TIN / Tax ID: {tinNumber}
                  </p>
                )}
              </div>
              <div className="sm:text-right">
                <p className="uppercase tracking-wider font-bold text-[#5b5880] mb-1">
                  {isFr ? 'Modes de paiement' : 'Accepted Payment'}
                </p>
                <p className="text-[#3b3766]">Paystack (Visa, Mastercard, Apple Pay)</p>
                <p className="text-[#3b3766]">MTN MoMo · Telecel Cash · AirtelTigo</p>
                <p className="text-[#3b3766]">Wise · Remitly · Bank Transfer</p>
              </div>
            </div>

            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#14123a] text-white">
                  <th className="py-2.5 px-3 font-bold rounded-tl-lg">{isFr ? 'Description' : 'Description'}</th>
                  <th className="py-2.5 px-3 font-bold text-center">{isFr ? 'Qté' : 'Qty'}</th>
                  <th className="py-2.5 px-3 font-bold text-right">{isFr ? 'Prix unit.' : 'Unit Price'}</th>
                  <th className="py-2.5 px-3 font-bold text-right rounded-tr-lg">{isFr ? 'Total' : 'Amount'}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#e4e0f5]">
                  <td className="py-3 px-3 font-semibold text-[#14123a]">
                    {serviceDesc || 'Graphic Design Package'}
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums">{qtyNum}</td>
                  <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">{unitFmt}</td>
                  <td className="py-3 px-3 text-right font-bold tabular-nums whitespace-nowrap">{totalFmt}</td>
                </tr>
              </tbody>
            </table>

            <div className="mt-4 flex flex-col items-end space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-8 w-full sm:w-64">
                <span className="text-[#5b5880]">{isFr ? 'Sous-total' : 'Total quote'}</span>
                <span className="font-extrabold tabular-nums text-[#14123a]">{totalFmt}</span>
              </div>
              {displayCurrency !== 'GHS' && (
                <p className="text-[11px] text-[#5b5880] tabular-nums">
                  {isFr
                    ? `Facturé GH₵${totalGhs.toLocaleString()} au paiement`
                    : `Billed as GH₵${totalGhs.toLocaleString()} at checkout`}
                </p>
              )}
              <div className="flex items-center justify-between gap-8 w-full sm:w-64 pt-2 border-t border-[#14123a]">
                <span className="font-bold text-[#14123a]">
                  {depositMode === 'deposit'
                    ? isFr
                      ? 'Acompte 50 % dû'
                      : '50% Deposit due now'
                    : isFr
                      ? 'Total dû'
                      : 'Total due now'}
                </span>
                <span className="font-display text-lg font-extrabold tabular-nums text-[#ff3d81]">
                  {dueFmt}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#e4e0f5] text-[11px] text-[#5b5880] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                {isFr
                  ? 'Inclut 2–3 révisions ciblées · Livraison standard sous 24 h.'
                  : 'Includes 2–3 focused revisions · Standard 24-hour delivery after deposit.'}
              </span>
              <span className="font-semibold text-[#14123a]">
                {SITE.tagline}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions (hidden when printing) */}
        <div className="pt-3.5 px-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:p-4 border-t border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] flex items-center justify-end gap-2.5 shrink-0 sd-no-print">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-semibold cursor-pointer"
          >
            {isFr ? 'Fermer' : 'Close'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] hover:bg-[#ff3d81] dark:hover:bg-[#ff3d81] text-white dark:text-[#14123a] dark:hover:text-white text-sm font-bold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isFr ? 'Imprimer / Enregistrer PDF' : 'Print / Save as PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
