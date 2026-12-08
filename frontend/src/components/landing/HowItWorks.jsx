import React from 'react';
import { KeyRound, Sliders, PlayCircle } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

const STEP_ICONS = {
  key: <KeyRound className="w-6 h-6 text-indigo-400" />,
  sliders: <Sliders className="w-6 h-6 text-violet-400" />,
  play: <PlayCircle className="w-6 h-6 text-emerald-400" />
};

export default function HowItWorks({ howConfig = DEFAULT_LANDING_CONFIG.howItWorks }) {
  const h = { ...DEFAULT_LANDING_CONFIG.howItWorks, ...(howConfig || {}) };
  const steps = Array.isArray(h.steps) && h.steps.length > 0 ? h.steps : DEFAULT_LANDING_CONFIG.howItWorks.steps;

  return (
    <section id="how-it-works" className="py-24 bg-[#070D1F] border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-400">{h.eyebrow}</h2>
          <p className="mt-3 text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {h.title}
          </p>
          <p className="mt-4 text-slate-400 text-base sm:text-lg">
            {h.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((item, idx) => (
            <div key={idx} className="relative p-8 rounded-2xl bg-slate-900/60 border border-slate-800">
              <span className="text-5xl font-black text-slate-800 absolute top-6 right-6 select-none">
                {item.step || `0${idx + 1}`}
              </span>
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-6">
                {STEP_ICONS[item.iconKey] || Object.values(STEP_ICONS)[idx % 3]}
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{item.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

