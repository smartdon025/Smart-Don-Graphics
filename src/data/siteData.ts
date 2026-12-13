export type PortfolioCategory =
  | 'All'
  | 'Birthday'
  | 'Food & drinks'
  | 'Product promos'
  | 'Brand & print'
  | 'Events'
  | 'Logos';

export interface PortfolioSample {
  id: number;
  title: string;
  cat: Exclude<PortfolioCategory, 'All'>;
  image: string;
}

export interface ServiceItem {
  title: string;
  description: string;
  serviceQuery: string;
  accent: 'pink' | 'saffron' | 'blue';
}

export interface PriceItem {
  service: string;
  price: string;
  isNumeric: boolean;
  description: string;
}

export interface PaymentAccount {
  provider: string;
  label: string;
  number: string;
  accountName: string;
}

export interface BriefData {
  name?: string;
  type?: string;
  occasion?: string;
  text?: string;
  style?: string;
  assets?: string;
  size?: string;
  deadline?: string;
  phone?: string;
}

export interface SavedBrief {
  id: string;
  createdAt: number;
  brief: BriefData;
}

export const SITE = {
  name: 'Smart Don Graphics',
  fullName: 'Smart Don Graphics Design',
  tagline: 'Innovation Design, Inspired By Your Vision.',
  whatsapp: '233537714873',
  whatsappFormatted: '+233 53 771 4873',
  phones: ['+233 53 771 4873', '+233 25 720 1644'],
  address: 'Kogni, Mile 9 (Waala Yili), Tamale, Ghana',
  links: {
    facebook: 'https://www.facebook.com/share/19BT4uFBAY/',
    instagram: 'https://www.instagram.com/smartdon025',
    linkedin: 'https://www.linkedin.com/in/smart-don-76242240a',
    pinterest: 'https://www.pinterest.com/smartdongraphic12/',
  },
  messages: {
    general: 'Hello Smart Don, I found your website and I’d like a design.',
    sample: 'Hello Smart Don, I saw your “{title}” design on your website. I’d like something similar.',
    service: 'Hello Smart Don, I’d like to ask about {service}.',
    order: 'Hello Smart Don, I’d like to order a {service} (GH₵{price}).',
    quote: 'Hello Smart Don, I’d like a quote for {service}.',
  },
  stats: [
    { value: '24 hrs', label: 'Delivery time' },
    { value: '24/7', label: 'Open every day' },
    { value: '150+', label: 'Designs in the portfolio' },
  ],
  perks: [
    { title: '24-hour delivery', description: 'Your design is ready within 24 hours.' },
    { title: 'Open 24/7', description: 'Message any day, at any time.' },
    { title: 'Easy payment', description: 'Pay by Mobile Money or bank transfer.' },
  ],
  services: [
    {
      title: 'Flyers & posters',
      description: 'Promotions, events, church programmes, shop openings.',
      serviceQuery: 'Flyers & posters',
      accent: 'pink',
    },
    {
      title: 'Birthday designs',
      description: 'Celebration flyers with names, photos and your theme.',
      serviceQuery: 'Birthday designs',
      accent: 'saffron',
    },
    {
      title: 'Social media posts',
      description: 'Posts and stories sized for WhatsApp, Instagram and Facebook.',
      serviceQuery: 'Social media posts',
      accent: 'blue',
    },
    {
      title: 'Logos & branding',
      description: 'A logo and look that stays consistent everywhere.',
      serviceQuery: 'Logos & branding',
      accent: 'pink',
    },
    {
      title: 'Business cards',
      description: 'Clean cards with your services, contacts and QR code.',
      serviceQuery: 'Business cards',
      accent: 'saffron',
    },
    {
      title: 'Banners & packaging',
      description: 'Roll-up banners, labels and product packaging.',
      serviceQuery: 'Banners & packaging',
      accent: 'blue',
    },
  ] as ServiceItem[],
  prices: [
    {
      service: 'Birthday flyer design',
      price: '50',
      isNumeric: true,
      description: 'Names, photos and your theme, ready to share.',
    },
    {
      service: 'Custom post design',
      price: '50',
      isNumeric: true,
      description: 'A social media post made around your idea.',
    },
    {
      service: 'Logo design',
      price: '60',
      isNumeric: true,
      description: 'A logo made for your brand.',
    },
    {
      service: 'Business card design',
      price: '60',
      isNumeric: true,
      description: 'Front and back, with your services and contacts.',
    },
    {
      service: 'Banner design',
      price: '80',
      isNumeric: true,
      description: 'Roll-up and print banners for your business or event.',
    },
    {
      service: 'Packaging design',
      price: 'Ask for a quote',
      isNumeric: false,
      description: 'Labels and packaging. The price depends on your brand.',
    },
  ] as PriceItem[],
  payments: [
    {
      provider: 'MTN Mobile Money',
      label: 'Mobile Money number',
      number: '0257201644',
      accountName: 'Ali Sulemana',
    },
    {
      provider: 'GCB Bank',
      label: 'Account number',
      number: '8121010065587',
      accountName: 'Ali Sulemana',
    },
  ] as PaymentAccount[],
  processSteps: [
    {
      number: '01.',
      title: 'Message us',
      description: 'Tap a design or any button and tell us what you need.',
    },
    {
      number: '02.',
      title: 'Share your details',
      description: 'Send the text, photos, logo, colours and your deadline.',
    },
    {
      number: '03.',
      title: 'Review your draft',
      description: 'See the design and ask for changes. Up to 2 free revisions are included.',
    },
    {
      number: '04.',
      title: 'Get the final files',
      description: 'Receive your design ready to post online or print, within 24 hours.',
    },
  ],
  filters: [
    'All',
    'Birthday',
    'Food & drinks',
    'Product promos',
    'Brand & print',
    'Events',
    'Logos',
  ] as PortfolioCategory[],
};

const RAW_SAMPLES: Array<{ title: string; cat: Exclude<PortfolioCategory, 'All'> }> = [
  { title: 'Fruity Zobo drink promo', cat: 'Food & drinks' },
  { title: 'Restaurant menu flyer', cat: 'Food & drinks' },
  { title: 'Birthday flyer', cat: 'Birthday' },
  { title: 'Event flyer: Chill Out', cat: 'Events' },
  { title: 'Food delivery promo', cat: 'Food & drinks' },
  { title: 'Roll-up banner', cat: 'Food & drinks' },
  { title: 'Product packaging', cat: 'Brand & print' },
  { title: 'Beauty salon promo', cat: 'Brand & print' },
  { title: 'Campaign flyer', cat: 'Events' },
  { title: 'Earbuds product promo', cat: 'Product promos' },
  { title: 'PlayStation product promo', cat: 'Product promos' },
  { title: 'Gadget store promo', cat: 'Product promos' },
  { title: 'Sneaker sale flyer', cat: 'Product promos' },
  { title: 'Birthday flyer', cat: 'Birthday' },
  { title: 'Birthday flyer', cat: 'Birthday' },
  { title: 'Birthday flyer', cat: 'Birthday' },
  { title: '60th birthday design', cat: 'Birthday' },
  { title: 'Birthday flyer', cat: 'Birthday' },
  { title: 'Beauty business cards', cat: 'Brand & print' },
  { title: 'Catering business cards', cat: 'Brand & print' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
  { title: 'Logo design', cat: 'Logos' },
];

export const PORTFOLIO_SAMPLES: PortfolioSample[] = RAW_SAMPLES.map((item, index) => ({
  id: index,
  title: item.title,
  cat: item.cat,
  image: `/assets/smartdon/sample-${String(index + 1).padStart(2, '0')}.jpg`,
}));

export const HERO_STACK_SAMPLES = [
  PORTFOLIO_SAMPLES[9],  // Earbuds product promo
  PORTFOLIO_SAMPLES[3],  // Event flyer: Chill Out
  PORTFOLIO_SAMPLES[14], // Birthday flyer
];

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

export const BRIEF_KEYS: Array<keyof BriefData> = [
  'name',
  'type',
  'occasion',
  'text',
  'style',
  'assets',
  'size',
  'deadline',
  'phone',
];

export const BRIEF_LABELS: Record<keyof BriefData, string> = {
  name: 'Name',
  type: 'Design',
  occasion: 'Purpose',
  text: 'Text on design',
  style: 'Style and colours',
  assets: 'Photos or logo',
  size: 'Used for',
  deadline: 'Needed by',
  phone: 'Contact',
};

export interface BriefQuestion {
  key: keyof BriefData;
  prompt: string;
  chips?: string[];
}

export const GUIDED_QUESTIONS: BriefQuestion[] = [
  {
    key: 'name',
    prompt: 'Hi, I’m Smart Don’s design assistant. I’ll ask a few quick questions so your design comes out right. What’s your name?',
  },
  {
    key: 'type',
    prompt: 'Nice to meet you, {name}. What do you need designed?',
    chips: [
      'Flyer',
      'Birthday design',
      'Social media post',
      'Logo or brand',
      'Business card',
      'Banner / roll-up',
      'Something else',
    ],
  },
  {
    key: 'occasion',
    prompt: 'What is it for? Tell me the event, business or product.',
  },
  {
    key: 'text',
    prompt: 'What words should appear on it? Names, dates, venue, prices, phone numbers, slogan.',
  },
  {
    key: 'style',
    prompt: 'Any colours, style or example designs you like?',
  },
  {
    key: 'assets',
    prompt: 'Do you have photos or a logo to include? You can send them on WhatsApp after this.',
    chips: ['Yes, photos', 'Yes, a logo', 'Both', 'No, design from scratch'],
  },
  {
    key: 'size',
    prompt: 'Where will it be used?',
    chips: ['Social media', 'Print (A4 / A5)', 'Banner / roll-up', 'Not sure'],
  },
  {
    key: 'deadline',
    prompt: 'When do you need it by?',
    chips: ['Within 24 hours', 'In 2–3 days', 'This week'],
  },
  {
    key: 'phone',
    prompt: 'Last one: what phone or WhatsApp number can Smart Don reach you on?',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const STUDIO_FAQS: FaqItem[] = [
  {
    question: 'How do I send my photos, logo, or text?',
    answer:
      'Tap any design or WhatsApp button to open chat directly with Smart Don. You can send photos as normal images or WhatsApp Documents for maximum print clarity, along with your text details.',
  },
  {
    question: 'How fast will I get my finished design?',
    answer:
      'Standard turnaround is within 24 hours from confirming your brief. Same-day rush delivery is also available if you have an urgent event or promo.',
  },
  {
    question: 'Are revisions included in the price?',
    answer:
      'Yes. Every package includes up to 2 free revisions so we can adjust colours, wording, or layout until you are completely happy with the result.',
  },
  {
    question: 'What file formats will I receive?',
    answer:
      'You receive high-resolution PNG/JPG files ready to post on WhatsApp Status, Instagram, and Facebook, plus print-ready PDF files when you need flyers, business cards, or banners printed.',
  },
  {
    question: 'How do I make payment?',
    answer:
      'You can pay easily via MTN Mobile Money (0257201644) or GCB Bank transfer (8121010065587), both under the name Ali Sulemana. Just send your payment screenshot on WhatsApp to confirm.',
  },
];

export interface EstimatorDeliveryOption {
  id: string;
  label: string;
  note: string;
  extraPrice: number;
}

export interface EstimatorAddon {
  id: string;
  label: string;
  price: number;
}

export const ESTIMATOR_DELIVERY_OPTIONS: EstimatorDeliveryOption[] = [
  { id: 'standard', label: 'Standard (24 hrs)', note: 'Included', extraPrice: 0 },
  { id: 'rush', label: 'Same-day express', note: '+GH₵20', extraPrice: 20 },
  { id: 'flexible', label: 'Flexible (2–3 days)', note: 'Included', extraPrice: 0 },
];

export const ESTIMATOR_ADDONS: EstimatorAddon[] = [
  { id: 'print-pdf', label: 'Print-ready CMYK PDF', price: 0 },
  { id: 'extra-size', label: 'Extra size variation (e.g. Story + Square)', price: 20 },
  { id: 'qr-code', label: 'Custom QR code (WhatsApp / Location)', price: 10 },
  { id: 'source-file', label: 'Editable source file', price: 40 },
];

export function formatBriefText(brief: BriefData): string {
  return BRIEF_KEYS.filter((k) => Boolean(brief[k]?.trim()))
    .map((k) => `${BRIEF_LABELS[k]}: ${brief[k]!.trim()}`)
    .join('\n');
}
