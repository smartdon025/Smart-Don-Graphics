export type AppLang = 'en' | 'fr';

const LANG_STORAGE_KEY = 'smartdon_lang_v1';

export function loadInitialLang(): AppLang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    // Ignore storage error
  }
  return 'en';
}

export function saveLang(lang: AppLang): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage error
  }
}

export interface UILabels {
  navPortfolio: string;
  navAbout: string;
  navServices: string;
  navPricing: string;
  navContact: string;
  navWhatsapp: string;
  navHowItWorks: string;
  navTrackOrder: string;
  heroEyebrow: string;
  heroTitleStart: string;
  heroTitleAccent: string;
  heroSubtitle: string;
  heroCtaWhatsapp: string;
  heroCtaWork: string;
  heroCtaBrief: string;
  perks: Array<{ title: string; description: string }>;
  portfolioEyebrow: string;
  portfolioTitle: string;
  portfolioSubtitle: string;
  portfolioSearchPlaceholder: string;
  portfolioSavedStyles: string;
  portfolioAllFilter: string;
  portfolioShareAll: string;
  portfolioLinkCopied: string;
  portfolioOrderDesign: string;
  portfolioTapToView: string;
  portfolioEmptyTitle: string;
  portfolioEmptySub: string;
  portfolioShowAll: string;
  caseEyebrow: string;
  caseTitle: string;
  caseSubtitle: string;
  makeoverEyebrow: string;
  makeoverTitle: string;
  makeoverBeforeTag: string;
  makeoverAfterTag: string;
  makeoverSlideLabel: (beforePct: number, afterPct: number) => string;
  makeoverDragHint: string;
  makeoverCta: string;
  makeoverInspect: string;
  caseBundleCta: string;
  formatEyebrow: string;
  formatTitleSizes: string;
  formatTitlePhoto: string;
  formatTabSizes: string;
  formatTabPhoto: string;
  formatSubtitle: string;
  formatCta: string;
  photoSubtitle: string;
  photoChooseBtn: string;
  photoChooseAnotherBtn: string;
  photoContinueBtn: string;
  photoEmptyTitle: string;
  photoEmptySub: string;
  aboutEyebrow: string;
  aboutDefaultHeadline: string;
  aboutDefaultBio: string;
  aboutBody2: string;
  aboutCta: string;
  servicesEyebrow: string;
  servicesTitle: string;
  servicesSubtitle: string;
  servicesAskWhatsapp: string;
  servicesStartBrief: string;
  pricingEyebrow: string;
  pricingTitle: string;
  pricingSubtitle: string;
  pricingPrintBtn: string;
  payEyebrow: string;
  payTitle: string;
  paySubtitle: string;
  payHelpBtn: string;
  payCheckoutTitle: string;
  payFullPlan: string;
  payDepositPlan: string;
  processEyebrow: string;
  processTitle: string;
  processSubtitle: string;
  trackerEyebrow: string;
  trackerTitle: string;
  trackerSubtitle: string;
  trackerPlaceholder: string;
  trackerBtn: string;
  trackerChecking: string;
  trackerRecentLabel: string;
  trackerSignedOut: string;
  reviewsBadge: string;
  reviewsTitle: string;
  reviewsSubtitle: string;
  reviewsCtaStart: string;
  reviewsCtaTrack: string;
  reviewsGridTitle: string;
  reviewsGridSub: string;
  reviewsFilterAll: string;
  reviewsFilterFlyers: string;
  reviewsFilterLogos: string;
  reviewsFilterEvents: string;
  reviewsVerifiedOrder: string;
  reviewsVerifiedClient: string;
  faqTitle: string;
  faqSubtitle: string;
  faqsFr: Array<{ question: string; answer: string }>;
  ctaBandTitle: string;
  ctaBandSub: string;
  ctaBandBtn: string;
  contactEyebrow: string;
  contactTitle: string;
  contactSubtitle: string;
  contactHoursTitle: string;
  contactHoursBody: string;
  contactStudioTitle: string;
  contactStudioSuffix: string;
  footerAccount: string;
  footerOwner: string;
  footerLightMode: string;
  footerDarkMode: string;
  footerBackToTop: string;
  tzHeading: string;
  tzGhanaLabel: string;
  tzLocalLabel: string;
  tzStandardLabel: string;
  tzExpressLabel: string;
  remoteEyebrow: string;
  remoteTitle: string;
  remoteItems: Array<{ title: string; body: string }>;
  backupTitleDefault: string;
  copyBtn: string;
  copiedBtn: string;
  globalSizeTitle: string;
  proformaBtn: string;
}

export const COPY: Record<AppLang, UILabels> = {
  en: {
    navPortfolio: 'Portfolio',
    navAbout: 'About',
    navServices: 'Services',
    navPricing: 'Pricing',
    navContact: 'Contact',
    navWhatsapp: 'WhatsApp us',
    navHowItWorks: 'How it works',
    navTrackOrder: 'Track order',
    heroEyebrow: 'Worldwide design studio · Tamale, Ghana',
    heroTitleStart: 'Designs that make people ',
    heroTitleAccent: 'stop and look.',
    heroSubtitle:
      'Flyers, birthday designs, business cards, banners and brand graphics — delivered digitally worldwide and printed locally in Tamale.',
    heroCtaWhatsapp: 'Start on WhatsApp',
    heroCtaWork: 'See the work',
    heroCtaBrief: 'Build a design brief',
    perks: [
      { title: '24-hour global delivery', description: 'High-res designs sent worldwide within 24 hours.' },
      { title: 'Open 24/7 worldwide', description: 'Serving clients across Ghana, Africa, UK, US & Europe.' },
      { title: 'Paystack & global pay', description: 'MoMo, Visa, Mastercard, Apple Pay & bank via Paystack.' },
    ],
    portfolioEyebrow: 'Portfolio',
    portfolioTitle: 'Recent work',
    portfolioSubtitle:
      'Tap any design to preview it, send the flyer picture with your own details on WhatsApp, or bookmark favourites.',
    portfolioSearchPlaceholder: 'Search flyers, logos, cards...',
    portfolioSavedStyles: 'Saved styles',
    portfolioAllFilter: 'All',
    portfolioShareAll: 'Share portfolio link',
    portfolioLinkCopied: 'Link copied!',
    portfolioOrderDesign: 'Order design',
    portfolioTapToView: 'Tap to view & order',
    portfolioEmptyTitle: 'No matching designs found',
    portfolioEmptySub: 'Try a different keyword or clear the active filter.',
    portfolioShowAll: 'Show all designs',
    caseEyebrow: 'Brand suites & makeovers',
    caseTitle: 'Cohesive brand showcases',
    caseSubtitle:
      'Drag the makeover slider below to compare an ordinary DIY draft against the Smart Don Graphics finish, or browse complete brand suites.',
    makeoverEyebrow: 'Before & after comparison',
    makeoverTitle: 'See the Smart Don upgrade',
    makeoverBeforeTag: 'Before · Plain Draft',
    makeoverAfterTag: 'After · Smart Don',
    makeoverSlideLabel: (b, a) => `Slide position · Before ${b}% / After ${a}%`,
    makeoverDragHint: 'Drag left or right across the image to compare',
    makeoverCta: 'Upgrade my existing flyer',
    makeoverInspect: 'Inspect finished artwork',
    caseBundleCta: 'Request a brand bundle',
    formatEyebrow: 'Pre-design prep tools',
    formatTitleSizes: 'Not sure what size to pick?',
    formatTitlePhoto: 'Check your photo quality before sending',
    formatTabSizes: 'Size guide',
    formatTabPhoto: 'Photo quality check',
    formatSubtitle:
      'Tap a format below to compare proportions and exact dimensions for social media or print.',
    formatCta: 'Start brief in this format',
    photoSubtitle:
      'Blurry photos or compressed WhatsApp screenshots can ruin a birthday flyer or print banner. Pick a photo from your device to test its print clarity privately—nothing leaves your phone.',
    photoChooseBtn: 'Choose photo from device',
    photoChooseAnotherBtn: 'Check another photo',
    photoContinueBtn: 'Continue with brief',
    photoEmptyTitle: 'Instant resolution check',
    photoEmptySub: 'Select a portrait or logo to verify whether it will look sharp on flyers and print banners.',
    aboutEyebrow: 'About',
    aboutDefaultHeadline: 'Hi, I’m Smart Don',
    aboutDefaultBio:
      'I’m a graphic designer based in Tamale, Ghana, serving clients across Ghana and worldwide. I design flyers, birthday graphics, logos, business cards, banners and packaging for people and businesses everywhere.',
    aboutBody2:
      'I care about clean layouts, bold colour and designs that say the right thing at a glance. Whether it’s a birthday, a shop opening or a full brand, send me your idea and I’ll turn it into something you’re proud to share.',
    aboutCta: 'Work with me',
    servicesEyebrow: 'Services',
    servicesTitle: 'What I design',
    servicesSubtitle: 'Tell me the occasion and the message. I handle the layout, colour and type.',
    servicesAskWhatsapp: 'Ask on WhatsApp',
    servicesStartBrief: 'Start brief',
    pricingEyebrow: 'Pricing',
    pricingTitle: 'Simple, clear prices',
    pricingSubtitle:
      'Standard prices are listed in Ghana cedis (switch to USD, EUR, or GBP to preview overseas estimates) and include up to 2 free revisions.',
    pricingPrintBtn: 'Print / Save Rate Card',
    payEyebrow: 'Payment',
    payTitle: 'Pay securely with Paystack',
    paySubtitle:
      'Paystack is our default studio checkout—supporting MTN, Telecel, and AirtelTigo Mobile Money, Bank Transfer, Visa, Mastercard, and Apple Pay with instant automatic verification.',
    payHelpBtn: 'International / Payment Help',
    payCheckoutTitle: 'Paystack Checkout (Default)',
    payFullPlan: 'Full Payment (100%)',
    payDepositPlan: '50% Deposit',
    processEyebrow: 'How it works',
    processTitle: 'From idea to finished design',
    processSubtitle:
      'A simple remote-friendly process — wherever you are in the world, straight through WhatsApp.',
    trackerEyebrow: 'Order status & proofs',
    trackerTitle: 'Track your design & review drafts',
    trackerSubtitle:
      'Enter your tracking code to check live progress, preview your watermarked draft proof, request edits, or download your receipt.',
    trackerPlaceholder: 'Enter code (e.g. SD-7K4M2)',
    trackerBtn: 'Check status',
    trackerChecking: 'Checking...',
    trackerRecentLabel: 'Your recent codes:',
    trackerSignedOut: 'Sign in or create client account to sync orders across phones',
    reviewsBadge: '4.9 / 5.0 Rating · 150+ Happy Clients Worldwide',
    reviewsTitle: 'Real feedback from clients who trust Smart Don',
    reviewsSubtitle:
      'From same-day birthday flyers in Tamale to international brand packages for clients in the UK and USA.',
    reviewsCtaStart: 'Get your design started',
    reviewsCtaTrack: 'Track & review your order',
    reviewsGridTitle: 'Client reviews & ratings',
    reviewsGridSub: 'Every order includes up to 2 free revisions and direct WhatsApp support.',
    reviewsFilterAll: 'All',
    reviewsFilterFlyers: 'Flyers & Ads',
    reviewsFilterLogos: 'Logos & Identity',
    reviewsFilterEvents: 'Celebrations & Events',
    reviewsVerifiedOrder: 'Verified order',
    reviewsVerifiedClient: 'Client verified',
    faqTitle: 'Common questions',
    faqSubtitle:
      'Everything you need to know about ordering, revisions, global file delivery, and payment.',
    faqsFr: [],
    ctaBandTitle: 'Have an idea? Let’s design it.',
    ctaBandSub: 'Send a message and we’ll continue right there in the chat.',
    ctaBandBtn: 'Chat on WhatsApp',
    contactEyebrow: 'Contact',
    contactTitle: 'Get in touch',
    contactSubtitle:
      'Message on WhatsApp from anywhere in the world, call, or visit our Tamale studio. Smart Don replies fastest on WhatsApp.',
    contactHoursTitle: 'Hours and payment',
    contactHoursBody: 'Open every day, 24 hours worldwide. Paystack (MoMo, Cards, Bank) & global transfers.',
    contactStudioTitle: 'Studio & reach',
    contactStudioSuffix: 'Digital delivery worldwide',
    footerAccount: 'Client account',
    footerOwner: 'Studio Owner',
    footerLightMode: 'Light mode',
    footerDarkMode: 'Dark mode',
    footerBackToTop: 'Back to top',
    tzHeading: 'Live delivery clock',
    tzGhanaLabel: 'Studio (Ghana · GMT)',
    tzLocalLabel: 'Your local time',
    tzStandardLabel: 'Standard draft (24h)',
    tzExpressLabel: 'Express rush (4h)',
    remoteEyebrow: 'Working internationally',
    remoteTitle: 'Built for smooth remote ordering anywhere in the world',
    remoteItems: [
      {
        title: 'No local pickup needed',
        body: 'All flyers, logos, cards, and banners are delivered digitally in crisp HD directly to WhatsApp and your Order Vault.',
      },
      {
        title: 'Global cards & transfers',
        body: 'Pay via Visa, Mastercard, or Apple Pay through Paystack — or use Wise, Remitly, WorldRemit, or bank transfer.',
      },
      {
        title: 'UK/EU & US print sizes',
        body: 'Choose A4/A5/A3 or US Letter/4×6/11×17 so your files print cleanly at any local print shop abroad.',
      },
      {
        title: 'Timezone-friendly revisions',
        body: 'Review drafts on your own schedule, tap right on the image to pin edits, and approve whenever you wake up.',
      },
    ],
    backupTitleDefault: 'Global Transfers & Remittances',
    copyBtn: 'Copy',
    copiedBtn: 'Copied!',
    globalSizeTitle: 'Global print / social size',
    proformaBtn: 'Download Proforma Invoice / Quote',
  },
  fr: {
    navPortfolio: 'Portfolio',
    navAbout: 'À propos',
    navServices: 'Services',
    navPricing: 'Tarifs',
    navContact: 'Contact',
    navWhatsapp: 'WhatsApp',
    navHowItWorks: 'Comment ça marche',
    navTrackOrder: 'Suivre commande',
    heroEyebrow: 'Studio de design international · Tamale, Ghana',
    heroTitleStart: 'Des visuels qui captent ',
    heroTitleAccent: 'tous les regards.',
    heroSubtitle:
      'Flyers, anniversaires, cartes de visite, bannières et identités de marque — livrés numériquement partout dans le monde.',
    heroCtaWhatsapp: 'Écrire sur WhatsApp',
    heroCtaWork: 'Voir les créations',
    heroCtaBrief: 'Créer un brief',
    perks: [
      { title: 'Livraison mondiale en 24h', description: 'Visuels HD envoyés partout dans le monde sous 24 heures.' },
      { title: 'Ouvert 24h/24 et 7j/7', description: 'Clients accompagnés au Ghana, en Afrique, en Europe et en Amérique.' },
      { title: 'Paystack & paiements mondiaux', description: 'MoMo, Visa, Mastercard, Apple Pay et virement sécurisé.' },
    ],
    portfolioEyebrow: 'Portfolio',
    portfolioTitle: 'Réalisations récentes',
    portfolioSubtitle:
      'Appuyez sur une création pour l’agrandir, commander un modèle similaire sur WhatsApp ou l’ajouter à vos favoris.',
    portfolioSearchPlaceholder: 'Rechercher flyers, logos, cartes...',
    portfolioSavedStyles: 'Favoris',
    portfolioAllFilter: 'Tout',
    portfolioShareAll: 'Partager le portfolio',
    portfolioLinkCopied: 'Lien copié !',
    portfolioOrderDesign: 'Commander',
    portfolioTapToView: 'Voir & commander',
    portfolioEmptyTitle: 'Aucune création trouvée',
    portfolioEmptySub: 'Essayez un autre mot-clé ou réinitialisez le filtre.',
    portfolioShowAll: 'Afficher tout',
    caseEyebrow: 'Suites de marque & avant/après',
    caseTitle: 'Transformations & identités',
    caseSubtitle:
      'Faites glisser le curseur ci-dessous pour comparer un brouillon simple à la finition Smart Don Graphics, ou explorez nos packs complets.',
    makeoverEyebrow: 'Comparaison avant & après',
    makeoverTitle: 'Découvrez la touche Smart Don',
    makeoverBeforeTag: 'Avant · Brouillon simple',
    makeoverAfterTag: 'Après · Smart Don',
    makeoverSlideLabel: (b, a) => `Position · Avant ${b}% / Après ${a}%`,
    makeoverDragHint: 'Glissez à gauche ou à droite sur l’image pour comparer',
    makeoverCta: 'Améliorer mon flyer existant',
    makeoverInspect: 'Voir le visuel final',
    caseBundleCta: 'Demander un pack de marque',
    formatEyebrow: 'Outils de préparation',
    formatTitleSizes: 'Quel format choisir ?',
    formatTitlePhoto: 'Vérifiez la qualité de votre photo',
    formatTabSizes: 'Guide des tailles',
    formatTabPhoto: 'Vérifier une photo',
    formatSubtitle:
      'Sélectionnez un format pour comparer les proportions et dimensions exactes (réseaux sociaux ou impression).',
    formatCta: 'Créer un brief dans ce format',
    photoSubtitle:
      'Les photos floues ou compressées peuvent nuire à un flyer ou une bannière. Testez la netteté de votre photo localement — rien ne quitte votre téléphone.',
    photoChooseBtn: 'Choisir une photo',
    photoChooseAnotherBtn: 'Tester une autre photo',
    photoContinueBtn: 'Continuer le brief',
    photoEmptyTitle: 'Vérification instantanée',
    photoEmptySub: 'Sélectionnez un portrait ou un logo pour vérifier sa netteté avant impression.',
    aboutEyebrow: 'À propos',
    aboutDefaultHeadline: 'Bonjour, je suis Smart Don',
    aboutDefaultBio:
      'Je suis graphiste basé à Tamale, au Ghana, au service des clients locaux et internationaux. Je crée des flyers, anniversaires, logos, cartes de visite, bannières et packagings sur mesure.',
    aboutBody2:
      'J’accorde une attention particulière à la clarté, aux couleurs vibrantes et à l’impact visuel immédiat. Partagez votre idée et je la transforme en un visuel dont vous serez fier.',
    aboutCta: 'Travailler avec moi',
    servicesEyebrow: 'Services',
    servicesTitle: 'Ce que je crée',
    servicesSubtitle: 'Décrivez votre occasion et votre message. Je m’occupe de la mise en page, des couleurs et de la typographie.',
    servicesAskWhatsapp: 'Demander sur WhatsApp',
    servicesStartBrief: 'Démarrer un brief',
    pricingEyebrow: 'Tarifs',
    pricingTitle: 'Prix simples et clairs',
    pricingSubtitle:
      'Tarifs affichés en cedis ghanéens (basculez en USD, EUR ou GBP pour l’estimation internationale) avec 2 révisions gratuites incluses.',
    pricingPrintBtn: 'Imprimer / Enregistrer',
    payEyebrow: 'Paiement',
    payTitle: 'Payez en toute sécurité avec Paystack',
    paySubtitle:
      'Paystack accepte Mobile Money (MTN, Telecel, AirtelTigo), Virement bancaire, Visa, Mastercard et Apple Pay avec vérification automatique instantanée.',
    payHelpBtn: 'Aide paiement international',
    payCheckoutTitle: 'Paiement Paystack (Principal)',
    payFullPlan: 'Paiement intégral (100%)',
    payDepositPlan: 'Acompte de 50%',
    processEyebrow: 'Comment ça marche',
    processTitle: 'De votre idée au design final',
    processSubtitle:
      'Un processus simple à distance — où que vous soyez dans le monde, directement via WhatsApp.',
    trackerEyebrow: 'Suivi & maquettes',
    trackerTitle: 'Suivez votre commande & validez les drafts',
    trackerSubtitle:
      'Entrez votre code de suivi pour voir l’avancement en direct, consulter l’aperçu filigrané, demander des modifications ou télécharger votre reçu.',
    trackerPlaceholder: 'Entrez votre code (ex. SD-7K4M2)',
    trackerBtn: 'Vérifier le statut',
    trackerChecking: 'Vérification...',
    trackerRecentLabel: 'Vos codes récents :',
    trackerSignedOut: 'Connectez-vous pour synchroniser vos commandes entre vos appareils',
    reviewsBadge: 'Note 4.9 / 5.0 · 150+ clients satisfaits dans le monde',
    reviewsTitle: 'Avis réels de clients qui font confiance à Smart Don',
    reviewsSubtitle:
      'Des flyers d’anniversaire livrés le jour même à Tamale aux packs de marque internationaux en Europe et aux États-Unis.',
    reviewsCtaStart: 'Lancer votre design',
    reviewsCtaTrack: 'Suivre & noter une commande',
    reviewsGridTitle: 'Avis & notes clients',
    reviewsGridSub: 'Chaque commande inclut 2 révisions gratuites et un support WhatsApp direct.',
    reviewsFilterAll: 'Tous',
    reviewsFilterFlyers: 'Flyers & Pubs',
    reviewsFilterLogos: 'Logos & Identité',
    reviewsFilterEvents: 'Fêtes & Événements',
    reviewsVerifiedOrder: 'Commande vérifiée',
    reviewsVerifiedClient: 'Client vérifié',
    faqTitle: 'Questions fréquentes',
    faqSubtitle:
      'Tout ce qu’il faut savoir sur la commande, les révisions, les fichiers internationaux et le paiement.',
    faqsFr: [
      {
        question: 'Travaillez-vous avec des clients hors du Ghana ?',
        answer:
          'Oui ! Basé à Tamale (Ghana), Smart Don Graphics accompagne des clients partout dans le monde : Côte d’Ivoire, Sénégal, Togo, France, Belgique, Royaume-Uni, USA et Canada.',
      },
      {
        question: 'Comment envoyer mes photos, logos et textes ?',
        answer:
          'Appuyez sur n’importe quel design ou bouton WhatsApp pour discuter directement avec Smart Don, ou remplissez le brief guidé en joignant vos fichiers.',
      },
      {
        question: 'Quel est le délai de livraison ?',
        answer:
          'Le délai standard est de 24 heures après validation du brief. Une option Express (même jour / 4h) est aussi disponible pour les urgences.',
      },
      {
        question: 'Les révisions sont-elles incluses ?',
        answer:
          'Oui, jusqu’à 2 révisions gratuites sont incluses sur chaque prestation pour ajuster couleurs, textes ou mise en page.',
      },
      {
        question: 'Quels formats de fichiers vais-je recevoir ?',
        answer:
          'Vous recevez vos fichiers PNG/JPG en haute résolution pour WhatsApp, Instagram et Facebook, ainsi que des PDF prêts à imprimer (A4/A5/A3 ou US Letter).',
      },
      {
        question: 'Comment payer depuis l’étranger ?',
        answer:
          'Payez directement par Visa, Mastercard ou Apple Pay via Paystack — ou utilisez Wise, Remitly, WorldRemit ou virement bancaire.',
      },
      {
        question: 'Puis-je obtenir un devis ou une facture proforma ?',
        answer:
          'Oui ! Dans le calculateur de devis, cliquez sur « Télécharger devis / facture proforma », renseignez vos coordonnées et téléchargez votre facture PDF/PNG.',
      },
    ],
    ctaBandTitle: 'Une idée ? Créons-la ensemble.',
    ctaBandSub: 'Envoyez un message et nous démarrons directement sur WhatsApp.',
    ctaBandBtn: 'Discuter sur WhatsApp',
    contactEyebrow: 'Contact',
    contactTitle: 'Nous contacter',
    contactSubtitle:
      'Écrivez sur WhatsApp depuis n’importe quel pays, appelez ou passez au studio à Tamale. Réponse rapide sur WhatsApp.',
    contactHoursTitle: 'Horaires & paiement',
    contactHoursBody: 'Ouvert tous les jours, 24h/24 dans le monde entier. Paystack & transferts internationaux.',
    contactStudioTitle: 'Studio & portée',
    contactStudioSuffix: 'Livraison numérique mondiale',
    footerAccount: 'Espace client',
    footerOwner: 'Propriétaire',
    footerLightMode: 'Mode clair',
    footerDarkMode: 'Mode sombre',
    footerBackToTop: 'Haut de page',
    tzHeading: 'Horloge de livraison en direct',
    tzGhanaLabel: 'Studio (Ghana · GMT)',
    tzLocalLabel: 'Votre heure locale',
    tzStandardLabel: 'Standard (24h)',
    tzExpressLabel: 'Express (4h)',
    remoteEyebrow: 'Clients internationaux',
    remoteTitle: 'Conçu pour commander facilement depuis n’importe quel pays',
    remoteItems: [
      {
        title: 'Livraison 100% numérique',
        body: 'Flyers, logos, cartes et bannières livrés en HD directement sur WhatsApp et dans votre espace de suivi.',
      },
      {
        title: 'Cartes & transferts mondiaux',
        body: 'Payez par Visa, Mastercard ou Apple Pay via Paystack — ou par Wise, Remitly, WorldRemit ou virement.',
      },
      {
        title: 'Formats UK/EU & US',
        body: 'Choisissez A4/A5/A3 ou US Letter/4×6/11×17 pour une impression parfaite dans votre imprimerie locale.',
      },
      {
        title: 'Révisions selon votre fuseau',
        body: 'Consultez la maquette à votre rythme, annotez directement sur l’image et validez dès que vous êtes prêt.',
      },
    ],
    backupTitleDefault: 'Transferts internationaux',
    copyBtn: 'Copier',
    copiedBtn: 'Copié !',
    globalSizeTitle: 'Format impression / réseaux',
    proformaBtn: 'Télécharger devis / facture proforma',
  },
};
