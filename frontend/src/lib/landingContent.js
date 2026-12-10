import { supabase, isSupabaseConfigured } from './supabaseClient';

export const DEFAULT_LANDING_CONFIG = {
  brand: {
    firstWord: 'SKz',
    accentWord: 'BOT',
    siteTitle: 'SKzBOT | Multi-Tenant Social Media Sales Automation',
    navFeatures: 'Features',
    navHowItWorks: 'How it Works',
    navPricing: 'Pricing',
    loginLabel: 'Log In',
    ctaLabel: 'Get Started Free',
    dashboardLabel: 'Go to Dashboard'
  },
  hero: {
    eyebrow: 'AI-Powered Multi-Tenant Social Commerce Bot',
    headlinePrefix: 'Turn Facebook Messenger into an',
    headlineHighlight: 'Autopilot Sales Engine',
    subtitle: 'Connect your Facebook, Instagram, WhatsApp, and LinkedIn accounts in seconds. Let Gemini answer customer queries 24/7, capture confirmed orders, and auto-post scheduled content.',
    primaryCta: 'Start Free Today',
    secondaryCta: 'See Live Workflow',
    trustBadges: [
      'Multi-Tenant Architecture',
      'Row-Level Security (RLS)',
      'Instant Webhook Routing'
    ],
    simPageName: 'AudioCraft BD (Official Page)',
    simStatusText: 'Active Now • Gemini Autopilot',
    simShowSimulation: true
  },
  features: {
    eyebrow: 'Features',
    title: 'Built for Modern Social Commerce',
    subtitle: 'Everything your agency or business needs to automate omnichannel customer chats, scheduled social posting, and confirmed orders.',
    items: [
      {
        iconKey: 'bot',
        title: 'Omnichannel AI Sales Consultant',
        description: 'Powered by Gemini, answers customer inquiries 24/7 across Facebook Messenger, Instagram DM, and WhatsApp in natural Bangla, Banglish, and English.'
      },
      {
        iconKey: 'calendar',
        title: 'Multi-Platform Auto-Post & Scheduler',
        description: 'Upload media from your PC to Google Drive and publish immediately or schedule posts automatically to Facebook, Instagram, and LinkedIn on Bangladesh time.'
      },
      {
        iconKey: 'sheet',
        title: 'Live Google Sheets & Knowledge Sync',
        description: 'Connect your Products, FAQ, and Orders Google Sheets or upload business docs. Gemini answers strictly from your live catalog and pricing without guessing.'
      },
      {
        iconKey: 'shield',
        title: 'Pre-Confirmation Order Capture',
        description: 'Orders are never logged without explicit buyer confirmation. The bot verifies customer name, phone, address, and package before syncing to your CRM and Sheet.'
      },
      {
        iconKey: 'lock',
        title: '1-Click Sign-In & Multi-Tenant RLS',
        description: 'Connect social accounts via 1-Click OAuth or custom credentials. Row-Level Security (RLS) isolates every tenant so your tokens, chats, and leads remain 100% private.'
      },
      {
        iconKey: 'sparkles',
        title: 'Zero Server Maintenance & Live Alerts',
        description: 'Runs seamlessly on automated cloud workflows with real-time quota meters, email alerts for new orders and posts, and zero server setup required.'
      }
    ]
  },
  howItWorks: {
    eyebrow: 'Simple Workflow',
    title: 'Live in 3 Simple Steps',
    subtitle: 'No complex setup. Connect your social channels, sync Google Sheets & Drive, and automate chats and scheduled posts 24/7.',
    liveSetupLabel: 'Live Setup',
    liveSetupVideoUrl: '',
    steps: [
      {
        step: '01',
        iconKey: 'key',
        title: 'Connect Your Social Channels',
        description: 'Connect Facebook, Instagram, WhatsApp, and LinkedIn in minutes using 1-Click Sign-In or Custom Credentials with automatic webhook routing.'
      },
      {
        step: '02',
        iconKey: 'sliders',
        title: 'Sync Sheets, Drive & AI Rules',
        description: 'Sign in with Google to auto-link your Products, Orders, and Content Queue Sheets plus Drive folders, then set your brand tone and knowledge base.'
      },
      {
        step: '03',
        iconKey: 'play',
        title: 'Run 24/7 Auto-Chat & Auto-Post',
        description: 'Gemini replies to customers and saves confirmed orders automatically while your scheduler publishes queued posts across platforms right on time.'
      }
    ]
  },
  pricing: {
    eyebrow: 'Transparent Tiered Pricing',
    title: 'Predictable Plans for Growing Businesses',
    subtitle: 'Deploy autonomous AI sales agents on your Facebook pages. Choose the tier that matches your social volume and scale without friction.'
  },
  paymentSection: {
    visible: true,
    eyebrow: 'Official Payment Gateways',
    title: 'Accepted Payment Methods in Bangladesh',
    subtitle: 'Seamlessly activate your subscription using any major Mobile Financial Service or debit and credit card in Bangladesh.'
  },
  faq: {
    visible: true,
    navLabel: 'FAQ',
    title: 'Frequently asked questions',
    subtitle: 'Everything you need to know about SKzBOT platform capabilities, billing, and setup.',
    items: [
      {
        question: 'Do AI replies and comment replies count toward my message limit?',
        answer: 'Only automated bot replies sent to customers are counted toward your monthly message allowance. Incoming customer messages never deduct from your quota.'
      },
      {
        question: 'Can I purchase additional messages if I reach my plan limit?',
        answer: 'Yes! You can upgrade your package anytime or top up custom token and message limits directly from your SKzBOT dashboard.'
      },
      {
        question: 'Does SKzBOT support the Bengali (Bangla) language?',
        answer: 'Yes. SKzBOT AI understands and replies naturally in Bangla, Banglish, and English based on your customer’s conversation style.'
      },
      {
        question: 'How do I connect my product inventory to SKzBOT?',
        answer: 'Simply sign in with Google in your dashboard to auto-create your Products, FAQ, and Orders Google Sheet, or link an existing spreadsheet in one click.'
      },
      {
        question: 'How is my customer data stored and protected?',
        answer: 'All tenant credentials, connected pages, and customer orders are isolated with Supabase Row-Level Security (RLS) so only your account can access your business data.'
      },
      {
        question: 'What payment methods are supported for SKzBOT subscriptions in Bangladesh?',
        answer: 'We support bKash, Nagad, Rocket, and Visa/Mastercard/Net Banking via SSLCOMMERZ for instant subscription activation.'
      }
    ]
  },
  contactCta: {
    visible: true,
    headlinePrefix: 'Ready to Turn Conversational Traffic Into',
    headlineHighlight: 'Round-the-Clock Revenue?',
    subtitle: 'Set up your first automated sales flow in 15 minutes. No credit card required.',
    primaryCtaLabel: 'Get Started Free',
    secondaryCtaLabel: 'Schedule 1-on-1 Demo',
    secondaryCtaUrl: 'https://wa.me/8801892019281',
    highlights: [
      'No credit card required',
      'Instant 5-minute setup',
      'Official Meta Graph API partner',
      '24/7 dedicated support'
    ]
  },
  footer: {
    brandFirstWord: 'SKz',
    brandAccentWord: 'BOT',
    copyrightText: 'SKzBOT. Developed by',
    developerName: 'SKzLAB',
    developerUrl: 'https://theskzlab.com/'
  }
};

export const DEFAULT_PAYMENT_GATEWAYS = {
  bkash: {
    method_id: 'bkash',
    name: 'bKash Mobile Financial Service',
    is_active: true,
    account_type: 'MERCHANT',
    number: '01892-019281',
    counter: '1',
    instructions: "Select 'Payment' in your bKash app, pay to 01892-019281, and enter your TrxID below."
  },
  nagad: {
    method_id: 'nagad',
    name: 'Nagad Postal MFS',
    is_active: true,
    account_type: 'MERCHANT',
    number: '01918-293810',
    counter: '1',
    instructions: "Select 'Payment' in your Nagad app, pay to 01918-293810, and enter your TrxID below."
  },
  rocket: {
    method_id: 'rocket',
    name: 'Rocket (Dutch-Bangla Bank)',
    is_active: true,
    account_type: 'MERCHANT',
    number: '01712-3456789',
    counter: '1',
    instructions: "Select 'Merchant Pay' in your Rocket app, enter 01712-3456789, and provide TrxID."
  },
  sslcommerz: {
    method_id: 'sslcommerz',
    name: 'SSLCOMMERZ Multi-Card Gateway',
    is_active: true,
    store_id: 'socialsaas_live',
    is_sandbox: true,
    instructions: 'Complete instant payment with Visa, Mastercard, Amex, Net Banking, or MFS via SSLCOMMERZ.'
  }
};

export const DEFAULT_PACKAGES = [
  {
    id: 'free',
    name: 'Free Trial',
    badge: '1 Month',
    badge_color: 'bg-slate-800 text-slate-300',
    price_bdt: '৳0',
    price_usd: '$0',
    period: '1 Month',
    pages_allowed: 1,
    contact_limit: 10,
    message_limit: 5000,
    token_limit: 50000,
    post_limit: 5,
    description: '1-month trial for 1 social account. Bring your own Gemini key for AI.',
    features: [
      '1 Social Account (FB Only)',
      '10 Unique Contacts Limit',
      'Message Credit: 5K / Month',
      'Bot AI Token: 50K / Month',
      'Social Auto-Post: 5 / Month',
      '[x] Platform Master AI (BYOK Required)',
      'FB Automated Order Capture'
    ],
    is_popular: false,
    display_order: 1
  },
  {
    id: 'starter',
    name: 'Starter Growth',
    badge: 'Popular',
    badge_color: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
    price_bdt: '৳1,499',
    price_usd: '$15',
    period: '/ mo',
    pages_allowed: 3,
    contact_limit: 2500,
    message_limit: 50000,
    token_limit: 500000,
    post_limit: 20,
    description: 'Ideal for boutique shops on FB & IG. BYOK Gemini key supported.',
    features: [
      '3 Social Accounts (FB & IG)',
      '2,500 Unique Contacts Limit',
      'Message Credit: 50K / Month',
      'Bot AI Token: 500K / Month',
      'Social Auto-Post: 20 / Month',
      '[x] Platform Master AI (BYOK Required)',
      'FB & IG DM Order + Drive Sync'
    ],
    is_popular: true,
    display_order: 2
  },
  {
    id: 'business',
    name: 'Business Pro',
    badge: 'High Value',
    badge_color: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
    price_bdt: '৳3,999',
    price_usd: '$39',
    period: '/ mo',
    pages_allowed: 10,
    contact_limit: 15000,
    message_limit: 250000,
    token_limit: 2500000,
    post_limit: 60,
    description: 'High-volume brands automating FB, IG, WhatsApp & LinkedIn with Platform AI.',
    features: [
      '10 Social Accounts (All Platforms)',
      '15,000 Unique Contacts Limit',
      'Message Credit: 250K / Month',
      'Bot AI Token: 2.5M / Month',
      'Social Auto-Post: 60 / Month',
      'Platform Gemini Included',
      'Omnichannel Orders & Drive Sync'
    ],
    is_popular: false,
    display_order: 3
  },
  {
    id: 'agency',
    name: 'Agency Enterprise',
    badge: 'Master Tier',
    badge_color: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
    price_bdt: '৳9,999',
    price_usd: '$99',
    period: '/ mo',
    pages_allowed: 25,
    contact_limit: 50000,
    message_limit: 10000000,
    token_limit: 10000000,
    post_limit: 99999,
    description: 'Built for agencies managing up to 25 client pages with full Platform AI.',
    features: [
      '25 Social Accounts (All Platforms)',
      '50,000 Unique Contacts Limit',
      'Message Credit: 10M / Month',
      'Bot AI Token: 10M / Month',
      'Social Auto-Post: Unlimited',
      'Platform Gemini + Custom Keys',
      'Omnichannel Export & VIP Support'
    ],
    is_popular: false,
    display_order: 4
  }
];

export const DEFAULT_MESSAGE_LIMITS = {
  free: 5000,
  starter: 50000,
  business: 250000,
  agency: 10000000
};

export const DEFAULT_TOKEN_LIMITS = {
  free: 50000,
  starter: 500000,
  business: 2500000,
  agency: 10000000
};

export const DEFAULT_POST_LIMITS = {
  free: 5,
  starter: 20,
  business: 60,
  agency: 99999
};

export const DEFAULT_CONTACT_LIMITS = {
  free: 10,
  starter: 2500,
  business: 15000,
  agency: 50000
};

export const DEFAULT_PAGES_LIMITS = {
  free: 1,
  starter: 3,
  business: 10,
  agency: 25
};

export const MENU_PERMISSION_ITEMS = [
  { id: 'overview', label: 'Overview Dashboard', defaultFree: true },
  { id: 'social-media', label: 'Social Media Accounts', defaultFree: true },
  { id: 'auto-post', label: 'Auto Post & Drive Sync', defaultFree: true },
  { id: 'api-integrations', label: 'Social Media APIs & Keys', defaultFree: true },
  { id: 'ai-config', label: 'Business & Sheets AI', defaultFree: true },
  { id: 'orders', label: 'Orders & Leads', defaultFree: true },
  { id: 'simulator', label: 'Chat Simulator', defaultFree: true },
  { id: 'profile', label: 'Profile & Subscription', defaultFree: true }
];

export const FEATURE_CAPABILITY_ITEMS = [
  { id: 'allow_instagram', label: 'Instagram Channel & DM Capture', minTier: 'starter' },
  { id: 'allow_whatsapp', label: 'WhatsApp Cloud & Order Capture', minTier: 'business' },
  { id: 'allow_linkedin', label: 'LinkedIn Auto-Posting Channel', minTier: 'business' },
  { id: 'allow_drive_sync', label: 'Google Drive Photo Auto-Sync', minTier: 'starter' },
  { id: 'allow_custom_api_keys', label: 'Custom API Keys & Overrides', minTier: 'agency' }
];

export const getDefaultTierPermissions = (planTier = 'free') => {
  const tier = String(planTier || 'free').toLowerCase();
  const menus = MENU_PERMISSION_ITEMS.map((m) => m.id);
  const features = {
    allow_instagram: ['starter', 'business', 'agency'].includes(tier),
    allow_whatsapp: ['business', 'agency'].includes(tier),
    allow_linkedin: ['business', 'agency'].includes(tier),
    allow_drive_sync: ['starter', 'business', 'agency'].includes(tier),
    allow_custom_api_keys: ['agency'].includes(tier)
  };
  return { menus, features };
};

export const resolveUserPermissions = (planTier = 'free', rawPermissions = null) => {
  const defaults = getDefaultTierPermissions(planTier);
  if (!rawPermissions) return defaults;
  let parsed = rawPermissions;
  if (typeof rawPermissions === 'string') {
    try {
      parsed = JSON.parse(rawPermissions);
    } catch {
      return defaults;
    }
  }
  const menus = Array.isArray(parsed?.menus) && parsed.menus.length > 0
    ? parsed.menus
    : defaults.menus;
  const features = {
    ...defaults.features,
    ...(parsed?.features && typeof parsed.features === 'object' ? parsed.features : {})
  };
  return { menus, features };
};

export const DEFAULT_TOKEN_TOPUP_PACKS = [
  { id: 'topup_50k', name: '+50K AI Tokens', tokens: 50000, price_bdt: 199, badge: 'Quick Boost' },
  { id: 'topup_200k', name: '+200K AI Tokens', tokens: 200000, price_bdt: 599, badge: 'Popular' },
  { id: 'topup_500k', name: '+500K AI Tokens', tokens: 500000, price_bdt: 1199, badge: 'Best Value' },
  { id: 'topup_1500k', name: '+1.5M AI Tokens', tokens: 1500000, price_bdt: 2999, badge: 'Agency Pack' }
];

export const DEFAULT_CUSTOM_PLAN_RATES = {
  baseFeeBdt: 300,
  perPageBdt: 250,
  per1kContactsBdt: 40,
  per100kTokensBdt: 60,
  per10kMessagesBdt: 15,
  perPostBdt: 10,
  instagramAddonBdt: 250,
  whatsappAddonBdt: 450,
  linkedinAddonBdt: 200,
  driveSyncAddonBdt: 200,
  customApiAddonBdt: 400
};

export const DEFAULT_CUSTOM_PLAN_CONFIG = {
  enabled: true,
  badge: 'Custom Enterprise',
  title: 'Need a Custom High-Volume Plan?',
  description: 'Need 25+ connected pages, 100K+ unique contacts, dedicated n8n infrastructure, or custom enterprise SLA? Build and customize your own package below.',
  priceLabel: 'Build Your Price',
  ctaLabel: 'Customize & Order Plan',
  rates: DEFAULT_CUSTOM_PLAN_RATES
};

export const computeCustomPlanPrice = ({
  customSelection = {},
  billingCycle = 'monthly',
  currencyCode = 'BDT',
  pricingDisplayConfig = DEFAULT_PRICING_DISPLAY_CONFIG
}) => {
  const cfg = pricingDisplayConfig || DEFAULT_PRICING_DISPLAY_CONFIG;
  const rates = {
    ...DEFAULT_CUSTOM_PLAN_RATES,
    ...(cfg?.customPlan?.rates || {})
  };
  const pages = Math.max(1, Number(customSelection.pages) || 1);
  const contacts = Math.max(500, Number(customSelection.contacts) || 2500);
  const tokens = Math.max(50000, Number(customSelection.tokens) || 500000);
  const messages = Math.max(5000, Number(customSelection.messages) || 50000);
  const posts = Math.max(5, Number(customSelection.posts) || 20);

  const pagesCost = pages * Number(rates.perPageBdt || 250);
  const contactsCost = Math.round((contacts / 1000) * Number(rates.per1kContactsBdt || 40));
  const tokensCost = Math.round((tokens / 100000) * Number(rates.per100kTokensBdt || 60));
  const messagesCost = Math.round((messages / 10000) * Number(rates.per10kMessagesBdt || 15));
  const postsCost = posts * Number(rates.perPostBdt || 10);

  const features = customSelection.features || {};
  const addonsCost =
    (features.allow_instagram ? Number(rates.instagramAddonBdt || 250) : 0) +
    (features.allow_whatsapp ? Number(rates.whatsappAddonBdt || 450) : 0) +
    (features.allow_linkedin ? Number(rates.linkedinAddonBdt || 200) : 0) +
    (features.allow_drive_sync ? Number(rates.driveSyncAddonBdt || 200) : 0) +
    (features.allow_custom_api_keys ? Number(rates.customApiAddonBdt || 400) : 0);

  const baseMonthlyBdt = Math.max(
    Number(rates.baseFeeBdt || 300),
    Number(rates.baseFeeBdt || 300) + pagesCost + contactsCost + tokensCost + messagesCost + postsCost + addonsCost
  );

  const currencies = Array.isArray(cfg.currencies) && cfg.currencies.length > 0
    ? cfg.currencies
    : DEFAULT_PRICING_DISPLAY_CONFIG.currencies;
  const cur = currencies.find((c) => c.code === String(currencyCode || cfg.defaultCurrency || 'BDT').toUpperCase())
    || currencies[0];
  const bdtRate = Number(cur.bdtRate) || 1;
  const discountPct = Number(cfg.yearlyDiscountPercent ?? 19);
  const freeMonths = Number(cfg.yearlyFreeMonths ?? 2);
  const isYearly = billingCycle === 'yearly';

  const originalYearlyBdt = baseMonthlyBdt * 12;
  const discountedYearlyBdt = Math.round(originalYearlyBdt * (1 - discountPct / 100));
  const totalBdt = isYearly ? discountedYearlyBdt : baseMonthlyBdt;
  const rawConverted = totalBdt / bdtRate;
  const numericAmount = cur.decimals === 0 ? Math.round(rawConverted) : Number(rawConverted.toFixed(cur.decimals));

  return {
    breakdown: {
      baseFeeBdt: Number(rates.baseFeeBdt || 300),
      pagesCost,
      contactsCost,
      tokensCost,
      messagesCost,
      postsCost,
      addonsCost,
      baseMonthlyBdt
    },
    formattedPrice: formatConvertedAmount(rawConverted, cur),
    formattedMonthlyEquivalent: formatConvertedAmount((discountedYearlyBdt / 12) / bdtRate, cur),
    formattedOriginalYearly: formatConvertedAmount(originalYearlyBdt / bdtRate, cur),
    numericAmount,
    numericBdtAmount: totalBdt,
    currencyCode: cur.code,
    currencySymbol: cur.symbol,
    periodLabel: isYearly ? '/ year' : '/ mo',
    billingCycle: isYearly ? 'yearly' : 'monthly',
    discountPercent: discountPct,
    freeMonths
  };
};

export const DEFAULT_PRICING_DISPLAY_CONFIG = {
  defaultBilling: 'monthly',
  yearlyDiscountPercent: 19,
  yearlyFreeMonths: 2,
  defaultCurrency: 'BDT',
  currencies: [
    { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', bdtRate: 1, decimals: 0 },
    { code: 'USD', symbol: '$', name: 'US Dollar', bdtRate: 120, decimals: 2 }
  ],
  customPlan: DEFAULT_CUSTOM_PLAN_CONFIG,
  tokenTopupPacks: DEFAULT_TOKEN_TOPUP_PACKS
};

export const mergePricingDisplayConfig = (rawJsonOrObj) => {
  if (!rawJsonOrObj) return DEFAULT_PRICING_DISPLAY_CONFIG;
  let parsed = rawJsonOrObj;
  if (typeof rawJsonOrObj === 'string') {
    try {
      parsed = JSON.parse(rawJsonOrObj);
    } catch {
      return DEFAULT_PRICING_DISPLAY_CONFIG;
    }
  }
  const currencies = Array.isArray(parsed?.currencies) && parsed.currencies.length > 0
    ? parsed.currencies
        .filter((c) => c && c.code && Number(c.bdtRate) > 0)
        .map((c) => ({
          code: String(c.code).trim().toUpperCase(),
          symbol: String(c.symbol || c.code).trim(),
          name: String(c.name || c.code).trim(),
          bdtRate: Number(c.bdtRate) || 1,
          decimals: Number.isFinite(Number(c.decimals)) ? Math.max(0, Math.min(4, Number(c.decimals))) : 2
        }))
    : DEFAULT_PRICING_DISPLAY_CONFIG.currencies;

  const defaultCur = String(parsed?.defaultCurrency || DEFAULT_PRICING_DISPLAY_CONFIG.defaultCurrency).toUpperCase();
  return {
    defaultBilling: parsed?.defaultBilling === 'yearly' ? 'yearly' : 'monthly',
    yearlyDiscountPercent: Number.isFinite(Number(parsed?.yearlyDiscountPercent))
      ? Math.max(0, Math.min(90, Number(parsed.yearlyDiscountPercent)))
      : 19,
    yearlyFreeMonths: Number.isFinite(Number(parsed?.yearlyFreeMonths))
      ? Math.max(0, Math.min(11, Number(parsed.yearlyFreeMonths)))
      : 2,
    defaultCurrency: currencies.some((c) => c.code === defaultCur) ? defaultCur : (currencies[0]?.code || 'BDT'),
    currencies,
    customPlan: {
      ...DEFAULT_CUSTOM_PLAN_CONFIG,
      ...(parsed?.customPlan && typeof parsed.customPlan === 'object' ? parsed.customPlan : {}),
      rates: {
        ...DEFAULT_CUSTOM_PLAN_RATES,
        ...(parsed?.customPlan?.rates && typeof parsed.customPlan.rates === 'object' ? parsed.customPlan.rates : {})
      }
    },
    tokenTopupPacks: Array.isArray(parsed?.tokenTopupPacks) && parsed.tokenTopupPacks.length > 0
      ? parsed.tokenTopupPacks
      : DEFAULT_TOKEN_TOPUP_PACKS
  };
};

export const parseBdtAmount = (priceValue) => {
  if (typeof priceValue === 'number') return Number.isFinite(priceValue) ? priceValue : 0;
  const cleaned = String(priceValue || '').replace(/[^0-9.]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
};

export const formatConvertedAmount = (amount, currencyObj) => {
  const decimals = Number(currencyObj?.decimals ?? 0);
  const symbol = currencyObj?.symbol || '৳';
  const safeVal = Number(amount) || 0;
  const formattedNum = decimals === 0
    ? Math.round(safeVal).toLocaleString('en-US')
    : safeVal.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${symbol}${formattedNum}`;
};

export const computePlanDisplayPrice = ({
  tier,
  billingCycle = 'monthly',
  currencyCode = 'BDT',
  pricingDisplayConfig = DEFAULT_PRICING_DISPLAY_CONFIG
}) => {
  const cfg = pricingDisplayConfig || DEFAULT_PRICING_DISPLAY_CONFIG;
  const currencies = Array.isArray(cfg.currencies) && cfg.currencies.length > 0
    ? cfg.currencies
    : DEFAULT_PRICING_DISPLAY_CONFIG.currencies;
  const cur = currencies.find((c) => c.code === String(currencyCode || cfg.defaultCurrency || 'BDT').toUpperCase())
    || currencies[0];

  const baseMonthlyBdt = parseBdtAmount(tier?.price_bdt ?? tier?.priceBDT ?? 0);
  const discountPct = Number(cfg.yearlyDiscountPercent ?? 19);
  const freeMonths = Number(cfg.yearlyFreeMonths ?? 2);
  const bdtRate = Number(cur.bdtRate) || 1;
  const isYearly = billingCycle === 'yearly';

  if (baseMonthlyBdt <= 0) {
    return {
      formattedPrice: `${cur.symbol}0`,
      formattedOriginalPrice: null,
      formattedMonthlyEquivalent: null,
      numericAmount: 0,
      numericBdtAmount: 0,
      currencyCode: cur.code,
      currencySymbol: cur.symbol,
      periodLabel: tier?.period || '1 Month',
      billingCycle: 'monthly',
      discountPercent: 0,
      freeMonths: 0,
      isFree: true
    };
  }

  const originalYearlyBdt = baseMonthlyBdt * 12;
  const discountedYearlyBdt = Math.round(originalYearlyBdt * (1 - discountPct / 100));
  const targetBdt = isYearly ? discountedYearlyBdt : baseMonthlyBdt;
  const rawConverted = targetBdt / bdtRate;
  const numericAmount = cur.decimals === 0 ? Math.round(rawConverted) : Number(rawConverted.toFixed(cur.decimals));

  const monthlyEqConverted = (discountedYearlyBdt / 12) / bdtRate;
  const origYearlyConverted = originalYearlyBdt / bdtRate;

  return {
    formattedPrice: formatConvertedAmount(rawConverted, cur),
    formattedOriginalPrice: isYearly && discountPct > 0 ? formatConvertedAmount(origYearlyConverted, cur) : null,
    formattedMonthlyEquivalent: isYearly ? formatConvertedAmount(monthlyEqConverted, cur) : null,
    formattedOriginalMonthly: isYearly && discountPct > 0 ? formatConvertedAmount(baseMonthlyBdt / bdtRate, cur) : null,
    numericAmount,
    numericBdtAmount: targetBdt,
    currencyCode: cur.code,
    currencySymbol: cur.symbol,
    periodLabel: isYearly ? '/ year' : (tier?.period || '/ mo'),
    billingCycle: isYearly ? 'yearly' : 'monthly',
    discountPercent: discountPct,
    freeMonths,
    isFree: false
  };
};

const pickFiniteNum = (val, fallback) => {
  if (val === '' || val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

export const resolveTierContactLimit = (tier) => {
  if (!tier) return 10;
  if (tier.contact_limit !== undefined && tier.contact_limit !== null && tier.contact_limit !== '') {
    const n = Number(tier.contact_limit);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  if (Array.isArray(tier.features)) {
    const feat = tier.features.find((f) => /contact/i.test(f));
    if (feat) {
      const m = feat.match(/([0-9][0-9,]*)/);
      if (m) {
        const parsed = Number(m[1].replace(/,/g, ''));
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    }
  }
  return DEFAULT_CONTACT_LIMITS[String(tier.id || '').toLowerCase()] || 10;
};

const normalizeGeminiBrand = (text) => {
  if (typeof text !== 'string' || !text) return text;
  return text
    .replace(/\bGoogle\s+Gemini(?:\s+\d+(?:\.\d+)?\s*(?:Flash|Pro|Ultra)?)?(?:\s+AI)?\b/gi, 'Gemini')
    .replace(/\bGemini\s+\d+(?:\.\d+)?\s*(?:Flash|Pro|Ultra)\b/gi, 'Gemini')
    .replace(/\bGemini\s+AI\b/gi, 'Gemini');
};

export const mergeLandingConfig = (rawJsonOrObj) => {
  if (!rawJsonOrObj) return DEFAULT_LANDING_CONFIG;
  let parsed = rawJsonOrObj;
  if (typeof rawJsonOrObj === 'string') {
    try {
      parsed = JSON.parse(rawJsonOrObj);
    } catch {
      return DEFAULT_LANDING_CONFIG;
    }
  }
  const mergedBrand = { ...DEFAULT_LANDING_CONFIG.brand, ...(parsed.brand || {}) };
  if (String(mergedBrand.firstWord || '').trim() === 'AutoReply') {
    mergedBrand.firstWord = 'SKz';
    if (String(mergedBrand.accentWord || '').trim() === 'AI') {
      mergedBrand.accentWord = 'BOT';
    }
  }
  if (/autoreply/i.test(String(mergedBrand.siteTitle || ''))) {
    mergedBrand.siteTitle = String(mergedBrand.siteTitle).replace(/AutoReply\s*AI/gi, 'SKzBOT').replace(/AutoReply/gi, 'SKzBOT');
  }
  const mergedFooter = { ...DEFAULT_LANDING_CONFIG.footer, ...(parsed.footer || {}) };
  if (String(mergedFooter.brandFirstWord || '').trim() === 'AutoReply') {
    mergedFooter.brandFirstWord = 'SKz';
    if (String(mergedFooter.brandAccentWord || '').trim() === 'AI') {
      mergedFooter.brandAccentWord = 'BOT';
    }
  }
  if (/autoreply/i.test(String(mergedFooter.copyrightText || ''))) {
    mergedFooter.copyrightText = String(mergedFooter.copyrightText).replace(/AutoReply\s*AI/gi, 'SKzBOT').replace(/AutoReply/gi, 'SKzBOT');
  }

  const rawHero = { ...DEFAULT_LANDING_CONFIG.hero, ...(parsed.hero || {}) };
  const normalizedSecondaryCta = /^see how it works$/i.test(String(rawHero.secondaryCta || '').trim())
    ? 'See Live Workflow'
    : rawHero.secondaryCta;
  const mergedHero = {
    ...rawHero,
    subtitle: normalizeGeminiBrand(rawHero.subtitle),
    secondaryCta: normalizedSecondaryCta,
    simStatusText: normalizeGeminiBrand(rawHero.simStatusText),
    trustBadges: Array.isArray(parsed.hero?.trustBadges) && parsed.hero.trustBadges.length > 0
      ? parsed.hero.trustBadges
      : DEFAULT_LANDING_CONFIG.hero.trustBadges
  };

  const hasLegacyFeatures = Array.isArray(parsed.features?.items) &&
    parsed.features.items.some((item) => /Messenger Unicode Bold/i.test(String(item?.title || '')));
  const mergedFeatures = hasLegacyFeatures
    ? DEFAULT_LANDING_CONFIG.features
    : {
        ...DEFAULT_LANDING_CONFIG.features,
        ...(parsed.features || {}),
        subtitle: normalizeGeminiBrand(parsed.features?.subtitle || DEFAULT_LANDING_CONFIG.features.subtitle),
        items: Array.isArray(parsed.features?.items) && parsed.features.items.length > 0
          ? parsed.features.items.map((item) => ({
              ...item,
              title: normalizeGeminiBrand(item.title),
              description: normalizeGeminiBrand(item.description)
            }))
          : DEFAULT_LANDING_CONFIG.features.items
      };

  const hasLegacyHowItWorks = Array.isArray(parsed.howItWorks?.steps) &&
    parsed.howItWorks.steps.some((st) => /Connect Your Facebook Page/i.test(String(st?.title || '')) && /Long-Lived Page Access Token/i.test(String(st?.description || '')));
  const mergedHowItWorks = hasLegacyHowItWorks
    ? {
        ...DEFAULT_LANDING_CONFIG.howItWorks,
        liveSetupLabel: parsed.howItWorks?.liveSetupLabel || DEFAULT_LANDING_CONFIG.howItWorks.liveSetupLabel,
        liveSetupVideoUrl: parsed.howItWorks?.liveSetupVideoUrl ?? DEFAULT_LANDING_CONFIG.howItWorks.liveSetupVideoUrl
      }
    : {
        ...DEFAULT_LANDING_CONFIG.howItWorks,
        ...(parsed.howItWorks || {}),
        subtitle: normalizeGeminiBrand(parsed.howItWorks?.subtitle || DEFAULT_LANDING_CONFIG.howItWorks.subtitle),
        steps: Array.isArray(parsed.howItWorks?.steps) && parsed.howItWorks.steps.length > 0
          ? parsed.howItWorks.steps.map((st) => ({
              ...st,
              title: normalizeGeminiBrand(st.title),
              description: normalizeGeminiBrand(st.description)
            }))
          : DEFAULT_LANDING_CONFIG.howItWorks.steps
      };

  return {
    brand: mergedBrand,
    hero: mergedHero,
    features: mergedFeatures,
    howItWorks: mergedHowItWorks,
    pricing: { ...DEFAULT_LANDING_CONFIG.pricing, ...(parsed.pricing || {}) },
    paymentSection: { ...DEFAULT_LANDING_CONFIG.paymentSection, ...(parsed.paymentSection || {}) },
    faq: {
      ...DEFAULT_LANDING_CONFIG.faq,
      ...(parsed.faq || {}),
      items: Array.isArray(parsed.faq?.items)
        ? parsed.faq.items.map((it) => ({
            ...it,
            question: normalizeGeminiBrand(it.question),
            answer: normalizeGeminiBrand(it.answer)
          }))
        : DEFAULT_LANDING_CONFIG.faq.items
    },
    contactCta: {
      ...DEFAULT_LANDING_CONFIG.contactCta,
      ...(parsed.contactCta || {}),
      highlights: Array.isArray(parsed.contactCta?.highlights)
        ? parsed.contactCta.highlights
        : DEFAULT_LANDING_CONFIG.contactCta.highlights
    },
    footer: mergedFooter
  };
};

export const mergePaymentGateways = (platformJson, paymentSettingsRows = []) => {
  const merged = {
    bkash: { ...DEFAULT_PAYMENT_GATEWAYS.bkash },
    nagad: { ...DEFAULT_PAYMENT_GATEWAYS.nagad },
    rocket: { ...DEFAULT_PAYMENT_GATEWAYS.rocket },
    sslcommerz: { ...DEFAULT_PAYMENT_GATEWAYS.sslcommerz }
  };

  if (Array.isArray(paymentSettingsRows) && paymentSettingsRows.length > 0) {
    paymentSettingsRows.forEach((row) => {
      if (row?.method_id && merged[row.method_id]) {
        merged[row.method_id] = { ...merged[row.method_id], ...row };
      }
    });
  }

  if (platformJson) {
    try {
      const parsed = typeof platformJson === 'string' ? JSON.parse(platformJson) : platformJson;
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([key, val]) => {
          if (merged[key] && val && typeof val === 'object') {
            merged[key] = { ...merged[key], ...val };
          }
        });
      }
    } catch {
      /* ignore malformed JSON */
    }
  }

  return merged;
};

export const isFeatureExcluded = (rawText = '') => {
  const s = String(rawText || '').trim();
  return /^\[x\]|^✕|^✗|\bBYOK Required\b|\(No\)|Not Included/i.test(s);
};

export const formatFeatureLabel = (rawText = '') => {
  return String(rawText || '')
    .trim()
    .replace(/^\[x\]\s*/i, '')
    .replace(/^[✕✗]\s*/, '');
};

export const parseFeatureMetricCount = (features = [], lineRegex, fallbackVal = 0) => {
  if (!Array.isArray(features)) return fallbackVal;
  const line = features.find((f) => lineRegex.test(String(f || '')) && (/[0-9]/.test(String(f || '')) || /unlimited/i.test(String(f || ''))))
    || features.find((f) => lineRegex.test(String(f || '')));
  if (!line) return fallbackVal;
  const cleanLine = String(line);
  if (/unlimited/i.test(cleanLine)) return 99999;
  const m = cleanLine.match(/([0-9][0-9.,]*)\s*([kmb])?/i);
  if (!m) return fallbackVal;
  const num = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(num) || num < 0) return fallbackVal;
  const suffix = (m[2] || '').toUpperCase();
  if (suffix === 'K') return Math.round(num * 1000);
  if (suffix === 'M') return Math.round(num * 1000000);
  if (suffix === 'B') return Math.round(num * 1000000000);
  return Math.round(num);
};

export const getCachedPackages = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('saas_live_packages_cache');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
};

export const saveCachedPackages = (pkgs) => {
  if (typeof window === 'undefined' || !Array.isArray(pkgs) || pkgs.length === 0) return;
  try {
    localStorage.setItem('saas_live_packages_cache', JSON.stringify(pkgs));
  } catch {
    /* ignore */
  }
};

export const getCachedSiteConfig = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('saas_live_site_config_cache');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
};

export const saveCachedSiteConfig = (cfg) => {
  if (typeof window === 'undefined' || !cfg || typeof cfg !== 'object') return;
  try {
    localStorage.setItem('saas_live_site_config_cache', JSON.stringify(cfg));
  } catch {
    /* ignore */
  }
};

/* Fetch live public packages from Supabase (comparing subscription_packages & platform_settings mirror) */
export const fetchLivePackages = async () => {
  if (!isSupabaseConfigured()) return getCachedPackages() || DEFAULT_PACKAGES;
  try {
    const [pkgRes, mirrorRes] = await Promise.all([
      supabase
        .from('subscription_packages')
        .select('*')
        .order('display_order', { ascending: true }),
      supabase
        .from('platform_settings')
        .select('setting_value, updated_at')
        .eq('setting_key', 'subscription_packages_config')
        .maybeSingle()
    ]);

    const tableRows = !pkgRes.error && Array.isArray(pkgRes.data) && pkgRes.data.length > 0 ? pkgRes.data : null;
    let mirrorRows = null;
    if (!mirrorRes.error && mirrorRes.data?.setting_value) {
      try {
        const parsed = JSON.parse(mirrorRes.data.setting_value);
        if (Array.isArray(parsed) && parsed.length > 0) mirrorRows = parsed;
      } catch {
        mirrorRows = null;
      }
    }

    const mirrorMap = {};
    if (Array.isArray(mirrorRows)) {
      mirrorRows.forEach((m) => {
        if (m?.id) mirrorMap[m.id] = m;
      });
    }

    const enrichPackages = (rows) =>
      rows.map((r) => {
        const m = mirrorMap[r.id];
        const tierKey = String(r.id || '').toLowerCase();
        const feats = Array.isArray(r.features) ? r.features : (Array.isArray(m?.features) ? m.features : []);
        const rawPages = pickFiniteNum(r.pages_allowed, pickFiniteNum(m?.pages_allowed, undefined));
        const resolvedPages = tierKey === 'agency' && (!m?.pages_allowed || Number(m?.pages_allowed) >= 999) && (!rawPages || rawPages >= 999)
          ? 25
          : (rawPages !== undefined ? rawPages : (DEFAULT_PAGES_LIMITS[tierKey] || 1));
        const resolvedContacts = pickFiniteNum(r.contact_limit, pickFiniteNum(m?.contact_limit, parseFeatureMetricCount(feats, /contact/i, DEFAULT_CONTACT_LIMITS[tierKey] || 10)));
        const resolvedMessages = pickFiniteNum(r.message_limit, pickFiniteNum(m?.message_limit, parseFeatureMetricCount(feats, /message credit|messages/i, DEFAULT_MESSAGE_LIMITS[tierKey] || 5000)));
        const resolvedTokens = pickFiniteNum(r.token_limit, pickFiniteNum(m?.token_limit, parseFeatureMetricCount(feats, /ai token|bot ai/i, DEFAULT_TOKEN_LIMITS[tierKey] || 50000)));
        const resolvedPosts = pickFiniteNum(r.post_limit, pickFiniteNum(m?.post_limit, parseFeatureMetricCount(feats, /auto-post|social auto/i, DEFAULT_POST_LIMITS[tierKey] || 5)));
        return {
          ...r,
          features: feats,
          pages_allowed: resolvedPages,
          contact_limit: resolvedContacts,
          message_limit: resolvedMessages,
          token_limit: resolvedTokens,
          post_limit: resolvedPosts
        };
      });

    let resolvedResult = null;
    if (tableRows && mirrorRows) {
      const tableLatest = Math.max(...tableRows.map(r => new Date(r.updated_at || 0).getTime() || 0));
      const mirrorLatest = Math.max(
        new Date(mirrorRes.data?.updated_at || 0).getTime() || 0,
        ...mirrorRows.map(r => new Date(r.updated_at || 0).getTime() || 0)
      );
      resolvedResult = enrichPackages(mirrorLatest >= tableLatest ? mirrorRows : tableRows);
    } else if (mirrorRows) {
      resolvedResult = enrichPackages(mirrorRows);
    } else if (tableRows) {
      resolvedResult = enrichPackages(tableRows);
    }

    if (resolvedResult) {
      saveCachedPackages(resolvedResult);
      return resolvedResult;
    }
  } catch {
    /* fallback cleanly */
  }
  return getCachedPackages() || DEFAULT_PACKAGES;
};

/* Fetch live landing page config + payment gateways + pricing display config from Supabase */
export const fetchLiveSiteAndPaymentConfig = async () => {
  if (!isSupabaseConfigured()) {
    return getCachedSiteConfig() || {
      landingConfig: DEFAULT_LANDING_CONFIG,
      paymentGateways: DEFAULT_PAYMENT_GATEWAYS,
      pricingDisplayConfig: DEFAULT_PRICING_DISPLAY_CONFIG
    };
  }

  let landingRaw = null;
  let paymentPlatformRaw = null;
  let pricingDisplayRaw = null;
  let paymentRows = [];

  try {
    const [settingsRes, payRes] = await Promise.all([
      supabase
        .from('platform_settings')
        .select('setting_key, setting_value')
        .in('setting_key', ['landing_page_config', 'payment_gateways_config', 'pricing_display_config']),
      supabase.from('payment_settings').select('*')
    ]);

    if (!settingsRes.error && settingsRes.data) {
      settingsRes.data.forEach((row) => {
        if (row.setting_key === 'landing_page_config') landingRaw = row.setting_value;
        if (row.setting_key === 'payment_gateways_config') paymentPlatformRaw = row.setting_value;
        if (row.setting_key === 'pricing_display_config') pricingDisplayRaw = row.setting_value;
      });
    }
    if (!payRes.error && payRes.data) {
      paymentRows = payRes.data;
    }
  } catch {
    /* fallback cleanly */
  }

  const out = {
    landingConfig: mergeLandingConfig(landingRaw),
    paymentGateways: mergePaymentGateways(paymentPlatformRaw, paymentRows),
    pricingDisplayConfig: mergePricingDisplayConfig(pricingDisplayRaw)
  };
  saveCachedSiteConfig(out);
  return out;
};

