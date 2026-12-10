import React from 'react';
import { ArrowRight, Calendar, CheckCircle2, Zap } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

export default function ContactCTASection({
  contactConfig = DEFAULT_LANDING_CONFIG.contactCta,
  onGetStarted
}) {
  const cfg = {
    ...DEFAULT_LANDING_CONFIG.contactCta,
    ...(contactConfig || {}),
    highlights: Array.isArray(contactConfig?.highlights)
      ? contactConfig.highlights
      : DEFAULT_LANDING_CONFIG.contactCta.highlights
  };

  if (cfg.visible === false) {
    return null;
  }

  const secondaryHref = String(cfg.secondaryCtaUrl || '').trim();
  const isExternalDemo = /^https?:\/\/|^mailto:|^tel:/i.test(secondaryHref);

  return (
    <section
      id="contact"
      className="py-14 sm:py-24 bg-slate-100/80 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800/80"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-2xl sm:rounded-3xl bg-white dark:bg-[#0b101d] border border-slate-200 dark:border-slate-800/90 px-5 py-9 sm:px-12 sm:py-16 text-center shadow-xl shadow-slate-200/60 dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[320px] sm:w-[520px] h-[180px] sm:h-[220px] bg-indigo-500/10 dark:bg-indigo-600/10 blur-[100px] rounded-full pointer-events-none" />

          <div className="relative z-10 max-w-3xl mx-auto">
            <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              {cfg.headlinePrefix}{' '}
              <span className="block sm:inline font-serif italic font-semibold text-indigo-600 dark:text-indigo-400">
                {cfg.headlineHighlight}
              </span>
            </h2>

            {cfg.subtitle && (
              <p className="mt-3.5 sm:mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
                {cfg.subtitle}
              </p>
            )}

            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-3.5">
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition shadow-lg shadow-indigo-600/30"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>{cfg.primaryCtaLabel || 'Get Started Free'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {cfg.secondaryCtaLabel && (
                isExternalDemo ? (
                  <a
                    href={secondaryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 dark:bg-[#111726] dark:hover:bg-slate-800 dark:border-slate-700/80 dark:text-slate-100 font-semibold text-sm transition"
                  >
                    <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>{cfg.secondaryCtaLabel}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-900 dark:bg-[#111726] dark:hover:bg-slate-800 dark:border-slate-700/80 dark:text-slate-100 font-semibold text-sm transition"
                  >
                    <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>{cfg.secondaryCtaLabel}</span>
                  </button>
                )
              )}
            </div>

            {cfg.highlights.length > 0 && (
              <div className="mt-10 pt-7 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-slate-600 dark:text-slate-400">
                {cfg.highlights.map((label, idx) => (
                  <div key={idx} className="inline-flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="font-medium">{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

