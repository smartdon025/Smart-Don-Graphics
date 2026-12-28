import { useMemo, useState } from 'react';
import {
  Minus,
  Plus,
  MessageCircle,
  FileSpreadsheet,
  FileText,
  Check,
  CreditCard,
  Sparkles,
  Download,
  Globe,
} from 'lucide-react';
import {
  ESTIMATOR_ADDONS,
  ESTIMATOR_DELIVERY_OPTIONS,
  PriceItem,
  buildWhatsAppUrl,
} from '../data/siteData';
import {
  CustomPromoRule,
  calculatePromoTotals,
  normalizePromoCode,
} from '../utils/promoCodes';
import {
  CurrencyRates,
  DisplayCurrency,
  formatConvertedEstimate,
  formatPrimaryPrice,
} from '../utils/currencyPreview';
import { AppLang, COPY } from '../utils/i18n';
import { GLOBAL_PRINT_SIZES } from './InternationalWidgets';
import { downloadProformaInvoiceCard } from '../utils/receiptGenerator';

interface QuoteEstimatorProps {
  prices: PriceItem[];
  customPromoCodes?: CustomPromoRule[];
  paystackEnabled?: boolean;
  displayCurrency?: DisplayCurrency;
  currencyRates?: CurrencyRates;
  lang?: AppLang;
  onStartBriefWithEstimate: (summary: string) => void;
  onPayWithPaystack?: (
    amount: string,
    label: string,
    promoCode?: string,
    expressRush?: boolean,
  ) => void;
  onOpenCorporateQuote?: (preset: {
    service: string;
    amountGhs: number;
    qty?: number;
  }) => void;
}

export function QuoteEstimator({
  prices,
  customPromoCodes = [],
  paystackEnabled = false,
  displayCurrency = 'GHS',
  currencyRates,
  lang = 'en',
  onStartBriefWithEstimate,
  onPayWithPaystack,
  onOpenCorporateQuote,
}: QuoteEstimatorProps) {
  const labels = COPY[lang];
  const [selectedServiceIdx, setSelectedServiceIdx] = useState(0);
  const [deliveryId, setDeliveryId] = useState('standard');
  const [printMode, setPrintMode] = useState<'digital' | 'print'>('digital');
  const [sizeId, setSizeId] = useState<string>(GLOBAL_PRINT_SIZES[0].id);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['print-pdf']);
  const [quantity, setQuantity] = useState(1);

  // Official Proforma Invoice state
  const [showProformaForm, setShowProformaForm] = useState(false);
  const [invClientName, setInvClientName] = useState('');
  const [invCompany, setInvCompany] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invCountry, setInvCountry] = useState('');
  const [downloadingProforma, setDownloadingProforma] = useState(false);

  const selectedService = prices[selectedServiceIdx] ?? prices[0];
  const selectedSize =
    GLOBAL_PRINT_SIZES.find((s) => s.id === sizeId) ?? GLOBAL_PRINT_SIZES[0];
  const selectedDelivery =
    ESTIMATOR_DELIVERY_OPTIONS.find((d) => d.id === deliveryId) ??
    ESTIMATOR_DELIVERY_OPTIONS[0];

  const promoPreview = useMemo(
    () => calculatePromoTotals(100, promoCodeInput, customPromoCodes),
    [promoCodeInput, customPromoCodes],
  );
  const cleanPromoCode = promoPreview.code;
  const isPromoValid = promoPreview.valid;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const calculation = useMemo(() => {
    const baseUnit = selectedService.isNumeric ? Number(selectedService.price) : 0;
    const addonsTotal = ESTIMATOR_ADDONS.filter((a) =>
      selectedAddons.includes(a.id),
    ).reduce((sum, a) => sum + a.price, 0);

    const perDesignTotal = baseUnit + addonsTotal;
    const rawSubtotal = perDesignTotal * quantity + selectedDelivery.extraPrice;
    const promoTotals = selectedService.isNumeric
      ? calculatePromoTotals(rawSubtotal, promoCodeInput, customPromoCodes)
      : null;
    const discountAmount = promoTotals?.valid ? promoTotals.discountAmount : 0;
    const subtotal = promoTotals?.valid ? promoTotals.finalAmount : rawSubtotal;

    return {
      isQuoteOnly: !selectedService.isNumeric,
      baseUnit,
      addonsTotal,
      rawSubtotal,
      discountAmount,
      discountSummary: promoTotals?.discountSummary || promoPreview.discountSummary,
      promoLabel: promoTotals?.label || promoPreview.label,
      subtotal,
    };
  }, [
    selectedService,
    selectedAddons,
    quantity,
    selectedDelivery,
    promoCodeInput,
    customPromoCodes,
    promoPreview.discountSummary,
    promoPreview.label,
  ]);

  const activeAddonLabels = ESTIMATOR_ADDONS.filter((a) =>
    selectedAddons.includes(a.id),
  ).map((a) => a.label);

  const fmt = (amount: number) =>
    formatPrimaryPrice(amount, displayCurrency, currencyRates);

  const summaryMessage = [
    `Service: ${selectedService.service} (×${quantity})`,
    `Size spec: ${selectedSize.region} · ${selectedSize.label} (${selectedSize.dims})`,
    `Fulfillment: ${printMode === 'print' ? 'Design + Print Pickup / Delivery (Tamale)' : 'Digital Design Only (WhatsApp / Print-ready files)'}`,
    `Turnaround: ${selectedDelivery.label}`,
    `Deliverables: ${activeAddonLabels.length > 0 ? activeAddonLabels.join(', ') : 'Standard PNG/JPG'}`,
    isPromoValid
      ? `VIP / Promo Code: ${cleanPromoCode} (${calculation.discountSummary || calculation.promoLabel})`
      : '',
    calculation.isQuoteOnly
      ? `Estimate: Custom quote for ${selectedService.service}${calculation.addonsTotal + selectedDelivery.extraPrice > 0 ? ` + ${fmt(calculation.addonsTotal * quantity + selectedDelivery.extraPrice)} extras` : ''}`
      : `Estimated total: ${fmt(calculation.subtotal)}${displayCurrency !== 'GHS' ? ` (GH₵${calculation.subtotal})` : ''}${calculation.discountAmount > 0 ? ` (saved ${fmt(calculation.discountAmount)})` : ''} (includes up to 2 free revisions)`,
  ]
    .filter(Boolean)
    .join('\n');

  const handleDownloadProforma = async () => {
    setDownloadingProforma(true);
    try {
      const quoteNum = `SDQ-${Date.now().toString().slice(-6)}`;
      await downloadProformaInvoiceCard({
        quoteNumber: quoteNum,
        clientName: invClientName.trim() || 'Valued Client',
        companyName: invCompany.trim() || undefined,
        clientEmail: invEmail.trim() || undefined,
        clientCountry: invCountry.trim() || undefined,
        designType: selectedService.service,
        quantity,
        sizeSpec: `${selectedSize.region} · ${selectedSize.label} (${selectedSize.dims})`,
        fulfillment:
          printMode === 'print'
            ? 'Design + Local Print (Tamale)'
            : 'Worldwide Digital Delivery (HD + Print PDF)',
        turnaround: selectedDelivery.label,
        addons: activeAddonLabels,
        currency: displayCurrency,
        ghsSubtotal: calculation.rawSubtotal,
        ghsDiscount: calculation.discountAmount,
        ghsTotal: calculation.subtotal,
        convertedTotalLabel: formatConvertedEstimate(
          calculation.subtotal,
          displayCurrency,
          currencyRates,
        ),
        convertedDepositLabel: formatConvertedEstimate(
          Math.round(calculation.subtotal * 0.5),
          displayCurrency,
          currencyRates,
        ),
        promoCode: isPromoValid ? cleanPromoCode : undefined,
      });
    } finally {
      setDownloadingProforma(false);
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    `Hello Smart Don, I used your package estimator and would like to order:\n${summaryMessage}`,
  );

  return (
    <div className="mt-10 rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-8">
      <div className="mb-6">
        <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#3a36ff] dark:text-[#ffb400]">
          Instant estimate
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14123a] dark:text-white mt-1">
          Build your package quote
        </h3>
        <p className="text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] mt-1">
          Pick your design type, delivery speed, and file formats to calculate your estimate before messaging.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-6 lg:gap-8 items-start">
        {/* Configuration Controls */}
        <div className="space-y-6">
          {/* 1. Design type */}
          <div>
            <p className="text-sm font-bold text-[#14123a] dark:text-white mb-2.5">
              1. Choose design type
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {prices.map((item, idx) => {
                const active = selectedServiceIdx === idx;
                return (
                  <button
                    key={`${item.id ?? item.service}-${idx}`}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedServiceIdx(idx)}
                    className={`min-h-[48px] px-4 py-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81]'
                    }`}
                  >
                    <span className="text-sm font-semibold leading-tight">
                      {item.service}
                    </span>
                    <span className="text-xs font-bold tabular-nums shrink-0 opacity-90">
                      {item.isNumeric ? fmt(Number(item.price)) : 'Quote'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Turnaround */}
          <div>
            <p className="text-sm font-bold text-[#14123a] dark:text-white mb-2.5">
              2. Delivery speed
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {ESTIMATOR_DELIVERY_OPTIONS.map((opt) => {
                const active = deliveryId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDeliveryId(opt.id)}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#3a36ff] text-white border-[#3a36ff]'
                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#3a36ff]'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{opt.label}</span>
                    <span className={`block text-xs tabular-nums ${active ? 'text-white/90' : 'text-[#5b5880] dark:text-[#b3afdd]'}`}>
                      {opt.extraPrice > 0 ? `+${fmt(opt.extraPrice)}` : opt.note}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Extras + Quantity */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-6 items-start">
            <div>
              <p className="text-sm font-bold text-[#14123a] dark:text-white mb-2.5">
                3. Formats & extras
              </p>
              <div className="space-y-2">
                {ESTIMATOR_ADDONS.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleAddon(addon.id)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-[#ff3d81] border-[#ff3d81] text-white'
                              : 'border-[#5b5880]/50 bg-white dark:bg-[#1a1850]'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <span className="text-sm font-medium text-[#1c1a3d] dark:text-[#f1eeff]">
                          {addon.label}
                        </span>
                      </span>
                      <span className="text-xs font-bold tabular-nums text-[#5b5880] dark:text-[#b3afdd] shrink-0">
                        {addon.price === 0 ? (lang === 'fr' ? 'Inclus' : 'Free') : `+${fmt(addon.price)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold text-[#14123a] dark:text-white mb-2.5">
                4. Quantity
              </p>
              <div className="inline-flex items-center rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-white dark:hover:bg-[#1a1850] text-[#14123a] dark:text-white cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-display text-lg font-extrabold tabular-nums text-[#14123a] dark:text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-white dark:hover:bg-[#1a1850] text-[#14123a] dark:text-white cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 5. Fulfillment & VIP / Promo code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <p className="text-sm font-bold text-[#14123a] dark:text-white mb-2">
                5. Design only or with print?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={printMode === 'digital'}
                  onClick={() => setPrintMode('digital')}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    printMode === 'digital'
                      ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                      : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff]'
                  }`}
                >
                  Digital design only
                </button>
                <button
                  type="button"
                  aria-pressed={printMode === 'print'}
                  onClick={() => setPrintMode('print')}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    printMode === 'print'
                      ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a] dark:border-[#ffb400]'
                      : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff]'
                  }`}
                >
                  + Tamale Print
                </button>
              </div>
              {printMode === 'print' && (
                <p className="text-[11px] text-[#5b5880] dark:text-[#b3afdd] mt-1">
                  Print fee depends on paper &amp; copies—Smart Don will add the print quote on WhatsApp.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="estimator-promo-code"
                className="block text-sm font-bold text-[#14123a] dark:text-white mb-2"
              >
                6. VIP or Promo code (optional)
              </label>
              <input
                id="estimator-promo-code"
                type="text"
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(normalizePromoCode(e.target.value))}
                maxLength={24}
                placeholder="e.g. SMARTDON10, LAUNCH10, or SDG-VIP-XXXX"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] font-mono text-xs uppercase text-[#1c1a3d] dark:text-[#f1eeff] placeholder:font-sans placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
              />
              {cleanPromoCode && (
                <p
                  className={`text-[11px] font-semibold mt-1 ${
                    isPromoValid
                      ? 'text-[#17893f] dark:text-[#7ef0a8]'
                      : promoPreview.expired
                        ? 'text-[#ff3d81]'
                        : 'text-[#5b5880] dark:text-[#b3afdd]'
                  }`}
                >
                  {isPromoValid
                    ? `${calculation.promoLabel || 'Promo code'} (${calculation.discountSummary}) applied!`
                    : promoPreview.expired
                      ? 'This promo code has expired.'
                      : 'Enter SMARTDON10, VIP10, LAUNCH10, an SDG-VIP code, or an active studio coupon.'}
                </p>
              )}
            </div>
          </div>

          {/* 7. Global Print / Digital Size Picker */}
          <div className="pt-1">
            <p className="text-sm font-bold text-[#14123a] dark:text-white mb-2 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#3a36ff] dark:text-[#ffb400] shrink-0" aria-hidden="true" />
              <span>7. {labels.globalSizeTitle}</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {GLOBAL_PRINT_SIZES.map((sz) => {
                const active = sizeId === sz.id;
                return (
                  <button
                    key={sz.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSizeId(sz.id)}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#3a36ff] text-white border-[#3a36ff]'
                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] border-[#d8d3f5] dark:border-[#2d2a6b] text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#3a36ff]'
                    }`}
                  >
                    <span className={`block text-[11px] font-bold uppercase tracking-wide ${active ? 'text-[#ffb400]' : 'text-[#ff3d81]'}`}>
                      {sz.region}
                    </span>
                    <span className="block text-xs font-bold leading-tight">{sz.label}</span>
                    <span className={`block text-[11px] tabular-nums ${active ? 'text-white/85' : 'text-[#5b5880] dark:text-[#b3afdd]'}`}>
                      {sz.dims}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Summary Card */}
        <div className="rounded-2xl bg-[#14123a] text-white p-6 space-y-4">
          <div className="border-b border-white/15 pb-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb400]">
                Estimated total
              </p>
              {displayCurrency !== 'GHS' && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#ffb400]/20 text-[#ffb400]">
                  Live {displayCurrency} conversion
                </span>
              )}
            </div>
            <div className="mt-1 font-display font-extrabold text-3xl sm:text-4xl text-white tabular-nums">
              {calculation.isQuoteOnly ? (
                <span>
                  {lang === 'fr' ? 'Sur devis' : 'Custom quote'}
                  {calculation.addonsTotal * quantity + selectedDelivery.extraPrice > 0 && (
                    <span className="block text-base font-semibold text-[#ffb400] mt-1">
                      + {fmt(calculation.addonsTotal * quantity + selectedDelivery.extraPrice)} selected options
                    </span>
                  )}
                </span>
              ) : (
                <div>
                  <div className="inline-flex items-baseline gap-2.5 flex-wrap">
                    <span>{fmt(calculation.subtotal)}</span>
                    {calculation.discountAmount > 0 && (
                      <span className="text-lg text-[#cfcbff] line-through font-semibold">
                        {fmt(calculation.rawSubtotal)}
                      </span>
                    )}
                  </div>
                  {displayCurrency !== 'GHS' && (
                    <p className="text-xs font-semibold text-[#cfcbff] mt-1">
                      {lang === 'fr'
                        ? `Facturé GH₵${calculation.subtotal} au paiement via Paystack`
                        : `Billed as GH₵${calculation.subtotal} at checkout via Paystack`}
                    </p>
                  )}
                  <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-[#cfcbff]">
                    <Sparkles className="w-3.5 h-3.5 text-[#ffb400] shrink-0" />
                    <span>
                      {lang === 'fr' ? 'Acompte 50% :' : '50% deposit to start:'}{' '}
                      <strong className="text-white font-bold">
                        {fmt(Math.round(calculation.subtotal * 0.5))}
                      </strong>
                    </span>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-[#cfcbff] mt-2">
              {lang === 'fr'
                ? '2 révisions gratuites incluses · Paystack (MoMo, Carte & Apple Pay)'
                : 'Includes up to 2 free revisions · Pay via Paystack (MoMo, Card & Apple Pay)'}
            </p>
          </div>

          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[#cfcbff]">Design</dt>
              <dd className="font-semibold text-right tabular-nums">
                {selectedService.service} × {quantity}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#cfcbff]">Size</dt>
              <dd className="font-semibold text-right text-xs">
                {selectedSize.region} · {selectedSize.label}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#cfcbff]">Option</dt>
              <dd className="font-semibold text-right">
                {printMode === 'print' ? 'Design + Print quote' : 'Design only'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#cfcbff]">Delivery</dt>
              <dd className="font-semibold text-right">{selectedDelivery.label}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#cfcbff]">Formats</dt>
              <dd className="font-semibold text-right tabular-nums">
                {activeAddonLabels.length} selected
              </dd>
            </div>
            {calculation.discountAmount > 0 && (
              <div className="flex justify-between gap-2 text-[#ffb400]">
                <dt>VIP / Promo ({cleanPromoCode})</dt>
                <dd className="font-bold tabular-nums">−{fmt(calculation.discountAmount)}</dd>
              </div>
            )}
          </dl>

          <div className="pt-2 space-y-2.5">
            {paystackEnabled && onPayWithPaystack && !calculation.isQuoteOnly && calculation.subtotal > 0 && (
              <button
                type="button"
                onClick={() => {
                  const isRush = selectedDelivery.id === 'rush';
                  const preRushBase = calculation.rawSubtotal - (isRush ? selectedDelivery.extraPrice : 0);
                  onPayWithPaystack(
                    String(Math.max(1, preRushBase)),
                    `${selectedService.service} (×${quantity})`,
                    isPromoValid ? cleanPromoCode : undefined,
                    isRush,
                  );
                }}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#09A5DB] hover:bg-[#0789b7] text-white text-sm font-bold transition-colors cursor-pointer tabular-nums"
              >
                <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'fr' ? 'Payer' : 'Pay'} {fmt(calculation.subtotal)}{' '}
                  {displayCurrency !== 'GHS' ? `(GH₵${calculation.subtotal})` : ''}{' '}
                  {lang === 'fr' ? '(100% ou 50%)' : '(Full or 50% deposit)'}
                </span>
              </button>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Order this package on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => onStartBriefWithEstimate(summaryMessage)}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Attach to design brief</span>
            </button>

            {!calculation.isQuoteOnly && calculation.subtotal > 0 && (
              <div className="pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowProformaForm((v) => !v)}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-1.5 rounded-full border border-[#ffb400]/50 text-[#ffb400] hover:bg-[#ffb400]/10 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{labels.proformaBtn}</span>
                </button>

                {showProformaForm && (
                  <div className="mt-3 rounded-xl bg-white/5 border border-white/15 p-3 space-y-2">
                    <input
                      type="text"
                      value={invClientName}
                      onChange={(e) => setInvClientName(e.target.value)}
                      maxLength={60}
                      placeholder="Your name (optional)"
                      className="w-full min-h-[36px] px-3 rounded-lg bg-[#0e0d28] border border-white/20 text-xs text-white placeholder:text-[#b3afdd]"
                    />
                    <input
                      type="text"
                      value={invCompany}
                      onChange={(e) => setInvCompany(e.target.value)}
                      maxLength={80}
                      placeholder="Company / Church / Organization"
                      className="w-full min-h-[36px] px-3 rounded-lg bg-[#0e0d28] border border-white/20 text-xs text-white placeholder:text-[#b3afdd]"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="email"
                        value={invEmail}
                        onChange={(e) => setInvEmail(e.target.value)}
                        maxLength={80}
                        placeholder="Billing email"
                        className="w-full min-h-[36px] px-3 rounded-lg bg-[#0e0d28] border border-white/20 text-xs text-white placeholder:text-[#b3afdd]"
                      />
                      <input
                        type="text"
                        value={invCountry}
                        onChange={(e) => setInvCountry(e.target.value)}
                        maxLength={60}
                        placeholder="City / Country"
                        className="w-full min-h-[36px] px-3 rounded-lg bg-[#0e0d28] border border-white/20 text-xs text-white placeholder:text-[#b3afdd]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={downloadingProforma}
                      onClick={() => void handleDownloadProforma()}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#ffb400] hover:bg-[#e5a200] text-[#14123a] text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {downloadingProforma ? 'Generating...' : `Generate ${displayCurrency} Proforma PNG`}
                      </span>
                    </button>
                  </div>
                )}

                {onOpenCorporateQuote && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenCorporateQuote({
                        service:
                          quantity > 1
                            ? `${selectedService.service} (×${quantity})`
                            : selectedService.service,
                        amountGhs: calculation.subtotal,
                        qty: 1,
                      })
                    }
                    className="mt-2 w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-1.5 rounded-full border border-white/25 text-white hover:bg-white/10 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#ffb400] shrink-0" aria-hidden="true" />
                    <span>
                      {lang === 'fr'
                        ? 'Devis PDF entreprise / Facture TIN'
                        : 'Printable PDF Quote / TIN Invoice'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
