import { useState } from 'react';
import { Check, Copy, MessageCircle, Moon, Sun, ArrowUpRight, Printer, ChevronDown } from 'lucide-react';
import { PriceItem, SITE, STUDIO_FAQS, buildWhatsAppUrl } from '../data/siteData';
import { PromoDealDoc } from '../services/studioStore';
import { QuoteEstimator } from './QuoteEstimator';
import { PWAInstallButton } from './PWAInstallButton';

interface SectionsProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartBriefWithContext: (designType: string) => void;
  onOpenStudioManager: () => void;
  onOpenClientAccount: () => void;
}

export function PerksBand() {
  return (
    <section aria-label="Studio guarantees" className="pt-8 pb-4">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SITE.perks.map((perk) => (
            <div
              key={perk.title}
              className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] border-t-4 border-t-[#ffb400] px-5 py-4"
            >
              <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white">
                {perk.title}
              </h3>
              <p className="mt-1 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd]">
                {perk.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section id="about" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 lg:gap-14 items-center">
          <div className="max-w-[300px] sm:max-w-[340px] lg:max-w-none mx-auto lg:mx-0 w-full">
            {!imgFailed ? (
              <img
                src="/assets/smartdon/portrait.jpg"
                alt="Smart Don, graphic designer in Tamale"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full aspect-[4/5] object-cover rounded-3xl border-[5px] border-[#ffb400] shadow-[10px_10px_0_#ff3d81]"
              />
            ) : (
              <div className="w-full aspect-[4/5] rounded-3xl border-[5px] border-[#ffb400] shadow-[10px_10px_0_#ff3d81] bg-[#14123a] text-white flex flex-col items-center justify-center p-6 text-center">
                <span className="font-display text-2xl font-extrabold">Smart Don</span>
                <span className="text-sm text-[#ffb400] mt-1">Tamale, Ghana</span>
              </div>
            )}
          </div>

          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              About
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
              Hi, I’m Smart Don
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[60ch] leading-relaxed">
              I’m a graphic designer in Tamale, Ghana. I design flyers, birthday graphics, logos, business cards, banners and packaging for people and businesses who want to be noticed.
            </p>
            <p className="mt-4 text-base text-[#1c1a3d] dark:text-[#e6e3ff] max-w-[60ch] leading-relaxed">
              I care about clean layouts, bold colour and designs that say the right thing at a glance. Whether it’s a birthday, a shop opening or a full brand, send me your idea and I’ll turn it into something you’re proud to share.
            </p>
            <div className="mt-6">
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-base transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Work with me</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection({
  onStartBriefWithContext,
}: {
  onStartBriefWithContext: (designType: string) => void;
}) {
  const accentTopMap = {
    pink: 'border-t-[#ff3d81]',
    saffron: 'border-t-[#ffb400]',
    blue: 'border-t-[#3a36ff]',
  };

  return (
    <section id="services" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
          Services
        </p>
        <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
          What I design
        </h2>
        <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch] mb-8">
          Tell me the occasion and the message. I handle the layout, colour and type.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {SITE.services.map((svc) => (
            <div
              key={svc.title}
              className={`rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] border-t-[6px] ${accentTopMap[svc.accent]} p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-1`}
            >
              <div>
                <h3 className="font-display text-xl font-extrabold text-[#14123a] dark:text-white">
                  {svc.title}
                </h3>
                <p className="mt-2 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                  {svc.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b] flex items-center justify-between gap-3">
                <a
                  href={buildWhatsAppUrl(
                    SITE.messages.service.replace('{service}', svc.serviceQuery),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#ff3d81] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  <span>Ask on WhatsApp</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => onStartBriefWithContext(svc.title)}
                  className="text-xs font-semibold text-[#14123a] dark:text-[#ffb400] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Start brief
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PricingSection({
  prices,
  promoDeals = [],
  onStartBriefWithContext,
}: {
  prices: PriceItem[];
  promoDeals?: PromoDealDoc[];
  onStartBriefWithContext: (designType: string) => void;
}) {
  const activeBundles = promoDeals.filter((d) => d.active);

  return (
    <section id="pricing" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              Pricing
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
              Simple, clear prices
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[60ch]">
              Prices are in Ghana cedis and include up to 2 free revisions. For anything else, message us and we’ll confirm the price.
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-sm font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Print / Save Rate Card</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {prices.map((item) => {
            const url = buildWhatsAppUrl(
              (item.isNumeric ? SITE.messages.order : SITE.messages.quote)
                .replace('{service}', item.service)
                .replace('{price}', item.price),
            );
            return (
              <div
                key={item.service}
                className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-1 hover:border-[#ff3d81]"
              >
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#14123a] dark:text-white">
                    {item.service}
                  </h3>
                  <div className="mt-2 font-display font-extrabold text-[#ff3d81] tabular-nums">
                    {item.isNumeric ? (
                      <span className="text-4xl">GH₵{item.price}</span>
                    ) : (
                      <span className="text-2xl">{item.price}</span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b] flex items-center justify-between gap-3">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#ff3d81] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    <span>Order on WhatsApp</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onStartBriefWithContext(item.service)}
                    className="text-xs font-semibold text-[#14123a] dark:text-[#ffb400] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    Build brief
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {activeBundles.length > 0 && (
          <div id="promo-bundles" className="mt-10 pt-8 border-t border-[#d8d3f5] dark:border-[#2d2a6b]">
            <div className="mb-5">
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-1">
                Special bundles
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#14123a] dark:text-white tracking-tight">
                Combo packages & promo deals
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {activeBundles.map((deal) => {
                const dealWhatsApp = buildWhatsAppUrl(
                  `Hello Smart Don, I want to book the "${deal.title}" promo bundle for GH₵${deal.bundlePrice}.`,
                );
                return (
                  <div
                    key={deal.id}
                    className="rounded-2xl bg-[#14123a] text-white border border-[#2d2a6b] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#ffb400] tracking-wide">
                        {[deal.savingsLabel, deal.regularPrice ? `Regular GH₵${deal.regularPrice}` : '']
                          .filter(Boolean)
                          .join(' · ') || 'Studio combo offer'}
                      </p>
                      <h4 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
                        {deal.title}
                      </h4>
                      <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
                        <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#ffb400]">
                          GH₵{deal.bundlePrice}
                        </span>
                        {deal.regularPrice && (
                          <span className="text-sm text-[#cfcbff] line-through">
                            GH₵{deal.regularPrice}
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 text-sm text-[#e6e3ff] leading-relaxed">
                        {deal.description}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between gap-3">
                      <a
                        href={dealWhatsApp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-semibold text-[#ffb400] hover:underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>Order bundle</span>
                        <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          onStartBriefWithContext(`${deal.title} (Promo GH₵${deal.bundlePrice})`)
                        }
                        className="text-xs font-semibold text-white hover:text-[#ff3d81] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                      >
                        Build brief
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <QuoteEstimator prices={prices} onStartBriefWithEstimate={onStartBriefWithContext} />
      </div>
    </section>
  );
}

export function PaymentSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, textToCopy: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = textToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2200);
    }
  };

  const fullPaymentSlip = SITE.payments
    .map((p) => `${p.provider}: ${p.number} (${p.accountName})`)
    .join('\n');

  return (
    <section id="pay" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              Payment
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
              How to pay
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[62ch]">
              Pay by Mobile Money or bank transfer. Payments are received under the name Ali Sulemana (Smart Don Graphics). After paying, send a screenshot on WhatsApp so we can confirm.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleCopy('all-payments', `Smart Don Graphics Payment Details:\n${fullPaymentSlip}`)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] hover:border-[#ff3d81] text-sm font-semibold text-[#14123a] dark:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedId === 'all-payments' ? (
              <>
                <Check className="w-4 h-4 text-[#1faa59] shrink-0" aria-hidden="true" />
                <span>Payment slip copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Copy payment slip</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {SITE.payments.map((acct) => {
            const isCopied = copiedId === acct.number;
            return (
              <div
                key={acct.number}
                className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6"
              >
                <h3 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white">
                  {acct.provider}
                </h3>
                <p className="mt-1 text-sm text-[#5b5880] dark:text-[#b3afdd]">
                  {acct.label}
                </p>
                <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-[#14123a] dark:text-white tabular-nums break-all">
                  {acct.number}
                </p>
                <p className="mt-1 text-sm text-[#5b5880] dark:text-[#b3afdd]">
                  Account name: <span className="font-semibold text-[#1c1a3d] dark:text-white">{acct.accountName}</span>
                </p>

                <button
                  type="button"
                  onClick={() => handleCopy(acct.number, acct.number)}
                  className={`mt-4 inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-full border-2 text-sm font-semibold transition-colors cursor-pointer ${
                    isCopied
                      ? 'bg-[#1faa59] border-[#1faa59] text-white'
                      : 'border-[#ff3d81] text-[#ff3d81] hover:bg-[#ff3d81] hover:text-white'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Copy number</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function ProcessSection() {
  return (
    <section id="process" className="bg-[#14123a] text-white py-14 sm:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ffb400] mb-2">
          How it works
        </p>
        <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-white leading-[1.06]">
          From idea to finished design
        </h2>
        <p className="mt-3 text-base sm:text-lg text-[#cfcbff] max-w-[54ch] mb-10">
          A simple process, all through WhatsApp.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SITE.processSteps.map((step) => (
            <div key={step.number} className="border-t-[3px] border-[#ffb400] pt-4">
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-[#ff3d81] tabular-nums block leading-none">
                {step.number}
              </span>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white mt-3">
                {step.title}
              </h3>
              <p className="mt-2 text-sm sm:text-base text-[#cfcbff] leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ReviewsSection() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section id="reviews" className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 lg:gap-12 items-center">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              Client feedback
            </p>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
              Kind words from clients
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[50ch]">
              A client’s reaction on WhatsApp after receiving a full branding package.
            </p>
            <div className="mt-6">
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-3 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white font-semibold text-base transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Get your own design</span>
              </a>
            </div>
          </div>

          <div className="max-w-[420px] mx-auto lg:mx-0 w-full">
            {!imgFailed ? (
              <img
                src="/assets/smartdon/review-whatsapp.jpg"
                alt="WhatsApp messages from a client praising Smart Don’s branding work"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-auto rounded-3xl shadow-[0_18px_40px_rgba(20,18,58,0.28)] border border-[#d8d3f5] dark:border-[#2d2a6b]"
              />
            ) : (
              <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-6">
                <p className="text-sm text-[#5b5880] dark:text-[#b3afdd]">
                  Client WhatsApp feedback on branding and flyer delivery.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="py-10 sm:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 lg:gap-12 items-start">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
              FAQ
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4vw,2.8rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.08]">
              Common questions
            </h2>
            <p className="mt-3 text-base text-[#5b5880] dark:text-[#b3afdd] max-w-[44ch]">
              Everything you need to know about ordering, revisions, file delivery, and payment.
            </p>
          </div>

          <div className="space-y-3">
            {STUDIO_FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full min-h-[54px] px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-display text-base sm:text-lg font-bold text-[#14123a] dark:text-white">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#ff3d81] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm sm:text-base text-[#5b5880] dark:text-[#b3afdd] leading-relaxed border-t border-[#d8d3f5]/50 dark:border-[#2d2a6b] pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactAndFooter({
  theme,
  onToggleTheme,
  onOpenStudioManager,
  onOpenClientAccount,
}: Pick<SectionsProps, 'theme' | 'onToggleTheme' | 'onOpenStudioManager' | 'onOpenClientAccount'>) {
  const currentYear = new Date().getFullYear();

  return (
    <>
      <section className="py-6 sm:py-10">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="rounded-3xl bg-gradient-to-br from-[#ff3d81] to-[#3a36ff] text-white px-6 py-12 sm:py-14 text-center">
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,3rem)] font-extrabold tracking-tight text-white [text-wrap:balance]">
              Have an idea? Let’s design it.
            </h2>
            <p className="mt-3 text-base sm:text-lg text-white/95 max-w-[48ch] mx-auto">
              Send a message and we’ll continue right there in the chat.
            </p>
            <div className="mt-6">
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-7 py-3 rounded-full bg-white hover:bg-[#ffb400] text-[#14123a] font-semibold text-base transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="py-12 sm:py-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2">
            Contact
          </p>
          <h2 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06]">
            Get in touch
          </h2>
          <p className="mt-3 text-base sm:text-lg text-[#5b5880] dark:text-[#b3afdd] max-w-[58ch] mb-8">
            Message on WhatsApp, call, or visit. Smart Don replies fastest on WhatsApp.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                WhatsApp
              </h3>
              <a
                href={buildWhatsAppUrl(SITE.messages.general)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block font-semibold text-[#1faa59] hover:underline underline-offset-4 tabular-nums"
              >
                {SITE.whatsappFormatted}
              </a>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                Call
              </h3>
              <div className="mt-2 flex flex-col gap-1">
                {SITE.phones.map((phone) => (
                  <a
                    key={phone}
                    href={`tel:${phone.replace(/[^+\d]/g, '')}`}
                    className="font-semibold text-[#1c1a3d] dark:text-[#f1eeff] hover:text-[#ff3d81] tabular-nums"
                  >
                    {phone}
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                Hours and payment
              </h3>
              <p className="mt-2 text-sm text-[#5b5880] dark:text-[#b3afdd]">
                Open every day, 24 hours.
                <br />
                Pay by Mobile Money or bank transfer.
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5">
              <h3 className="font-display text-base font-extrabold text-[#14123a] dark:text-white">
                Visit
              </h3>
              <p className="mt-2 text-sm text-[#5b5880] dark:text-[#b3afdd]">
                {SITE.address}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {Object.entries(SITE.links).map(([platform, url]) => (
              <a
                key={platform}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[42px] px-4 py-2 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-white dark:bg-[#1a1850] text-sm font-semibold text-[#1c1a3d] dark:text-[#f1eeff] hover:border-[#ff3d81] hover:text-[#ff3d81] capitalize transition-colors"
              >
                {platform}
              </a>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-[#14123a] text-[#cfcbff] py-8 pb-24 sm:pb-10 text-sm">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <span>
            © <span className="tabular-nums">{currentYear}</span> {SITE.fullName}, Tamale, Ghana
          </span>

          <div className="flex flex-wrap items-center gap-4">
            <span>{SITE.tagline}</span>
            <span aria-hidden="true">·</span>
            <PWAInstallButton variant="footer" />
            <a href="#track-order" className="text-white hover:text-[#ffb400] font-semibold">
              Track order
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenClientAccount}
              className="text-white hover:text-[#ffb400] font-semibold cursor-pointer"
            >
              Client account
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenStudioManager}
              className="text-white hover:text-[#ffb400] font-semibold cursor-pointer"
            >
              Studio Owner
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 text-white hover:text-[#ffb400] font-semibold cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>Light mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Dark mode</span>
                </>
              )}
            </button>
            <span aria-hidden="true">·</span>
            <a href="#top" className="text-white hover:text-[#ffb400] font-semibold">
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
