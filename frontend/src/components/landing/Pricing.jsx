import React, { useState, useEffect, useRef } from 'react';
import { Check, CheckCircle2, Sparkles, Globe, Users, ChevronDown, ArrowRight, Layers, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  DEFAULT_LANDING_CONFIG,
  DEFAULT_PACKAGES,
  DEFAULT_PAYMENT_GATEWAYS,
  DEFAULT_PRICING_DISPLAY_CONFIG,
  DEFAULT_CUSTOM_PLAN_CONFIG,
  computePlanDisplayPrice,
  resolveTierContactLimit,
  isFeatureExcluded,
  formatFeatureLabel,
  fetchLivePackages
} from '../../lib/landingContent';
import bkashLogo from '../../assets/bkash.png';
import nagadLogo from '../../assets/nagad.png';
import rocketLogo from '../../assets/rocket.png';
import sslcommerzLogo from '../../assets/sslcommerz.svg';

export default function Pricing({
  user = null,
  userProfile = null,
  livePackages = null,
  isLiveConfigLoaded = true,
  pricingConfig = DEFAULT_LANDING_CONFIG.pricing,
  pricingDisplayConfig = DEFAULT_PRICING_DISPLAY_CONFIG,
  paymentSectionConfig = DEFAULT_LANDING_CONFIG.paymentSection,
  paymentGateways = DEFAULT_PAYMENT_GATEWAYS,
  onSelectPlan,
  onOpenCustomPlan,
  onGoToDashboard
}) {
  const [packages, setPackages] = useState(
    Array.isArray(livePackages) && livePackages.length > 0 ? livePackages : DEFAULT_PACKAGES
  );
  const displayCfg = pricingDisplayConfig || DEFAULT_PRICING_DISPLAY_CONFIG;
  const availableCurrencies = Array.isArray(displayCfg.currencies) && displayCfg.currencies.length > 0
    ? displayCfg.currencies
    : DEFAULT_PRICING_DISPLAY_CONFIG.currencies;

  const [billingCycle, setBillingCycle] = useState(displayCfg.defaultBilling === 'yearly' ? 'yearly' : 'monthly');
  const [selectedCurrency, setSelectedCurrency] = useState(displayCfg.defaultCurrency || 'BDT');
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const currencyDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (ev) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(ev.target)) {
        setCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentCurrencyObj = availableCurrencies.find((c) => c.code === selectedCurrency) || availableCurrencies[0];
  const customPlanCfg = { ...DEFAULT_CUSTOM_PLAN_CONFIG, ...(displayCfg.customPlan || {}) };

  useEffect(() => {
    setBillingCycle(displayCfg.defaultBilling === 'yearly' ? 'yearly' : 'monthly');
  }, [displayCfg.defaultBilling]);

  useEffect(() => {
    if (displayCfg.defaultCurrency && availableCurrencies.some((c) => c.code === displayCfg.defaultCurrency)) {
      setSelectedCurrency(displayCfg.defaultCurrency);
    }
  }, [displayCfg.defaultCurrency]);

  useEffect(() => {
    if (Array.isArray(livePackages) && livePackages.length > 0) {
      setPackages(livePackages);
    }
  }, [livePackages]);

  /* User active subscription state */
  const userPlanTier = user ? (userProfile?.plan_tier || 'free').toLowerCase() : null;
  const tierRanks = { free: 1, starter: 2, business: 3, agency: 4 };
  const currentRank = userPlanTier ? (tierRanks[userPlanTier] || 1) : 0;

  /* Standalone fallback loader if livePackages prop is not supplied */
  useEffect(() => {
    if (Array.isArray(livePackages) && livePackages.length > 0) return;
    fetchLivePackages().then((rows) => setPackages(rows));

    if (!isSupabaseConfigured()) return;
    const channel = supabase
      .channel('realtime:subscription_packages_standalone')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'subscription_packages' },
        () => {
          fetchLivePackages().then((rows) => setPackages(rows));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [Boolean(livePackages)]);

  const pCfg = { ...DEFAULT_LANDING_CONFIG.pricing, ...(pricingConfig || {}) };
  const payCfg = { ...DEFAULT_LANDING_CONFIG.paymentSection, ...(paymentSectionConfig || {}) };
  const gateways = paymentGateways || DEFAULT_PAYMENT_GATEWAYS;

  const paymentLogoItems = [
    { id: 'bkash', label: 'bKash', logo: bkashLogo },
    { id: 'nagad', label: 'Nagad', logo: nagadLogo },
    { id: 'rocket', label: 'Rocket', logo: rocketLogo },
    { id: 'sslcommerz', label: 'SSLCOMMERZ', logo: sslcommerzLogo }
  ].filter((item) => gateways[item.id]?.is_active !== false);

  return (
    <>
      <section id="pricing" className="py-24 bg-slate-900/40 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-400 mb-3">
              {pCfg.eyebrow}
            </h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              {pCfg.title}
            </p>
            <p className="mt-4 text-slate-400 text-sm sm:text-base leading-relaxed">
              {pCfg.subtitle}
            </p>

            {/* Billing Cycle (Monthly / Yearly) + Currency Switcher */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <div className="inline-flex items-center p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-lg">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                    billingCycle === 'monthly'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 ${
                    billingCycle === 'yearly'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>Yearly</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-extrabold">
                    Save {displayCfg.yearlyDiscountPercent ?? 19}%{Number(displayCfg.yearlyFreeMonths) > 0 ? ` + ${displayCfg.yearlyFreeMonths} Mo Free` : ''}
                  </span>
                </button>
              </div>

              {/* Custom-Themed Currency Dropdown (Aligned in size & style with Left Toggle Bar) */}
              <div ref={currencyDropdownRef} className="relative">
                <div className="inline-flex items-center p-1.5 rounded-2xl bg-slate-900 border border-slate-800 shadow-lg">
                  <button
                    type="button"
                    onClick={() => setCurrencyDropdownOpen((prev) => !prev)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2.5 ${
                      currencyDropdownOpen
                        ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                        : 'text-slate-200 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="text-slate-400 font-semibold">Currency:</span>
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-extrabold">
                      {currentCurrencyObj.code} ({currentCurrencyObj.symbol})
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${currencyDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {currencyDropdownOpen && (
                  <div className="absolute right-0 sm:left-0 mt-2 min-w-full w-52 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 shadow-2xl overflow-hidden z-40 p-1.5 space-y-1 text-left">
                    {availableCurrencies.map((c) => {
                      const isActive = c.code === selectedCurrency;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setSelectedCurrency(c.code);
                            setCurrencyDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs text-left transition ${
                            isActive
                              ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/20'
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white font-medium'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5 min-w-0 flex-1 text-left">
                            <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                              isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-indigo-300 border border-slate-700/70'
                            }`}>
                              {c.symbol}
                            </span>
                            <div className="min-w-0 text-left">
                              <span className="block leading-tight font-bold truncate">{c.code}</span>
                              <span className={`text-[10px] block truncate ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                                {c.name || c.code}
                              </span>
                            </div>
                          </div>
                          {isActive && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Tier Pricing Grid */}
          {!isLiveConfigLoaded ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="h-[460px] rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse p-5" />
              ))}
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {packages.map((tier) => {
              const isUnlimited = Number(tier.pages_allowed) >= 999;
              const displayPages = isUnlimited ? 'Unlimited' : `${tier.pages_allowed} Page${tier.pages_allowed > 1 ? 's' : ''}`;
              const tierContacts = resolveTierContactLimit(tier);
              const priceInfo = computePlanDisplayPrice({
                tier,
                billingCycle,
                currencyCode: selectedCurrency,
                pricingDisplayConfig: displayCfg
              });
              const enrichedTierForCheckout = {
                ...tier,
                contact_limit: tierContacts,
                billingCycle: priceInfo.billingCycle,
                selectedCurrency: priceInfo.currencyCode,
                formattedDisplayPrice: priceInfo.formattedPrice,
                displayPeriodLabel: priceInfo.periodLabel,
                checkoutAmount: priceInfo.numericAmount,
                checkoutBdtAmount: priceInfo.numericBdtAmount
              };

              const isCurrentPlan = Boolean(user && userPlanTier === tier.id.toLowerCase());
              const isUpgrade = Boolean(user && (tierRanks[tier.id] || 1) > currentRank);

              let badgeClasses = 'bg-slate-800 text-slate-300 border border-slate-700';
              if (isCurrentPlan) {
                badgeClasses = 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm shadow-emerald-500/20';
              } else if (tier.id === 'starter' || tier.is_popular) {
                badgeClasses = 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shadow-sm shadow-indigo-500/20';
              } else if (tier.id === 'business') {
                badgeClasses = 'bg-purple-500/20 text-purple-300 border border-purple-500/40 shadow-sm shadow-purple-500/20';
              } else if (tier.id === 'agency') {
                badgeClasses = 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-500/20';
              }

              return (
                <div
                  key={tier.id}
                  className={`relative p-5 rounded-2xl border transition flex flex-col justify-between ${isCurrentPlan
                    ? 'bg-slate-900 border-emerald-500 shadow-2xl shadow-emerald-500/15 ring-2 ring-emerald-500/50'
                    : tier.is_popular
                      ? 'bg-slate-900/90 border-indigo-500 shadow-2xl shadow-indigo-500/10 ring-1 ring-indigo-500/40'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                >
                  {/* Current Active Plan Top Pill */}
                  {isCurrentPlan ? (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider flex items-center space-x-1 shadow-md shadow-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Current Tier</span>
                    </div>
                  ) : tier.is_popular ? (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-[10px] font-black uppercase tracking-wider flex items-center shadow-md shadow-indigo-500/20 whitespace-nowrap">
                      <span>Most Popular</span>
                    </div>
                  ) : null}

                  <div>
                    {/* Tier Header & Badge */}
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center space-x-1 ${badgeClasses}`}>
                        {isCurrentPlan ? (
                          <>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                            <span>In Use</span>
                          </>
                        ) : (
                          <span>{tier.badge || 'Standard'}</span>
                        )}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-white tracking-tight">{tier.name}</h3>
                    <p className="text-slate-400 text-xs mt-1.5 min-h-[32px] leading-relaxed">
                      {tier.description}
                    </p>

                    {/* Price Box */}
                    <div className="mt-4 pt-4 border-t border-slate-800 space-y-2">
                      {billingCycle === 'yearly' && !priceInfo.isFree ? (
                        <>
                          <div className="flex items-baseline flex-wrap gap-x-1.5">
                            <span className="text-3xl font-black text-white">{priceInfo.formattedMonthlyEquivalent}</span>
                            <span className="text-xs text-slate-400 font-semibold">/ mo</span>
                            {priceInfo.formattedOriginalMonthly && (
                              <span className="text-xs text-slate-500 line-through font-mono">
                                {priceInfo.formattedOriginalMonthly}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-emerald-400">
                            {priceInfo.formattedPrice}/year{priceInfo.formattedOriginalPrice ? (
                              <span className="text-slate-500 line-through font-mono mx-1">{priceInfo.formattedOriginalPrice}</span>
                            ) : ' '}• {priceInfo.discountPercent}% Off{priceInfo.freeMonths > 0 ? ` (${priceInfo.freeMonths} Months Free)` : ''}
                          </p>
                        </>
                      ) : (
                        <div className="flex items-baseline flex-wrap gap-x-1.5">
                          <span className="text-3xl font-black text-white">{priceInfo.formattedPrice}</span>
                          <span className="text-xs text-slate-400 font-semibold">{priceInfo.periodLabel}</span>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                          {displayPages} Connected
                        </span>
                        <span className="inline-flex items-center space-x-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                          <Users className="w-3 h-3" />
                          <span>{tierContacts.toLocaleString('en-US')} Contacts</span>
                        </span>
                      </div>
                    </div>

                    {/* Feature Bullets */}
                    <div className="mt-4 space-y-1.5">
                      <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                        Included Features
                      </p>
                      <ul className="space-y-1.5">
                        {Array.isArray(tier.features) && tier.features.map((feat, fIdx) => {
                          const excluded = isFeatureExcluded(feat);
                          return (
                            <li key={fIdx} className={`flex items-start space-x-2 text-[11px] ${excluded ? 'text-rose-300/80' : 'text-slate-300'}`}>
                              {excluded ? (
                                <X className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                              ) : (
                                <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                              )}
                              <span className="leading-snug">{formatFeatureLabel(feat)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>

                  {/* Call to action */}
                  <div className="mt-5 pt-4 border-t border-slate-800">
                    {isCurrentPlan ? (
                      <button
                        type="button"
                        onClick={() => onGoToDashboard ? onGoToDashboard() : (onSelectPlan && onSelectPlan(enrichedTierForCheckout, true))}
                        className="w-full py-3 rounded-xl font-bold text-xs transition shadow-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30 flex items-center justify-center space-x-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Current Tier</span>
                      </button>
                    ) : user ? (
                      <button
                        type="button"
                        onClick={() => onSelectPlan && onSelectPlan(enrichedTierForCheckout, false)}
                        className={`w-full py-3 rounded-xl font-bold text-xs transition shadow-lg ${isUpgrade
                          ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                          }`}
                      >
                        {isUpgrade ? `Upgrade to ${tier.name}` : `Switch to ${tier.name}`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectPlan && onSelectPlan(enrichedTierForCheckout, false)}
                        className={`w-full py-3 rounded-xl font-bold text-xs transition shadow-lg ${tier.is_popular
                          ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30'
                          : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                          }`}
                      >
                        {tier.id === 'free' ? 'Start Free Trial' : `Select ${tier.name}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}

          {/* Custom Enterprise Plan Horizontal Banner Card */}
          {customPlanCfg.enabled !== false && (
            <div className="mt-6 p-6 sm:p-7 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/35 to-purple-950/30 border border-indigo-500/30 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-extrabold uppercase tracking-wider">
                    <Layers className="w-3 h-3" />
                    <span>{customPlanCfg.badge || 'Custom Enterprise'}</span>
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {customPlanCfg.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {customPlanCfg.description}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
                <div className="sm:text-right">
                  <span className="text-lg font-black text-white block">{customPlanCfg.priceLabel || 'Custom Quote'}</span>
                  <span className="text-[11px] text-indigo-300 font-medium">Tailored Quotas &amp; Dedicated Nodes</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenCustomPlan) {
                      onOpenCustomPlan({ billingCycle, selectedCurrency });
                    }
                  }}
                  className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/25 flex items-center space-x-2"
                >
                  <span>{customPlanCfg.ctaLabel || 'Customize & Order Plan'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Official Payment Gateways Section (Synced Live with Admin Payment Gateway Manager) */}
      {payCfg.visible !== false && paymentLogoItems.length > 0 && (
      <section className="w-full border-t border-slate-800/80 bg-slate-950 py-24 text-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto mb-10">
            <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-400 mb-3">
              {payCfg.eyebrow}
            </p>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {payCfg.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-3 leading-relaxed">
              {payCfg.subtitle}
            </p>
          </div>

          {/* Prominent Active Payment Logos */}
          <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-14 md:gap-16 pt-2">
            {paymentLogoItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-center transition-transform duration-300 hover:scale-110 cursor-pointer"
              >
                <img
                  src={item.logo}
                  alt={item.label}
                  className="h-10 sm:h-12 md:h-14 w-auto object-contain drop-shadow-lg"
                />
              </div>
            ))}
          </div>
        </div>
      </section>
      )}
    </>
  );
}
