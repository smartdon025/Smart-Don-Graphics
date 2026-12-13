import { useMemo, useState } from 'react';
import { Minus, Plus, MessageCircle, FileText, Check } from 'lucide-react';
import {
  ESTIMATOR_ADDONS,
  ESTIMATOR_DELIVERY_OPTIONS,
  PriceItem,
  buildWhatsAppUrl,
} from '../data/siteData';

interface QuoteEstimatorProps {
  prices: PriceItem[];
  onStartBriefWithEstimate: (summary: string) => void;
}

export function QuoteEstimator({ prices, onStartBriefWithEstimate }: QuoteEstimatorProps) {
  const [selectedServiceIdx, setSelectedServiceIdx] = useState(0);
  const [deliveryId, setDeliveryId] = useState('standard');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['print-pdf']);
  const [quantity, setQuantity] = useState(1);

  const selectedService = prices[selectedServiceIdx] ?? prices[0];
  const selectedDelivery =
    ESTIMATOR_DELIVERY_OPTIONS.find((d) => d.id === deliveryId) ??
    ESTIMATOR_DELIVERY_OPTIONS[0];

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
    const subtotal = perDesignTotal * quantity + selectedDelivery.extraPrice;

    return {
      isQuoteOnly: !selectedService.isNumeric,
      baseUnit,
      addonsTotal,
      subtotal,
    };
  }, [selectedService, selectedAddons, quantity, selectedDelivery]);

  const activeAddonLabels = ESTIMATOR_ADDONS.filter((a) =>
    selectedAddons.includes(a.id),
  ).map((a) => a.label);

  const summaryMessage = [
    `Service: ${selectedService.service} (×${quantity})`,
    `Turnaround: ${selectedDelivery.label}`,
    `Deliverables: ${activeAddonLabels.length > 0 ? activeAddonLabels.join(', ') : 'Standard PNG/JPG'}`,
    calculation.isQuoteOnly
      ? `Estimate: Custom quote for packaging${calculation.addonsTotal + selectedDelivery.extraPrice > 0 ? ` + GH₵${calculation.addonsTotal * quantity + selectedDelivery.extraPrice} extras` : ''}`
      : `Estimated total: GH₵${calculation.subtotal} (includes up to 2 free revisions)`,
  ].join('\n');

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
                    key={item.service}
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
                      {item.isNumeric ? `GH₵${item.price}` : 'Quote'}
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
                      {opt.note}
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
                        {addon.price === 0 ? 'Free' : `+GH₵${addon.price}`}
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
        </div>

        {/* Live Summary Card */}
        <div className="rounded-2xl bg-[#14123a] text-white p-6 space-y-4">
          <div className="border-b border-white/15 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#ffb400]">
              Estimated total
            </p>
            <div className="mt-1 font-display font-extrabold text-3xl sm:text-4xl text-white tabular-nums">
              {calculation.isQuoteOnly ? (
                <span>
                  Custom quote
                  {calculation.addonsTotal * quantity + selectedDelivery.extraPrice > 0 && (
                    <span className="block text-base font-semibold text-[#ffb400] mt-1">
                      + GH₵{calculation.addonsTotal * quantity + selectedDelivery.extraPrice} selected options
                    </span>
                  )}
                </span>
              ) : (
                `GH₵${calculation.subtotal}`
              )}
            </div>
            <p className="text-xs text-[#cfcbff] mt-1.5">
              Includes up to 2 free revisions · Mobile Money or GCB Bank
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
              <dt className="text-[#cfcbff]">Delivery</dt>
              <dd className="font-semibold text-right">{selectedDelivery.label}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#cfcbff]">Formats</dt>
              <dd className="font-semibold text-right tabular-nums">
                {activeAddonLabels.length} selected
              </dd>
            </div>
          </dl>

          <div className="pt-2 space-y-2.5">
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
          </div>
        </div>
      </div>
    </div>
  );
}
