import React, { useState, useEffect, useRef } from 'react';
import { Check, CheckCircle2, Sparkles, Globe, Users, ChevronDown, ChevronLeft, ChevronRight, ArrowRight, Layers, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  DEFAULT_LANDING_CONFIG,
  DEFAULT_PACKAGES,
  DEFAULT_PRICING_DISPLAY_CONFIG,
  DEFAULT_CUSTOM_PLAN_CONFIG,
  computePlanDisplayPrice,
  resolveTierContactLimit,
  isFeatureExcluded,
  formatFeatureLabel,
  fetchLivePackages
} from '../../lib/landingContent';

export default function Pricing({
  user = null,
  userProfile = null,
  livePackages = null,
  isLiveConfigLoaded = true,
  pricingConfig = DEFAULT_LANDING_CONFIG.pricing,
  pricingDisplayConfig = DEFAULT_PRICING_DISPLAY_CONFIG,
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
  const sliderRef = useRef(null);
  const pauseUntilRef = useRef(0);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const pauseAutoSlide = (ms = 5500) => {
    pauseUntilRef.current = Date.now() + ms;
  };

  useEffect(() => {
    if (!isLiveConfigLoaded || packages.length <= 1) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return undefined;

    const timer = setInterval(() => {
      const el = sliderRef.current;
      if (!el) return;
      if (window.innerWidth >= 768 || el.scrollWidth <= el.clientWidth + 8) return;
      if (Date.now() < pauseUntilRef.current) return;

      setActiveSlideIdx((prev) => {
        const next = (prev + 1) % packages.length;
        const child = el.children[next];
        if (child) {
          const left = child.offsetLeft - (el.clientWidth - child.offsetWidth) / 2;
          el.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        }
        return next;
      });
    }, 3200);

    return () => clearInterval(timer);
  }, [isLiveConfigLoaded, packages.length]);

  const handleSliderScroll = () => {
    const el = sliderRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closestIdx = 0;
    let minDist = Infinity;
    Array.from(el.children).forEach((child, idx) => {
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const dist = Math.abs(childCenter - center);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    setActiveSlideIdx(closestIdx);
  };

  const scrollToSlide = (idx) => {
    pauseAutoSlide(5500);
    const el = sliderRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(packages.length - 1, idx));
    const child = el.children[clamped];
    if (child) {
      const left = child.offsetLeft - (el.clientWidth - child.offsetWidth) / 2;
      el.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
      setActiveSlideIdx(clamped);
    }
  };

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

  return (
      <section id="pricing" className="py-16 sm:py-24 bg-slate-100/80 dark:bg-slate-900/40 border-t border-slate-200 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16">
            <h2 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-600 dark:text-indigo-400 mb-3">
              {pCfg.eyebrow}
            </h2>
            <p className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {pCfg.title}
            </p>
            <p className="mt-3 sm:mt-4 text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
              {pCfg.subtitle}
            </p>

            {/* Billing Cycle (Monthly / Yearly) + Currency Switcher */}
            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <div className="inline-flex flex-wrap items-center justify-center p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg shadow-slate-200/60 dark:shadow-none max-w-full">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition ${
                    billingCycle === 'monthly'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 sm:space-x-2 ${
                    billingCycle === 'yearly'
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <span>Yearly</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap border ${
                      billingCycle === 'yearly'
                        ? 'bg-white/20 text-white border-white/30'
                        : 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-300'
                    }`}
                  >
                    Save {displayCfg.yearlyDiscountPercent ?? 19}%{Number(displayCfg.yearlyFreeMonths) > 0 ? ` + ${displayCfg.yearlyFreeMonths} Mo Free` : ''}
                  </span>
                </button>
              </div>

              {/* Custom-Themed Currency Dropdown (Aligned in size & style with Left Toggle Bar) */}
              <div ref={currencyDropdownRef} className="relative">
                <div className="inline-flex items-center p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg shadow-slate-200/60 dark:shadow-none">
                  <button
                    type="button"
                    onClick={() => setCurrencyDropdownOpen((prev) => !prev)}
                    className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 sm:space-x-2.5 ${
                      currencyDropdownOpen
                        ? 'bg-indigo-50 text-indigo-900 border border-indigo-200 dark:bg-indigo-600/20 dark:text-white dark:border-indigo-500/40'
                        : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 dark:text-slate-200 dark:hover:text-white dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-slate-500 dark:text-slate-400 font-semibold">Currency:</span>
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30 font-extrabold">
                      {currentCurrencyObj.code} ({currentCurrencyObj.symbol})
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 transition-transform ${currencyDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {currencyDropdownOpen && (
                  <div className="absolute left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-2 min-w-full w-52 max-w-[calc(100vw-2rem)] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden z-40 p-1.5 space-y-1 text-left">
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
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white font-medium'
                          }`}
                        >
                          <div className="flex items-center space-x-2.5 min-w-0 flex-1 text-left">
                            <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                              isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-indigo-700 border border-slate-200 dark:bg-slate-800 dark:text-indigo-300 dark:border-slate-700/70'
                            }`}>
                              {c.symbol}
                            </span>
                            <div className="min-w-0 text-left">
                              <span className="block leading-tight font-bold truncate">{c.code}</span>
                              <span className={`text-[10px] block truncate ${isActive ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>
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

          {/* 4-Tier Pricing: Horizontal Slide Carousel on Mobile (< md), Grid on Desktop (md+) */}
          {!isLiveConfigLoaded ? (
            <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory pt-4 pb-3 -mx-4 px-4 md:mx-0 md:px-0 md:pt-0 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="w-[82vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none md:shrink h-[460px] rounded-2xl bg-slate-200/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 animate-pulse p-5" />
              ))}
            </div>
          ) : (
          <>
          <div
            ref={sliderRef}
            onScroll={handleSliderScroll}
            onTouchStart={() => pauseAutoSlide(6000)}
            onPointerDown={() => pauseAutoSlide(6000)}
            onMouseEnter={() => pauseAutoSlide(6000)}
            className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-smooth pt-4 pb-3 -mx-4 px-4 md:mx-0 md:px-0 md:pt-0 md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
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

              let badgeClasses = 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
              if (isCurrentPlan) {
                badgeClasses = 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/50 shadow-sm shadow-emerald-500/20';
              } else if (tier.id === 'starter' || tier.is_popular) {
                badgeClasses = 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/40 shadow-sm shadow-indigo-500/20';
              } else if (tier.id === 'business') {
                badgeClasses = 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/40 shadow-sm shadow-purple-500/20';
              } else if (tier.id === 'agency') {
                badgeClasses = 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40 shadow-sm shadow-amber-500/20';
              }

              return (
                <div
                  key={tier.id}
                  className={`w-[82vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none md:shrink relative p-5 rounded-2xl border transition flex flex-col justify-between ${isCurrentPlan
                    ? 'bg-white dark:bg-slate-900 border-emerald-500 shadow-2xl shadow-emerald-500/15 ring-2 ring-emerald-500/50'
                    : tier.is_popular
                      ? 'bg-white dark:bg-slate-900/90 border-indigo-500 shadow-2xl shadow-indigo-500/10 ring-1 ring-indigo-500/40'
                      : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-sm dark:shadow-none'
                    }`}
                >
                  {/* Current Active Plan Top Pill */}
                  {isCurrentPlan ? (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center space-x-1 shadow-md shadow-emerald-600/30 whitespace-nowrap">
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
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse"></span>
                            <span>In Use</span>
                          </>
                        ) : (
                          <span>{tier.badge || 'Standard'}</span>
                        )}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{tier.name}</h3>
                    <p className="text-slate-600 dark:text-slate-400 text-xs mt-1.5 min-h-[32px] leading-relaxed">
                      {tier.description}
                    </p>

                    {/* Price Box */}
                    <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      {billingCycle === 'yearly' && !priceInfo.isFree ? (
                        <>
                          <div className="flex items-baseline flex-wrap gap-x-1.5">
                            <span className="text-3xl font-black text-slate-900 dark:text-white">{priceInfo.formattedMonthlyEquivalent}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">/ mo</span>
                            {priceInfo.formattedOriginalMonthly && (
                              <span className="text-xs text-slate-400 dark:text-slate-500 line-through font-mono">
                                {priceInfo.formattedOriginalMonthly}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            {priceInfo.formattedPrice}/year{priceInfo.formattedOriginalPrice ? (
                              <span className="text-slate-400 dark:text-slate-500 line-through font-mono mx-1">{priceInfo.formattedOriginalPrice}</span>
                            ) : ' '}• {priceInfo.discountPercent}% Off{priceInfo.freeMonths > 0 ? ` (${priceInfo.freeMonths} Months Free)` : ''}
                          </p>
                        </>
                      ) : (
                        <div className="flex items-baseline flex-wrap gap-x-1.5">
                          <span className="text-3xl font-black text-slate-900 dark:text-white">{priceInfo.formattedPrice}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">{priceInfo.periodLabel}</span>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/25">
                          {displayPages} Connected
                        </span>
                        <span className="inline-flex items-center space-x-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25">
                          <Users className="w-3 h-3" />
                          <span>{tierContacts.toLocaleString('en-US')} Contacts</span>
                        </span>
                      </div>
                    </div>

                    {/* Feature Bullets */}
                    <div className="mt-4 space-y-1.5">
                      <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400">
                        Included Features
                      </p>
                      <ul className="space-y-1.5">
                        {Array.isArray(tier.features) && tier.features.map((feat, fIdx) => {
                          const excluded = isFeatureExcluded(feat);
                          return (
                            <li key={fIdx} className={`flex items-start space-x-2 text-[11px] ${excluded ? 'text-rose-600/90 dark:text-rose-300/80' : 'text-slate-700 dark:text-slate-300'}`}>
                              {excluded ? (
                                <X className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500 dark:text-rose-400" />
                              ) : (
                                <Check className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                              )}
                              <span className="leading-snug">{formatFeatureLabel(feat)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>

                  {/* Call to action */}
                  <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800">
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
                          : 'bg-slate-200 hover:bg-slate-300 text-slate-900 border border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700'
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
                          : 'bg-slate-200 hover:bg-slate-300 text-slate-900 border border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white dark:border-slate-700'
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

          {/* Mobile Slide Controls & Dots (< md) */}
          {packages.length > 1 && (
            <div className="flex md:hidden items-center justify-center gap-3 mt-2 mb-1">
              <button
                type="button"
                onClick={() => scrollToSlide(activeSlideIdx - 1)}
                disabled={activeSlideIdx === 0}
                aria-label="Previous plan"
                className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex items-center justify-center disabled:opacity-35 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5">
                {packages.map((tier, idx) => (
                  <button
                    key={tier.id || idx}
                    type="button"
                    onClick={() => scrollToSlide(idx)}
                    aria-label={`View ${tier.name} plan`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activeSlideIdx === idx
                        ? 'w-6 bg-indigo-600 dark:bg-indigo-400'
                        : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => scrollToSlide(activeSlideIdx + 1)}
                disabled={activeSlideIdx >= packages.length - 1}
                aria-label="Next plan"
                className="w-8 h-8 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex items-center justify-center disabled:opacity-35 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
          </>
          )}

          {/* Custom Enterprise Plan Horizontal Banner Card */}
          {customPlanCfg.enabled !== false && (
            <div className="mt-6 p-5 sm:p-7 rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-violet-50 border border-indigo-200 dark:from-slate-900 dark:via-indigo-950/35 dark:to-purple-950/30 dark:border-indigo-500/30 shadow-xl shadow-indigo-500/5 dark:shadow-none flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 border border-amber-500/30 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                    <Layers className="w-3 h-3" />
                    <span>{customPlanCfg.badge || 'Custom Enterprise'}</span>
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                  {customPlanCfg.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {customPlanCfg.description}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 shrink-0 w-full md:w-auto">
                <div className="sm:text-right">
                  <span className="text-lg font-black text-slate-900 dark:text-white block">{customPlanCfg.priceLabel || 'Custom Quote'}</span>
                  <span className="text-[11px] text-indigo-600 dark:text-indigo-300 font-medium">Tailored Quotas &amp; Dedicated Nodes</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenCustomPlan) {
                      onOpenCustomPlan({ billingCycle, selectedCurrency });
                    }
                  }}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/25 flex items-center justify-center space-x-2"
                >
                  <span>{customPlanCfg.ctaLabel || 'Customize & Order Plan'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
  );
}
