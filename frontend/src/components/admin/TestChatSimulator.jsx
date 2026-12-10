import React, { useState, useEffect } from 'react';
import { Send, Bot, User, RefreshCw, Sparkles, AlertCircle } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  getLocalQuotaUsage,
  fetchSupabaseQuotaUsage,
  getEffectiveUserQuota,
  resolveDynamicSystemPrompt
} from '../../lib/knowledgeLibrary';
import {
  DEFAULT_FLOW_CONFIG,
  DEFAULT_AI_COST_POLICY,
  mergeFlowConfig,
  renderBrandTemplate,
  evaluateFlowTurn
} from '../../lib/flowEngine';

export default function TestChatSimulator({
  pages = [],
  selectedPage = null,
  userProfile = null,
  livePackages = null,
  onUpgradePlan
}) {
  const userId = userProfile?.id || 'default';
  const availablePages = pages.length > 0 ? pages : selectedPage ? [selectedPage] : [];
  const [activePageId, setActivePageId] = useState(availablePages[0]?.page_id || '');
  const activePage = availablePages.find(p => p.page_id === activePageId) || availablePages[0] || null;

  const [usage, setUsage] = useState(() => getLocalQuotaUsage(userId));
  const [platformGeminiKey, setPlatformGeminiKey] = useState('');
  const [byokGeminiKey, setByokGeminiKey] = useState(() => localStorage.getItem('saas_gemini_api_key') || '');
  const [masterSystemPrompt, setMasterSystemPrompt] = useState('');
  const [businessProfile, setBusinessProfile] = useState(null);
  const [flowConfig, setFlowConfig] = useState(DEFAULT_FLOW_CONFIG);
  const [aiCostPolicy, setAiCostPolicy] = useState(DEFAULT_AI_COST_POLICY);
  const [sessionState, setSessionState] = useState({ current_step: 'IDLE', data: {} });
  const [simulatedOrders, setSimulatedOrders] = useState([]);

  useEffect(() => {
    if (!activePageId && availablePages.length > 0) {
      setActivePageId(availablePages[0].page_id);
    }
  }, [availablePages.length]);

  useEffect(() => {
    let isMounted = true;
    fetchSupabaseQuotaUsage(userId).then((fresh) => {
      if (isMounted && fresh) setUsage(fresh);
    });
    const handleQuotaEvent = (e) => {
      if (isMounted && (!e.detail?.userId || e.detail.userId === userId)) {
        setUsage(e.detail?.usage || getLocalQuotaUsage(userId));
      }
    };
    window.addEventListener('saas-quota-updated', handleQuotaEvent);
    return () => {
      isMounted = false;
      window.removeEventListener('saas-quota-updated', handleQuotaEvent);
    };
  }, [userId]);

  /* Fetch live Gemini Keys, Cost Policy, Default Flow, Page Flow Config & Business Profile */
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const keys = [
      'gemini_api_key',
      'master_ai_system_prompt',
      'ai_cost_policy',
      'default_bot_flow_template'
    ];
    if (userId && userId !== 'default') {
      keys.push(`user_gemini_key_${userId}`);
      keys.push(`user_bot_mode_${userId}`);
    }
    if (activePage?.page_id) {
      keys.push(`business_profile_${activePage.page_id}`);
      keys.push(`flow_cfg_${activePage.page_id}`);
    }

    supabase
      .from('platform_settings')
      .select('setting_key, setting_value')
      .in('setting_key', keys)
      .then(({ data }) => {
        if (!data) return;
        const map = {};
        data.forEach((row) => {
          map[row.setting_key] = row.setting_value;
        });

        if (map.gemini_api_key?.trim()) setPlatformGeminiKey(map.gemini_api_key.trim());
        if (userId && Object.prototype.hasOwnProperty.call(map, `user_gemini_key_${userId}`)) {
          const cleanUserKey = (map[`user_gemini_key_${userId}`] || '').trim();
          setByokGeminiKey(cleanUserKey);
          if (cleanUserKey) localStorage.setItem('saas_gemini_api_key', cleanUserKey);
          else localStorage.removeItem('saas_gemini_api_key');
        }
        if (map.master_ai_system_prompt) setMasterSystemPrompt(map.master_ai_system_prompt);
        if (map.ai_cost_policy) {
          try {
            setAiCostPolicy({ ...DEFAULT_AI_COST_POLICY, ...JSON.parse(map.ai_cost_policy) });
          } catch {
            /* ignore */
          }
        }
        if (activePage?.page_id && map[`business_profile_${activePage.page_id}`]) {
          try {
            setBusinessProfile(JSON.parse(map[`business_profile_${activePage.page_id}`]));
          } catch {
            setBusinessProfile(null);
          }
        }
        const rawPageFlow = activePage?.page_id ? map[`flow_cfg_${activePage.page_id}`] : null;
        const resolvedFlow = mergeFlowConfig(rawPageFlow, map.default_bot_flow_template);
        let parsedPageFlow = null;
        try {
          if (rawPageFlow) parsedPageFlow = JSON.parse(rawPageFlow);
        } catch {
          parsedPageFlow = null;
        }
        const userAssignedMode = userId ? map[`user_bot_mode_${userId}`] : '';
        if (!parsedPageFlow?.botMode && userAssignedMode) {
          resolvedFlow.botMode = userAssignedMode;
        }
        setFlowConfig(resolvedFlow);
      });
  }, [activePage?.page_id, userId]);

  const effectiveQuota = getEffectiveUserQuota(userProfile, usage, livePackages);
  const resetDateFormatted = effectiveQuota.nextResetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  const isQuotaExhausted = effectiveQuota.isMessageExhausted || effectiveQuota.isTokenExhausted;

  const expiresAt = userProfile?.subscription_expires_at
    ? new Date(userProfile.subscription_expires_at)
    : userProfile?.created_at
      ? new Date(new Date(userProfile.created_at).getTime() + 30 * 24 * 60 * 60 * 1000)
      : null;
  const isSubscriptionExpired = expiresAt ? (new Date() > expiresAt) : false;
  const isFreeTrial = (userProfile?.plan_tier || 'free').toLowerCase() === 'free';
  const isFreeTrialExpired = isFreeTrial && isSubscriptionExpired;

  const brandName = businessProfile?.brandName || activePage?.page_name || 'SKzBOT Sales Desk';

  const makeInitialMessage = (targetBrand = brandName, cfg = flowConfig) => ({
    sender: 'bot',
    source: 'flow',
    tokensUsed: 0,
    text: isFreeTrialExpired
      ? 'Notice: Your 1-Month Free Trial has expired. Automated responses are halted. Please upgrade to a paid package to test and deploy.'
      : renderBrandTemplate(cfg.welcomeMessage, { businessName: targetBrand }),
    buttons: isFreeTrialExpired ? [] : (cfg.menuButtons || []).slice(0, 10)
  });

  const [messages, setMessages] = useState(() => [makeInitialMessage()]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleReset = (nextBrand = brandName) => {
    setSessionState({ current_step: 'IDLE', data: {} });
    setSimulatedOrders([]);
    setMessages([makeInitialMessage(nextBrand, flowConfig)]);
  };

  const processUserTurn = async (textToSend, payloadId = '') => {
    const cleanText = String(textToSend || '').trim();
    if (!cleanText && !payloadId) return;

    if (isFreeTrialExpired) {
      setMessages((prev) => [
        ...prev,
        { sender: 'user', text: cleanText },
        { sender: 'bot', source: 'system', text: 'Service Halted: Your 1-Month Free Trial has ended. Please upgrade and pay for a package to reactivate responses.' }
      ]);
      return;
    }

    if (isQuotaExhausted) {
      setMessages((prev) => [
        ...prev,
        { sender: 'user', text: cleanText },
        { sender: 'bot', source: 'system', text: `Quota Reached: Your monthly limit (${effectiveQuota.tokenLimit.toLocaleString()} Tokens) has been fully used. Resets on ${resetDateFormatted}.` }
      ]);
      return;
    }

    const conversationBeforeSend = [...messages, { sender: 'user', text: cleanText }];
    setMessages(conversationBeforeSend);
    setIsTyping(true);

    const activeByok = (byokGeminiKey || localStorage.getItem('saas_gemini_api_key') || '').trim();
    const flowOutcome = evaluateFlowTurn({
      inputText: cleanText,
      payloadId,
      flowConfig,
      sessionState,
      businessName: brandName,
      businessProfile,
      knowledgeBase: activePage?.knowledge_base || '',
      aiCostPolicy,
      planTier: userProfile?.plan_tier || 'free',
      hasByokKey: Boolean(activeByok),
      hasPlatformKey: Boolean(platformGeminiKey)
    });

    setSessionState(flowOutcome.nextSession || { current_step: 'IDLE', data: {} });

    /* Test Mode Only: Keep simulated order strictly in temporary Simulator state (never save to real Orders & Leads DB) */
    if (flowOutcome.completedOrder) {
      setSimulatedOrders((prev) => [
        {
          order_id: flowOutcome.completedOrder.order_id,
          customer_name: flowOutcome.completedOrder.customer_name,
          phone_number: flowOutcome.completedOrder.phone_number,
          selected_package: flowOutcome.completedOrder.selected_package,
          order_status: 'Simulated (Test Mode)',
          created_at: new Date().toISOString()
        },
        ...prev
      ]);
    }

    /* 1. Handled by Flow Engine (including Order Status preview inside Test Mode) */
    if (flowOutcome.handledByFlow) {
      let finalReplyText = flowOutcome.replyText || '';

      if (flowOutcome.route === 'TRACK_ORDER') {
        const qOrderId = flowOutcome.orderQuery?.orderId || '';
        const qPhone = flowOutcome.orderQuery?.phone || '';
        const localHits = simulatedOrders.filter((o) => {
          if (qOrderId) return String(o.order_id || '').toUpperCase().includes(qOrderId.toUpperCase());
          if (qPhone) return String(o.phone_number || '').includes(qPhone);
          return true;
        });
        let foundOrders = [...localHits];

        if (foundOrders.length === 0 && isSupabaseConfigured() && activePage?.page_id && (qOrderId || qPhone)) {
          try {
            let query = supabase
              .from('orders')
              .select('order_id, customer_name, phone_number, selected_package, order_status, total_amount_bdt, created_at')
              .eq('page_id', activePage.page_id)
              .order('created_at', { ascending: false })
              .limit(3);

            if (qOrderId) {
              query = query.ilike('order_id', `%${qOrderId}%`);
            } else if (qPhone) {
              query = query.ilike('phone_number', `%${qPhone}%`);
            }

            const { data } = await query;
            if (Array.isArray(data)) foundOrders = data;
          } catch {
            foundOrders = [];
          }
        }

        if (foundOrders.length > 0) {
          const lines = foundOrders.map((o) => {
            const dt = o.created_at ? new Date(o.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
            return `• Order ID: ${o.order_id}\n  প্যাকেজ: ${o.selected_package || 'Standard'}\n  বর্তমান স্ট্যাটাস: ${o.order_status || 'Confirmed'}${dt ? `\n  তারিখ: ${dt}` : ''}`;
          });
          finalReplyText = `আপনার সর্বশেষ অর্ডারের তথ্য (${brandName}):\n\n${lines.join('\n\n')}`;
        } else {
          finalReplyText = qOrderId || qPhone
            ? `দুঃখিত, "${qOrderId || qPhone}" এর সাথে মিলে এমন কোনো অর্ডার এখনো খুঁজে পাওয়া যায়নি। অনুগ্রহ করে সঠিক Order ID (যেমন ORD-12345) অথবা অর্ডারে ব্যবহৃত ফোন নম্বর দিন।`
            : 'আপনার অর্ডার স্ট্যাটাস জানতে অনুগ্রহ করে আপনার Order ID (যেমন ORD-12345) অথবা মোবাইল নম্বরটি লিখুন।';
        }
      }

      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'bot',
            source: 'flow',
            tokensUsed: 0,
            text: finalReplyText,
            buttons: flowOutcome.buttons || []
          }
        ]);
        setIsTyping(false);
      }, 280);
      return;
    }

    /* 2. Hybrid AI Fallback (Free & Starter strictly use user BYOK key only; higher tiers use BYOK or Platform Master key) */
    const simTier = String(userProfile?.plan_tier || 'free').toLowerCase();
    const isFreeOrStarterTier = simTier === 'free' || simTier === 'starter';
    const effectiveKey = activeByok || (isFreeOrStarterTier ? '' : platformGeminiKey);
    const compiledSystemInstruction = resolveDynamicSystemPrompt(
      activePage?.system_prompt || masterSystemPrompt,
      activePage || { page_name: brandName },
      businessProfile
    );

    if (effectiveKey) {
      try {
        const contents = conversationBeforeSend
          .slice(-8)
          .map((m) => ({
            role: m.sender === 'user' ? 'user' : 'model',
            parts: [{ text: m.text }]
          }));

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(effectiveKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: compiledSystemInstruction }] },
              contents,
              generationConfig: { temperature: 0.4, maxOutputTokens: 600 }
            })
          }
        );

        if (res.ok) {
          const data = await res.json();
          const botReply =
            data?.candidates?.[0]?.content?.parts?.[0]?.text ||
            renderBrandTemplate(flowConfig.fallbackMessage, { businessName: brandName });
          const usedTokens =
            Number(data?.usageMetadata?.totalTokenCount) ||
            Math.max(250, Math.round((compiledSystemInstruction.length + cleanText.length + botReply.length) / 3));

          setMessages((prev) => [
            ...prev,
            {
              sender: 'bot',
              source: activeByok ? 'byok_ai' : 'platform_ai',
              tokensUsed: usedTokens,
              text: botReply.trim(),
              buttons: []
            }
          ]);
          setIsTyping(false);
          return;
        }
      } catch {
        /* fallback cleanly below */
      }
    }

    /* Fallback if Gemini key rejected or network error (Simulator does not count toward live message quota) */
    setMessages((prev) => [
      ...prev,
      {
        sender: 'bot',
        source: 'flow',
        tokensUsed: 0,
        text: renderBrandTemplate(flowConfig.fallbackMessage, { businessName: brandName }),
        buttons: (flowConfig.menuButtons || []).slice(0, 10)
      }
    ]);
    setIsTyping(false);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || isTyping) return;
    const msg = inputText.trim();
    setInputText('');
    await processUserTurn(msg, '');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Interactive Flow &amp; AI Chat Simulator</h2>
          <p className="text-sm text-slate-400 mt-1">
            Test automated button flows, keyword rules, multi-step orders, and AI responses live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availablePages.length > 0 && (
            <select
              value={activePage?.page_id || ''}
              onChange={(e) => {
                setActivePageId(e.target.value);
                const chosen = availablePages.find(p => p.page_id === e.target.value);
                handleReset(chosen?.page_name || 'SKzBOT Sales Desk');
              }}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-semibold focus:outline-none focus:border-indigo-500 max-w-[200px] sm:max-w-xs truncate"
            >
              {availablePages.map((p) => (
                <option key={p.page_id} value={p.page_id}>
                  {p.page_name}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => handleReset(brandName)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Chat</span>
          </button>
        </div>
      </div>

      {/* Free Trial Expired Banner */}
      {isFreeTrialExpired && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-amber-200 shadow-xl max-w-2xl mx-auto">
          <div className="flex items-start sm:items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                1-Month Free Trial Expired (Payment Required)
              </p>
              <p className="text-xs text-amber-300/80 mt-0.5 leading-relaxed">
                Your 30-day trial period has ended. Automated responses are paused until a subscription is activated.
              </p>
            </div>
          </div>
          {onUpgradePlan && (
            <button
              type="button"
              onClick={onUpgradePlan}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 transition"
            >
              Upgrade Plan
            </button>
          )}
        </div>
      )}

      <div className="max-w-2xl mx-auto rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-2xl flex flex-col h-[470px] sm:h-[560px]">
        {/* Messenger Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">{brandName}</p>
              <p className="text-[10px] text-emerald-400 font-medium">
                {sessionState.current_step !== 'IDLE'
                  ? `● Order Step: ${sessionState.current_step}`
                  : '● Click buttons below or type a message'}
              </p>
            </div>
          </div>
        </div>

        {/* Message Bubble Feed */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className="space-y-2">
              <div className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                    msg.sender === 'user' ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                <div className="space-y-1 max-w-[82%]">
                  <div
                    className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-none'
                        : 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-tl-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              </div>

              {/* Interactive Quick Reply Menu Buttons */}
              {msg.sender === 'bot' && Array.isArray(msg.buttons) && msg.buttons.length > 0 && idx === messages.length - 1 && !isTyping && (
                <div className="flex flex-wrap gap-2 pl-9">
                  {msg.buttons.map((btn, bIdx) => (
                    <button
                      key={btn.id || bIdx}
                      type="button"
                      onClick={() => processUserTurn(btn.title, btn.id || btn.action)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 text-xs font-bold transition shadow-sm"
                    >
                      {btn.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center space-x-2 text-slate-500 text-xs italic pl-9">
              <Sparkles className="w-3.5 h-3.5 animate-spin text-purple-400" />
              <span className="animate-pulse">{brandName} is responding...</span>
            </div>
          )}
        </div>

        {/* Message Input Box */}
        <form onSubmit={handleSend} className="p-3 border-t border-slate-800 bg-slate-950 flex items-center space-x-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Type a message or click a button above (${brandName})...`}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping}
            className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition disabled:opacity-40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
