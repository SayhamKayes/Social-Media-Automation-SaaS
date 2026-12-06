import { supabase, isSupabaseConfigured } from './supabaseClient';

export const DEFAULT_LANDING_CONFIG = {
  brand: {
    firstWord: 'AutoReply',
    accentWord: 'AI',
    siteTitle: 'AutoReply AI | Multi-Tenant Social Media Sales Automation',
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
    subtitle: 'Connect your Facebook page in seconds. Let Gemini AI answer customer queries 24/7, recommend packages, verify orders, and sync data straight to your database.',
    primaryCta: 'Start Free Today',
    secondaryCta: 'See How it Works',
    trustBadges: [
      'Multi-Tenant Architecture',
      'Row-Level Security (RLS)',
      'Instant Webhook Routing'
    ],
    simPageName: 'AudioCraft BD (Official Page)',
    simStatusText: 'Active Now • Gemini 2.5 Flash Autopilot',
    simShowSimulation: true
  },
  features: {
    eyebrow: 'Features',
    title: 'Built for Modern Social Commerce',
    subtitle: 'Everything your agency or business needs to automate client discovery, consultations, and confirmed orders.',
    items: [
      {
        iconKey: 'bot',
        title: 'AI Sales Consultant',
        description: 'Powered by Gemini 2.5 Flash, trained to behave like a polite, senior sales consultant that understands customer requirements.'
      },
      {
        iconKey: 'lock',
        title: 'Multi-Tenant Isolation',
        description: 'Every user connects their own Facebook Page. Row-Level Security (RLS) guarantees your customer chats and credentials remain 100% private.'
      },
      {
        iconKey: 'sheet',
        title: 'Live Product & FAQ Sync',
        description: 'Connect your Google Sheets or custom Knowledge Base. The AI strictly answers based on your catalog and pricing without hallucinating.'
      },
      {
        iconKey: 'shield',
        title: 'Pre-Confirmation Safety',
        description: 'Orders are never submitted without explicit client approval. The AI summarizes name, phone, packages, and price before recording.'
      },
      {
        iconKey: 'message',
        title: 'Messenger Unicode Bold',
        description: 'Formats Messenger texts with Unicode bold styling so important details pop on mobile without ugly unrendered asterisks.'
      },
      {
        iconKey: 'sparkles',
        title: 'Zero Server Maintenance',
        description: 'Runs seamlessly on Supabase and cloud automation. No dedicated servers to maintain or expensive cloud bills.'
      }
    ]
  },
  howItWorks: {
    eyebrow: 'Simple Workflow',
    title: 'Live in 3 Simple Steps',
    subtitle: 'No complex setup. Connect your page, customize your sales instructions, and start closing deals automatically.',
    steps: [
      {
        step: '01',
        iconKey: 'key',
        title: 'Connect Your Facebook Page',
        description: 'Paste your Page ID and Long-Lived Page Access Token into the dashboard. We provide an easy step-by-step guide to get it in 2 minutes.'
      },
      {
        step: '02',
        iconKey: 'sliders',
        title: 'Set Your AI Sales Tone & Catalog',
        description: 'Customize your business name, welcome greeting, and link your Products & Orders Google Sheets or Knowledge Base.'
      },
      {
        step: '03',
        iconKey: 'play',
        title: 'Turn on 24/7 Autopilot',
        description: 'Your bot handles incoming messages, answers queries in English or Bangla, and writes confirmed customer leads directly to your database.'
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
  footer: {
    brandFirstWord: 'AutoReply',
    brandAccentWord: 'AI',
    copyrightText: 'AutoReply AI. Developed by',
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
    badge: 'Default',
    badge_color: 'bg-slate-800 text-slate-300',
    price_bdt: '৳0',
    price_usd: '$0',
    period: '1 Month',
    pages_allowed: 1,
    description: 'Introductory plan for small pages testing AI sales automation.',
    features: [
      'Connect Account: 1 Social Account (FB)',
      'Message Credit: 5K / Month',
      'Bot AI Token: 50K / Month',
      'Social Auto-Post: 5 / Month',
      'Google Gemini AI Sales Consultant',
      'Google Sheets Product & FAQ Lookup',
      'Automated Messenger Order Capture'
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
    description: 'Ideal for independent shops and boutique ecommerce brands.',
    features: [
      'Connect Account: 3 Social Accounts (FB & IG)',
      'Message Credit: 50K / Month',
      'Bot AI Token: 500K / Month',
      'Social Auto-Post: 20 / Month',
      'Messenger & Instagram DM Order Capture',
      'PC Photo to Google Drive & Sheet Auto-Sync',
      'Automated Sales Consultant Funnel'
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
    description: 'High-volume businesses needing multi-channel auto-sales bots.',
    features: [
      'Connect Account: 10 Social Accounts (FB, IG, WA, LinkedIn)',
      'Message Credit: 250K / Month',
      'Bot AI Token: 2.5M / Month',
      'Social Auto-Post: 60 / Month',
      'Omnichannel Messenger, IG & WhatsApp Order Panel',
      'PC Photo to Google Drive & Sheet Auto-Post',
      'Priority Gemini AI Response Speed'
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
    pages_allowed: 9999,
    description: 'For digital agencies managing dozens of client brand pages.',
    features: [
      'Connect Account: Unlimited Social Accounts',
      'Message Credit: 10M / Month',
      'Bot AI Token: 10M / Month',
      'Social Auto-Post: Unlimited / Month',
      'Manage Unlimited Client Brand Pages & Prompts',
      'Custom Gemini, Meta & LinkedIn API Key Override',
      'Omnichannel Orders & Leads Export (FB, IG, WA)',
      '24/7 Priority VIP Uptime & Workflow Support'
    ],
    is_popular: false,
    display_order: 4
  }
];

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
  return {
    brand: { ...DEFAULT_LANDING_CONFIG.brand, ...(parsed.brand || {}) },
    hero: {
      ...DEFAULT_LANDING_CONFIG.hero,
      ...(parsed.hero || {}),
      trustBadges: Array.isArray(parsed.hero?.trustBadges) && parsed.hero.trustBadges.length > 0
        ? parsed.hero.trustBadges
        : DEFAULT_LANDING_CONFIG.hero.trustBadges
    },
    features: {
      ...DEFAULT_LANDING_CONFIG.features,
      ...(parsed.features || {}),
      items: Array.isArray(parsed.features?.items) && parsed.features.items.length > 0
        ? parsed.features.items
        : DEFAULT_LANDING_CONFIG.features.items
    },
    howItWorks: {
      ...DEFAULT_LANDING_CONFIG.howItWorks,
      ...(parsed.howItWorks || {}),
      steps: Array.isArray(parsed.howItWorks?.steps) && parsed.howItWorks.steps.length > 0
        ? parsed.howItWorks.steps
        : DEFAULT_LANDING_CONFIG.howItWorks.steps
    },
    pricing: { ...DEFAULT_LANDING_CONFIG.pricing, ...(parsed.pricing || {}) },
    paymentSection: { ...DEFAULT_LANDING_CONFIG.paymentSection, ...(parsed.paymentSection || {}) },
    footer: { ...DEFAULT_LANDING_CONFIG.footer, ...(parsed.footer || {}) }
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

/* Fetch live public packages from Supabase (comparing subscription_packages & platform_settings mirror) */
export const fetchLivePackages = async () => {
  if (!isSupabaseConfigured()) return DEFAULT_PACKAGES;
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

    if (tableRows && mirrorRows) {
      const tableLatest = Math.max(...tableRows.map(r => new Date(r.updated_at || 0).getTime() || 0));
      const mirrorLatest = Math.max(
        new Date(mirrorRes.data?.updated_at || 0).getTime() || 0,
        ...mirrorRows.map(r => new Date(r.updated_at || 0).getTime() || 0)
      );
      return mirrorLatest > tableLatest ? mirrorRows : tableRows;
    }

    if (mirrorRows) return mirrorRows;
    if (tableRows) return tableRows;
  } catch {
    /* fallback cleanly */
  }
  return DEFAULT_PACKAGES;
};

/* Fetch live landing page config + payment gateways config from Supabase */
export const fetchLiveSiteAndPaymentConfig = async () => {
  if (!isSupabaseConfigured()) {
    return {
      landingConfig: DEFAULT_LANDING_CONFIG,
      paymentGateways: DEFAULT_PAYMENT_GATEWAYS
    };
  }

  let landingRaw = null;
  let paymentPlatformRaw = null;
  let paymentRows = [];

  try {
    const [settingsRes, payRes] = await Promise.all([
      supabase
        .from('platform_settings')
        .select('setting_key, setting_value')
        .in('setting_key', ['landing_page_config', 'payment_gateways_config']),
      supabase.from('payment_settings').select('*')
    ]);

    if (!settingsRes.error && settingsRes.data) {
      settingsRes.data.forEach((row) => {
        if (row.setting_key === 'landing_page_config') landingRaw = row.setting_value;
        if (row.setting_key === 'payment_gateways_config') paymentPlatformRaw = row.setting_value;
      });
    }
    if (!payRes.error && payRes.data) {
      paymentRows = payRes.data;
    }
  } catch {
    /* fallback cleanly */
  }

  return {
    landingConfig: mergeLandingConfig(landingRaw),
    paymentGateways: mergePaymentGateways(paymentPlatformRaw, paymentRows)
  };
};

