import React, { useEffect, useState } from 'react';
import { Bot, ArrowRight, Sun, Moon, Menu, X } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

export default function Navbar({
  onOpenAuth,
  onGoToDashboard,
  user,
  brand = DEFAULT_LANDING_CONFIG.brand,
  showFaqNav = true,
  faqNavLabel = 'FAQ',
  theme = 'dark',
  onToggleTheme
}) {
  const b = { ...DEFAULT_LANDING_CONFIG.brand, ...(brand || {}) };
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const scrollToTop = () => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (e, sectionId) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isDark = theme === 'dark';

  return (
    <>
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-out ${
        scrolled ? 'pt-2.5 sm:pt-3 px-3 sm:px-6' : 'pt-0 px-0'
      }`}
    >
      <div
        className={`mx-auto flex items-center justify-between transition-all duration-300 ease-out ${
          scrolled
            ? 'max-w-5xl h-14 sm:h-16 px-3.5 sm:px-6 rounded-full border backdrop-blur-xl bg-white/92 border-slate-200/90 shadow-[0_12px_36px_rgba(15,23,42,0.12)] dark:bg-[#090d1a]/92 dark:border-white/10 dark:shadow-[0_14px_45px_rgba(0,0,0,0.65)]'
            : 'max-w-7xl h-16 sm:h-20 px-4 sm:px-6 lg:px-8 rounded-none border-b border-transparent bg-transparent'
        }`}
      >
        {/* Brand Link with Smooth Scroll to Top */}
        <button
          onClick={scrollToTop}
          className="flex items-center space-x-2.5 sm:space-x-3 group text-left focus:outline-none shrink-0"
          title="Back to Top"
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <Bot className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
          </div>
          <span className="text-base sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white transition-colors">
            {b.firstWord}
            {b.accentWord && b.accentWord !== 'BOT' ? ' ' : ''}
            <span className="text-indigo-600 dark:text-indigo-400">{b.accentWord}</span>
          </span>
        </button>

        {/* Smooth Scroll Navigation Links (Desktop) */}
        <nav aria-label="Primary" className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-600 dark:text-slate-300">
          <a
            href="#pricing"
            onClick={(e) => scrollToSection(e, 'pricing')}
            className="hover:text-slate-950 dark:hover:text-white transition-colors"
          >
            {b.navPricing || 'Pricing'}
          </a>
          <a
            href="#features"
            onClick={(e) => scrollToSection(e, 'features')}
            className="hover:text-slate-950 dark:hover:text-white transition-colors"
          >
            {b.navFeatures || 'Features'}
          </a>
          <a
            href="#how-it-works"
            onClick={(e) => scrollToSection(e, 'how-it-works')}
            className="hover:text-slate-950 dark:hover:text-white transition-colors"
          >
            {b.navHowItWorks || 'How It Works'}
          </a>
          {showFaqNav && (
            <a
              href="#faq"
              onClick={(e) => scrollToSection(e, 'faq')}
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              {faqNavLabel || 'FAQ'}
            </a>
          )}
        </nav>

        {/* Right Controls: Theme Toggle + Auth/Dashboard + Mobile Hamburger */}
        <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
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

          {user ? (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onGoToDashboard();
              }}
              className={`inline-flex items-center space-x-1.5 sm:space-x-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition shadow-lg shadow-indigo-600/30 ${
                scrolled ? 'rounded-full' : 'rounded-xl'
              }`}
            >
              <span>{b.dashboardLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          ) : (
            <>
              <button
                onClick={() => onOpenAuth('login')}
                className="hidden sm:inline-flex text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white transition px-3 sm:px-4 py-2"
              >
                {b.loginLabel}
              </button>
              <button
                onClick={() => onOpenAuth('signup')}
                className={`inline-flex items-center space-x-1.5 px-3 sm:px-5 py-2 sm:py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition shadow-lg shadow-indigo-600/30 ${
                  scrolled ? 'rounded-full' : 'rounded-xl'
                }`}
              >
                <span className="hidden sm:inline">{b.ctaLabel}</span>
                <span className="sm:hidden">Start Free</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </>
          )}

          {/* Mobile Hamburger Menu Toggle (< md) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-site-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`md:hidden w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
              isDark
                ? 'bg-white/5 hover:bg-white/15 border-white/15 text-slate-200'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
            }`}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

    </header>

      {/* Full-Screen Mobile Navigation Menu (< md) */}
      {mobileMenuOpen && (
        <div
          id="mobile-site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
          className={`md:hidden fixed inset-0 z-[70] h-[100dvh] w-full flex flex-col justify-between overflow-y-auto px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] backdrop-blur-2xl animate-fade-in ${
            isDark
              ? 'bg-[#050814]/98 text-slate-100'
              : 'bg-slate-50/98 text-slate-900'
          }`}
        >
          {/* Ambient Top Accent Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[320px] h-[220px] rounded-full bg-indigo-600/20 blur-[110px]"
          />

          {/* Top Bar Inside Fullscreen Menu */}
          <div className="relative z-10 flex items-center justify-between h-14 border-b border-slate-200/80 dark:border-white/10 pb-3 shrink-0">
            <button
              type="button"
              onClick={scrollToTop}
              className="flex items-center space-x-2.5 text-left focus:outline-none"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {b.firstWord}
                {b.accentWord && b.accentWord !== 'BOT' ? ' ' : ''}
                <span className="text-indigo-600 dark:text-indigo-400">{b.accentWord}</span>
              </span>
            </button>

            <div className="flex items-center space-x-2.5">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className={`relative w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 active:scale-95 ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/15 border-white/15 text-amber-300'
                    : 'bg-white hover:bg-slate-100 border-slate-300 text-indigo-600 shadow-sm'
                }`}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-colors ${
                  isDark
                    ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                    : 'bg-slate-200/80 hover:bg-slate-300 border-slate-300 text-slate-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Fullscreen Navigation Links */}
          <nav aria-label="Mobile Navigation" className="relative z-10 flex-1 flex flex-col justify-center py-8 space-y-2">
            {[
              { id: 'pricing', label: b.navPricing || 'Pricing' },
              { id: 'features', label: b.navFeatures || 'Features' },
              { id: 'how-it-works', label: b.navHowItWorks || 'How It Works' },
              ...(showFaqNav ? [{ id: 'faq', label: faqNavLabel || 'FAQ' }] : []),
              { id: 'contact', label: 'Contact' }
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => scrollToSection(e, item.id)}
                className={`group flex items-center justify-between px-4 py-4 rounded-2xl text-2xl font-bold tracking-tight transition ${
                  isDark
                    ? 'text-slate-100 hover:bg-white/5 hover:text-indigo-300'
                    : 'text-slate-900 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >
                <span>{item.label}</span>
                <ArrowRight className="w-5 h-5 text-indigo-500 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition" />
              </a>
            ))}
          </nav>

          {/* Bottom Full-Width Auth / Dashboard Actions */}
          <div className="relative z-10 pt-5 border-t border-slate-200/80 dark:border-white/10 shrink-0 space-y-3">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGoToDashboard();
                }}
                className="w-full py-4 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-base inline-flex items-center justify-center space-x-2 shadow-xl shadow-indigo-600/30 transition"
              >
                <span>{b.dashboardLabel}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="w-full py-3.5 px-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold inline-flex items-center justify-center space-x-2 transition shadow-xl shadow-indigo-600/30"
                >
                  <span>{b.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('login');
                  }}
                  className={`w-full py-3.5 px-5 rounded-2xl border text-sm font-bold transition ${
                    isDark
                      ? 'border-white/15 bg-white/5 text-slate-100 hover:bg-white/10'
                      : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {b.loginLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
