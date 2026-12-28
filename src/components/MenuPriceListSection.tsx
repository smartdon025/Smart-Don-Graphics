import { useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  ListChecks,
  MessageCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { CurrencyRates, DisplayCurrency, formatPrimaryPrice } from '../utils/currencyPreview';
import { AppLang } from '../utils/i18n';

interface MenuEntry {
  id: string;
  name: string;
  priceGhs: string;
}

const MENU_PRESETS: Record<
  'food' | 'salon' | 'shop',
  { label: string; labelFr: string; title: string; subtitle: string; items: MenuEntry[] }
> = {
  food: {
    label: 'Food & Drinks',
    labelFr: 'Restaurant',
    title: 'Savannah Kitchen',
    subtitle: 'Fresh Daily · Dine-in & Delivery',
    items: [
      { id: 'f1', name: 'Jollof Rice & Grilled Chicken', priceGhs: '65' },
      { id: 'f2', name: 'Waakye Special Pack', priceGhs: '55' },
      { id: 'f3', name: 'Chilled Fruity Zobo (500ml)', priceGhs: '20' },
      { id: 'f4', name: 'Beef Shawarma Wrap', priceGhs: '45' },
    ],
  },
  salon: {
    label: 'Salon & Barber',
    labelFr: 'Salon / Coiffure',
    title: 'Crown Glow Studio',
    subtitle: 'Walk-ins & Bookings Welcome',
    items: [
      { id: 's1', name: 'Classic Fade & Beard Trim', priceGhs: '50' },
      { id: 's2', name: 'Knotless Braids (Medium)', priceGhs: '250' },
      { id: 's3', name: 'Bridal Glam Makeup', priceGhs: '450' },
      { id: 's4', name: 'Gel Manicure & Pedicure', priceGhs: '120' },
    ],
  },
  shop: {
    label: 'Shop / Boutique',
    labelFr: 'Boutique',
    title: 'Fresh Drip Boutique',
    subtitle: 'Nationwide Delivery Available',
    items: [
      { id: 'p1', name: 'Premium Cotton Polo', priceGhs: '180' },
      { id: 'p2', name: 'Classic Sneakers (Sizes 40–45)', priceGhs: '380' },
      { id: 'p3', name: 'Leather Crossbody Bag', priceGhs: '220' },
      { id: 'p4', name: 'Gift Combo Box', priceGhs: '490' },
    ],
  },
};

const MENU_THEMES = [
  { id: 'royal', label: 'Midnight Gold', bg: 'bg-[#14123a]', text: 'text-white', accent: 'text-[#ffb400]', line: 'border-white/15' },
  { id: 'cream', label: 'Warm Cream', bg: 'bg-[#fff9ed]', text: 'text-[#241b15]', accent: 'text-[#c46d17]', line: 'border-[#e6d5b8]' },
  { id: 'emerald', label: 'Fresh Green', bg: 'bg-[#0e3628]', text: 'text-white', accent: 'text-[#7ef0a8]', line: 'border-white/15' },
];

interface MenuPriceListSectionProps {
  displayCurrency?: DisplayCurrency;
  currencyRates?: CurrencyRates;
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function MenuPriceListSection({
  displayCurrency = 'GHS',
  currencyRates,
  lang = 'en',
  onStartBriefWithContext,
}: MenuPriceListSectionProps) {
  const isFr = lang === 'fr';
  const [presetKey, setPresetKey] = useState<'food' | 'salon' | 'shop'>('food');
  const [title, setTitle] = useState(MENU_PRESETS.food.title);
  const [subtitle, setSubtitle] = useState(MENU_PRESETS.food.subtitle);
  const [items, setItems] = useState<MenuEntry[]>(MENU_PRESETS.food.items);
  const [themeId, setThemeId] = useState('royal');
  const [copied, setCopied] = useState(false);

  const theme = MENU_THEMES.find((t) => t.id === themeId) ?? MENU_THEMES[0];

  const loadPreset = (key: 'food' | 'salon' | 'shop') => {
    const p = MENU_PRESETS[key];
    setPresetKey(key);
    setTitle(p.title);
    setSubtitle(p.subtitle);
    setItems(p.items.map((item) => ({ ...item })));
  };

  const updateItem = (id: string, patch: Partial<MenuEntry>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const addItem = () => {
    if (items.length >= 8) return;
    setItems((prev) => [...prev, { id: `m-${Date.now()}`, name: 'New Item', priceGhs: '50' }]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const formatItemPrice = (raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return raw || '—';
    return formatPrimaryPrice(n, displayCurrency, currencyRates);
  };

  const formattedText = [
    `${title.trim() || 'Price List'} — ${subtitle.trim()}`,
    ...items.map((it) => `• ${it.name.trim() || 'Item'}: ${formatItemPrice(it.priceGhs)}`),
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! Please design a clean flyer/menu card for my price list:\n\n${formattedText}`,
  );

  return (
    <section id="menu-builder" className="py-12 sm:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#3a36ff] dark:text-[#ffb400] mb-2 inline-flex items-center gap-1.5">
              <ListChecks className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Menu & Grille de prix' : 'Menu & Price List Builder'}</span>
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Préparez votre menu ou liste de tarifs en direct'
                : 'Draft your menu or service price list live'}
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] self-start md:self-auto">
            {(['food', 'salon', 'shop'] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={presetKey === k}
                onClick={() => loadPreset(k)}
                className={`min-h-[36px] px-3.5 rounded-full text-xs font-bold cursor-pointer ${
                  presetKey === k
                    ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                    : 'text-[#5b5880] dark:text-[#b3afdd]'
                }`}
              >
                {isFr ? MENU_PRESETS[k].labelFr : MENU_PRESETS[k].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 lg:gap-8 items-start">
          {/* Editable List */}
          <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isFr ? 'Nom du commerce' : 'Business / Menu title'}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold"
              />
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder={isFr ? 'Sous-titre / Téléphone' : 'Tagline / Phone'}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
              />
            </div>

            <div className="space-y-2">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={it.name}
                    onChange={(e) => updateItem(it.id, { name: e.target.value })}
                    placeholder={isFr ? 'Nom du produit' : 'Item or service'}
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={it.priceGhs}
                    onChange={(e) => updateItem(it.id, { priceGhs: e.target.value })}
                    aria-label="Price in GH₵"
                    className="w-24 min-h-[40px] px-2.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm font-bold tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    aria-label="Remove item"
                    disabled={items.length <= 1}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#5b5880] hover:text-[#ff3d81] disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={items.length >= 8}
                onClick={addItem}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full border border-dashed border-[#3a36ff] dark:border-[#ffb400] text-xs font-bold text-[#3a36ff] dark:text-[#ffb400] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isFr ? 'Ajouter un article' : 'Add item'} ({items.length}/8)</span>
              </button>

              <div className="flex items-center gap-1.5">
                {MENU_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={themeId === t.id}
                    onClick={() => setThemeId(t.id)}
                    className={`min-h-[32px] px-3 rounded-full text-[11px] font-bold border cursor-pointer ${
                      themeId === t.id
                        ? 'bg-[#ff3d81] text-white border-[#ff3d81]'
                        : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#5b5880] dark:text-[#b3afdd] border-[#d8d3f5] dark:border-[#2d2a6b]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] text-xs sm:text-sm font-bold text-[#14123a] dark:text-white cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#1faa59]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? (isFr ? 'Copié !' : 'Copied!') : isFr ? 'Copier la liste' : 'Copy list'}</span>
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Commander ce menu' : 'Order menu design'}</span>
              </a>
              <button
                type="button"
                onClick={() => onStartBriefWithContext(`Menu / Price List Design:\n${formattedText}`)}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs sm:text-sm font-bold cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isFr ? 'Envoyer au brief' : 'Attach to brief'}</span>
              </button>
            </div>
          </div>

          {/* Live Flyer-Style Menu Card */}
          <div className={`rounded-3xl ${theme.bg} ${theme.text} p-6 sm:p-8 shadow-2xl border border-[#d8d3f5]/40 space-y-5`}>
            <div className={`text-center pb-4 border-b ${theme.line}`}>
              <p className={`text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.accent}`}>
                {isFr ? 'MENU / TARIFS OFFICIELS' : 'OFFICIAL MENU & PRICE LIST'}
              </p>
              <h3 className="font-display text-3xl font-extrabold mt-1 break-words">
                {title.trim() || 'Your Business'}
              </h3>
              <p className="text-xs opacity-80 mt-1">{subtitle}</p>
            </div>

            <div className="space-y-3">
              {items.map((it) => (
                <div
                  key={it.id}
                  className={`flex items-baseline justify-between gap-3 pb-2.5 border-b border-dashed ${theme.line}`}
                >
                  <span className="text-sm sm:text-base font-semibold min-w-0 break-words">
                    {it.name.trim() || 'Item'}
                  </span>
                  <span className={`font-display text-base sm:text-lg font-extrabold tabular-nums shrink-0 ${theme.accent}`}>
                    {formatItemPrice(it.priceGhs)}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-center opacity-65 pt-1">
              {isFr
                ? 'Prix indicatifs en direct · Aperçu Smart Don Graphics'
                : 'Live price preview · Final layout by Smart Don Graphics'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
