import React, { useState, useEffect } from 'react';
import {
  Package,
  Check,
  Users,
  Sparkles,
  Crown,
  Layers,
  Flame,
  Bot,
  Zap,
  Edit3,
  X,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Info,
  Globe,
  Percent
} from 'lucide-react';

const DEFAULT_CONTACT_LIMITS = {
  free: 10,
  starter: 2500,
  business: 15000,
  agency: 50000
};

const DEFAULT_PAGES_LIMITS = {
  free: 1,
  starter: 3,
  business: 10,
  agency: 25
};

const DEFAULT_MESSAGE_LIMITS = {
  free: 5000,
  starter: 50000,
  business: 250000,
  agency: 10000000
};

const DEFAULT_TOKEN_LIMITS = {
  free: 50000,
  starter: 500000,
  business: 2500000,
  agency: 10000000
};

const DEFAULT_POST_LIMITS = {
  free: 5,
  starter: 20,
  business: 60,
  agency: 99999
};

const BILLING_PERIOD_OPTIONS = [
  { value: '/ mo', label: 'Per Month (/ mo)' },
  { value: '1 Month', label: '1 Month (Trial / Fixed)' },
  { value: '3 Months', label: '3 Months' },
  { value: '6 Months', label: '6 Months' },
  { value: '/ yr', label: 'Per Year (/ yr)' }
];

const pickFiniteNum = (val, fallback) => {
  if (val === '' || val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const isExcludedFeatureLine = (txt = '') => /^\[x\]|^✕|^✗|\bBYOK Required\b|\(No\)|Not Included/i.test(String(txt || '').trim());
const cleanFeatureLabel = (txt = '') => String(txt || '').trim().replace(/^\[x\]\s*/i, '').replace(/^[✕✗]\s*/, '');

const parseFeatureNum = (features = [], lineRegex, fallback = 0) => {
  if (!Array.isArray(features)) return fallback;
  const line = features.find((f) => lineRegex.test(String(f || '')) && (/[0-9]/.test(String(f || '')) || /unlimited/i.test(String(f || ''))))
    || features.find((f) => lineRegex.test(String(f || '')));
  if (!line) return fallback;
  if (/unlimited/i.test(line)) return 99999;
  const m = String(line).match(/([0-9][0-9.,]*)\s*([kmb])?/i);
  if (!m) return fallback;
  const n = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(n) || n < 0) return fallback;
  const suf = (m[2] || '').toUpperCase();
  if (suf === 'K') return Math.round(n * 1000);
  if (suf === 'M') return Math.round(n * 1000000);
  if (suf === 'B') return Math.round(n * 1000000000);
  return Math.round(n);
};

const formatCompactQuota = (n) => {
  const num = Number(n) || 0;
  if (num >= 99999) return 'Unlimited';
  if (num >= 1000000 && num % 100000 === 0) return `${Number((num / 1000000).toFixed(1))}M`;
  if (num >= 10000 && num % 1000 === 0) return `${Math.round(num / 1000)}K`;
  return num.toLocaleString('en-US');
};

const DEFAULT_CUSTOM_PLAN_RATES = {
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

const DEFAULT_CUSTOM_PLAN_CONFIG = {
  enabled: true,
  badge: 'Custom Enterprise',
  title: 'Need a Custom High-Volume Plan?',
  description: 'Need 25+ connected pages, 100K+ unique contacts, dedicated n8n infrastructure, or custom enterprise SLA? Build and customize your own package below.',
  priceLabel: 'Build Your Price',
  ctaLabel: 'Customize & Order Plan',
  rates: DEFAULT_CUSTOM_PLAN_RATES
};

const DEFAULT_PRICING_DISPLAY_CONFIG = {
  defaultBilling: 'monthly',
  yearlyDiscountPercent: 19,
  yearlyFreeMonths: 2,
  defaultCurrency: 'BDT',
  currencies: [
    { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', bdtRate: 1, decimals: 0 },
    { code: 'USD', symbol: '$', name: 'US Dollar', bdtRate: 120, decimals: 2 }
  ],
  customPlan: DEFAULT_CUSTOM_PLAN_CONFIG
};

const parsePricingDisplayConfig = (raw) => {
  if (!raw) return DEFAULT_PRICING_DISPLAY_CONFIG;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const currencies = Array.isArray(parsed?.currencies) && parsed.currencies.length > 0
      ? parsed.currencies
      : DEFAULT_PRICING_DISPLAY_CONFIG.currencies;
    return {
      defaultBilling: parsed?.defaultBilling === 'yearly' ? 'yearly' : 'monthly',
      yearlyDiscountPercent: Number.isFinite(Number(parsed?.yearlyDiscountPercent)) ? Number(parsed.yearlyDiscountPercent) : 19,
      yearlyFreeMonths: Number.isFinite(Number(parsed?.yearlyFreeMonths)) ? Number(parsed.yearlyFreeMonths) : 2,
      defaultCurrency: String(parsed?.defaultCurrency || 'BDT').toUpperCase(),
      currencies,
      customPlan: {
        ...DEFAULT_CUSTOM_PLAN_CONFIG,
        ...(parsed?.customPlan && typeof parsed.customPlan === 'object' ? parsed.customPlan : {}),
        rates: {
          ...DEFAULT_CUSTOM_PLAN_RATES,
          ...(parsed?.customPlan?.rates && typeof parsed.customPlan.rates === 'object' ? parsed.customPlan.rates : {})
        }
      }
    };
  } catch {
    return DEFAULT_PRICING_DISPLAY_CONFIG;
  }
};

export default function PackagesManager({
  packages = [],
  isLoading = false,
  users = [],
  settings = {},
  onUpdatePackage,
  onSaveSettings
}) {
  const [editingTier, setEditingTier] = useState(null);
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    badge: '',
    price_bdt: '',
    price_usd: '',
    period: '/ mo',
    pages_allowed: 1,
    contact_limit: 10,
    message_limit: 5000,
    token_limit: 50000,
    post_limit: 5,
    description: '',
    features: [],
    is_popular: false
  });
  const [newFeatureText, setNewFeatureText] = useState('');
  const [periodDropdownOpen, setPeriodDropdownOpen] = useState(false);

  const [pricingCfg, setPricingCfg] = useState(() => parsePricingDisplayConfig(settings?.pricing_display_config));
  const [savingPricingCfg, setSavingPricingCfg] = useState(false);
  const [pricingSavedMsg, setPricingSavedMsg] = useState('');
  const [newCurCode, setNewCurCode] = useState('');
  const [newCurSymbol, setNewCurSymbol] = useState('');
  const [newCurName, setNewCurName] = useState('');
  const [newCurRate, setNewCurRate] = useState('');
  const [newCurDecimals, setNewCurDecimals] = useState(2);
  const [newCurError, setNewCurError] = useState('');

  useEffect(() => {
    setPricingCfg(parsePricingDisplayConfig(settings?.pricing_display_config));
  }, [settings?.pricing_display_config]);

  const handleCurrencyFieldChange = (idx, field, val) => {
    setPricingCfg((prev) => {
      const updated = prev.currencies.map((c, i) => {
        if (i !== idx) return c;
        if (field === 'bdtRate' || field === 'decimals') {
          return { ...c, [field]: Number(val) || 0 };
        }
        return { ...c, [field]: field === 'code' ? String(val).toUpperCase() : val };
      });
      return { ...prev, currencies: updated };
    });
  };

  const handleAddCurrency = async (preset = null) => {
    setNewCurError('');
    const code = String(preset?.code ?? newCurCode).trim().toUpperCase();
    const symbol = String(preset?.symbol ?? (newCurSymbol.trim() || code)).trim();
    const bdtRate = Number(preset?.bdtRate ?? newCurRate);
    const name = String(preset?.name ?? (newCurName.trim() || code)).trim();
    const decimals = Number(preset?.decimals ?? newCurDecimals);

    if (!code || code.length < 2) {
      setNewCurError('Please enter a valid 3-letter Currency Code (e.g. EUR, GBP, SAR).');
      return;
    }
    if (!bdtRate || bdtRate <= 0) {
      setNewCurError('Please enter a valid positive BDT exchange rate (e.g. 130 for 1 EUR = 130 BDT).');
      return;
    }

    const nextCfg = {
      ...pricingCfg,
      currencies: [
        ...pricingCfg.currencies.filter((c) => c.code !== code),
        {
          code,
          symbol,
          name,
          bdtRate,
          decimals: Number.isFinite(decimals) && decimals >= 0 ? decimals : 2
        }
      ]
    };
    setPricingCfg(nextCfg);
    if (!preset) {
      setNewCurCode('');
      setNewCurSymbol('');
      setNewCurName('');
      setNewCurRate('');
      setNewCurDecimals(2);
    }

    if (onSaveSettings) {
      setSavingPricingCfg(true);
      try {
        await onSaveSettings({ pricing_display_config: JSON.stringify(nextCfg) });
        setPricingSavedMsg(`Currency ${code} (${symbol}) added and synced live!`);
        setTimeout(() => setPricingSavedMsg(''), 3500);
      } catch (err) {
        setNewCurError(err.message || 'Failed to save new currency.');
      } finally {
        setSavingPricingCfg(false);
      }
    }
  };

  const handleRemoveCurrency = async (code) => {
    if (code === 'BDT') return;
    const filtered = pricingCfg.currencies.filter((c) => c.code !== code);
    const nextCfg = {
      ...pricingCfg,
      defaultCurrency: pricingCfg.defaultCurrency === code ? 'BDT' : pricingCfg.defaultCurrency,
      currencies: filtered.length > 0 ? filtered : DEFAULT_PRICING_DISPLAY_CONFIG.currencies
    };
    setPricingCfg(nextCfg);
    if (onSaveSettings) {
      setSavingPricingCfg(true);
      try {
        await onSaveSettings({ pricing_display_config: JSON.stringify(nextCfg) });
        setPricingSavedMsg(`Currency ${code} removed and synced!`);
        setTimeout(() => setPricingSavedMsg(''), 3000);
      } finally {
        setSavingPricingCfg(false);
      }
    }
  };

  const handleSavePricingDisplayConfig = async () => {
    if (!onSaveSettings) return;
    setSavingPricingCfg(true);
    try {
      await onSaveSettings({
        pricing_display_config: JSON.stringify(pricingCfg)
      });
      setPricingSavedMsg('Billing, Discount & Currency settings synced live!');
      setTimeout(() => setPricingSavedMsg(''), 3500);
    } catch (err) {
      alert('Failed to save pricing settings: ' + (err.message || 'Unknown error'));
    } finally {
      setSavingPricingCfg(false);
    }
  };

  const handleOpenEdit = (tier) => {
    const feats = Array.isArray(tier.features) ? [...tier.features] : [];
    const tId = String(tier.id || 'free').toLowerCase();
    setEditingTier(tier.id);
    setPeriodDropdownOpen(false);
    setFormData({
      id: tier.id,
      name: tier.name,
      badge: tier.badge || 'Standard',
      price_bdt: tier.price_bdt,
      price_usd: tier.price_usd || '',
      period: tier.period || '/ mo',
      pages_allowed: pickFiniteNum(tier.pages_allowed, parseFeatureNum(feats, /social account|account|page/i, DEFAULT_PAGES_LIMITS[tId] || 1)),
      contact_limit: pickFiniteNum(tier.contact_limit, parseFeatureNum(feats, /contact/i, DEFAULT_CONTACT_LIMITS[tId] || 10)),
      message_limit: pickFiniteNum(tier.message_limit, parseFeatureNum(feats, /message credit|messages/i, DEFAULT_MESSAGE_LIMITS[tId] || 5000)),
      token_limit: pickFiniteNum(tier.token_limit, parseFeatureNum(feats, /ai token|bot ai/i, DEFAULT_TOKEN_LIMITS[tId] || 50000)),
      post_limit: pickFiniteNum(tier.post_limit, parseFeatureNum(feats, /auto-post|social auto/i, DEFAULT_POST_LIMITS[tId] || 5)),
      description: tier.description || '',
      features: feats,
      is_popular: Boolean(tier.is_popular)
    });
    setNewFeatureText('');
  };

  const handleAddFeature = () => {
    if (!newFeatureText.trim()) return;
    setFormData(prev => ({
      ...prev,
      features: [...prev.features, newFeatureText.trim()]
    }));
    setNewFeatureText('');
  };

  const handleRemoveFeature = (index) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, idx) => idx !== index)
    }));
  };

  const handleFeatureChange = (index, value) => {
    setFormData(prev => {
      const updated = [...prev.features];
      updated[index] = value;
      const patch = { ...prev, features: updated };
      if (/message credit|messages/i.test(value)) {
        const n = parseFeatureNum([value], /message credit|messages/i, -1);
        if (n >= 0) patch.message_limit = n;
      } else if (/ai token|bot ai/i.test(value)) {
        const n = parseFeatureNum([value], /ai token|bot ai/i, -1);
        if (n >= 0) patch.token_limit = n;
      } else if (/auto-post|social auto/i.test(value)) {
        const n = parseFeatureNum([value], /auto-post|social auto/i, -1);
        if (n >= 0) patch.post_limit = n;
      } else if (/contact/i.test(value)) {
        const n = parseFeatureNum([value], /contact/i, -1);
        if (n >= 0) patch.contact_limit = n;
      } else if (/social account|account|page/i.test(value)) {
        const n = parseFeatureNum([value], /social account|account|page/i, -1);
        if (n >= 0) patch.pages_allowed = n;
      }
      return patch;
    });
  };

  const updateNumericQuotaField = (field, rawVal, lineRegex, formatLine) => {
    setFormData((prev) => {
      if (rawVal === '') return { ...prev, [field]: '' };
      const num = Math.max(0, Number(rawVal) || 0);
      const nextFeatures = [...prev.features];
      const idx = nextFeatures.findIndex((f) => lineRegex.test(String(f || '')));
      const formatted = formatLine(num);
      if (idx >= 0) {
        const hadExcluded = isExcludedFeatureLine(nextFeatures[idx]);
        nextFeatures[idx] = hadExcluded ? `[x] ${cleanFeatureLabel(formatted)}` : formatted;
      }
      return { ...prev, [field]: num, features: nextFeatures };
    });
  };

  const handleToggleFeatureExcluded = (index) => {
    setFormData(prev => {
      const updated = [...prev.features];
      const cur = String(updated[index] || '');
      if (isExcludedFeatureLine(cur)) {
        updated[index] = cleanFeatureLabel(cur);
      } else {
        updated[index] = `[x] ${cleanFeatureLabel(cur)}`;
      }
      return { ...prev, features: updated };
    });
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    const tId = String(formData.id || 'free').toLowerCase();
    const resolvedPages = pickFiniteNum(formData.pages_allowed, DEFAULT_PAGES_LIMITS[tId] || 1);
    const resolvedContacts = pickFiniteNum(formData.contact_limit, DEFAULT_CONTACT_LIMITS[tId] || 10);
    const resolvedMessages = pickFiniteNum(formData.message_limit, DEFAULT_MESSAGE_LIMITS[tId] || 5000);
    const resolvedTokens = pickFiniteNum(formData.token_limit, DEFAULT_TOKEN_LIMITS[tId] || 50000);
    const resolvedPosts = pickFiniteNum(formData.post_limit, DEFAULT_POST_LIMITS[tId] || 5);

    if (onUpdatePackage) {
      onUpdatePackage({
        ...formData,
        pages_allowed: resolvedPages,
        contact_limit: resolvedContacts,
        message_limit: resolvedMessages,
        token_limit: resolvedTokens,
        post_limit: resolvedPosts,
        features: [...formData.features]
      });
    }
    setEditingTier(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-black text-white tracking-tight">Subscription Packages &amp; Tier Rules</h2>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold uppercase tracking-wider">
              Single Source of Truth
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure multi-tenant tier limits, connected page quotas, and pricing structures. Changes synchronize live to the Public Landing Page.
          </p>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      {isLoading && packages.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-[420px] rounded-2xl bg-slate-900/70 border border-slate-800 animate-pulse p-5" />
          ))}
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {packages.map((tier) => {
          const userCount = users.filter((u) => u.plan_tier === tier.id).length;
          const isUnlimited = Number(tier.pages_allowed) >= 999;
          const displayPages = isUnlimited ? 'Unlimited' : tier.pages_allowed;

          let badgeStyling = 'bg-slate-800 text-slate-300';
          if (tier.id === 'starter') badgeStyling = 'bg-blue-500/20 text-blue-300 border border-blue-500/30';
          if (tier.id === 'business') badgeStyling = 'bg-purple-500/20 text-purple-300 border border-purple-500/30';
          if (tier.id === 'agency') badgeStyling = 'bg-amber-500/20 text-amber-300 border border-amber-500/30';

          return (
            <div
              key={tier.id}
              className={`p-5 rounded-2xl bg-slate-900 border flex flex-col justify-between space-y-4 hover:border-purple-500/40 transition shadow-lg shadow-black/20 relative group ${tier.is_popular ? 'border-purple-500/60 ring-1 ring-purple-500/30' : 'border-slate-800'
                }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${badgeStyling}`}>
                    {tier.badge || 'Standard'}
                  </span>
                  <div className="flex items-center space-x-1 text-[11px] text-slate-400">
                    <Users className="w-3.5 h-3.5 text-purple-400" />
                    <span>{userCount} Subscribers</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white flex items-center justify-between">
                    <span>{tier.name}</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed line-clamp-2">
                    {tier.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="flex items-baseline space-x-1.5">
                    <span className="text-xl font-black text-white">{tier.price_bdt}</span>
                    <span className="text-xs text-slate-400 font-medium">{tier.period}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/25 font-bold">
                      {displayPages} Pages
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-bold">
                      {pickFiniteNum(tier.contact_limit, DEFAULT_CONTACT_LIMITS[tier.id] || 10).toLocaleString('en-US')} Contacts
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    Included Features
                  </p>
                  <ul className="space-y-1.5">
                    {Array.isArray(tier.features) && tier.features.map((f, idx) => {
                      const excluded = isExcludedFeatureLine(f);
                      return (
                        <li key={idx} className={`flex items-start space-x-2 text-[11px] ${excluded ? 'text-rose-300/80' : 'text-slate-300'}`}>
                          {excluded ? (
                            <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          ) : (
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          )}
                          <span className="leading-snug">{cleanFeatureLabel(f)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80">
                <button
                  onClick={() => handleOpenEdit(tier)}
                  className="w-full flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/30 text-xs font-semibold transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Package &amp; Features</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Billing Cycle, Yearly Offer & Multi-Currency Conversion Settings */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Billing Cycle, Yearly Discount &amp; Currency Switcher Settings
              </h3>
              <p className="text-[11px] text-slate-400">
                Control Monthly/Yearly offers, discount percentage, free months, and live currency conversion rates across Landing Page, Dashboard &amp; Checkout.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={savingPricingCfg}
            onClick={handleSavePricingDisplayConfig}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-lg shadow-purple-600/30 flex items-center space-x-1.5 shrink-0 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingPricingCfg ? 'Saving...' : 'Save Billing & Currencies'}</span>
          </button>
        </div>

        {pricingSavedMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{pricingSavedMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Default Billing Toggle
            </label>
            <select
              value={pricingCfg.defaultBilling}
              onChange={(e) => setPricingCfg((prev) => ({ ...prev, defaultBilling: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
            >
              <option value="monthly">Monthly (Default)</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Yearly Discount (%)
            </label>
            <input
              type="number"
              min="0"
              max="90"
              value={pricingCfg.yearlyDiscountPercent}
              onChange={(e) => setPricingCfg((prev) => ({ ...prev, yearlyDiscountPercent: Number(e.target.value) || 0 }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Yearly Free Months Badge
            </label>
            <input
              type="number"
              min="0"
              max="11"
              value={pricingCfg.yearlyFreeMonths}
              onChange={(e) => setPricingCfg((prev) => ({ ...prev, yearlyFreeMonths: Number(e.target.value) || 0 }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500 font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Default Currency
            </label>
            <select
              value={pricingCfg.defaultCurrency}
              onChange={(e) => setPricingCfg((prev) => ({ ...prev, defaultCurrency: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
            >
              {pricingCfg.currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Currency Rates List */}
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Configured Currencies &amp; BDT Exchange Rates
            </span>
            <span className="text-[10px] text-slate-500">
              Rate = How many BDT equals 1 unit of currency (e.g. 1 USD = 120 BDT)
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pricingCfg.currencies.map((cur, idx) => (
              <div
                key={cur.code}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={cur.code}
                  disabled={cur.code === 'BDT'}
                  onChange={(e) => handleCurrencyFieldChange(idx, 'code', e.target.value)}
                  className="w-16 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-bold uppercase disabled:opacity-60"
                  title="Currency Code"
                />
                <input
                  type="text"
                  value={cur.symbol}
                  onChange={(e) => handleCurrencyFieldChange(idx, 'symbol', e.target.value)}
                  className="w-12 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-bold text-center"
                  title="Symbol"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  disabled={cur.code === 'BDT'}
                  value={cur.bdtRate}
                  onChange={(e) => handleCurrencyFieldChange(idx, 'bdtRate', e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-300 text-xs font-mono disabled:opacity-60"
                  title="BDT per 1 unit"
                />
                <input
                  type="number"
                  min="0"
                  max="4"
                  value={cur.decimals}
                  onChange={(e) => handleCurrencyFieldChange(idx, 'decimals', e.target.value)}
                  className="w-14 px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-xs font-mono text-center"
                  title="Decimals"
                />
                {cur.code !== 'BDT' && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCurrency(cur.code)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                    title="Remove Currency"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add New Currency */}
          <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                Add New Currency &amp; Auto-Sync
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { code: 'EUR', symbol: '€', name: 'Euro', bdtRate: 130, decimals: 2 },
                  { code: 'GBP', symbol: '£', name: 'British Pound', bdtRate: 152, decimals: 2 },
                  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', bdtRate: 32, decimals: 2 },
                  { code: 'INR', symbol: '₹', name: 'Indian Rupee', bdtRate: 1.45, decimals: 0 }
                ].map((preset) => (
                  <button
                    key={preset.code}
                    type="button"
                    disabled={savingPricingCfg}
                    onClick={() => handleAddCurrency(preset)}
                    className="px-2 py-1 rounded-lg bg-slate-950 hover:bg-purple-600/30 border border-slate-700 hover:border-purple-500/50 text-[10px] font-bold text-slate-300 hover:text-white transition"
                  >
                    + {preset.code} ({preset.symbol})
                  </button>
                ))}
              </div>
            </div>

            {newCurError && (
              <p className="text-[11px] text-rose-400 font-semibold">{newCurError}</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Code</label>
                <input
                  type="text"
                  placeholder="EUR"
                  value={newCurCode}
                  onChange={(e) => setNewCurCode(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs uppercase focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Symbol</label>
                <input
                  type="text"
                  placeholder="€"
                  value={newCurSymbol}
                  onChange={(e) => setNewCurSymbol(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Name</label>
                <input
                  type="text"
                  placeholder="Euro"
                  value={newCurName}
                  onChange={(e) => setNewCurName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">1 Unit = ? BDT</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="130"
                  value={newCurRate}
                  onChange={(e) => setNewCurRate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 text-xs font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400 mb-1">Decimals</label>
                <input
                  type="number"
                  min="0"
                  max="4"
                  value={newCurDecimals}
                  onChange={(e) => setNewCurDecimals(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-purple-500"
                />
              </div>
              <button
                type="button"
                disabled={savingPricingCfg}
                onClick={() => handleAddCurrency()}
                className="w-full px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center justify-center space-x-1 transition shadow-md shadow-purple-600/20 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Currency</span>
              </button>
            </div>
          </div>

          {/* Custom Enterprise Banner Card Controls */}
          <div className="space-y-3 pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Custom Enterprise Plan Card (Shown Below Pricing Tiers)
              </span>
              <label className="inline-flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pricingCfg.customPlan?.enabled !== false}
                  onChange={(e) =>
                    setPricingCfg((prev) => ({
                      ...prev,
                      customPlan: { ...(prev.customPlan || DEFAULT_CUSTOM_PLAN_CONFIG), enabled: e.target.checked }
                    }))
                  }
                  className="w-4 h-4 rounded text-purple-600 border-slate-700 bg-slate-950"
                />
                <span>Show Custom Card</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Badge (Custom Enterprise)"
                value={pricingCfg.customPlan?.badge || ''}
                onChange={(e) =>
                  setPricingCfg((prev) => ({
                    ...prev,
                    customPlan: { ...(prev.customPlan || DEFAULT_CUSTOM_PLAN_CONFIG), badge: e.target.value }
                  }))
                }
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
              <input
                type="text"
                placeholder="Title"
                value={pricingCfg.customPlan?.title || ''}
                onChange={(e) =>
                  setPricingCfg((prev) => ({
                    ...prev,
                    customPlan: { ...(prev.customPlan || DEFAULT_CUSTOM_PLAN_CONFIG), title: e.target.value }
                  }))
                }
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
              <input
                type="text"
                placeholder="Price Label (Custom Quote)"
                value={pricingCfg.customPlan?.priceLabel || ''}
                onChange={(e) =>
                  setPricingCfg((prev) => ({
                    ...prev,
                    customPlan: { ...(prev.customPlan || DEFAULT_CUSTOM_PLAN_CONFIG), priceLabel: e.target.value }
                  }))
                }
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
              <input
                type="text"
                placeholder="CTA Button Label"
                value={pricingCfg.customPlan?.ctaLabel || ''}
                onChange={(e) =>
                  setPricingCfg((prev) => ({
                    ...prev,
                    customPlan: { ...(prev.customPlan || DEFAULT_CUSTOM_PLAN_CONFIG), ctaLabel: e.target.value }
                  }))
                }
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Custom plan description..."
              value={pricingCfg.customPlan?.description || ''}
              onChange={(e) =>
                setPricingCfg((prev) => ({
                  ...prev,
                  customPlan: { ...(prev.customPlan || DEFAULT_CUSTOM_PLAN_CONFIG), description: e.target.value }
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
            />

            {/* Individual Custom Builder Unit Rates (BDT / Month) */}
            <div className="pt-2 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Custom Plan Unit Rates (BDT / Month)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-[11px]">
                {[
                  { key: 'baseFeeBdt', label: 'Base Platform (৳)' },
                  { key: 'perPageBdt', label: 'Per Page (৳)' },
                  { key: 'per1kContactsBdt', label: 'Per 1K Contacts (৳)' },
                  { key: 'per100kTokensBdt', label: 'Per 100K Tokens (৳)' },
                  { key: 'per10kMessagesBdt', label: 'Per 10K Msgs (৳)' },
                  { key: 'perPostBdt', label: 'Per Auto-Post (৳)' },
                  { key: 'instagramAddonBdt', label: 'Instagram Add-on' },
                  { key: 'whatsappAddonBdt', label: 'WhatsApp Add-on' },
                  { key: 'linkedinAddonBdt', label: 'LinkedIn Add-on' },
                  { key: 'driveSyncAddonBdt', label: 'Drive Sync Add-on' },
                  { key: 'customApiAddonBdt', label: 'Custom APIs Add-on' }
                ].map((rField) => {
                  const curRates = { ...DEFAULT_CUSTOM_PLAN_RATES, ...(pricingCfg.customPlan?.rates || {}) };
                  return (
                    <div key={rField.key}>
                      <label className="block text-[10px] text-slate-400 mb-1 truncate" title={rField.label}>
                        {rField.label}
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={curRates[rField.key]}
                        onChange={(e) =>
                          setPricingCfg((prev) => ({
                            ...prev,
                            customPlan: {
                              ...(prev.customPlan || DEFAULT_CUSTOM_PLAN_CONFIG),
                              rates: {
                                ...DEFAULT_CUSTOM_PLAN_RATES,
                                ...(prev.customPlan?.rates || {}),
                                [rField.key]: Number(e.target.value) || 0
                              }
                            }
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 text-xs font-mono"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Tier Modal */}
      {editingTier && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/40 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-purple-600/20 text-purple-400 flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Edit Subscription Tier</h3>
                  <p className="text-xs text-slate-400">ID: {formData.id} (Database key)</p>
                </div>
              </div>
              <button
                onClick={() => setEditingTier(null)}
                className="text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Package Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Badge Text</label>
                  <input
                    type="text"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="e.g. Popular, Master Tier"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Base Monthly Price (BDT)</label>
                  <input
                    type="text"
                    value={formData.price_bdt}
                    onChange={(e) => setFormData({ ...formData, price_bdt: e.target.value })}
                    required
                    placeholder="৳1,499"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Billing Period Label</label>
                  <button
                    type="button"
                    onClick={() => setPeriodDropdownOpen((prev) => !prev)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500/60 text-white text-xs flex items-center justify-between transition"
                  >
                    <span className="font-semibold">
                      {BILLING_PERIOD_OPTIONS.find((o) => o.value === formData.period)?.label || formData.period || '/ mo'}
                    </span>
                    <span className="text-[10px] text-purple-300 font-mono">{formData.period}</span>
                  </button>
                  {periodDropdownOpen && (
                    <div className="absolute z-50 left-0 right-0 mt-1.5 rounded-xl bg-slate-900 border border-purple-500/40 shadow-2xl p-1 space-y-0.5">
                      {BILLING_PERIOD_OPTIONS.map((opt) => {
                        const active = formData.period === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setFormData({ ...formData, period: opt.value });
                              setPeriodDropdownOpen(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition ${
                              active ? 'bg-purple-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Allowed Pages Quota
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="9999"
                    value={formData.pages_allowed}
                    onChange={(e) => updateNumericQuotaField(
                      'pages_allowed',
                      e.target.value,
                      /social account|account|page/i,
                      (num) => `${num} Social ${num === 1 ? 'Account' : 'Accounts'}`
                    )}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Unique Contacts Limit
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.contact_limit}
                    onChange={(e) => updateNumericQuotaField(
                      'contact_limit',
                      e.target.value,
                      /contact/i,
                      (num) => `Active Contacts: ${num.toLocaleString('en-US')} Unique Customers`
                    )}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 text-xs focus:outline-none focus:border-purple-500 font-bold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Message Credit / Mo
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.message_limit}
                    onChange={(e) => updateNumericQuotaField(
                      'message_limit',
                      e.target.value,
                      /message credit|messages/i,
                      (num) => `Message Credit: ${formatCompactQuota(num)} / Month`
                    )}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 text-xs focus:outline-none focus:border-purple-500 font-bold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Bot AI Token / Mo
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.token_limit}
                    onChange={(e) => updateNumericQuotaField(
                      'token_limit',
                      e.target.value,
                      /ai token|bot ai/i,
                      (num) => `Bot AI Token: ${formatCompactQuota(num)} / Month`
                    )}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-purple-300 text-xs focus:outline-none focus:border-purple-500 font-bold font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Social Auto-Posts / Mo
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.post_limit}
                    onChange={(e) => updateNumericQuotaField(
                      'post_limit',
                      e.target.value,
                      /auto-post|social auto/i,
                      (num) => (num >= 99999 ? 'Social Auto-Post: Unlimited' : `Social Auto-Post: ${num.toLocaleString('en-US')} / Month`)
                    )}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 text-xs focus:outline-none focus:border-purple-500 font-bold font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">99999 = Unlimited</span>
                </div>
                <div className="flex items-center space-x-2.5 pt-5">
                  <input
                    type="checkbox"
                    id="is_popular"
                    checked={formData.is_popular}
                    onChange={(e) => setFormData({ ...formData, is_popular: e.target.checked })}
                    className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 border-slate-800 bg-slate-950"
                  />
                  <label htmlFor="is_popular" className="text-xs font-medium text-slate-300 cursor-pointer">
                    Most Popular
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Short Description</label>
                <textarea
                  rows="2"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Features List Manager */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Included Features ({formData.features.length})
                </label>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {formData.features.map((feat, idx) => {
                    const excluded = isExcludedFeatureLine(feat);
                    return (
                      <div key={idx} className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatureExcluded(idx)}
                          title={excluded ? 'Click to mark Included (Check)' : 'Click to mark Excluded (Red Cross)'}
                          className={`p-1.5 rounded-lg border transition shrink-0 ${
                            excluded
                              ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          }`}
                        >
                          {excluded ? <X className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                        </button>
                        <input
                          type="text"
                          value={feat}
                          onChange={(e) => handleFeatureChange(idx, e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(idx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Add new feature input */}
                <div className="flex items-center space-x-2 pt-1">
                  <input
                    type="text"
                    value={newFeatureText}
                    onChange={(e) => setNewFeatureText(e.target.value)}
                    placeholder="Type new feature and press Add..."
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600 text-purple-200 text-xs font-medium transition"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingTier(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-lg shadow-purple-600/30 flex items-center space-x-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
