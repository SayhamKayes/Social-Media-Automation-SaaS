import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  ChevronDown,
  Send,
  Truck,
  PackageCheck
} from 'lucide-react';

import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';
import { IPhone17ProMax } from '../ui/apple-iphone-17-pro';

const buildDemoPages = (firstPageName) => [
  {
    pageName: firstPageName || 'AudioCraft BD (Official Page)',
    channelLabel: 'Today 10:42 AM • Messenger',
    timeText: '10:42',
    msgTime: '10:42 AM',
    avatarGradient: 'from-indigo-600 to-violet-500',
    userInitial: 'T',
    turns: [
      {
        type: 'user',
        text: 'Hello! Do you have Black Edition wireless headset in stock?'
      },
      {
        type: 'bot',
        parts: ['Yes! 4 units left of ', 'Black Edition', ' at ', '৳2,490', ' with 1-Year Warranty. Want me to book an order?'],
        boldIndices: [1, 3]
      },
      {
        type: 'user',
        text: 'Yes! Tanvir Ahmed, 01712-345678, Dhanmondi 27, Dhaka.'
      },
      {
        type: 'card',
        variant: 'order',
        title: 'Order Confirmed, Tanvir!',
        line1: 'Headset (৳2,490 • COD)',
        line2: 'Dhanmondi 27, Dhaka',
        tag: 'Synced Sheet #ORD-9842',
        badge: 'AUTO'
      }
    ]
  },
  {
    pageName: 'Zara Luxe Fashion',
    channelLabel: 'Today 11:15 AM • Instagram DM',
    timeText: '11:15',
    msgTime: '11:15 AM',
    avatarGradient: 'from-pink-600 to-rose-500',
    userInitial: 'N',
    turns: [
      {
        type: 'user',
        text: 'Apu, amar #ORD-9710 order tar delivery update ki?'
      },
      {
        type: 'card',
        variant: 'tracking',
        title: 'Order #ORD-9710 • In Transit',
        line1: 'Maroon Festive Lawn (M • ৳1,850)',
        line2: 'Courier: Steadfast Express',
        tag: 'Checked Live Order Sheet',
        badge: 'LIVE'
      },
      {
        type: 'user',
        text: 'Great! Delivery charge koto ashbe?'
      },
      {
        type: 'bot',
        parts: ['Apnar Dhaka order e delivery ', 'FREE', '! Rider ajkei 4:00 PM er moddhe ', 'Uttara Sector 7', ' e call korbe.'],
        boldIndices: [1, 3]
      }
    ]
  },
  {
    pageName: 'FreshBrew Coffee Co.',
    channelLabel: 'Today 02:30 PM • WhatsApp',
    timeText: '02:30',
    msgTime: '02:30 PM',
    avatarGradient: 'from-emerald-600 to-teal-500',
    userInitial: 'R',
    turns: [
      {
        type: 'user',
        text: '2ta Arabica 500g pack nile kono combo discount pabo?'
      },
      {
        type: 'bot',
        parts: ['Ji! ', '2-Pack Coffee Combo', ' matro ', '৳2,350', ' (Save ৳230 + Free Shipping). Order confirm korbo?'],
        boldIndices: [1, 3]
      },
      {
        type: 'user',
        text: 'Ok book koren! Rafiq Hasan, 01911-223344, Agrabad, Chattogram.'
      },
      {
        type: 'card',
        variant: 'order',
        title: 'Order Confirmed, Rafiq!',
        line1: '2x Arabica 500g (৳2,350 • COD)',
        line2: 'Agrabad, Chattogram',
        tag: 'Synced Sheet #ORD-9844',
        badge: 'AUTO'
      }
    ]
  },
  {
    pageName: 'GlowSkin Care BD',
    channelLabel: 'Today 04:08 PM • Messenger',
    timeText: '04:08',
    msgTime: '04:08 PM',
    avatarGradient: 'from-amber-500 to-orange-600',
    userInitial: 'S',
    turns: [
      {
        type: 'user',
        text: 'Vaiya, #ORD-9655 order er address ta Banani Road 11 kora jabe?'
      },
      {
        type: 'bot',
        parts: ['Sure Samira! Apnar ', '#ORD-9655', ' order er delivery address ', 'Banani Road 11', ' e update kore dichi.'],
        boldIndices: [1, 3]
      },
      {
        type: 'user',
        text: 'Thanks! Ajkei ki dispatch hobe?'
      },
      {
        type: 'card',
        variant: 'status',
        title: 'Order #ORD-9655 • Ready',
        line1: 'Glow SPF50 Combo (৳1,650 • COD)',
        line2: 'Banani Road 11, Dhaka',
        tag: 'Updated Order Sheet #ORD-9655',
        badge: 'SYNCED'
      }
    ]
  },
  {
    pageName: 'UrbanStep Sneakers',
    channelLabel: 'Today 06:20 PM • Instagram DM',
    timeText: '06:20',
    msgTime: '06:20 PM',
    avatarGradient: 'from-sky-500 to-blue-600',
    userInitial: 'F',
    turns: [
      {
        type: 'user',
        text: 'Running er jonno comfortable kon sneaker bhalo hobe under ৳3,500?'
      },
      {
        type: 'bot',
        parts: ['Best pick: ', 'Air Glide Pro (৳3,200)', ', lightweight mesh & memory foam! ', 'Size 41 & 42', ' ready stock.'],
        boldIndices: [1, 3]
      },
      {
        type: 'user',
        text: '42 size ta book koren. Farhan Sadik, 01755-112233, Mirpur DOHS.'
      },
      {
        type: 'card',
        variant: 'order',
        title: 'Order Confirmed, Farhan!',
        line1: 'Air Glide Pro 42 (৳3,200 • COD)',
        line2: 'Mirpur DOHS, Dhaka',
        tag: 'Synced Sheet #ORD-9846',
        badge: 'AUTO'
      }
    ]
  }
];

function ChatCardBubble({ turn }) {
  const isTracking = turn.variant === 'tracking';
  const isStatus = turn.variant === 'status';

  const cardGradient = isTracking
    ? 'from-sky-600 to-indigo-600 shadow-sky-600/20'
    : isStatus
    ? 'from-emerald-600 to-teal-600 shadow-emerald-600/20'
    : 'from-indigo-600 to-violet-600 shadow-indigo-600/20';

  const Icon = isTracking ? Truck : isStatus ? PackageCheck : CheckCircle2;
  const iconColor = isTracking
    ? 'text-sky-200'
    : isStatus
    ? 'text-emerald-200'
    : 'text-emerald-300';

  return (
    <div className={`ml-auto max-w-[90%] rounded-2xl rounded-br-xs bg-gradient-to-r ${cardGradient} p-2.5 text-[10px] text-white shadow-lg space-y-1.5 animate-fade-in`}>
      <p className="font-bold flex items-center space-x-1">
        <Icon className={`h-3 w-3 ${iconColor} shrink-0`} />
        <span>{turn.title}</span>
      </p>
      <div className="rounded-lg bg-black/25 px-2 py-1.5 text-[9px] font-mono space-y-0.5 border border-white/10">
        <p>• {turn.line1}</p>
        <p>• {turn.line2}</p>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-md bg-emerald-500/20 border border-emerald-400/30 px-2 py-1 text-[8px] text-emerald-100">
        <span className="flex items-center space-x-1 truncate">
          <FileSpreadsheet className="h-2.5 w-2.5 text-emerald-300 shrink-0" />
          <span className="truncate">{turn.tag}</span>
        </span>
        <span className="font-bold text-emerald-200 shrink-0">{turn.badge}</span>
      </div>
    </div>
  );
}

export default function Hero({ onGetStarted, heroConfig = DEFAULT_LANDING_CONFIG.hero }) {
  const h = { ...DEFAULT_LANDING_CONFIG.hero, ...(heroConfig || {}) };
  const badges = Array.isArray(h.trustBadges) && h.trustBadges.length > 0 ? h.trustBadges : DEFAULT_LANDING_CONFIG.hero.trustBadges;
  const badgeIcons = [CheckCircle2, ShieldCheck, Zap];

  const demoPages = useMemo(() => buildDemoPages(h.simPageName), [h.simPageName]);

  /* Multi-Page Animated Bot Chat Simulation inside iPhone 17 Pro Max */
  const [pageIdx, setPageIdx] = useState(0);
  const [chatStep, setChatStep] = useState(1);
  const chatFeedRef = useRef(null);

  const currentDemo = demoPages[pageIdx % demoPages.length];

  useEffect(() => {
    const el = chatFeedRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [chatStep, pageIdx]);

  useEffect(() => {
    setChatStep(1);
    const timer1 = setTimeout(() => setChatStep(2), 1000);
    const timer2 = setTimeout(() => setChatStep(3), 2100);
    const timer3 = setTimeout(() => setChatStep(4), 3800);
    const timer4 = setTimeout(() => setChatStep(5), 4900);
    const timer5 = setTimeout(() => setChatStep(6), 6200);
    const timerNextPage = setTimeout(() => {
      setPageIdx((prev) => (prev + 1) % demoPages.length);
    }, 10500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
      clearTimeout(timer5);
      clearTimeout(timerNextPage);
    };
  }, [pageIdx, demoPages.length]);

  const renderBotTextTurn = (turn) => (
    <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-xs bg-gradient-to-r from-indigo-600 to-violet-600 px-2.5 py-2 text-[10px] text-white shadow-lg shadow-indigo-600/20 leading-snug space-y-1 animate-fade-in">
      <p>
        {turn.parts.map((seg, i) =>
          turn.boldIndices?.includes(i) ? <strong key={i}>{seg}</strong> : <React.Fragment key={i}>{seg}</React.Fragment>
        )}
      </p>
      <div className="flex items-center justify-end space-x-1 border-t border-white/15 pt-1 text-[8px] text-indigo-200">
        <span>{currentDemo.msgTime}</span>
        <CheckCheck className="h-2.5 w-2.5 text-indigo-200" />
      </div>
    </div>
  );

  const renderUserTurn = (turn) => (
    <div className="flex items-end space-x-1.5 max-w-[86%] animate-fade-in">
      <div className="h-5 w-5 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[9px] font-bold text-slate-300 shrink-0">
        {currentDemo.userInitial}
      </div>
      <div className="rounded-2xl rounded-bl-xs bg-slate-800 border border-slate-700/70 px-2.5 py-2 text-[10px] text-slate-100 leading-snug">
        <p>{turn.text}</p>
      </div>
    </div>
  );

  const renderTypingIndicator = () => (
    <div className="ml-auto flex items-center space-x-1 rounded-2xl rounded-br-xs bg-indigo-600/40 border border-indigo-500/30 px-3 py-2">
      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '0ms' }} />
      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '150ms' }} />
      <span className="w-1.5 h-1.5 rounded-full bg-indigo-200 animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  );

  const renderTurn = (turn) => {
    if (!turn) return null;
    if (turn.type === 'user') return renderUserTurn(turn);
    if (turn.type === 'card') return <ChatCardBubble turn={turn} />;
    return renderBotTextTurn(turn);
  };

  const scrollToNextSection = () => {
    const el = document.getElementById('pricing');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative min-h-[100dvh] flex flex-col justify-between pt-20 pb-6 sm:pt-24 sm:pb-8 lg:pt-24 lg:pb-8 overflow-hidden">
      {/* Subtle Ambient Background Gradients */}
      <div className="absolute top-0 left-1/4 w-[320px] sm:w-[480px] h-[320px] sm:h-[480px] bg-indigo-500/10 dark:bg-indigo-600/20 blur-[140px] sm:blur-[160px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[260px] sm:w-[380px] h-[260px] sm:h-[380px] bg-violet-500/10 dark:bg-violet-600/15 blur-[130px] sm:blur-[150px] rounded-full pointer-events-none" />

      <div className="flex-1 flex items-center w-full">
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-8">
          {/* LEFT 65%: Hero Copy, CTAs & Trust Points */}
          <div className="w-full lg:w-[65%] text-center lg:text-left">
            <p className="text-[11px] sm:text-sm font-semibold tracking-wider uppercase text-indigo-600 dark:text-indigo-400 mb-4 sm:mb-5">
              {h.eyebrow}
            </p>

            <h1 className="text-3xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12] sm:leading-[1.1]">
              {h.headlinePrefix}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500 dark:from-indigo-400 dark:via-violet-300 dark:to-indigo-200">
                {h.headlineHighlight}
              </span>
            </h1>

            <p className="mt-5 sm:mt-6 text-sm sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              {h.subtitle}
            </p>

            <div className="mt-7 sm:mt-9 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4">
              <button
                onClick={onGetStarted}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-3 px-7 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm sm:text-base transition shadow-xl shadow-indigo-600/30"
              >
                <span>{h.primaryCta}</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <a
                href="#workflow-presentation"
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById('workflow-presentation');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center px-7 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 shadow-sm dark:bg-slate-900/90 dark:hover:bg-slate-800 dark:border-slate-700/80 dark:text-slate-200 font-semibold text-sm sm:text-base transition"
              >
                <span>{h.secondaryCta}</span>
              </a>
            </div>

            <div className="mt-8 sm:mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-8 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {badges.map((badgeText, idx) => {
                const Icon = badgeIcons[idx % badgeIcons.length];
                return (
                  <div key={idx} className="flex items-center space-x-2">
                    <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{badgeText}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT 35%: iPhone 17 Pro Max Live Multi-Page Auto-Bot Chatting */}
          <div className="w-full lg:w-[35%] flex flex-col items-center">
            <IPhone17ProMax
              batteryLevel={96}
              frameColor="graphite"
              signalStrength={4}
              time={currentDemo.timeText}
              screenHeightClass="h-[510px] sm:h-[555px]"
              maxWidthClass="max-w-[272px] sm:max-w-[286px]"
            >
              <div className="flex flex-1 flex-col h-full min-h-0 overflow-hidden preserve-dark bg-slate-950 text-slate-100">
                {/* Mobile Chat Header (Fixed) */}
                <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-3 py-2.5 shrink-0">
                  <div className="flex items-center space-x-2 min-w-0">
                    <div className="relative shrink-0">
                      <div className={`h-8 w-8 rounded-full bg-gradient-to-tr ${currentDemo.avatarGradient} flex items-center justify-center text-white shadow`}>
                        <Bot className="h-4 w-4" />
                      </div>
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-slate-900 animate-pulse" />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <span className="block text-[11px] font-bold text-white truncate">
                        {currentDemo.pageName}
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

                {/* Live Chat Conversation Body (Only this area scrolls) */}
                <div
                  key={pageIdx}
                  ref={chatFeedRef}
                  className="flex-1 min-h-0 flex flex-col p-3 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-gradient-to-b from-slate-950 to-slate-900/80"
                >
                  <div className="mt-auto space-y-2.5 flex flex-col">
                    <div className="text-center">
                      <span className="text-[8px] font-mono uppercase tracking-wider text-slate-500 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                        {currentDemo.channelLabel}
                      </span>
                    </div>

                    {chatStep >= 1 && renderTurn(currentDemo.turns[0])}
                    {chatStep === 2 && renderTypingIndicator()}
                    {chatStep >= 3 && renderTurn(currentDemo.turns[1])}
                    {chatStep >= 4 && renderTurn(currentDemo.turns[2])}
                    {chatStep === 5 && renderTypingIndicator()}
                    {chatStep >= 6 && renderTurn(currentDemo.turns[3])}
                  </div>
                </div>

                {/* Mobile Composer Bottom Bar (Fixed) */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-2.5 py-2 shrink-0">
                  <div className="flex-1 rounded-full bg-slate-950 border border-slate-800 px-3 py-1 text-[9px] text-slate-400 truncate">
                    Auto-reply running 24/7...
                  </div>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-indigo-400 shrink-0">
                    <Send className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </IPhone17ProMax>
          </div>
        </div>
      </div>
      </div>

      {/* Scroll Below Indicator Button */}
      <div className="relative z-10 mt-6 sm:mt-8 flex justify-center shrink-0">
        <button
          type="button"
          onClick={scrollToNextSection}
          aria-label="Scroll down to pricing section"
          className="group inline-flex flex-col items-center gap-1.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 transition-colors focus:outline-none"
        >
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em]">
            Scroll
          </span>
          <span className="w-7 h-11 rounded-full border-2 border-slate-300 dark:border-slate-700 group-hover:border-indigo-500 dark:group-hover:border-indigo-400 flex items-start justify-center p-1.5 transition-colors">
            <span className="w-1.5 h-2.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce" />
          </span>
          <ChevronDown className="w-4 h-4 -mt-0.5 text-indigo-600 dark:text-indigo-400 animate-bounce" />
        </button>
      </div>
    </section>
  );
}
