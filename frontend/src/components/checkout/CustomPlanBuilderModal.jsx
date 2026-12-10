import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Sliders,
  Globe,
  ChevronDown,
  Check,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Lock,
  Mail,
  User,
  AlertCircle,
  Layers
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  DEFAULT_PRICING_DISPLAY_CONFIG,
  DEFAULT_CUSTOM_PLAN_RATES,
  FEATURE_CAPABILITY_ITEMS,
  computeCustomPlanPrice,
  formatConvertedAmount
} from '../../lib/landingContent';

export default function CustomPlanBuilderModal({
  isOpen,
  user = null,
  pricingDisplayConfig = DEFAULT_PRICING_DISPLAY_CONFIG,
  initialBillingCycle = 'monthly',
  initialCurrency = 'BDT',
  onClose,
  onAuthSuccess,
  onProceedCheckout
}) {
  const displayCfg = pricingDisplayConfig || DEFAULT_PRICING_DISPLAY_CONFIG;
  const availableCurrencies = Array.isArray(displayCfg.currencies) && displayCfg.currencies.length > 0
    ? displayCfg.currencies
    : DEFAULT_PRICING_DISPLAY_CONFIG.currencies;
  const rates = {
    ...DEFAULT_CUSTOM_PLAN_RATES,
    ...(displayCfg?.customPlan?.rates || {})
  };

  const [pages, setPages] = useState(5);
  const [contacts, setContacts] = useState(5000);
  const [tokens, setTokens] = useState(1000000);
  const [messages, setMessages] = useState(100000);
  const [posts, setPosts] = useState(40);
  const [features, setFeatures] = useState({
    allow_instagram: true,
    allow_whatsapp: false,
    allow_linkedin: false,
    allow_drive_sync: true,
    allow_custom_api_keys: false
  });

  const [billingCycle, setBillingCycle] = useState(initialBillingCycle === 'yearly' ? 'yearly' : 'monthly');
  const [selectedCurrency, setSelectedCurrency] = useState(initialCurrency || displayCfg.defaultCurrency || 'BDT');
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const currencyDropdownRef = useRef(null);

  /* Seamless guest checkout account step (never shows standard 4-tier signup modal) */
  const [step, setStep] = useState('builder'); /* 'builder' | 'guest_account' */
  const [guestMode, setGuestMode] = useState('signup'); /* 'signup' | 'login' */
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('builder');
      setAuthError('');
      setBillingCycle(initialBillingCycle === 'yearly' ? 'yearly' : 'monthly');
      setSelectedCurrency(initialCurrency || displayCfg.defaultCurrency || 'BDT');
    }
  }, [isOpen, initialBillingCycle, initialCurrency]);

  useEffect(() => {
    const handleClickOut = (ev) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(ev.target)) {
        setCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOut);
    return () => document.removeEventListener('mousedown', handleClickOut);
  }, []);

  if (!isOpen) return null;

  const curObj = availableCurrencies.find((c) => c.code === selectedCurrency) || availableCurrencies[0];
  const calc = computeCustomPlanPrice({
    customSelection: { pages, contacts, tokens, messages, posts, features },
    billingCycle,
    currencyCode: selectedCurrency,
    pricingDisplayConfig: displayCfg
  });

  const fmtUnit = (bdtVal) => {
    const conv = Number(bdtVal || 0) / (Number(curObj?.bdtRate) || 1);
    return formatConvertedAmount(conv, curObj);
  };

  const addonMeta = {
    allow_instagram: { rate: rates.instagramAddonBdt },
    allow_whatsapp: { rate: rates.whatsappAddonBdt },
    allow_linkedin: { rate: rates.linkedinAddonBdt },
    allow_drive_sync: { rate: rates.driveSyncAddonBdt },
    allow_custom_api_keys: { rate: rates.customApiAddonBdt }
  };

  const buildCustomPlanPayload = () => ({
    id: 'custom',
    name: `Custom Plan (${pages} Pages • ${contacts.toLocaleString()} Contacts)`,
    isCustomPlan: true,
    pages_allowed: Number(pages) || 1,
    contact_limit: Number(contacts) || 1000,
    price_bdt: `৳${calc.breakdown.baseMonthlyBdt.toLocaleString()}`,
    billingCycle: calc.billingCycle,
    selectedCurrency: calc.currencyCode,
    formattedDisplayPrice: calc.formattedPrice,
    displayPeriodLabel: calc.periodLabel,
    checkoutAmount: calc.numericAmount,
    checkoutBdtAmount: calc.numericBdtAmount,
    customConfig: {
      pages: Number(pages) || 1,
      contacts: Number(contacts) || 1000,
      tokens: Number(tokens) || 100000,
      messages: Number(messages) || 10000,
      posts: Number(posts) || 10,
      features: { ...features }
    }
  });

  const handleContinueOrder = () => {
    const payload = buildCustomPlanPayload();
    if (user) {
      onProceedCheckout && onProceedCheckout(payload);
    } else {
      setStep('guest_account');
    }
  };

  const handleGuestAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!email.trim() || password.length < 6) {
      setAuthError('Please enter a valid email and at least 6 characters password.');
      return;
    }

    setAuthLoading(true);
    try {
      let signedUser = null;
      if (isSupabaseConfigured()) {
        if (guestMode === 'signup') {
          const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: {
                full_name: fullName.trim() || email.split('@')[0],
                initial_plan: 'free'
              }
            }
          });
          if (error) throw error;
          signedUser = data.user;
          if (signedUser) {
            await supabase.from('user_profiles').upsert({
              id: signedUser.id,
              email: email.trim(),
              full_name: fullName.trim() || email.split('@')[0],
              role: 'user',
              plan_tier: 'free',
              max_pages: 1,
              status: 'active',
              updated_at: new Date().toISOString()
            });
          }
          if (!data.session) {
            setAuthError('Verification email sent! Please confirm your email, then click Sign In above to finish checkout.');
            setGuestMode('login');
            setAuthLoading(false);
            return;
          }
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password
          });
          if (error) throw error;
          signedUser = data.user;
        }
      } else {
        signedUser = {
          id: 'demo_custom_' + Date.now(),
          email: email.trim(),
          user_metadata: { full_name: fullName.trim() || 'Custom Client' }
        };
      }

      const payload = buildCustomPlanPayload();
      if (onAuthSuccess && signedUser) {
        onAuthSuccess(signedUser, payload);
      } else if (onProceedCheckout) {
        onProceedCheckout(payload);
      }
    } catch (err) {
      setAuthError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md select-none">
      <div className="relative w-full max-w-4xl rounded-2xl sm:rounded-3xl bg-slate-900 border border-indigo-500/40 p-4 sm:p-7 shadow-2xl max-h-[92dvh] overflow-y-auto space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800 pr-9">
          <div className="flex items-start sm:items-center space-x-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                {step === 'builder' ? 'Custom Plan Builder & Live Calculator' : 'Account Details to Complete Custom Order'}
              </h3>
              <p className="text-xs text-slate-400">
                {step === 'builder'
                  ? 'Select exact pages, contacts, AI tokens, and social platforms to calculate your custom plan.'
                  : 'Sign in or create an account to attach your customized plan and proceed to payment.'}
              </p>
            </div>
          </div>

          {/* Billing + Custom Currency Selector inside Popup */}
          {step === 'builder' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    billingCycle === 'monthly' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-1.5 ${
                    billingCycle === 'yearly' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>Yearly</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">
                    {calc.discountPercent}% Off
                  </span>
                </button>
              </div>

              <div ref={currencyDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setCurrencyDropdownOpen((prev) => !prev)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/50 text-xs font-bold text-white flex items-center space-x-2 transition"
                >
                  <Globe className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{curObj.code} ({curObj.symbol})</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${currencyDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                {currencyDropdownOpen && (
                  <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1 z-50 space-y-0.5">
                    {availableCurrencies.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          setSelectedCurrency(c.code);
                          setCurrencyDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition ${
                          c.code === selectedCurrency ? 'bg-indigo-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span>{c.code} ({c.symbol})</span>
                        {c.code === selectedCurrency && <Check className="w-3 h-3" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {step === 'builder' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 7 cols: Sliders & Feature Add-ons */}
            <div className="lg:col-span-7 space-y-4">
              {/* Sliders Card */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-4 text-xs">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <span className="font-bold text-slate-200">Connected Social Pages / Accounts</span>
                    <span className="font-mono font-bold text-indigo-300">
                      {pages} Pages ({fmtUnit(calc.breakdown.pagesCost)}/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={pages}
                    onChange={(e) => setPages(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <span className="font-bold text-slate-200">Unique Customer Contacts Limit</span>
                    <span className="font-mono font-bold text-cyan-300">
                      {contacts.toLocaleString()} ({fmtUnit(calc.breakdown.contactsCost)}/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1000"
                    max="200000"
                    step="1000"
                    value={contacts}
                    onChange={(e) => setContacts(Number(e.target.value))}
                    className="w-full accent-cyan-500"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <span className="font-bold text-slate-200">Monthly Gemini AI Tokens</span>
                    <span className="font-mono font-bold text-purple-300">
                      {(tokens >= 1000000 ? `${(tokens / 1000000).toFixed(1)}M` : `${Math.round(tokens / 1000)}K`)} ({fmtUnit(calc.breakdown.tokensCost)}/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min="100000"
                    max="20000000"
                    step="100000"
                    value={tokens}
                    onChange={(e) => setTokens(Number(e.target.value))}
                    className="w-full accent-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-200">Message Credits</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {Math.round(messages / 1000)}K ({fmtUnit(calc.breakdown.messagesCost)})
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10000"
                      max="5000000"
                      step="10000"
                      value={messages}
                      onChange={(e) => setMessages(Number(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-200">Social Auto-Posts</span>
                      <span className="font-mono font-bold text-amber-300">
                        {posts}/mo ({fmtUnit(calc.breakdown.postsCost)})
                      </span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="300"
                      step="5"
                      value={posts}
                      onChange={(e) => setPosts(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Platform & Module Checkboxes */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Select Platforms &amp; Add-On Modules
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {FEATURE_CAPABILITY_ITEMS.map((item) => {
                    const checked = Boolean(features[item.id]);
                    const rate = addonMeta[item.id]?.rate || 0;
                    return (
                      <label
                        key={item.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                          checked
                            ? 'bg-indigo-600/15 border-indigo-500/50 text-white'
                            : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setFeatures((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="w-4 h-4 rounded text-indigo-600 border-slate-700 bg-slate-950"
                          />
                          <span className="font-semibold text-[11px]">{item.label}</span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-emerald-300">
                          +{fmtUnit(rate)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right 5 cols: Live Itemized Price Summary */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-gradient-to-b from-indigo-950/40 to-slate-950 border border-indigo-500/30 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                    Custom Plan Summary
                  </h4>
                </div>

                <div className="space-y-2 text-xs border-t border-slate-800 pt-3">
                  <div className="flex justify-between text-slate-300">
                    <span>Platform Base &amp; Webhooks</span>
                    <span className="font-mono font-bold text-white">{fmtUnit(calc.breakdown.baseFeeBdt)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{pages} Social Pages ({fmtUnit(rates.perPageBdt)}/ea)</span>
                    <span className="font-mono font-bold text-white">{fmtUnit(calc.breakdown.pagesCost)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{contacts.toLocaleString()} Unique Contacts</span>
                    <span className="font-mono font-bold text-white">{fmtUnit(calc.breakdown.contactsCost)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>AI Tokens &amp; Messages Quota</span>
                    <span className="font-mono font-bold text-white">
                      {fmtUnit(calc.breakdown.tokensCost + calc.breakdown.messagesCost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{posts} Auto-Posts / Month</span>
                    <span className="font-mono font-bold text-white">{fmtUnit(calc.breakdown.postsCost)}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Selected Platform Add-Ons</span>
                    <span className="font-mono font-bold text-emerald-300">{fmtUnit(calc.breakdown.addonsCost)}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-1">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold text-slate-400">
                      {billingCycle === 'yearly' ? 'Annual Discounted Total' : 'Monthly Total'}
                    </span>
                    <div className="text-right">
                      <span className="text-3xl font-black text-white">{calc.formattedPrice}</span>
                      <span className="text-xs text-indigo-300 font-semibold ml-1">{calc.periodLabel}</span>
                    </div>
                  </div>
                  {billingCycle === 'yearly' && (
                    <p className="text-[11px] text-emerald-400 text-right font-semibold">
                      Original: <span className="line-through text-slate-500">{calc.formattedOriginalYearly}</span> • ~{calc.formattedMonthlyEquivalent}/mo ({calc.discountPercent}% Off)
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleContinueOrder}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/30 flex items-center justify-center space-x-2"
              >
                <span>{user ? 'Proceed to Checkout' : 'Continue & Order Custom Plan'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Seamless Guest Step inside Custom Builder */
          <form onSubmit={handleGuestAuthSubmit} className="max-w-md mx-auto space-y-4 py-2">
            <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-white block">
                  Custom Plan ({pages} Pages • {contacts.toLocaleString()} Contacts)
                </span>
                <span className="text-[11px] text-indigo-300">
                  {billingCycle === 'yearly' ? 'Yearly Billing' : 'Monthly Billing'}
                </span>
              </div>
              <span className="text-base font-black text-white">
                {calc.formattedPrice} {calc.periodLabel}
              </span>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div className="flex items-center p-1 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setGuestMode('signup')}
                className={`flex-1 py-2 rounded-lg font-bold transition ${
                  guestMode === 'signup' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                New Customer Account
              </button>
              <button
                type="button"
                onClick={() => setGuestMode('login')}
                className={`flex-1 py-2 rounded-lg font-bold transition ${
                  guestMode === 'login' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Existing Customer Login
              </button>
            </div>

            {guestMode === 'signup' && (
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Tanvir Ahmed"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                />
              </div>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('builder')}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center space-x-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={authLoading}
                className="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/30 disabled:opacity-50"
              >
                {authLoading ? 'Processing...' : 'Continue to Payment Checkout'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

