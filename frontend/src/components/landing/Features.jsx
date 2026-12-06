import React from 'react';
import { Bot, FileSpreadsheet, Lock, Sparkles, MessageSquare, ShieldAlert } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

const ICON_MAP = {
  bot: <Bot className="w-6 h-6 text-indigo-400" />,
  lock: <Lock className="w-6 h-6 text-violet-400" />,
  sheet: <FileSpreadsheet className="w-6 h-6 text-emerald-400" />,
  shield: <ShieldAlert className="w-6 h-6 text-amber-400" />,
  message: <MessageSquare className="w-6 h-6 text-sky-400" />,
  sparkles: <Sparkles className="w-6 h-6 text-pink-400" />
};

export default function Features({ featuresConfig = DEFAULT_LANDING_CONFIG.features }) {
  const f = { ...DEFAULT_LANDING_CONFIG.features, ...(featuresConfig || {}) };
  const items = Array.isArray(f.items) && f.items.length > 0 ? f.items : DEFAULT_LANDING_CONFIG.features.items;

  return (
    <section id="features" className="py-24 bg-slate-900/40 border-y border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-400">{f.eyebrow}</h2>
          <p className="mt-3 text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {f.title}
          </p>
          <p className="mt-4 text-slate-400 text-base sm:text-lg">
            {f.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {items.map((feature, idx) => (
            <div
              key={idx}
              className="p-8 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition hover:-translate-y-1 shadow-lg group"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mb-6 group-hover:scale-110 transition">
                {ICON_MAP[feature.iconKey] || Object.values(ICON_MAP)[idx % 6]}
              </div>
              <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

