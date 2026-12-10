import React, { useState, useEffect } from 'react';
import { Bot, LogOut, ShieldCheck, ShieldAlert, AlertCircle, Sparkles, Sun, Moon, Menu, X } from 'lucide-react';
import { getLocalQuotaUsage, fetchSupabaseQuotaUsage, getEffectiveUserQuota } from '../../lib/knowledgeLibrary';

export default function AdminNavbar({
  user,
  userProfile = null,
  theme = 'dark',
  onToggleTheme,
  isMobileSidebarOpen = false,
  onToggleMobileSidebar,
  onLogout,
  onGoToLanding
}) {
  const isDark = theme === 'dark';
  const userId = user?.id || userProfile?.id || 'default';
  const [usageState, setUsageState] = useState(() => getLocalQuotaUsage(userId));

  useEffect(() => {
    let isMounted = true;
    fetchSupabaseQuotaUsage(userId).then((fresh) => {
      if (isMounted && fresh) setUsageState(fresh);
    });
    const handleQuotaEvent = (e) => {
      if (isMounted && (!e.detail?.userId || e.detail.userId === userId)) {
        setUsageState(e.detail?.usage || getLocalQuotaUsage(userId));
      }
    };
    window.addEventListener('saas-quota-updated', handleQuotaEvent);
    return () => {
      isMounted = false;
      window.removeEventListener('saas-quota-updated', handleQuotaEvent);
    };
  }, [userId]);

  const effectiveQuota = getEffectiveUserQuota(userProfile, usageState);
  const resetDateFormatted = effectiveQuota.nextResetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });

  const isUserSuspended = userProfile?.status === 'suspended';
  const expiresAt = userProfile?.subscription_expires_at 
    ? new Date(userProfile.subscription_expires_at) 
    : userProfile?.created_at 
      ? new Date(new Date(userProfile.created_at).getTime() + 30 * 24 * 60 * 60 * 1000)
      : null;
  const isSubscriptionExpired = expiresAt ? (new Date() > expiresAt) : false;
  const isFreeTrial = (userProfile?.plan_tier || 'free').toLowerCase() === 'free';
  const isFreeTrialExpired = isFreeTrial && isSubscriptionExpired;

  return (
    <header className="h-14 sm:h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 backdrop-blur px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-40 shrink-0">
      <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
        {onToggleMobileSidebar && (
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-label={isMobileSidebarOpen ? 'Close dashboard menu' : 'Open dashboard menu'}
            aria-expanded={isMobileSidebarOpen}
            className="md:hidden w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 transition"
          >
            {isMobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        )}

        <button onClick={onGoToLanding} className="flex items-center space-x-2 sm:space-x-2.5 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
            <Bot className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <span className="font-bold text-slate-900 dark:text-white tracking-tight text-base sm:text-lg truncate">
            SKz<span className="text-indigo-600 dark:text-indigo-400">BOT</span>{' '}
            <span className="hidden sm:inline text-slate-500 dark:text-slate-300 font-semibold text-base">Dashboard</span>
          </span>
        </button>

        <span className="hidden lg:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-medium ml-2 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>RLS Protected</span>
        </span>

        {effectiveQuota.isTokenExhausted ? (
          <span className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold border border-rose-500/30 ml-2 animate-pulse shrink-0" title={`Token Limit Reset Date: ${resetDateFormatted}`}>
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Token Limit Exhausted (Resets {resetDateFormatted})</span>
          </span>
        ) : (
          <span className="hidden lg:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 text-xs font-semibold border border-purple-500/30 ml-2 shrink-0" title={`Next Reset: ${resetDateFormatted}`}>
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>{effectiveQuota.tokensRemaining.toLocaleString()} Tokens Left (Resets {resetDateFormatted})</span>
          </span>
        )}

        {isUserSuspended ? (
          <span className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold border border-rose-500/30 ml-2 animate-pulse shrink-0">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Account Suspended</span>
          </span>
        ) : isFreeTrialExpired ? (
          <span className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30 ml-2 shrink-0">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Free Trial Expired</span>
          </span>
        ) : isSubscriptionExpired ? (
          <span className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30 ml-2 shrink-0">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Subscription Expired</span>
          </span>
        ) : null}
      </div>

      <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-300 active:scale-95 ${
              isDark
                ? 'bg-white/5 hover:bg-white/15 border-white/15 text-amber-300'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-indigo-600 shadow-sm'
            }`}
          >
            <Sun
              className={`w-4 h-4 transition-all duration-300 ${
                isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
              }`}
            />
            <Moon
              className={`w-4 h-4 absolute transition-all duration-300 ${
                isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
              }`}
            />
          </button>
        )}

        <div className="text-right hidden sm:block">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">{user?.email || 'user@example.com'}</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">UID: {user?.id?.slice(0, 8)}...</p>
        </div>

        <button
          onClick={onLogout}
          aria-label="Log Out"
          className="inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 sm:py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950 border border-slate-200 dark:border-transparent dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-white text-xs font-semibold transition"
          title="Log Out"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Log Out</span>
        </button>
      </div>
    </header>
  );
}

