export type PortfolioCategory =
  | 'All'
  | 'Birthday'
  | 'Food & drinks'
  | 'Product promos'
  | 'Brand & print'
  | 'Events'
  | 'Logos'
  | 'Business ads & digital flyers'
  | 'Church & school logos'
  | 'Call cards (One sided)'
  | 'Call cards (Two sided)'
  | 'Invitation cards'
  | 'Certificates'
  | 'Citations'
  | 'Music covers'
  | 'Cloth / fabric designs'
  | 'Document editing'
  | 'Picture editing'
  | 'Envelope designs'
  | 'Label designs'
  | 'YouTube thumbnails'
  | 'Reel covers'
  | 'Banners'
  | 'Brochures';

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
  id?: string;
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
  clientPhotoUrl?: string;
}

export interface SavedBrief {
  id: string;
  createdAt: number;
  brief: BriefData;
}

export const SITE = {
  name: 'Smart Don Graphics',
  fullName: 'Smart Don Graphics',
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
    sample: 'Hello Smart Don, I saw your “{title}” design on your website and I’d like to order this design.',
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
    { title: '24-hour global delivery', description: 'High-res designs sent worldwide within 24 hours.' },
    { title: 'Open 24/7 worldwide', description: 'Serving clients across Ghana, Africa, UK, US & Europe.' },
    { title: 'Paystack & global pay', description: 'MoMo, Visa, Mastercard, Apple Pay & bank via Paystack.' },
  ],
  services: [
    {
      title: 'Business ads & digital flyers',
      description: 'Promotions, shop openings, and social media ad flyers sized to stand out.',
      serviceQuery: 'Business ads & digital flyers',
      accent: 'pink',
    },
    {
      title: 'Birthday flyer designs',
      description: 'Celebration flyers with names, photos, and your chosen theme.',
      serviceQuery: 'Birthday flyer designs',
      accent: 'saffron',
    },
    {
      title: 'Event flyers',
      description: 'Programmes, concerts, church events, conferences, and street parties.',
      serviceQuery: 'Event flyers',
      accent: 'blue',
    },
    {
      title: 'Business logos',
      description: 'Clean, memorable brand logos ready for print, signage, and social media.',
      serviceQuery: 'Business logos',
      accent: 'pink',
    },
    {
      title: 'Church & school logos',
      description: 'Crests, emblems, and seals designed for churches, schools, and associations.',
      serviceQuery: 'Church & school logos',
      accent: 'saffron',
    },
    {
      title: 'Call cards (1 & 2 sided)',
      description: 'One-sided or double-sided call and business cards with QR codes and contacts.',
      serviceQuery: 'Call card design',
      accent: 'blue',
    },
    {
      title: 'Invitation cards',
      description: 'Weddings, naming ceremonies, birthdays, dinners, and VIP event invites.',
      serviceQuery: 'Invitation cards',
      accent: 'pink',
    },
    {
      title: 'Certificates & citations',
      description: 'Award certificates, appreciation citations, and ceremonial print layouts.',
      serviceQuery: 'Certificates & citations',
      accent: 'saffron',
    },
    {
      title: 'Music covers',
      description: 'Single, EP, album, and mixtape cover artwork ready for streaming platforms.',
      serviceQuery: 'Music covers',
      accent: 'blue',
    },
    {
      title: 'Cloth & fabric designs',
      description: 'Custom textile patterns, T-shirt graphics, and commemorative fabric prints.',
      serviceQuery: 'Cloth / fabric designs',
      accent: 'pink',
    },
    {
      title: 'Document & picture editing',
      description: 'Photo retouching, background removal, and clean document layout edits.',
      serviceQuery: 'Document & picture editing',
      accent: 'saffron',
    },
    {
      title: 'Envelopes & label designs',
      description: 'Branded office envelopes, product stickers, bottle labels, and packaging.',
      serviceQuery: 'Envelope & label designs',
      accent: 'blue',
    },
    {
      title: 'YouTube & reel covers',
      description: 'High-click YouTube thumbnails and vertical Instagram/TikTok reel covers.',
      serviceQuery: 'YouTube thumbnails & reel covers',
      accent: 'pink',
    },
    {
      title: 'Banner designs',
      description: 'Roll-up stands, shop signboards, backdrops, and outdoor flex banners.',
      serviceQuery: 'Banner designs',
      accent: 'saffron',
    },
    {
      title: 'Brochure designs',
      description: 'Bi-fold and tri-fold company profiles, menus, and event programmes.',
      serviceQuery: 'Brochure designs',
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
  payments: [] as PaymentAccount[],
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
      description: 'Receive your design ready to post online or print anywhere in the world, within 24 hours.',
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
    'Business ads & digital flyers',
    'Church & school logos',
    'Call cards (One sided)',
    'Call cards (Two sided)',
    'Invitation cards',
    'Certificates',
    'Citations',
    'Music covers',
    'Cloth / fabric designs',
    'Document editing',
    'Picture editing',
    'Envelope designs',
    'Label designs',
    'YouTube thumbnails',
    'Reel covers',
    'Banners',
    'Brochures',
  ] as PortfolioCategory[],
};

export const PORTFOLIO_CATEGORIES: Array<Exclude<PortfolioCategory, 'All'>> = [
  'Birthday',
  'Food & drinks',
  'Product promos',
  'Brand & print',
  'Events',
  'Logos',
  'Business ads & digital flyers',
  'Church & school logos',
  'Call cards (One sided)',
  'Call cards (Two sided)',
  'Invitation cards',
  'Certificates',
  'Citations',
  'Music covers',
  'Cloth / fabric designs',
  'Document editing',
  'Picture editing',
  'Envelope designs',
  'Label designs',
  'YouTube thumbnails',
  'Reel covers',
  'Banners',
  'Brochures',
];

export const STUDIO_SERVICE_PRESETS: Array<{ service: string; description: string }> = [
  { service: 'Business ad / digital flyer', description: 'Promotional or social media flyer ready to share online.' },
  { service: 'Business logo', description: 'Custom logo design for your business or brand.' },
  { service: 'Church / school logo', description: 'Crest or emblem designed for a church, school, or group.' },
  { service: 'Call card design (One sided)', description: 'Single-sided call or business card ready for print.' },
  { service: 'Call card design (Two sided)', description: 'Front-and-back call or business card with contacts and QR.' },
  { service: 'Invitation card design', description: 'Custom event, wedding, naming, or celebration invitation.' },
  { service: 'Certificate design', description: 'Formal certificate layout ready for names and printing.' },
  { service: 'Citation design', description: 'Honour or appreciation citation layout ready to print or frame.' },
  { service: 'Birthday flyer design', description: 'Names, photos, and your theme, ready to share.' },
  { service: 'Music cover', description: 'Single, EP, or album artwork sized for streaming platforms.' },
  { service: 'Event flyer design', description: 'Show, church programme, or event flyer ready for print & WhatsApp.' },
  { service: 'Cloth / fabric design', description: 'Custom textile, shirt, or commemorative fabric artwork.' },
  { service: 'Document editing', description: 'Clean formatting, corrections, or layout updates on documents.' },
  { service: 'Picture editing', description: 'Photo retouching, colour enhancement, and background cleanup.' },
  { service: 'Envelope design', description: 'Branded envelope layout matched to your logo and colours.' },
  { service: 'Label design', description: 'Product sticker or bottle label design ready for printing.' },
  { service: 'YouTube thumbnail', description: 'High-contrast video thumbnail built to boost clicks.' },
  { service: 'Reel cover design', description: 'Vertical cover design for Instagram Reels, TikTok, or Shorts.' },
  { service: 'Banner design', description: 'Roll-up and print banners for your business or event.' },
  { service: 'Brochure design', description: 'Multi-panel brochure or programme layout ready for print.' },
];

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
  clientPhotoUrl: 'Attached photo',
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
      'Business ad / flyer',
      'Birthday design',
      'Event flyer',
      'Business or Church logo',
      'Call card (1 or 2 sided)',
      'Invitation / Certificate',
      'Music cover / Thumbnail',
      'Banner / Brochure / Label',
      'Photo or Doc editing',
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

export const GUIDED_QUESTIONS_FR: BriefQuestion[] = [
  {
    key: 'name',
    prompt: 'Bonjour, je suis l’assistant design de Smart Don. Quelques questions rapides pour réussir votre visuel. Quel est votre nom ?',
  },
  {
    key: 'type',
    prompt: 'Enchanté {name}. Quel type de design souhaitez-vous ?',
    chips: [
      'Flyer / pub entreprise',
      'Design anniversaire',
      'Affiche événement',
      'Logo entreprise / église',
      'Carte de visite',
      'Invitation / certificat',
      'Pochette / miniature',
      'Bannière / brochure',
      'Retouche photo / document',
      'Autre projet',
    ],
  },
  {
    key: 'occasion',
    prompt: 'Pour quelle occasion ? Décrivez l’événement, l’entreprise ou le produit.',
  },
  {
    key: 'text',
    prompt: 'Quel texte doit figurer dessus ? Noms, dates, lieu, prix, numéro, slogan.',
  },
  {
    key: 'style',
    prompt: 'Des couleurs, un style ou des exemples que vous aimez ?',
  },
  {
    key: 'assets',
    prompt: 'Avez-vous des photos ou un logo à inclure ? Vous pourrez les envoyer sur WhatsApp.',
    chips: ['Oui, des photos', 'Oui, un logo', 'Les deux', 'Non, à créer de zéro'],
  },
  {
    key: 'size',
    prompt: 'Où sera-t-il utilisé ?',
    chips: ['Réseaux sociaux', 'Impression (A4 / A5)', 'Bannière / roll-up', 'Pas sûr'],
  },
  {
    key: 'deadline',
    prompt: 'Pour quand en avez-vous besoin ?',
    chips: ['Sous 24 heures', 'En 2–3 jours', 'Cette semaine'],
  },
  {
    key: 'phone',
    prompt: 'Dernière question : quel numéro WhatsApp ou téléphone pour vous joindre ?',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const STUDIO_FAQS: FaqItem[] = [
  {
    question: 'Do you work with clients outside Tamale or outside Ghana?',
    answer:
      'Yes! While Smart Don Graphics is based in Tamale, Ghana, we design for clients worldwide—across Ghana, Nigeria, the UK, USA, Canada, Europe, and beyond. All digital designs are delivered globally via WhatsApp and your Order Vault within 24 hours, with international quotes available in USD, GBP, or EUR.',
  },
  {
    question: 'How do I send my photos, logo, or text?',
    answer:
      'Tap any design or WhatsApp button to open chat directly with Smart Don, or attach your photo/logo inside a brief. You can send photos as normal images or WhatsApp Documents for maximum print clarity, along with your text details.',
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
      'You receive high-resolution PNG/JPG files ready to post on WhatsApp Status, Instagram, and Facebook, plus print-ready PDF files when you need flyers, business cards, or banners printed anywhere in the world.',
  },
  {
    question: 'How do I make payment locally or from abroad?',
    answer:
      'Pay directly on this site through Paystack using MTN, Telecel, or AirtelTigo Mobile Money, Visa, Mastercard, Apple Pay, or Bank Transfer. Need Wise, Remitly, WorldRemit, or Western Union? Check our Global Transfers backup details or message Smart Don on WhatsApp.',
  },
  {
    question: 'Can you design in UK/EU or US/Canada print sizes?',
    answer:
      'Yes! Pick A4, A5, or A3 for UK/Europe print shops, or US Letter (8.5×11"), 4×6", and Tabloid (11×17") for US/Canada print shops inside our Quote Estimator. Every print PDF is exported with proper bleed and crisp resolution.',
  },
  {
    question: 'Can I get an official quote or proforma invoice for my organization?',
    answer:
      'Yes. Inside the Quote Estimator, tap "Download Proforma Invoice / Quote", enter your company, church, or organization name, email, and country, and download a ready-to-share branded invoice with the 50% deposit breakdown.',
  },
  {
    question: 'How do revisions work across different timezones?',
    answer:
      'Whenever your draft is ready, it appears in your live Order Tracker link. Review it whenever you are awake, tap directly on the image to pin edits, and approve it when happy—no live phone call required.',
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
