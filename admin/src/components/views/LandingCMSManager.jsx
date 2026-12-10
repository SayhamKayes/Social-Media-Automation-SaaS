import React, { useState, useEffect } from 'react';
import {
  Globe,
  Save,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Layout,
  Type,
  Layers,
  ListChecks,
  CreditCard,
  ExternalLink,
  HelpCircle,
  MessageSquare,
  Plus,
  Trash2
} from 'lucide-react';

const DEFAULT_CMS_CONFIG = {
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
        answer: "Yes. SKzBOT AI understands and replies naturally in Bangla, Banglish, and English based on your customer's conversation style."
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

const normalizeGeminiBrand = (text) => {
  if (typeof text !== 'string' || !text) return text;
  return text
    .replace(/\bGoogle\s+Gemini(?:\s+\d+(?:\.\d+)?\s*(?:Flash|Pro|Ultra)?)?(?:\s+AI)?\b/gi, 'Gemini')
    .replace(/\bGemini\s+\d+(?:\.\d+)?\s*(?:Flash|Pro|Ultra)\b/gi, 'Gemini')
    .replace(/\bGemini\s+AI\b/gi, 'Gemini');
};

function mergeCmsConfig(raw) {
  if (!raw) return DEFAULT_CMS_CONFIG;
  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return DEFAULT_CMS_CONFIG;
    }
  }
  const mergedBrand = { ...DEFAULT_CMS_CONFIG.brand, ...(parsed.brand || {}) };
  if (String(mergedBrand.firstWord || '').trim() === 'AutoReply') {
    mergedBrand.firstWord = 'SKz';
    if (String(mergedBrand.accentWord || '').trim() === 'AI') {
      mergedBrand.accentWord = 'BOT';
    }
  }
  if (/autoreply/i.test(String(mergedBrand.siteTitle || ''))) {
    mergedBrand.siteTitle = String(mergedBrand.siteTitle).replace(/AutoReply\s*AI/gi, 'SKzBOT').replace(/AutoReply/gi, 'SKzBOT');
  }
  const mergedFooter = { ...DEFAULT_CMS_CONFIG.footer, ...(parsed.footer || {}) };
  if (String(mergedFooter.brandFirstWord || '').trim() === 'AutoReply') {
    mergedFooter.brandFirstWord = 'SKz';
    if (String(mergedFooter.brandAccentWord || '').trim() === 'AI') {
      mergedFooter.brandAccentWord = 'BOT';
    }
  }
  if (/autoreply/i.test(String(mergedFooter.copyrightText || ''))) {
    mergedFooter.copyrightText = String(mergedFooter.copyrightText).replace(/AutoReply\s*AI/gi, 'SKzBOT').replace(/AutoReply/gi, 'SKzBOT');
  }

  const rawHero = { ...DEFAULT_CMS_CONFIG.hero, ...(parsed.hero || {}) };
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
      : DEFAULT_CMS_CONFIG.hero.trustBadges
  };

  const hasLegacyFeatures = Array.isArray(parsed.features?.items) &&
    parsed.features.items.some((item) => /Messenger Unicode Bold/i.test(String(item?.title || '')));
  const mergedFeatures = hasLegacyFeatures
    ? DEFAULT_CMS_CONFIG.features
    : {
        ...DEFAULT_CMS_CONFIG.features,
        ...(parsed.features || {}),
        subtitle: normalizeGeminiBrand(parsed.features?.subtitle || DEFAULT_CMS_CONFIG.features.subtitle),
        items: Array.isArray(parsed.features?.items) && parsed.features.items.length > 0
          ? parsed.features.items.map((item) => ({
              ...item,
              title: normalizeGeminiBrand(item.title),
              description: normalizeGeminiBrand(item.description)
            }))
          : DEFAULT_CMS_CONFIG.features.items
      };

  const hasLegacyHowItWorks = Array.isArray(parsed.howItWorks?.steps) &&
    parsed.howItWorks.steps.some((st) => /Connect Your Facebook Page/i.test(String(st?.title || '')) && /Long-Lived Page Access Token/i.test(String(st?.description || '')));
  const mergedHowItWorks = hasLegacyHowItWorks
    ? {
        ...DEFAULT_CMS_CONFIG.howItWorks,
        liveSetupLabel: parsed.howItWorks?.liveSetupLabel || DEFAULT_CMS_CONFIG.howItWorks.liveSetupLabel,
        liveSetupVideoUrl: parsed.howItWorks?.liveSetupVideoUrl ?? DEFAULT_CMS_CONFIG.howItWorks.liveSetupVideoUrl
      }
    : {
        ...DEFAULT_CMS_CONFIG.howItWorks,
        ...(parsed.howItWorks || {}),
        subtitle: normalizeGeminiBrand(parsed.howItWorks?.subtitle || DEFAULT_CMS_CONFIG.howItWorks.subtitle),
        steps: Array.isArray(parsed.howItWorks?.steps) && parsed.howItWorks.steps.length > 0
          ? parsed.howItWorks.steps.map((st) => ({
              ...st,
              title: normalizeGeminiBrand(st.title),
              description: normalizeGeminiBrand(st.description)
            }))
          : DEFAULT_CMS_CONFIG.howItWorks.steps
      };

  return {
    brand: mergedBrand,
    hero: mergedHero,
    features: mergedFeatures,
    howItWorks: mergedHowItWorks,
    pricing: { ...DEFAULT_CMS_CONFIG.pricing, ...(parsed.pricing || {}) },
    paymentSection: { ...DEFAULT_CMS_CONFIG.paymentSection, ...(parsed.paymentSection || {}) },
    faq: {
      ...DEFAULT_CMS_CONFIG.faq,
      ...(parsed.faq || {}),
      items: Array.isArray(parsed.faq?.items)
        ? parsed.faq.items.map((it) => ({
            ...it,
            question: normalizeGeminiBrand(it.question),
            answer: normalizeGeminiBrand(it.answer)
          }))
        : DEFAULT_CMS_CONFIG.faq.items
    },
    contactCta: {
      ...DEFAULT_CMS_CONFIG.contactCta,
      ...(parsed.contactCta || {}),
      highlights: Array.isArray(parsed.contactCta?.highlights)
        ? parsed.contactCta.highlights
        : DEFAULT_CMS_CONFIG.contactCta.highlights
    },
    footer: mergedFooter
  };
}

export default function LandingCMSManager({ settings = {}, onSaveSettings }) {
  const [cms, setCms] = useState(() => mergeCmsConfig(settings?.landing_page_config));
  const [activeSection, setActiveSection] = useState('brand');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (settings?.landing_page_config) {
      setCms(mergeCmsConfig(settings.landing_page_config));
    }
  }, [settings?.landing_page_config]);

  const liveClientUrl =
    (settings?.live_client_host_url && settings.live_client_host_url.trim()) ||
    'https://skzbot.vercel.app';

  const handlePublish = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await onSaveSettings({
        landing_page_config: JSON.stringify(cms)
      });
      setSavedMsg('Landing page content published live to Supabase! All visitors and browsers now see your updates immediately.');
      setTimeout(() => setSavedMsg(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setCms(DEFAULT_CMS_CONFIG);
  };

  const tabs = [
    { id: 'brand', label: 'Brand & Navbar', icon: Globe },
    { id: 'hero', label: 'Hero & Simulation', icon: Sparkles },
    { id: 'features', label: 'Features (6 Cards)', icon: Layers },
    { id: 'howItWorks', label: 'How It Works (3 Steps)', icon: ListChecks },
    { id: 'pricingFooter', label: 'Pricing, Payments & Footer', icon: CreditCard },
    { id: 'faq', label: `FAQ (${cms.faq.items.length})`, icon: HelpCircle },
    { id: 'contactCta', label: 'Contact & CTA', icon: MessageSquare }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">Landing Page CMS</h2>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold uppercase tracking-wider">
              Live Realtime Sync
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Edit every text, headline, feature card, step, and footer credit on your public landing page. Changes sync globally across all browsers via Supabase.
          </p>
        </div>

        <a
          href={liveClientUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-indigo-300 border border-slate-800 text-xs font-bold shrink-0 self-start sm:self-auto"
        >
          <span>Open Live Landing Page</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {savedMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Section Navigation Pills */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                active
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handlePublish} className="space-y-6">
        {/* TAB 1: BRAND & NAVBAR */}
        {activeSection === 'brand' && (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Layout className="w-4 h-4 text-purple-400" />
              <span>Navbar Branding &amp; Browser Tab Title</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Brand First Word
                </label>
                <input
                  type="text"
                  value={cms.brand.firstWord}
                  onChange={(e) => setCms(prev => ({ ...prev, brand: { ...prev.brand, firstWord: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Brand Highlight Word
                </label>
                <input
                  type="text"
                  value={cms.brand.accentWord}
                  onChange={(e) => setCms(prev => ({ ...prev, brand: { ...prev.brand, accentWord: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Browser Tab Title
                </label>
                <input
                  type="text"
                  value={cms.brand.siteTitle}
                  onChange={(e) => setCms(prev => ({ ...prev, brand: { ...prev.brand, siteTitle: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2">
              {[
                { key: 'navFeatures', label: 'Nav Link 1' },
                { key: 'navHowItWorks', label: 'Nav Link 2' },
                { key: 'navPricing', label: 'Nav Link 3' },
                { key: 'loginLabel', label: 'Login Button' },
                { key: 'ctaLabel', label: 'Primary CTA' }
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={cms.brand[field.key]}
                    onChange={(e) => setCms(prev => ({ ...prev, brand: { ...prev.brand, [field.key]: e.target.value } }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: HERO SECTION */}
        {activeSection === 'hero' && (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Type className="w-4 h-4 text-purple-400" />
              <span>Hero Headline, Subtext &amp; Chat Simulation</span>
            </h3>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Top Eyebrow Tag
              </label>
              <input
                type="text"
                value={cms.hero.eyebrow}
                onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, eyebrow: e.target.value } }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Headline Main Text
                </label>
                <input
                  type="text"
                  value={cms.hero.headlinePrefix}
                  onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, headlinePrefix: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Headline Gradient Highlight Text
                </label>
                <input
                  type="text"
                  value={cms.hero.headlineHighlight}
                  onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, headlineHighlight: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Hero Subtitle
              </label>
              <textarea
                rows={3}
                value={cms.hero.subtitle}
                onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, subtitle: e.target.value } }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Primary Button Text
                </label>
                <input
                  type="text"
                  value={cms.hero.primaryCta}
                  onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, primaryCta: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Secondary Button Text
                </label>
                <input
                  type="text"
                  value={cms.hero.secondaryCta}
                  onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, secondaryCta: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
              {cms.hero.trustBadges.map((badge, idx) => (
                <div key={idx}>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Trust Point {idx + 1}
                  </label>
                  <input
                    type="text"
                    value={badge}
                    onChange={(e) => {
                      const next = [...cms.hero.trustBadges];
                      next[idx] = e.target.value;
                      setCms(prev => ({ ...prev, hero: { ...prev.hero, trustBadges: next } }));
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Demo Chat Brand Name
                </label>
                <input
                  type="text"
                  value={cms.hero.simPageName}
                  onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, simPageName: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Demo Chat Status Subtitle
                </label>
                <input
                  type="text"
                  value={cms.hero.simStatusText}
                  onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, simStatusText: e.target.value } }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <label className="inline-flex items-center space-x-2 text-xs text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={cms.hero.simShowSimulation !== false}
                onChange={(e) => setCms(prev => ({ ...prev, hero: { ...prev.hero, simShowSimulation: e.target.checked } }))}
                className="rounded border-slate-700 bg-slate-950 text-purple-600"
              />
              <span>Show Animated Messenger Simulation on Landing Hero</span>
            </label>
          </div>
        )}

        {/* TAB 3: FEATURES */}
        {activeSection === 'features' && (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white">Features Section Content</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Section Eyebrow
                </label>
                <input
                  type="text"
                  value={cms.features.eyebrow}
                  onChange={(e) => setCms(prev => ({ ...prev, features: { ...prev.features, eyebrow: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Section Heading
                </label>
                <input
                  type="text"
                  value={cms.features.title}
                  onChange={(e) => setCms(prev => ({ ...prev, features: { ...prev.features, title: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Section Subtitle
              </label>
              <input
                type="text"
                value={cms.features.subtitle}
                onChange={(e) => setCms(prev => ({ ...prev, features: { ...prev.features, subtitle: e.target.value } }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {cms.features.items.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                    Feature Card #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...cms.features.items];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setCms(prev => ({ ...prev, features: { ...prev.features, items: next } }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-bold"
                  />
                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) => {
                      const next = [...cms.features.items];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setCms(prev => ({ ...prev, features: { ...prev.features, items: next } }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: HOW IT WORKS */}
        {activeSection === 'howItWorks' && (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white">How It Works Section</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Section Eyebrow
                </label>
                <input
                  type="text"
                  value={cms.howItWorks.eyebrow}
                  onChange={(e) => setCms(prev => ({ ...prev, howItWorks: { ...prev.howItWorks, eyebrow: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Section Heading
                </label>
                <input
                  type="text"
                  value={cms.howItWorks.title}
                  onChange={(e) => setCms(prev => ({ ...prev, howItWorks: { ...prev.howItWorks, title: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Section Subtitle
              </label>
              <input
                type="text"
                value={cms.howItWorks.subtitle}
                onChange={(e) => setCms(prev => ({ ...prev, howItWorks: { ...prev.howItWorks, subtitle: e.target.value } }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {cms.howItWorks.steps.map((st, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                    Step {st.step || `0${idx + 1}`}
                  </span>
                  <input
                    type="text"
                    value={st.title}
                    onChange={(e) => {
                      const next = [...cms.howItWorks.steps];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setCms(prev => ({ ...prev, howItWorks: { ...prev.howItWorks, steps: next } }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-bold"
                  />
                  <textarea
                    rows={3}
                    value={st.description}
                    onChange={(e) => {
                      const next = [...cms.howItWorks.steps];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setCms(prev => ({ ...prev, howItWorks: { ...prev.howItWorks, steps: next } }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs"
                  />
                </div>
              ))}
            </div>

            {/* Live Setup Video Popup Configuration (#live) */}
            <div className="pt-4 mt-2 border-t border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Live Setup Fullscreen Video Popup (#live)
                </h4>
                <span className="text-[10px] font-mono text-slate-400">
                  Shareable URL: {liveClientUrl.replace(/\/+$/, '')}/#live
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Button Label
                  </label>
                  <input
                    type="text"
                    value={cms.howItWorks.liveSetupLabel || 'Live Setup'}
                    onChange={(e) =>
                      setCms(prev => ({
                        ...prev,
                        howItWorks: { ...prev.howItWorks, liveSetupLabel: e.target.value }
                      }))
                    }
                    placeholder="Live Setup"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Video URL (YouTube, Google Drive, Vimeo, or MP4)
                  </label>
                  <input
                    type="url"
                    value={cms.howItWorks.liveSetupVideoUrl || ''}
                    onChange={(e) =>
                      setCms(prev => ({
                        ...prev,
                        howItWorks: { ...prev.howItWorks, liveSetupVideoUrl: e.target.value }
                      }))
                    }
                    placeholder="https://www.youtube.com/watch?v=... or Google Drive / MP4 link"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PRICING HEADERS, PAYMENT STRIP & FOOTER */}
        {activeSection === 'pricingFooter' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white">Pricing Section Headings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Eyebrow"
                  value={cms.pricing.eyebrow}
                  onChange={(e) => setCms(prev => ({ ...prev, pricing: { ...prev.pricing, eyebrow: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
                <input
                  type="text"
                  placeholder="Heading"
                  value={cms.pricing.title}
                  onChange={(e) => setCms(prev => ({ ...prev, pricing: { ...prev.pricing, title: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <input
                type="text"
                placeholder="Subtitle"
                value={cms.pricing.subtitle}
                onChange={(e) => setCms(prev => ({ ...prev, pricing: { ...prev.pricing, subtitle: e.target.value } }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Payment Methods Strip (Syncs Active Methods from Payment Gateway)</h3>
                <label className="inline-flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cms.paymentSection.visible !== false}
                    onChange={(e) => setCms(prev => ({ ...prev, paymentSection: { ...prev.paymentSection, visible: e.target.checked } }))}
                    className="rounded border-slate-700 bg-slate-950 text-purple-600"
                  />
                  <span>Visible on Landing Page</span>
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={cms.paymentSection.eyebrow}
                  onChange={(e) => setCms(prev => ({ ...prev, paymentSection: { ...prev.paymentSection, eyebrow: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
                <input
                  type="text"
                  value={cms.paymentSection.title}
                  onChange={(e) => setCms(prev => ({ ...prev, paymentSection: { ...prev.paymentSection, title: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <input
                type="text"
                value={cms.paymentSection.subtitle}
                onChange={(e) => setCms(prev => ({ ...prev, paymentSection: { ...prev.paymentSection, subtitle: e.target.value } }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white">Footer Brand &amp; Copyright</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Footer Brand First Word
                  </label>
                  <input
                    type="text"
                    value={cms.footer.brandFirstWord}
                    onChange={(e) => setCms(prev => ({ ...prev, footer: { ...prev.footer, brandFirstWord: e.target.value } }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Footer Brand Highlight Word
                  </label>
                  <input
                    type="text"
                    value={cms.footer.brandAccentWord}
                    onChange={(e) => setCms(prev => ({ ...prev, footer: { ...prev.footer, brandAccentWord: e.target.value } }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Copyright Text Prefix
                  </label>
                  <input
                    type="text"
                    value={cms.footer.copyrightText}
                    onChange={(e) => setCms(prev => ({ ...prev, footer: { ...prev.footer, copyrightText: e.target.value } }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Developer / Agency Name
                  </label>
                  <input
                    type="text"
                    value={cms.footer.developerName}
                    onChange={(e) => setCms(prev => ({ ...prev, footer: { ...prev.footer, developerName: e.target.value } }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Developer Link URL
                  </label>
                  <input
                    type="url"
                    value={cms.footer.developerUrl}
                    onChange={(e) => setCms(prev => ({ ...prev, footer: { ...prev.footer, developerUrl: e.target.value } }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: FAQ SECTION (ADD / EDIT / REMOVE QUESTIONS & VISIBILITY) */}
        {activeSection === 'faq' && (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">Frequently Asked Questions (FAQ)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Add, edit, or remove FAQ accordion items. Also appears at the end of the Navbar when visible.
                </p>
              </div>
              <label className="inline-flex items-center space-x-2 text-xs text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={cms.faq.visible !== false}
                  onChange={(e) => setCms(prev => ({ ...prev, faq: { ...prev.faq, visible: e.target.checked } }))}
                  className="rounded border-slate-700 bg-slate-950 text-purple-600"
                />
                <span>Visible on Landing Page &amp; Navbar</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Navbar Link Label
                </label>
                <input
                  type="text"
                  value={cms.faq.navLabel || 'FAQ'}
                  onChange={(e) => setCms(prev => ({ ...prev, faq: { ...prev.faq, navLabel: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Section Heading
                </label>
                <input
                  type="text"
                  value={cms.faq.title}
                  onChange={(e) => setCms(prev => ({ ...prev, faq: { ...prev.faq, title: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Section Subtitle
              </label>
              <input
                type="text"
                value={cms.faq.subtitle}
                onChange={(e) => setCms(prev => ({ ...prev, faq: { ...prev.faq, subtitle: e.target.value } }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  FAQ Items ({cms.faq.items.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCms((prev) => ({
                      ...prev,
                      faq: {
                        ...prev.faq,
                        items: [
                          ...prev.faq.items,
                          { question: 'New Question?', answer: 'Write a clear answer for your customers.' }
                        ]
                      }
                    }))
                  }
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add FAQ Item</span>
                </button>
              </div>

              {cms.faq.items.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-dashed border-slate-800 text-center text-xs text-slate-500">
                  No FAQ items configured. Click &ldquo;Add FAQ Item&rdquo; above to add questions, or keep empty to hide the section.
                </div>
              ) : (
                <div className="space-y-3">
                  {cms.faq.items.map((item, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">
                          Question #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = cms.faq.items.filter((_, i) => i !== idx);
                            setCms((prev) => ({ ...prev, faq: { ...prev.faq, items: next } }));
                          }}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[11px] font-semibold transition"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Question"
                        value={item.question}
                        onChange={(e) => {
                          const next = [...cms.faq.items];
                          next[idx] = { ...next[idx], question: e.target.value };
                          setCms((prev) => ({ ...prev, faq: { ...prev.faq, items: next } }));
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-bold"
                      />
                      <textarea
                        rows={2}
                        placeholder="Answer"
                        value={item.answer}
                        onChange={(e) => {
                          const next = [...cms.faq.items];
                          next[idx] = { ...next[idx], answer: e.target.value };
                          setCms((prev) => ({ ...prev, faq: { ...prev.faq, items: next } }));
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: CONTACT & FINAL CTA CARD */}
        {activeSection === 'contactCta' && (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">Contact &amp; Conversion CTA Section</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Customize headlines, demo booking link, and bottom trust highlights, or toggle visibility.
                </p>
              </div>
              <label className="inline-flex items-center space-x-2 text-xs text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={cms.contactCta.visible !== false}
                  onChange={(e) => setCms(prev => ({ ...prev, contactCta: { ...prev.contactCta, visible: e.target.checked } }))}
                  className="rounded border-slate-700 bg-slate-950 text-purple-600"
                />
                <span>Visible on Landing Page</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Headline Prefix
                </label>
                <input
                  type="text"
                  value={cms.contactCta.headlinePrefix}
                  onChange={(e) => setCms(prev => ({ ...prev, contactCta: { ...prev.contactCta, headlinePrefix: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Italic Highlight Phrase
                </label>
                <input
                  type="text"
                  value={cms.contactCta.headlineHighlight}
                  onChange={(e) => setCms(prev => ({ ...prev, contactCta: { ...prev.contactCta, headlineHighlight: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-indigo-300 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Subtitle
              </label>
              <input
                type="text"
                value={cms.contactCta.subtitle}
                onChange={(e) => setCms(prev => ({ ...prev, contactCta: { ...prev.contactCta, subtitle: e.target.value } }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Primary Button Label
                </label>
                <input
                  type="text"
                  value={cms.contactCta.primaryCtaLabel}
                  onChange={(e) => setCms(prev => ({ ...prev, contactCta: { ...prev.contactCta, primaryCtaLabel: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Secondary Demo Button Label
                </label>
                <input
                  type="text"
                  value={cms.contactCta.secondaryCtaLabel}
                  onChange={(e) => setCms(prev => ({ ...prev, contactCta: { ...prev.contactCta, secondaryCtaLabel: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Demo / Contact Link URL (Optional)
                </label>
                <input
                  type="text"
                  placeholder="https://wa.me/880... or mailto:..."
                  value={cms.contactCta.secondaryCtaUrl || ''}
                  onChange={(e) => setCms(prev => ({ ...prev, contactCta: { ...prev.contactCta, secondaryCtaUrl: e.target.value } }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Bottom Trust Highlights ({cms.contactCta.highlights.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCms((prev) => ({
                      ...prev,
                      contactCta: {
                        ...prev.contactCta,
                        highlights: [...prev.contactCta.highlights, '24/7 Priority Support']
                      }
                    }))
                  }
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Highlight</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {cms.contactCta.highlights.map((hl, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={hl}
                      onChange={(e) => {
                        const next = [...cms.contactCta.highlights];
                        next[idx] = e.target.value;
                        setCms((prev) => ({
                          ...prev,
                          contactCta: { ...prev.contactCta, highlights: next }
                        }));
                      }}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = cms.contactCta.highlights.filter((_, i) => i !== idx);
                        setCms((prev) => ({
                          ...prev,
                          contactCta: { ...prev.contactCta, highlights: next }
                        }));
                      }}
                      className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition"
                      title="Remove highlight"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition border border-slate-700 w-full sm:w-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Form to Defaults</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-lg shadow-purple-600/30 disabled:opacity-50 w-full sm:w-auto"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Publishing to Live Site...' : 'Publish Changes to Landing Page'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

