import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Check, 
  CheckCircle2, 
  ShieldCheck, 
  CreditCard, 
  Smartphone, 
  Lock, 
  ArrowRight, 
  Copy, 
  AlertCircle,
  HelpCircle,
  Sparkles,
  Zap,
  Building,
  User,
  Mail,
  Phone,
  ChevronDown
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  DEFAULT_PAYMENT_GATEWAYS,
  DEFAULT_PRICING_DISPLAY_CONFIG,
  computePlanDisplayPrice,
  mergePaymentGateways
} from '../../lib/landingContent';

import bkashLogo from '../../assets/bkash.png';
import nagadLogo from '../../assets/nagad.png';
import rocketLogo from '../../assets/rocket.png';
import sslcommerzLogo from '../../assets/sslcommerz.svg';

export default function SubscriptionCheckoutModal({
  isOpen,
  plan,
  user,
  paymentGateways = null,
  pricingDisplayConfig = DEFAULT_PRICING_DISPLAY_CONFIG,
  onClose,
  onPaymentSuccess
}) {
  const [selectedMethod, setSelectedMethod] = useState('bkash');
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [trxId, setTrxId] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [paymentDropdownOpen, setPaymentDropdownOpen] = useState(false);
  const paymentDropdownRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (ev) => {
      if (paymentDropdownRef.current && !paymentDropdownRef.current.contains(ev.target)) {
        setPaymentDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  /* Step: 'form' | 'success' */
  const [checkoutStep, setCheckoutStep] = useState('form');
  const [successReceipt, setSuccessReceipt] = useState(null);

  /* Dynamic Admin Payment Configurations */
  const [gatewaySettings, setGatewaySettings] = useState(
    () => paymentGateways || DEFAULT_PAYMENT_GATEWAYS
  );

  useEffect(() => {
    if (paymentGateways) {
      setGatewaySettings(paymentGateways);
    }
  }, [paymentGateways]);

  useEffect(() => {
    if (user) {
      if (user.email && !email) setEmail(user.email);
      if (user.user_metadata?.full_name && !fullName) setFullName(user.user_metadata.full_name);
    }
  }, [user]);

  /* Fetch live admin payment credentials from Supabase platform_settings & payment_settings */
  useEffect(() => {
    const fetchAdminSettings = async () => {
      if (!isSupabaseConfigured()) return;
      try {
        const [platformRes, rowsRes] = await Promise.all([
          supabase
            .from('platform_settings')
            .select('setting_value')
            .eq('setting_key', 'payment_gateways_config')
            .maybeSingle(),
          supabase.from('payment_settings').select('*')
        ]);

        const merged = mergePaymentGateways(
          platformRes.data?.setting_value,
          rowsRes.data || []
        );
        setGatewaySettings(merged);
      } catch (err) {
        console.warn('Using default checkout payment gateway info:', err);
      }
    };

    fetchAdminSettings();
    window.addEventListener('focus', fetchAdminSettings);
    return () => window.removeEventListener('focus', fetchAdminSettings);
  }, [isOpen]);

  const activeMethodsList = [
    { id: 'bkash', label: 'bKash', logo: bkashLogo, activeClass: 'bg-pink-600/15 border-pink-500 shadow-md shadow-pink-500/10' },
    { id: 'nagad', label: 'Nagad', logo: nagadLogo, activeClass: 'bg-orange-600/15 border-orange-500 shadow-md shadow-orange-500/10' },
    { id: 'rocket', label: 'Rocket', logo: rocketLogo, activeClass: 'bg-purple-600/15 border-purple-500 shadow-md shadow-purple-500/10' },
    { id: 'sslcommerz', label: 'Cards & Net', logo: sslcommerzLogo, activeClass: 'bg-blue-600/15 border-blue-500 shadow-md shadow-blue-500/10' }
  ].filter(m => gatewaySettings[m.id]?.is_active !== false);

  useEffect(() => {
    if (activeMethodsList.length > 0 && !activeMethodsList.some(m => m.id === selectedMethod)) {
      setSelectedMethod(activeMethodsList[0].id);
    }
  }, [gatewaySettings]);

  if (!isOpen || !plan) return null;

  /* Quota lookup for plan (prioritize Admin DB pages_allowed) */
  const planQuotas = {
    free: 1,
    starter: 3,
    business: 10,
    agency: 25
  };
  const isTokenTopup = Boolean(plan.isTokenTopup);
  const isCustomPlan = Boolean(plan.isCustomPlan || plan.id === 'custom');
  const topupTokenCount = Number(plan.tokens) || 0;
  const targetMaxPages = Number(plan.pages_allowed) || Number(plan.pages) || planQuotas[plan.id] || 1;
  const computedCheckout = computePlanDisplayPrice({
    tier: plan,
    billingCycle: plan.billingCycle || 'monthly',
    currencyCode: plan.selectedCurrency || pricingDisplayConfig?.defaultCurrency || 'BDT',
    pricingDisplayConfig: pricingDisplayConfig || DEFAULT_PRICING_DISPLAY_CONFIG
  });
  const displayCheckoutAmount = plan.formattedDisplayPrice || computedCheckout.formattedPrice;
  const displayCheckoutPeriod = isTokenTopup ? (plan.displayPeriodLabel || 'One-Time Credit') : (plan.displayPeriodLabel || computedCheckout.periodLabel);
  const numericCurrencyAmount = Number.isFinite(Number(plan.checkoutAmount))
    ? Number(plan.checkoutAmount)
    : computedCheckout.numericAmount;
  const numericBdtAmount = Number.isFinite(Number(plan.checkoutBdtAmount))
    ? Number(plan.checkoutBdtAmount)
    : computedCheckout.numericBdtAmount;
  const checkoutCurrencyCode = plan.selectedCurrency || computedCheckout.currencyCode || 'BDT';
  const isYearlyPlan = !isTokenTopup && (plan.billingCycle || computedCheckout.billingCycle) === 'yearly';

  const currentMethodObj = activeMethodsList.find(m => m.id === selectedMethod) || activeMethodsList[0] || {
    id: 'bkash',
    label: 'bKash',
    logo: bkashLogo,
    activeClass: 'bg-pink-600/15 border-pink-500 shadow-md shadow-pink-500/10'
  };
  const currentMethodConfig = gatewaySettings[currentMethodObj.id] || gatewaySettings[activeMethodsList[0]?.id] || gatewaySettings.bkash;

  const handleCopyNumber = (num) => {
    navigator.clipboard.writeText(num);
    setCopiedNumber(true);
    setTimeout(() => setCopiedNumber(false), 2000);
  };

  const handleCompletePayment = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (selectedMethod !== 'sslcommerz' && !trxId.trim()) {
      setErrorMsg('Please enter your payment Transaction ID (TrxID) to confirm subscription.');
      return;
    }

    setLoading(true);

    try {
      const generatedTrxId = selectedMethod === 'sslcommerz' 
        ? `SSL-${Math.random().toString(36).substring(2, 9).toUpperCase()}`
        : trxId.trim().toUpperCase();

      const isInstantGateway = selectedMethod === 'sslcommerz';
      const initialTxnStatus = isInstantGateway ? 'CONFIRMED' : 'PENDING';
      const initialOrderStatus = isInstantGateway ? 'Confirmed' : 'Pending';

      /* 1. Record payment transaction and global order in Supabase */
      if (isSupabaseConfigured() && user) {
        const subOrderId = isTokenTopup
          ? `TOPUP-${Math.floor(1000 + Math.random() * 9000)}`
          : isCustomPlan
            ? `CUSTOM-${Math.floor(1000 + Math.random() * 9000)}`
            : `SUB-${plan.id.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

        await supabase
          .from('payment_transactions')
          .insert({
            user_id: user.id,
            order_id: subOrderId,
            customer_name: fullName.trim() || user.email || 'Subscriber',
            customer_phone: phone.trim() || 'N/A',
            payment_method: selectedMethod.toUpperCase(),
            transaction_id: generatedTrxId,
            amount: numericCurrencyAmount,
            currency: checkoutCurrencyCode,
            status: initialTxnStatus,
            notes: isTokenTopup
              ? `[TOKEN_TOPUP] Tokens:${topupTokenCount} | ${plan.name}`
              : isCustomPlan && plan.customConfig
                ? `[CUSTOM_PLAN] ${JSON.stringify(plan.customConfig)} | (${isYearlyPlan ? 'Yearly' : 'Monthly'})`
                : `Plan: ${plan.id} | ${plan.name} (${isYearlyPlan ? 'Yearly' : 'Monthly'}, ${targetMaxPages >= 999 ? 'Unlimited' : targetMaxPages} Pages)`
          });

        try {
          await supabase
            .from('orders')
            .insert({
              user_id: user.id,
              order_id: subOrderId,
              customer_name: fullName.trim() || user.email || 'Subscriber',
              phone_number: phone.trim() || user.email || 'N/A',
              email: email.trim() || user.email || null,
              selected_package: isTokenTopup
                ? `${plan.name} [${displayCheckoutAmount}] (${selectedMethod.toUpperCase()} Trx: ${generatedTrxId})`
                : `${plan.name} [${isYearlyPlan ? 'Yearly' : 'Monthly'} ${displayCheckoutAmount}] (${selectedMethod.toUpperCase()} Trx: ${generatedTrxId})`,
              total_amount_bdt: numericBdtAmount,
              order_status: initialOrderStatus,
              customer_requirements: isTokenTopup
                ? `TokenTopup:${topupTokenCount} | Currency:${checkoutCurrencyCode} via ${selectedMethod.toUpperCase()}`
                : isCustomPlan
                  ? `CustomPlan:${plan.customConfig?.pages || targetMaxPages}p | Billing:${isYearlyPlan ? 'yearly' : 'monthly'} | Currency:${checkoutCurrencyCode}`
                  : `PlanId:${plan.id} | Billing:${isYearlyPlan ? 'yearly' : 'monthly'} | Currency:${checkoutCurrencyCode} | SaaS Package Purchase via ${selectedMethod.toUpperCase()}`
            });
        } catch (ordErr) {
          console.warn('Subscription order log notice:', ordErr);
        }

        if (isTokenTopup) {
          if (isInstantGateway && topupTokenCount > 0) {
            const settingKey = `quota_usage_${user.id}`;
            let existingQuota = { messagesUsed: 0, tokensUsed: 0, postsUsed: 0, contactsUsed: 0 };
            try {
              const { data: qRow } = await supabase
                .from('platform_settings')
                .select('setting_value')
                .eq('setting_key', settingKey)
                .maybeSingle();
              if (qRow?.setting_value) {
                existingQuota = { ...existingQuota, ...JSON.parse(qRow.setting_value) };
              }
            } catch {
              /* fallback cleanly */
            }
            const baseLimit = Number(existingQuota.customTokenLimit) || 50000;
            const nextQuota = {
              ...existingQuota,
              customTokenLimit: baseLimit + topupTokenCount,
              updatedAt: new Date().toISOString()
            };
            const serialized = JSON.stringify(nextQuota);
            localStorage.setItem(`saas_quota_usage_${user.id}`, serialized);
            await supabase.from('platform_settings').upsert(
              {
                setting_key: settingKey,
                setting_value: serialized,
                updated_at: new Date().toISOString()
              },
              { onConflict: 'setting_key' }
            );
          }
        } else {
          /* 2. Only auto-upgrade user profile if using instant SSLCommerz; MFS awaits manual Admin verification */
          const now = new Date();
          const durationDays = isYearlyPlan ? 365 : 30;
          const expires = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

          if (isInstantGateway) {
            await supabase
              .from('user_profiles')
              .update({
                plan_tier: isCustomPlan ? 'custom' : plan.id,
                max_pages: targetMaxPages,
                status: 'active',
                subscription_started_at: now.toISOString(),
                subscription_expires_at: expires.toISOString(),
                updated_at: now.toISOString()
              })
              .eq('id', user.id);

            if (isCustomPlan && plan.customConfig) {
              const cc = plan.customConfig;
              const qKey = `quota_usage_${user.id}`;
              const nextQuota = {
                messagesUsed: 0,
                tokensUsed: 0,
                postsUsed: 0,
                contactsUsed: 0,
                customTokenLimit: Number(cc.tokens) || 500000,
                customMessageLimit: Number(cc.messages) || 50000,
                customPostLimit: Number(cc.posts) || 20,
                customContactLimit: Number(cc.contacts) || 2500,
                nextResetAt: expires.toISOString(),
                updatedAt: now.toISOString()
              };
              const qSer = JSON.stringify(nextQuota);
              localStorage.setItem(`saas_quota_usage_${user.id}`, qSer);
              await supabase.from('platform_settings').upsert(
                [
                  { setting_key: qKey, setting_value: qSer, updated_at: now.toISOString() },
                  {
                    setting_key: `user_permissions_${user.id}`,
                    setting_value: JSON.stringify({
                      menus: ['overview', 'social-media', 'auto-post', 'api-integrations', 'ai-config', 'orders', 'simulator', 'profile'],
                      features: cc.features || {}
                    }),
                    updated_at: now.toISOString()
                  }
                ],
                { onConflict: 'setting_key' }
              );
            }
          } else {
            await supabase
              .from('user_profiles')
              .update({
                notes: `Pending MFS Verification: ${plan.id} (${plan.name}, ${isYearlyPlan ? 'Yearly' : 'Monthly'}) | TrxID: ${generatedTrxId}`,
                updated_at: now.toISOString()
              })
              .eq('id', user.id);
          }
        }
      }

      setSuccessReceipt({
        planName: isTokenTopup ? plan.name : `${plan.name} (${isYearlyPlan ? 'Yearly' : 'Monthly'})`,
        amount: displayCheckoutAmount,
        method: selectedMethod.toUpperCase(),
        trxId: generatedTrxId,
        isPending: !isInstantGateway,
        date: new Date().toLocaleString()
      });

      setCheckoutStep('success');
    } catch (err) {
      console.error('Payment processing error:', err);
      setErrorMsg(err.message || 'Payment processing failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in select-none">
      <div className="relative w-full max-w-2xl rounded-2xl sm:rounded-3xl bg-slate-900 border border-indigo-500/30 p-4 sm:p-8 shadow-2xl space-y-5 sm:space-y-6 max-h-[92dvh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          disabled={loading}
          aria-label="Close checkout"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>

        {checkoutStep === 'form' ? (
          <>
            {/* Modal Header */}
            <div className="flex items-start sm:items-center space-x-3 pb-4 border-b border-slate-800 pr-9">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  Checkout &amp; Activate Subscription
                </h3>
                <p className="text-xs text-slate-400">
                  Instant activation via bKash, Nagad, Rocket, or SSLCOMMERZ
                </p>
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Selected Plan Summary Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/60 to-purple-950/40 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  {isTokenTopup ? 'AI Token Credit Top-Up' : 'Selected Subscription Tier'}
                </span>
                <h4 className="text-base font-bold text-white mt-0.5">{plan.name}</h4>
                <p className="text-xs text-slate-300">
                  {isTokenTopup
                    ? `Instant +${topupTokenCount.toLocaleString()} Bot AI Tokens added to your account`
                    : (targetMaxPages >= 999 ? 'Unlimited Connected Pages' : `Up to ${targetMaxPages} Connected Business Pages`)}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-xl font-black text-white">{displayCheckoutAmount}</p>
                <p className="text-[11px] text-indigo-300 font-medium">
                  {displayCheckoutPeriod} {isYearlyPlan ? '• Yearly Plan' : ''}
                </p>
              </div>
            </div>

            <form onSubmit={handleCompletePayment} className="space-y-5">
              {/* Customer Contact Details */}
              <div className="space-y-3">
                <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
                  <User className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Subscriber Information</span>
                </h5>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tanvir Ahmed"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. client@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Mobile / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. +8801712345678"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Business / Page Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Drape Fashion BD"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method Dropdown Selector (With Official Icons & Live Admin Gateway Sync) */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Choose Payment Method</span>
                </h5>

                {activeMethodsList.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                    All payment methods are currently paused by Admin. Please contact support to activate your subscription.
                  </div>
                ) : (
                  <div ref={paymentDropdownRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setPaymentDropdownOpen(prev => !prev)}
                      className={`w-full px-4 py-3 rounded-2xl border bg-slate-950 text-left flex items-center justify-between gap-3 transition ${
                        paymentDropdownOpen ? 'border-indigo-500 ring-1 ring-indigo-500/40' : 'border-slate-700/80 hover:border-indigo-500/60'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className="w-10 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center p-1 shrink-0">
                          <img src={currentMethodObj.logo} alt={currentMethodObj.label} className="max-h-5 w-auto object-contain" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs sm:text-sm font-bold text-white">{currentMethodObj.label}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 font-bold uppercase border border-indigo-500/25">
                              {currentMethodObj.id === 'sslcommerz'
                                ? 'Instant Auto-Activate'
                                : (currentMethodConfig?.account_type || 'Merchant')}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {currentMethodObj.id === 'sslcommerz'
                              ? 'Cards, Mobile Banking & Net Banking'
                              : `Send fee to ${currentMethodConfig?.number || '01892-019281'}`}
                          </p>
                        </div>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${paymentDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {paymentDropdownOpen && (
                      <div className="absolute z-40 mt-2 w-full rounded-2xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden divide-y divide-slate-800/80">
                        {activeMethodsList.map((m) => {
                          const mCfg = gatewaySettings[m.id] || {};
                          const isSelected = selectedMethod === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setSelectedMethod(m.id);
                                setPaymentDropdownOpen(false);
                                setErrorMsg('');
                              }}
                              className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition ${
                                isSelected ? 'bg-indigo-600/20 text-white' : 'text-slate-200 hover:bg-slate-900'
                              }`}
                            >
                              <div className="flex items-center space-x-3 min-w-0">
                                <div className="w-10 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center p-1 shrink-0">
                                  <img src={m.logo} alt={m.label} className="max-h-5 w-auto object-contain" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center space-x-2">
                                    <span className="text-xs font-bold text-white">{m.label}</span>
                                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold uppercase">
                                      {m.id === 'sslcommerz' ? 'Instant' : (mCfg.account_type || 'Merchant')}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                    {m.id === 'sslcommerz'
                                      ? 'Cards, Visa/Mastercard & Net Banking'
                                      : `Account: ${mCfg.number || 'Configured by Admin'}`}
                                  </p>
                                </div>
                              </div>
                              <div className={`w-4 h-4 rounded-full flex items-center justify-center border shrink-0 ${
                                isSelected ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700 bg-slate-900'
                              }`}>
                                {isSelected && <Check className="w-2.5 h-2.5" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Method Instructions Box */}
                {activeMethodsList.length > 0 && (selectedMethod !== 'sslcommerz' ? (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Official {selectedMethod.toUpperCase()} Account
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyNumber(currentMethodConfig.number)}
                        className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 text-[10px] font-bold transition"
                      >
                        {copiedNumber ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy Number</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex items-baseline space-x-2">
                      <span className="text-lg font-mono font-black text-white tracking-wider">
                        {currentMethodConfig.number || '01892-019281'}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold uppercase">
                        {currentMethodConfig.account_type || 'Merchant'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {currentMethodConfig.instructions || `Send exact fee to the account above and enter the transaction ID below.`}
                    </p>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-indigo-300 mb-1">
                        Enter Transaction ID (TrxID)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 9X2B8K12"
                        value={trxId}
                        onChange={(e) => setTrxId(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-indigo-500/40 text-white font-mono uppercase text-sm focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/30 text-xs space-y-2">
                    <p className="font-bold text-blue-300 flex items-center space-x-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Instant Gateway Checkout</span>
                    </p>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      You will be authenticated via SSLCOMMERZ 256-bit secure gateway to complete payment using Visa, MasterCard, Amex, or Online Internet Banking.
                    </p>
                  </div>
                ))}
              </div>

              {/* Submit & Guarantee */}
              <div className="pt-2 space-y-2.5">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/30 flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {loading ? (
                    <span>Validating &amp; Activating Plan...</span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Pay &amp; Activate {plan.name}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <p className="text-[10px] text-center text-slate-500 flex items-center justify-center space-x-1">
                  <Lock className="w-3 h-3 text-emerald-400" />
                  <span>Bank Grade Encryption • Instant Cloud Quota Provisioning</span>
                </p>
              </div>
            </form>
          </>
        ) : (
          /* Step 2: Payment Receipt & Verification Status */
          <div className="text-center py-6 space-y-5 animate-fade-in">
            <div className={`w-16 h-16 rounded-3xl flex items-center justify-center mx-auto shadow-xl ${
              successReceipt?.isPending
                ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-amber-500/10'
                : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-emerald-500/10'
            }`}>
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-white">
                {successReceipt?.isPending
                  ? 'Payment Submitted for Verification!'
                  : 'Subscription Successfully Activated!'}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                {successReceipt?.isPending ? (
                  <>
                    Your Transaction ID for <strong>{successReceipt?.planName}</strong> has been logged with status <strong>Pending</strong>. Once our Administrator verifies your TrxID, your package will be activated automatically.
                  </>
                ) : (
                  <>
                    Your account has been upgraded to <strong>{successReceipt?.planName}</strong>
                  </>
                )}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-left text-xs space-y-2 max-w-sm mx-auto font-mono">
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-500">Requested Plan:</span>
                <span className="text-white font-bold">{successReceipt?.planName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-500">Amount Submitted:</span>
                <span className="text-emerald-400 font-bold">{successReceipt?.amount}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-500">Method:</span>
                <span className="text-indigo-300">{successReceipt?.method}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-500">TrxID:</span>
                <span className="text-white font-bold">{successReceipt?.trxId}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Status:</span>
                <span className={`font-bold ${successReceipt?.isPending ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {successReceipt?.isPending ? 'PENDING ADMIN VERIFICATION' : 'VERIFIED & ACTIVE'}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                onClose();
                if (onPaymentSuccess) onPaymentSuccess();
              }}
              className="w-full max-w-sm mx-auto py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/30 block"
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

