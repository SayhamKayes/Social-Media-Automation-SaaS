import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

export default function FAQSection({ faqConfig = DEFAULT_LANDING_CONFIG.faq }) {
  const cfg = {
    ...DEFAULT_LANDING_CONFIG.faq,
    ...(faqConfig || {}),
    items: Array.isArray(faqConfig?.items) ? faqConfig.items : DEFAULT_LANDING_CONFIG.faq.items
  };

  const [openIndex, setOpenIndex] = useState(null);

  if (cfg.visible === false || cfg.items.length === 0) {
    return null;
  }

  const toggleItem = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="faq"
      className="py-14 sm:py-24 bg-white dark:bg-[#060911] border-t border-slate-200 dark:border-white/5"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-9 sm:mb-12">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {cfg.title}
          </h2>
          {cfg.subtitle && (
            <p className="mt-3 text-slate-600 dark:text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              {cfg.subtitle}
            </p>
          )}
        </div>

        <div className="space-y-3 sm:space-y-3.5">
          {cfg.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className={`rounded-xl border transition-colors ${
                  isOpen
                    ? 'bg-slate-50 dark:bg-[#111726] border-indigo-300 dark:border-indigo-500/40 shadow-sm'
                    : 'bg-slate-50/70 hover:bg-slate-100/80 dark:bg-[#0d121d] dark:hover:bg-[#111726] border-slate-200 dark:border-slate-800/90'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleItem(idx)}
                  aria-expanded={isOpen}
                  className="w-full px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 text-left focus:outline-none"
                >
                  <span className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-5 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-200/70 dark:border-slate-800/70 animate-fade-in">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

