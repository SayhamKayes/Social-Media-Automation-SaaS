import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Bot,
  Phone,
  Video,
  FileSpreadsheet,
  CheckCheck,
  RotateCcw,
  Send
} from 'lucide-react';

import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';
import { IPhone17ProMax } from '../ui/apple-iphone-17-pro';

export default function Hero({ onGetStarted, heroConfig = DEFAULT_LANDING_CONFIG.hero }) {
  const h = { ...DEFAULT_LANDING_CONFIG.hero, ...(heroConfig || {}) };
  const badges = Array.isArray(h.trustBadges) && h.trustBadges.length > 0 ? h.trustBadges : DEFAULT_LANDING_CONFIG.hero.trustBadges;
  const badgeIcons = [CheckCircle2, ShieldCheck, Zap];

  /* Animated Multi-Turn Mobile Bot Chat Simulation inside iPhone 17 Pro Max */
  const [chatStep, setChatStep] = useState(1);

  useEffect(() => {
    const timer1 = setTimeout(() => setChatStep(2), 1100);
    const timer2 = setTimeout(() => setChatStep(3), 2400);
    const timer3 = setTimeout(() => setChatStep(4), 4200);
    const timer4 = setTimeout(() => setChatStep(5), 5400);
    const timer5 = setTimeout(() => setChatStep(6), 6800);
    const timerReset = setTimeout(() => setChatStep(1), 13000);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
      clearTimeout(timerReset);
    };
  }, [chatStep === 1]);

  return (
    <section className="relative pt-32 pb-16 lg:pt-36 lg:pb-24 overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/3 -translate-x-1/2 w-[620px] h-[380px] bg-indigo-600/20 blur-[130px] rounded-full pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 right-0 w-[420px] h-[340px] bg-violet-600/15 blur-[120px] rounded-full pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-8">
          {/* LEFT 65%: Hero Copy, CTAs & Trust Points */}
          <div className="w-full lg:w-[65%] text-center lg:text-left">
            <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-indigo-400 mb-5">
              {h.eyebrow}
            </p>

            <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              {h.headlinePrefix}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-violet-300 to-indigo-200">
                {h.headlineHighlight}
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              {h.subtitle}
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                onClick={onGetStarted}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-3 px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-base transition shadow-xl shadow-indigo-600/30"
              >
                <span>{h.primaryCta}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <a
                href="#workflow-presentation"
                className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-semibold text-base transition"
              >
                <span>{h.secondaryCta}</span>
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-5 sm:gap-8 text-xs sm:text-sm text-slate-400">
              {badges.map((badgeText, idx) => {
                const Icon = badgeIcons[idx % badgeIcons.length];
                return (
                  <div key={idx} className="flex items-center space-x-2">
                    <Icon className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{badgeText}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT 35%: iPhone 17 Pro Max Live Auto-Bot Chatting */}
          <div className="w-full lg:w-[35%] flex justify-center">
            <IPhone17ProMax
              batteryLevel={96}
              frameColor="graphite"
              signalStrength={4}
              time="10:42"
              screenHeightClass="h-[555px]"
              maxWidthClass="max-w-[286px]"
            >
              <div className="flex flex-1 flex-col bg-slate-950 text-slate-100">
                {/* Mobile Messenger Chat Header */}
                <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-3 py-2.5">
                  <div className="flex items-center space-x-2 min-w-0">
                    <div className="relative shrink-0">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow">
                        <Bot className="h-4 w-4" />
                      </div>
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-slate-900 animate-pulse" />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <span className="block text-[11px] font-bold text-white truncate">
                        {h.simPageName || 'AudioCraft BD'}
                      </span>
                      <p className="text-[9px] text-emerald-400 truncate">
                        Active Now
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-400 shrink-0">
                    <Phone className="h-3.5 w-3.5" />
                    <Video className="h-3.5 w-3.5" />
                  </div>
                </div>

                {/* Mobile Chat Messages Container */}
                <div className="flex-1 flex flex-col justify-end space-y-2.5 p-3 overflow-y-auto bg-gradient-to-b from-slate-950 to-slate-900/80">
                  <div className="text-center">
                    <span className="text-[8px] font-mono uppercase tracking-wider text-slate-500 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                      Today 10:42 AM • Messenger
                    </span>
                  </div>

                  {/* Turn 1: Real User */}
                  {chatStep >= 1 && (
                    <div className="flex items-end space-x-1.5 max-w-[86%] animate-fade-in">
                      <div className="h-5 w-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-300 shrink-0">
                        T
                      </div>
                      <div className="rounded-2xl rounded-bl-xs bg-slate-800 border border-slate-700/70 px-2.5 py-2 text-[10px] text-slate-100 leading-snug">
                        <p>Hello! Do you have Black Edition wireless headset in stock?</p>
                      </div>
                    </div>
                  )}

                  {/* AI Typing 1 */}
                  {chatStep === 2 && (
                    <div className="ml-auto flex items-center space-x-1 rounded-2xl rounded-br-xs bg-indigo-600/40 border border-indigo-500/30 px-3 py-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  )}

                  {/* Turn 2: AI Bot Reply */}
                  {chatStep >= 3 && (
                    <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-xs bg-gradient-to-r from-indigo-600 to-violet-600 px-2.5 py-2 text-[10px] text-white shadow-lg shadow-indigo-600/20 leading-snug space-y-1 animate-fade-in">
                      <p>
                        Yes! 4 units left of <strong>Black Edition</strong> at <strong>৳2,490</strong> with 1-Year Warranty. Want me to book an order?
                      </p>
                      <div className="flex items-center justify-end space-x-1 border-t border-white/15 pt-1 text-[8px] text-indigo-200">
                        <span>10:42 AM</span>
                        <CheckCheck className="h-2.5 w-2.5 text-indigo-200" />
                      </div>
                    </div>
                  )}

                  {/* Turn 3: Real User Confirms */}
                  {chatStep >= 4 && (
                    <div className="flex items-end space-x-1.5 max-w-[86%] animate-fade-in">
                      <div className="h-5 w-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-300 shrink-0">
                        T
                      </div>
                      <div className="rounded-2xl rounded-bl-xs bg-slate-800 border border-slate-700/70 px-2.5 py-2 text-[10px] text-slate-100 leading-snug">
                        <p>Yes! Tanvir Ahmed, 01712-345678, Dhanmondi 27, Dhaka.</p>
                      </div>
                    </div>
                  )}

                  {/* AI Typing 2 */}
                  {chatStep === 5 && (
                    <div className="ml-auto flex items-center space-x-1 rounded-2xl rounded-br-xs bg-indigo-600/40 border border-indigo-500/30 px-3 py-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  )}

                  {/* Turn 4: Auto Order Confirmed + Sheet Sync */}
                  {chatStep >= 6 && (
                    <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-xs bg-gradient-to-r from-indigo-600 to-violet-600 p-2.5 text-[10px] text-white shadow-lg shadow-indigo-600/20 space-y-1.5 animate-fade-in">
                      <p className="font-bold flex items-center space-x-1">
                        <CheckCircle2 className="h-3 w-3 text-emerald-300 shrink-0" />
                        <span>Order Confirmed, Tanvir!</span>
                      </p>
                      <div className="rounded-lg bg-black/25 px-2 py-1.5 text-[9px] font-mono space-y-0.5 border border-white/10">
                        <p>• Headset (৳2,490 • COD)</p>
                        <p>• Dhanmondi 27, Dhaka</p>
                      </div>
                      <div className="flex items-center justify-between gap-2 rounded-md bg-emerald-500/20 border border-emerald-400/30 px-2 py-1 text-[8px] text-emerald-200">
                        <span className="flex items-center space-x-1 truncate">
                          <FileSpreadsheet className="h-2.5 w-2.5 text-emerald-300 shrink-0" />
                          <span className="truncate">Synced Sheet #ORD-9842</span>
                        </span>
                        <span className="font-bold text-emerald-300 shrink-0">AUTO</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Mobile Composer Bottom Bar */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-2.5 py-2">
                  <div className="flex-1 rounded-full bg-slate-950 border border-slate-800 px-3 py-1 text-[9px] text-slate-400 truncate">
                    Auto-reply running 24/7...
                  </div>
                  <button
                    type="button"
                    onClick={() => setChatStep(1)}
                    className="h-6 px-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-[9px] font-bold inline-flex items-center space-x-1 transition shrink-0"
                    title="Replay Conversation"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Replay</span>
                  </button>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-indigo-400 shrink-0">
                    <Send className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </IPhone17ProMax>
          </div>
        </div>
      </div>
    </section>
  );
}
