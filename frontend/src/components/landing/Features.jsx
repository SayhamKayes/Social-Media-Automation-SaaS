import React from 'react';
import { Bot, CalendarClock, FileSpreadsheet, Lock, Sparkles, MessageSquare, ShieldAlert } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

const ICON_MAP = {
  bot: <Bot className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />,
  calendar: <CalendarClock className="w-6 h-6 text-sky-600 dark:text-sky-400" />,
  lock: <Lock className="w-6 h-6 text-violet-600 dark:text-violet-400" />,
  sheet: <FileSpreadsheet className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />,
  shield: <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400" />,
  message: <MessageSquare className="w-6 h-6 text-sky-600 dark:text-sky-400" />,
  sparkles: <Sparkles className="w-6 h-6 text-pink-600 dark:text-pink-400" />
};

export default function Features({ featuresConfig = DEFAULT_LANDING_CONFIG.features }) {
  const f = { ...DEFAULT_LANDING_CONFIG.features, ...(featuresConfig || {}) };
  const items = Array.isArray(f.items) && f.items.length > 0 ? f.items : DEFAULT_LANDING_CONFIG.features.items;

  return (
    <section id="features" className="py-14 sm:py-24 bg-slate-100/80 dark:bg-slate-900/40 border-y border-slate-200 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16">
          <h2 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-600 dark:text-indigo-400">{f.eyebrow}</h2>
          <p className="mt-3 text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {f.title}
          </p>
          <p className="mt-3 sm:mt-4 text-slate-600 dark:text-slate-400 text-sm sm:text-lg">
            {f.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
          {items.map((feature, idx) => (
            <div
              key={idx}
              className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition hover:-translate-y-1 shadow-md dark:shadow-lg group"
            >
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-5 sm:mb-6 group-hover:scale-110 transition">
                {ICON_MAP[feature.iconKey] || Object.values(ICON_MAP)[idx % 6]}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2">{feature.title}</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

