import React, { useState, useEffect, useRef } from 'react';
import { X, Lock, Mail, User, AlertCircle, CheckCircle2, Sparkles, KeyRound, Crown, ArrowLeft, ChevronDown, Check, Sliders } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { DEFAULT_PACKAGES } from '../../lib/landingContent';

export default function AuthModal({ 
  isOpen, 
  onClose, 
  initialMode = 'login', 
  initialPlan = 'free',
  livePackages = null,
  onOpenCustomPlan = null,
  onAuthSuccess 
}) {
  const [mode, setMode] = useState(initialMode); /* 'login' | 'signup' | 'forgot' */
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedPlan, setSelectedPlan] = useState(initialPlan || 'free');
  const [tierDropdownOpen, setTierDropdownOpen] = useState(false);
  const tierDropdownRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const handleOutsideTier = (ev) => {
      if (tierDropdownRef.current && !tierDropdownRef.current.contains(ev.target)) {
        setTierDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideTier);
    return () => document.removeEventListener('mousedown', handleOutsideTier);
  }, []);

  useEffect(() => {
    setMode(initialMode);
    setSelectedPlan(initialPlan || 'free');
    setTierDropdownOpen(false);
    setErrorMsg('');
    setSuccessMsg('');
  }, [initialMode, initialPlan, isOpen]);

  if (!isOpen) return null;

  const activePackagesList = Array.isArray(livePackages) && livePackages.length > 0 ? livePackages : DEFAULT_PACKAGES;
  const planOptions = activePackagesList.map((pkg) => ({
    id: pkg.id,
    name: pkg.name,
    pages: Number(pkg.pages_allowed) || 1,
    price: pkg.price_bdt || '৳0'
  }));

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim()) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }

    setLoading(true);
    try {
      if (isSupabaseConfigured()) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin
        });
        if (error) throw error;
        setSuccessMsg(`A password reset link has been dispatched to ${email}. Please check your inbox or spam folder.`);
      } else {
        setSuccessMsg(`Password reset link dispatched to ${email} (Demo mode).`);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to dispatch reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Password and Confirm Password do not match.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
    }

    setLoading(true);

    if (!isSupabaseConfigured()) {
      /* Local demo fallback */
      setTimeout(() => {
        setLoading(false);
        onAuthSuccess({
          id: 'demo-user-12345',
          email: email || 'demo@skzbot.com',
          user_metadata: { name: fullName || 'Demo Entrepreneur', plan_tier: selectedPlan }
        });
        onClose();
      }, 500);
      return;
    }

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              plan_tier: selectedPlan
            }
          }
        });
        if (error) throw error;

        /* Auto sync into public.user_profiles and global orders/leads */
        const planMeta = planOptions.find(p => p.id === selectedPlan) || planOptions[0];
        const maxPages = Number(planMeta.pages) || 1;
        const planPriceNum = Number(String(planMeta.price).replace(/[^0-9]/g, '')) || 0;

        if (data.user) {
          try {
            await supabase.from('user_profiles').upsert({
              id: data.user.id,
              email: data.user.email,
              full_name: fullName.trim(),
              role: 'user',
              plan_tier: selectedPlan,
              max_pages: maxPages,
              status: 'active',
              updated_at: new Date().toISOString()
            });

            /* Also log new user signup (including Free Trial) into global orders & leads */
            await supabase.from('orders').insert({
              user_id: data.user.id,
              order_id: `SIGNUP-${selectedPlan.toUpperCase()}-${data.user.id.slice(0, 5).toUpperCase()}`,
              customer_name: fullName.trim() || data.user.email.split('@')[0],
              phone_number: data.user.email,
              email: data.user.email,
              selected_package: `${planMeta.name} (${selectedPlan === 'free' ? '1 Month Free Trial' : 'SaaS Subscription'})`,
              total_amount_bdt: selectedPlan === 'free' ? 0 : planPriceNum,
              order_status: selectedPlan === 'free' ? 'Free Trial Active' : 'Pending Payment',
              customer_requirements: 'Platform Account Registration'
            });
          } catch (profileErr) {
            console.warn('Profile sync fallback notice:', profileErr);
          }
        }

        setSuccessMsg('Account created successfully!');
        if (data.session) {
          onAuthSuccess(data.user);
          onClose();
        } else {
          setSuccessMsg('Account created! Please check your email to verify your address or sign in below.');
          setMode('login');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error) throw error;

        /* Ensure signed-in user exists in user_profiles */
        if (data.user) {
          try {
            const { data: existingProfile } = await supabase
              .from('user_profiles')
              .select('id')
              .eq('id', data.user.id)
              .maybeSingle();

            if (!existingProfile) {
              await supabase.from('user_profiles').upsert({
                id: data.user.id,
                email: data.user.email,
                full_name: data.user.user_metadata?.full_name || data.user.email.split('@')[0],
                role: 'user',
                plan_tier: 'free',
                max_pages: 1,
                status: 'active',
                updated_at: new Date().toISOString()
              });
            }
          } catch (syncErr) {
            console.warn('Login profile check notice:', syncErr);
          }
        }

        onAuthSuccess(data.user);
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-8 shadow-2xl max-h-[92dvh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-6">
          <h3 className="text-2xl font-bold text-white tracking-tight">
            {mode === 'signup' 
              ? 'Create Your Account' 
              : mode === 'forgot' 
                ? 'Reset Your Password' 
                : 'Welcome Back'}
          </h3>
          <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
            {mode === 'signup'
              ? 'Start automating your social inquiries and leads in minutes'
              : mode === 'forgot'
                ? 'Enter your account email to receive a password recovery link'
                : 'Log in to manage your connected pages and AI sales bot'}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* FORGOT PASSWORD FORM */}
        {mode === 'forgot' ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/30 disabled:opacity-50"
            >
              {loading ? 'Sending Link...' : 'Dispatch Reset Link'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="w-full flex items-center justify-center space-x-1.5 text-xs text-slate-400 hover:text-white pt-2 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sign In</span>
            </button>
          </form>
        ) : (
          /* LOGIN OR SIGNUP FORM */
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Tanvir Ahmed"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs transition"
                    />
                  </div>
                </div>

                {/* Custom-Themed Subscription Tier Dropdown */}
                <div ref={tierDropdownRef} className="relative">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2 flex items-center justify-between">
                    <span>Initial Subscription Tier</span>
                    <span className="text-indigo-400 font-bold capitalize">
                      {planOptions.find(p => p.id === selectedPlan)?.name || 'Free Trial'}
                    </span>
                  </label>
                  {(() => {
                    const currentTier = planOptions.find(p => p.id === selectedPlan) || planOptions[0];
                    return (
                      <button
                        type="button"
                        onClick={() => setTierDropdownOpen((prev) => !prev)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-indigo-500/60 text-left flex items-center justify-between transition"
                      >
                        <div className="flex items-center space-x-2.5">
                          <Crown className="w-4 h-4 text-indigo-400 shrink-0" />
                          <div>
                            <span className="text-xs font-bold text-white block leading-tight">
                              {currentTier?.name || 'Free Trial'}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              {currentTier?.price} • {currentTier?.pages >= 999 ? 'Unlimited' : `${currentTier?.pages} page${currentTier?.pages > 1 ? 's' : ''}`}
                            </span>
                          </div>
                        </div>
                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${tierDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>
                    );
                  })()}

                  {tierDropdownOpen && (
                    <div className="absolute z-50 left-0 right-0 mt-1.5 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 space-y-1 max-h-64 overflow-y-auto">
                      {planOptions.map((opt) => {
                        const active = selectedPlan === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelectedPlan(opt.id);
                              setTierDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between transition ${
                              active ? 'bg-indigo-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <div>
                              <span className="text-xs block">{opt.name}</span>
                              <span className={`text-[10px] block ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                                {opt.price} • {opt.pages >= 999 ? 'Unlimited' : `${opt.pages} page${opt.pages > 1 ? 's' : ''}`}
                              </span>
                            </div>
                            {active && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                          </button>
                        );
                      })}

                      {onOpenCustomPlan && (
                        <button
                          type="button"
                          onClick={() => {
                            setTierDropdownOpen(false);
                            onClose && onClose();
                            onOpenCustomPlan();
                          }}
                          className="w-full px-3 py-2 rounded-lg text-left flex items-center justify-between bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition mt-1"
                        >
                          <div className="flex items-center space-x-2">
                            <Sliders className="w-3.5 h-3.5 text-amber-400" />
                            <div>
                              <span className="text-xs font-bold block">Custom Plan (Build Your Own)</span>
                              <span className="text-[10px] text-amber-200/80 block">Choose pages, contacts, AI tokens &amp; platforms</span>
                            </div>
                          </div>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 transition"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs transition"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-xs transition"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/30 disabled:opacity-50 mt-2"
            >
              {loading ? 'Processing...' : mode === 'signup' ? 'Create Account' : 'Sign In'}
            </button>
          </form>
        )}

        {/* Footer Mode Switcher */}
        {mode !== 'forgot' && (
          <div className="mt-6 text-center text-xs text-slate-400">
            {mode === 'signup' ? (
              <span>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="text-indigo-400 hover:text-indigo-300 font-bold transition ml-1"
                >
                  Sign In
                </button>
              </span>
            ) : (
              <span>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="text-indigo-400 hover:text-indigo-300 font-bold transition ml-1"
                >
                  Create Account
                </button>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
