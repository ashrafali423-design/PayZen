import type { MerchantRegion, TerminalCategory } from '../utils/estimator';

export interface CloverTerminal {
  id: string;
  name: string;
  category: TerminalCategory;
  kicker: string;
  description: string;
  image: string;
  imageAlt: string;
  specs: string[];
  connectivity: string;
  idealFor: string;
}

export interface PricingPlan {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  featured?: boolean;
  rateHeadline: string;
  rateSubcopy: string;
  highlightLine: string;
  features: string[];
  bestFor: string;
  ctaLabel: string;
  quoteInterestValue: string;
}

export interface IndustryItem {
  number: string;
  title: string;
  description: string;
  bullets: string[];
  recommended: string;
  filterTarget: TerminalCategory | 'all';
}

export interface TestimonialItem {
  metric: string;
  quote: string;
  author: string;
  role: string;
}

export interface RequiredDocumentItem {
  id: string;
  number: string;
  title: string;
  note: string;
  optional?: boolean;
}

export const HERO_IMAGE = '/assets/clover/clover-hero-cafe.jpg';

export const HERO_STATS = [
  {
    value: '$0',
    label: 'Monthly Account or Hidden Junk Fees',
  },
  {
    value: '0.5%',
    label: 'Credit Markup Over Interchange',
  },
  {
    value: 'Free Terminal',
    label: 'Available for Qualifying Merchants',
  },
  {
    value: '24/7',
    label: 'US & Canada Merchant Support',
  },
];

export const CLOVER_TERMINALS: CloverTerminal[] = [
  {
    id: 'clover-flex',
    name: 'Clover Flex',
    category: 'handheld',
    kicker: 'Handheld · Built-In Printer',
    description:
      'Accept tap, chip, and swipe payments anywhere with an integrated thermal receipt printer, 1D/2D barcode scanner, and LTE connectivity.',
    image: '/assets/clover/clover-flex.png',
    imageAlt: 'Clover Flex handheld POS terminal with built-in receipt printer and barcode scanner',
    specs: [
      '5.99-inch anti-glare HD touchscreen display',
      'Built-in high-speed thermal receipt printer & 1D/2D barcode scanner',
      'All-day rechargeable lithium-ion battery with charging cradle',
      'Accepts EMV chip, contactless NFC (Apple Pay, Google Pay), and magstripe',
    ],
    connectivity: 'Wi-Fi · 4G LTE Cellular · Bluetooth',
    idealFor: 'Tableside dining, line-busting retail, delivery & pop-up events',
  },
  {
    id: 'clover-flex-pocket',
    name: 'Clover Flex Pocket',
    category: 'handheld',
    kicker: 'Handheld · Ultra-Slim',
    description:
      'Ultra-thin handheld terminal without a bulky printer housing, designed for rapid tableside ordering and digital receipts.',
    image: '/assets/clover/clover-flex-pocket.png',
    imageAlt: 'Clover Flex Pocket ultra-slim handheld POS terminal for tableside ordering and tap-to-pay',
    specs: [
      'Lightweight apron-pocket ergonomics for high-pace floor staff',
      '5.99-inch bright touchscreen with one-handed order entry',
      'Instant SMS and email digital receipts plus kitchen ticket routing',
      'EMV chip, contactless NFC tap-to-pay, and PIN-on-glass support',
    ],
    connectivity: 'Wi-Fi · 4G LTE Cellular · Bluetooth',
    idealFor: 'Full-service restaurants, bars, patios & fast tableside service',
  },
  {
    id: 'clover-mini',
    name: 'Clover Mini',
    category: 'countertop',
    kicker: 'Countertop · Compact POS',
    description:
      'An 8-inch HD touchscreen, integrated thermal printer, and full payment suite engineered for counters where every inch matters.',
    image: '/assets/clover/clover-mini.png',
    imageAlt: 'Clover Mini countertop POS system with 8-inch HD touchscreen and integrated receipt printer',
    specs: [
      '8-inch IPS HD touchscreen with chemically strengthened glass',
      'Integrated high-speed thermal receipt printer inside compact base',
      'Optional swivel stand for effortless customer tipping and signatures',
      'Full Clover App Market compatibility for inventory, loyalty & reporting',
    ],
    connectivity: 'Ethernet · Wi-Fi · Optional 4G LTE',
    idealFor: 'Salons, spas, cafes, quick-service counters & boutique retail',
  },
  {
    id: 'clover-station-solo',
    name: 'Clover Station Solo',
    category: 'countertop',
    kicker: 'Countertop · 14" Workstation',
    description:
      'Command your front counter with a tilting 14-inch HD display, fingerprint employee login, thermal printer, and matching cash drawer.',
    image: '/assets/clover/clover-station-solo.png',
    imageAlt: 'Clover Station Solo countertop POS system with 14-inch HD touchscreen and receipt printer',
    specs: [
      '14-inch Full HD tilting touchscreen on brushed aluminum stand',
      'Integrated biometric fingerprint sensor for rapid staff shift logins',
      'High-speed external thermal receipt printer and bill/coin cash drawer',
      'Multi-port hub for barcode scanners, weight scales & kitchen printers',
    ],
    connectivity: 'Ethernet · Wi-Fi · 4x USB Expansion Ports',
    idealFor: 'Retail boutiques, specialty shops & counter-service operations',
  },
  {
    id: 'clover-station-duo',
    name: 'Clover Station Duo',
    category: 'countertop',
    kicker: 'Countertop · Dual-Screen Flagship',
    description:
      'Speed up checkout lines with a 14-inch cashier terminal paired with an 8-inch customer-facing touchscreen for tap-to-pay, tips, and loyalty.',
    image: '/assets/clover/clover-station-duo.png',
    imageAlt: 'Clover Station Duo POS system with 14-inch merchant display, customer-facing touchscreen, printer, and cash drawer',
    specs: [
      '14-inch merchant HD display + dedicated 8-inch customer touchscreen',
      'Native Dual Pricing display showing clear cash and card totals on screen',
      'Built-in contactless NFC, EMV chip, swipe & fingerprint employee login',
      'Includes high-speed thermal printer and heavy-duty white cash drawer',
    ],
    connectivity: 'Ethernet · Wi-Fi · LTE Backup Ready',
    idealFor: 'High-volume restaurants, bakeries, grocery & busy retail counters',
  },
  {
    id: 'clover-compact',
    name: 'Clover Compact',
    category: 'countertop',
    kicker: 'Countertop · Dedicated Terminal',
    description:
      'Simple, fast plug-and-play credit, debit, and EBT payment terminal featuring physical tactile keys and thermal receipt printing.',
    image: '/assets/clover/clover-compact.png',
    imageAlt: 'Clover Compact countertop payment terminal with tactile PIN keypad and built-in thermal printer',
    specs: [
      '3.6-inch bright color display paired with tactile physical PIN keypad',
      'Built-in thermal receipt printer with splash-resistant front housing',
      'Supports credit, PIN debit, EBT/SNAP, gift cards & Dual Pricing',
      'Rapid plug-and-play deployment with zero complex POS training required',
    ],
    connectivity: 'Ethernet · Wi-Fi · Optional LTE',
    idealFor: 'Convenience stores, auto shops, clinics & wholesale counters',
  },
  {
    id: 'clover-go',
    name: 'Clover Go',
    category: 'handheld',
    kicker: 'Mobile · Bluetooth Reader',
    description:
      'Turn any smartphone or tablet into a secure Clover POS for mobile contractors, farmers markets, events, and on-site appointments.',
    image: '/assets/aistudio/IMG_7268_d2464f86.jpeg',
    imageAlt: 'Clover Go mobile Bluetooth POS card reader paired with smartphone for contactless and EMV chip payments',
    specs: [
      'Pocket-sized wireless reader accepting tap-to-pay and EMV chip cards',
      'Pairs seamlessly with iOS and Android via the Clover Go mobile app',
      'Automatic real-time sync with your Clover web dashboard and inventory',
      'Custom tax rates, digital tipping, and instant email/SMS receipts',
    ],
    connectivity: 'Bluetooth · USB-C Charging · Uses Phone Wi-Fi/Cellular',
    idealFor: 'Mobile contractors, home services, food trucks & market vendors',
  },
  {
    id: 'clover-kiosk',
    name: 'Clover Kiosk',
    category: 'kiosk',
    kicker: 'Self-Service · 24" Ordering Kiosk',
    description:
      'Let guests browse visual menus, customize modifiers, and check out independently with a 24-inch vertical touchscreen and integrated payment reader.',
    image: '/assets/clover/clover-kiosk.png',
    imageAlt: 'Clover Kiosk 24-inch self-ordering POS system with vertical touchscreen and integrated payment terminal',
    specs: [
      '24-inch commercial-grade anti-glare vertical self-ordering touchscreen',
      'Integrated Clover payment terminal for EMV chip, Apple Pay & Google Pay',
      'Automated upsell prompts, dietary tags, and direct Clover KDS order routing',
      'Available in floor-standing pedestal, countertop stand, or wall-mount setups',
    ],
    connectivity: 'Ethernet · Wi-Fi · Real-Time Clover POS & KDS Sync',
    idealFor: 'Quick-service restaurants, cafes, bakeries, food halls & high-volume counters',
  },
  {
    id: 'clover-kds',
    name: 'Clover Kitchen Display System (KDS)',
    category: 'kitchen',
    kicker: 'Kitchen · Commercial Display',
    description:
      'Replace noisy paper ticket printers with a heat-resistant 14" or 24" touchscreen that tracks prep times, modifiers, and expediting.',
    image: '/assets/clover/clover-kds.png',
    imageAlt: 'Clover Kitchen Display System (KDS) commercial touchscreen showing restaurant order tickets',
    specs: [
      'Commercial-grade heat-resistant 14" or 24" touchscreen display',
      'Color-coded prep-time alerts, item modifiers, and allergen callouts',
      'Direct real-time sync with Clover Station Duo, Mini, Kiosk & Flex Pocket',
      'VESA mount compatible with built-in audible new-order alert chime',
    ],
    connectivity: 'Ethernet · Wi-Fi · Direct Local Clover Sync',
    idealFor: 'Commercial kitchens, quick-service restaurants, bars & expeditor lines',
  },
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'interchange-plus',
    title: 'Credit Interchange-Plus',
    subtitle: 'Transparent wholesale pass-through pricing',
    badge: 'Most Popular',
    featured: true,
    rateHeadline: 'IC + 0.5%',
    rateSubcopy: '0.5% PayZen markup on credit over wholesale interchange',
    highlightLine: '$0 Monthly Fee · $0 Per-Transaction Markup',
    features: [
      'Only 0.5% PayZen markup on credit card volume — nothing extra added per swipe',
      '$0 monthly account fee, $0 monthly minimum, and $0 statement fee',
      'Free Clover terminal placement options available for qualifying merchants',
      'Standard card-network interchange passes through at cost; debit rates quoted separately',
    ],
    bestFor: 'Restaurants, retail stores, salons, grocery, and growing US & Canadian merchants',
    ctaLabel: 'Request Credit Interchange-Plus Quote',
    quoteInterestValue: 'Credit Interchange-Plus (IC + 0.5%)',
  },
  {
    id: 'dual-pricing',
    title: 'Dual Pricing Program',
    subtitle: 'Clear cash & card price display at checkout',
    rateHeadline: 'Compliant Offset',
    rateSubcopy: 'Customers choose cash or card pricing transparently on screen',
    highlightLine: '$0 Monthly Account Fee · Eligibility & Terms Apply',
    features: [
      'Designed to offset eligible credit processing costs through compliant dual pricing',
      'Pre-configured natively on Clover Station Duo, Mini, Flex, Compact & Kiosk',
      'Compliant counter signage and automated itemized receipt disclosures included',
      'Free terminal placement options available for qualifying storefronts',
    ],
    bestFor: 'Convenience stores, liquor stores, auto shops, and counter-service dining',
    ctaLabel: 'Request Dual Pricing Program Quote',
    quoteInterestValue: 'Dual Pricing Program',
  },
  {
    id: 'custom-proposal',
    title: 'Custom Merchant Proposal',
    subtitle: 'Tailored to your card mix and monthly volume',
    rateHeadline: 'Statement Audit',
    rateSubcopy: 'Side-by-side comparison built from your actual merchant statement',
    highlightLine: '$0 Monthly Fee · Complimentary Audit',
    features: [
      'Complete written breakdown covering credit, debit, and Free Terminal eligibility',
      'Zero miscommitments — every network fee and program term clearly documented upfront',
      'Next-business-day bank deposits and dedicated North American merchant support',
      'Month-to-month flexibility with zero restrictive multi-year lock-ins',
    ],
    bestFor: 'Multi-location businesses, high-volume merchants, and new US & Canada storefronts',
    ctaLabel: 'Request Custom Merchant Proposal Quote',
    quoteInterestValue: 'Custom Merchant Proposal',
  },
];

export const VALUE_HIGHLIGHTS = [
  {
    title: 'Zero Hidden Monthly Junk Fees',
    description:
      '$0 monthly account fee, $0 statement fee, and flat 0.5% credit markup over wholesale interchange.',
  },
  {
    title: 'Free Pre-Programmed Clover Options',
    description:
      'Qualifying US & Canadian merchants can receive a free pre-programmed Clover terminal placement with transparent processing.',
  },
  {
    title: 'Next-Day Bank Deposits',
    description:
      'Eligible settled batches fund directly into your business checking account on the next business morning.',
  },
];

export const INDUSTRIES: IndustryItem[] = [
  {
    number: '01',
    title: 'Restaurants, Bars & Cafes',
    description:
      'Coordinate front-of-house tableside orders, self-service kiosks, bar tabs, kitchen display routing, and split checks without slowing down dinner service.',
    bullets: [
      'Tableside ordering and pay-at-table tipping',
      'Self-ordering Clover Kiosk & color-coded KDS synchronization',
      'Menu modifiers, happy hour scheduling, and coursing',
    ],
    recommended: 'Clover Station Duo + Flex Pocket + Kiosk + KDS',
    filterTarget: 'kiosk',
  },
  {
    number: '02',
    title: 'Retail Stores & Boutiques',
    description:
      'Manage thousands of SKUs, size and color variants, barcode printing, and customer loyalty across single or multi-location shops.',
    bullets: [
      'Real-time inventory tracking with low-stock alerts',
      'Floor-wide mobile checkout and returns handling',
      'Integrated physical and digital gift card programs',
    ],
    recommended: 'Clover Station Solo + Clover Flex',
    filterTarget: 'countertop',
  },
  {
    number: '03',
    title: 'Convenience & Grocery Stores',
    description:
      'Process high-frequency baskets rapidly with omnidirectional barcode scanners, certified weight scales, EBT/SNAP, and Dual Pricing.',
    bullets: [
      'High-speed UPC scanning and NTEP certified scale integration',
      'EBT/SNAP and WIC payment acceptance',
      'Automated age-verification prompts and cash discount display',
    ],
    recommended: 'Clover Station Duo + Clover Compact',
    filterTarget: 'countertop',
  },
  {
    number: '04',
    title: 'Salons, Spas & Wellness',
    description:
      'Keep your reception counter minimal while managing appointment check-ins, stylist commission splits, service deposits, and retail products.',
    bullets: [
      'Clean compact counter design with client-facing tip prompts',
      'Service + retail product tax separation',
      'Staff commission and shift tip reporting',
    ],
    recommended: 'Clover Mini + Clover Go',
    filterTarget: 'handheld',
  },
];

export const TESTIMONIALS: TestimonialItem[] = [
  {
    metric: 'Transparent 0.5% Credit Markup',
    quote:
      '"Switching our two cafe locations to PayZen eliminated hidden junk fees and gave us crystal-clear Interchange-Plus statements. Our Clover Station Duo units arrived pre-programmed and running in 20 minutes."',
    author: 'Elena Morales',
    role: 'Owner, Harbor Roast & Mercantile · San Diego, CA',
  },
  {
    metric: '+28% Faster Table Turns',
    quote:
      '"Equipping our servers with Clover Flex Pocket and mounting a 24-inch Clover KDS on the pass eliminated paper ticket bottlenecks completely during Friday dinner service."',
    author: 'Marcus Vance',
    role: 'General Manager, Cedar & Oak Bistro · Austin, TX',
  },
  {
    metric: '99.99% Uptime & Next-Day Funds',
    quote:
      '"Our previous processor held deposits over weekends and buried junk fees in every statement. With PayZen on Clover Mini, our statement matches to the penny and funds settle on schedule."',
    author: 'David Patel',
    role: 'Operations Director, Oakwood Corner Market · Charlotte, NC',
  },
];

export const MERCHANT_REQUIRED_DOCS: Record<MerchantRegion, RequiredDocumentItem[]> = {
  us: [
    {
      id: 'us-license',
      number: '01',
      title: 'Business License / Article of Organization',
      note: 'Active US business registration, LLC Articles of Organization, or local license.',
    },
    {
      id: 'us-photo-id',
      number: '02',
      title: 'Driving ID or Government Issued Photo ID',
      note: 'Valid US state driver’s license or federal government-issued photo ID of principal owner.',
    },
    {
      id: 'us-void-check',
      number: '03',
      title: 'Voided Check',
      note: 'Pre-printed US business checking voided check (or official bank verification letter) for next-day deposits.',
    },
    {
      id: 'us-ein',
      number: '04',
      title: 'EIN Letter',
      note: 'IRS CP-575 or 147C Employer Identification Number confirmation letter.',
    },
    {
      id: 'us-tax-id',
      number: '05',
      title: 'SSN Social Security Number',
      note: 'Required for US merchant bank identity verification — collected securely via our encrypted underwriting link after intake.',
    },
  ],
  ca: [
    {
      id: 'ca-license',
      number: '01',
      title: 'Business License / Article of Incorporation',
      note: 'Provincial or federal Articles of Incorporation, Master Business License, or trade registration.',
    },
    {
      id: 'ca-photo-id',
      number: '02',
      title: 'Driving ID / Government Issued Photo ID',
      note: 'Valid Canadian provincial driver’s license, passport, or government-issued photo ID.',
    },
    {
      id: 'ca-void-cheque',
      number: '03',
      title: 'Voided Cheque',
      note: 'Canadian business bank voided cheque or bank-stamped direct deposit form for settlements.',
    },
    {
      id: 'ca-hst-gst',
      number: '04',
      title: 'HST / GST Number',
      note: 'CRA Business Number / HST or GST registration details (if applicable to your business revenue).',
    },
    {
      id: 'ca-personal-id',
      number: '05',
      title: 'SIN Social Insurance Number',
      note: 'Optional — may be required in some cases by acquiring bank underwriting via encrypted verification link.',
      optional: true,
    },
  ],
};

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky',
  'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi',
  'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico',
  'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania',
  'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont',
  'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming', 'District of Columbia',
];

export const CANADA_PROVINCES = [
  'Alberta',
  'British Columbia',
  'Manitoba',
  'New Brunswick',
  'Newfoundland and Labrador',
  'Northwest Territories',
  'Nova Scotia',
  'Nunavut',
  'Ontario',
  'Prince Edward Island',
  'Quebec',
  'Saskatchewan',
  'Yukon',
];

export const BUSINESS_STRUCTURES = [
  'LLC / Limited Liability Company',
  'Corporation (Inc. / Corp.)',
  'Sole Proprietorship',
  'Partnership',
  'Non-Profit Organization',
];

export const BUSINESS_TYPES = [
  'Restaurant / Bar / Cafe',
  'Retail Store / Boutique',
  'Convenience / Grocery Store',
  'Salon / Spa / Wellness',
  'Service / Mobile Contractor',
  'Other Business',
];

export const VOLUME_BANDS = [
  'Under $15,000',
  '$15,000 – $50,000',
  '$50,000 – $125,000',
  '$125,000 – $250,000',
  '$250,000+',
];

export const INTEREST_OPTIONS = [
  'Clover Station Duo',
  'Clover Station Solo',
  'Clover Mini',
  'Clover Flex',
  'Clover Flex Pocket',
  'Clover Compact',
  'Clover Go',
  'Clover Kiosk',
  'Clover Kitchen Display System (KDS)',
  'Credit Interchange-Plus (IC + 0.5%)',
  'Dual Pricing Program',
  'Custom Merchant Proposal',
];
