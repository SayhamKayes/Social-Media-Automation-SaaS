/* Shared Hybrid Bot Flow Engine (Knowledge-First Guard + Button Doc Search + Live Order Tracking + AI Fallback) */

export const DEFAULT_AI_COST_POLICY = {
  globalBotMode: 'flow',
  requireByokForFreeAndStarter: true,
  updatedAt: ''
};

export const DEFAULT_FLOW_CONFIG = {
  botMode: 'flow',
  welcomeKeywords: [
    'hi',
    'hello',
    'hey',
    'start',
    'menu',
    'assalamualaikum',
    'salam',
    'হ্যালো',
    'হাই',
    'শুরু',
    'মেনু'
  ],
  welcomeMessage:
    'আসসালামু আলাইকুম! {{business_name}}-এ স্বাগতম। নিচের যেকোনো অপশন বেছে নিন অথবা আপনার প্রশ্ন লিখুন:',
  blockedKeywords: '',
  handoffMessage:
    'দুঃখিত! এই বিষয়ে আমি স্বয়ংক্রিয়ভাবে উত্তর দিতে পারছি না। আমাদের একজন প্রতিনিধি শীঘ্রই আপনার সাথে যুক্ত হবেন।',
  menuButtons: [
    { id: 'BTN_PRODUCTS', title: 'প্যাকেজ ও দাম', action: 'SHOW_PRODUCTS', replyText: '', docName: '', docText: '' },
    { id: 'BTN_FAQ', title: 'সাধারণ প্রশ্ন (FAQ)', action: 'SHOW_FAQ', replyText: '', docName: '', docText: '' },
    { id: 'BTN_ORDER', title: 'অর্ডার করুন', action: 'START_ORDER', replyText: '', docName: '', docText: '' }
  ],
  keywordRules: [
    {
      id: 'rule_products',
      keywords: 'price, package, cost, rate, catalog, product, দাম, প্যাকেজ, প্রাইস, কত, সার্ভিস',
      action: 'SHOW_PRODUCTS',
      replyText: ''
    },
    {
      id: 'rule_order',
      keywords: 'order, buy, confirm, purchase, নিতে চাই, অর্ডার, কিনবো, বুকিং',
      action: 'START_ORDER',
      replyText: ''
    },
    {
      id: 'rule_track_order',
      keywords: 'order status, track order, my order, আমার অর্ডার, অর্ডার স্ট্যাটাস, অর্ডার ট্র্যাক, অর্ডারের অবস্থা',
      action: 'TRACK_ORDER',
      replyText: ''
    },
    {
      id: 'rule_faq',
      keywords: 'faq, payment, bkash, nagad, delivery, refund, পেমেন্ট, বিকাশ, নগদ, ডেলিভারি',
      action: 'SHOW_FAQ',
      replyText: ''
    },
    {
      id: 'rule_contact',
      keywords: 'contact, phone, call, address, location, ঠিকানা, নাম্বার, ফোন, যোগাযোগ',
      action: 'CUSTOM_REPLY',
      replyText: 'সরাসরি কথা বলতে আমাদের সাপোর্ট নম্বরে কল করুন অথবা নিচে অর্ডার বাটনে ক্লিক করে আপনার নম্বর দিন।'
    }
  ],
  orderPrompts: {
    askPackage: 'আপনি কোন প্যাকেজ বা প্রোডাক্টটি অর্ডার করতে চাচ্ছেন? প্যাকেজটির নাম লিখুন:',
    askName: 'ধন্যবাদ! আপনার পুরো নামটি লিখুন:',
    askPhone: 'আপনার মোবাইল বা হোয়াটসঅ্যাপ নম্বরটি লিখুন:',
    askRequirements: 'কোনো ঠিকানা বা বিশেষ রিকয়ারমেন্ট থাকলে লিখুন (না থাকলে "না" লিখুন):',
    confirmSuccess:
      'অর্ডার কনফার্ম হয়েছে! আপনার অর্ডার আইডি: {{order_id}}। প্যাকেজ: {{package}}। আমাদের টিম শীঘ্রই {{phone}} নম্বরে যোগাযোগ করবে।'
  },
  fallbackMessage:
    'ধন্যবাদ মেসেজ করার জন্য! অনুগ্রহ করে নিচের অপশনগুলো থেকে একটি বেছে নিন অথবা আপনার প্রশ্নটি বিস্তারিত লিখুন:'
};

export const mergeFlowConfig = (rawConfig, defaultTemplate = null) => {
  const parseSafe = (val) => {
    if (!val) return null;
    if (typeof val === 'object') return val;
    try {
      return JSON.parse(val);
    } catch {
      return null;
    }
  };

  const base = {
    ...DEFAULT_FLOW_CONFIG,
    ...(parseSafe(defaultTemplate) || {})
  };
  const custom = parseSafe(rawConfig) || {};

  const mapButtons = (arr) =>
    arr.map((b, idx) => ({
      id: b.id || `BTN_${idx + 1}`,
      title: b.title || 'Option',
      action: b.action || 'SHOW_PRODUCTS',
      replyText: b.replyText || '',
      docName: b.docName || '',
      docText: b.docText || ''
    }));

  return {
    ...base,
    ...custom,
    blockedKeywords: custom.blockedKeywords !== undefined ? custom.blockedKeywords : (base.blockedKeywords || ''),
    handoffMessage: custom.handoffMessage || base.handoffMessage || DEFAULT_FLOW_CONFIG.handoffMessage,
    welcomeKeywords: Array.isArray(custom.welcomeKeywords)
      ? (custom.welcomeKeywords.length > 0 ? custom.welcomeKeywords : DEFAULT_FLOW_CONFIG.welcomeKeywords)
      : typeof custom.welcomeKeywords === 'string' && custom.welcomeKeywords.trim()
        ? custom.welcomeKeywords.split(',').map((s) => s.trim()).filter(Boolean)
        : Array.isArray(base.welcomeKeywords)
          ? base.welcomeKeywords
          : DEFAULT_FLOW_CONFIG.welcomeKeywords,
    menuButtons:
      Array.isArray(custom.menuButtons) && custom.menuButtons.length > 0
        ? mapButtons(custom.menuButtons)
        : Array.isArray(base.menuButtons)
          ? mapButtons(base.menuButtons)
          : DEFAULT_FLOW_CONFIG.menuButtons,
    keywordRules:
      Array.isArray(custom.keywordRules) && custom.keywordRules.length > 0
        ? custom.keywordRules
        : Array.isArray(base.keywordRules)
          ? base.keywordRules
          : DEFAULT_FLOW_CONFIG.keywordRules,
    orderPrompts: {
      ...DEFAULT_FLOW_CONFIG.orderPrompts,
      ...(base.orderPrompts || {}),
      ...(custom.orderPrompts || {})
    }
  };
};

export const renderBrandTemplate = (text = '', vars = {}) => {
  return String(text || '')
    .replace(/\{\{\s*(business_name|brand_name|page_name)\s*\}\}/gi, vars.businessName || 'আমাদের প্রতিষ্ঠান')
    .replace(/\{\{\s*order_id\s*\}\}/gi, vars.orderId || '')
    .replace(/\{\{\s*package\s*\}\}/gi, vars.packageName || '')
    .replace(/\{\{\s*phone\s*\}\}/gi, vars.phone || '')
    .replace(/\{\{\s*customer_name\s*\}\}/gi, vars.customerName || '');
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'you', 'your', 'can', 'how', 'what', 'when', 'where', 'which', 'with',
  'have', 'this', 'that', 'from', 'about', 'will', 'please', 'tell', 'know', 'want', 'need',
  'আপনার', 'আপনি', 'আমি', 'আমার', 'আমাদের', 'কিভাবে', 'কীভাবে', 'কত', 'কেন', 'কোথায়', 'কোথায়',
  'জানতে', 'চাই', 'বলুন', 'দেন', 'দিন', 'হবে', 'হয়', 'হয়', 'করে', 'করতে', 'পাবো', 'পাব', 'আছে', 'নাকি', 'এটা', 'সেটা'
]);

/* Extract Restricted / [DO NOT ANSWER] terms & [HUMAN HANDOFF] message from Knowledge Base + Config */
export const parseKbGuard = (knowledgeBase = '', blockedKeywordsStr = '', defaultHandoff = '') => {
  const blocked = [];
  let handoff = defaultHandoff || DEFAULT_FLOW_CONFIG.handoffMessage;
  const searchableLines = [];

  String(blockedKeywordsStr || '')
    .split(/[,\n;|]+/)
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 2)
    .forEach((t) => blocked.push(t));

  const lines = String(knowledgeBase || '').replace(/\r\n/g, '\n').split('\n');
  let mode = 'normal';

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i].trim();
    if (!raw) continue;

    if (/^\[(do\s*not\s*answer|restricted|blocked|forbidden)[^\]]*\]$/i.test(raw) || /^#{1,3}\s*(do\s*not\s*answer|restricted|blocked|উত্তর\s*দেবে\s*না|নিষিদ্ধ)/i.test(raw)) {
      mode = 'blocked';
      continue;
    }
    if (/^\[human\s*handoff[^\]]*\]$/i.test(raw) || /^#{1,3}\s*(human\s*handoff|প্রতিনিধি)/i.test(raw)) {
      mode = 'handoff';
      continue;
    }
    if (/^\[[^\]]+\]$/.test(raw) || /^#{1,3}\s+/.test(raw)) {
      mode = 'normal';
      continue;
    }

    if (/^(?:do\s*not\s*answer|restricted|উত্তর\s*দেবে\s*না|নিষিদ্ধ)\s*[:=-]/i.test(raw)) {
      const rhs = raw.replace(/^[^:=-]+[:=-]\s*/, '');
      rhs.split(/[,;|]+/).map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2).forEach((t) => blocked.push(t));
      continue;
    }
    if (/^(?:handoff(?:\s*message)?|প্রতিনিধি\s*মেসেজ)\s*[:=-]/i.test(raw)) {
      const rhs = raw.replace(/^[^:=-]+[:=-]\s*/, '').trim();
      if (rhs) handoff = rhs;
      continue;
    }

    if (mode === 'blocked') {
      const cleanB = raw.replace(/^[-•*]\s*/, '');
      cleanB.split(/[,;|]+/).map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2).forEach((t) => blocked.push(t));
    } else if (mode === 'handoff') {
      handoff = raw.replace(/^[-•*]\s*/, '').trim() || handoff;
    } else if (!/^={4,}$/.test(raw)) {
      searchableLines.push(raw);
    }
  }

  return {
    blockedTerms: Array.from(new Set(blocked)),
    handoffMessage: handoff,
    searchableKbText: searchableLines.join('\n')
  };
};

/* Search Knowledge Base & Button Uploaded Docs cleanly using Unicode Bangla + English token scoring */
export const searchDocSnippetMatch = (query = '', docSources = []) => {
  const cleanQuery = String(query || '').trim().toLowerCase();
  if (!cleanQuery || cleanQuery.length < 3) return '';

  const allTokens = cleanQuery.match(/[\u0980-\u09FFa-z0-9]{2,}/gi) || [];
  const meaningfulTokens = Array.from(new Set(allTokens.filter((t) => !STOP_WORDS.has(t))));
  if (meaningfulTokens.length === 0 && cleanQuery.length < 4) return '';

  const candidates = [];

  docSources.forEach((src) => {
    const raw = String(src || '').replace(/\r\n/g, '\n').trim();
    if (!raw) return;
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (/^\[[^\]]+\]$/.test(line) || /^#{1,3}\s+/.test(line) || /^={4,}$/.test(line)) continue;

      if (/^Q\s*:/i.test(line) && i + 1 < lines.length && /^A\s*:/i.test(lines[i + 1])) {
        const qText = line.replace(/^Q\s*:\s*/i, '').trim();
        const aText = lines[i + 1].replace(/^A\s*:\s*/i, '').trim();
        candidates.push({ display: `${qText}\nউত্তর: ${aText}`, hay: `${qText} ${aText}`.toLowerCase() });
        i += 1;
        continue;
      }

      if (line.includes('|') && /^Q\s*:/i.test(line)) {
        const [qPart, ...aParts] = line.split('|');
        const ans = aParts.join(' | ').trim();
        const qText = qPart.replace(/^Q\s*:\s*/i, '').replace(/\([^)]*\)/g, '').trim();
        if (ans) {
          candidates.push({ display: `${qText}\nউত্তর: ${ans}`, hay: `${qPart} ${ans}`.toLowerCase() });
          continue;
        }
      }

      const cleaned = line.replace(/^[-•*]\s*/, '').trim();
      if (cleaned.length >= 6) {
        candidates.push({ display: cleaned, hay: cleaned.toLowerCase() });
      }
    }
  });

  const scored = candidates
    .map((item) => {
      let score = 0;
      if (cleanQuery.length >= 5 && item.hay.includes(cleanQuery)) score += 5;
      meaningfulTokens.forEach((tok) => {
        if (item.hay.includes(tok)) score += 2;
      });
      return { ...item, score };
    })
    .filter((item) => item.score >= (meaningfulTokens.length >= 3 ? 4 : 2))
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) return '';

  const uniqueTop = [];
  const seen = new Set();
  for (const s of scored) {
    if (!seen.has(s.display)) {
      seen.add(s.display);
      uniqueTop.push(s.display);
    }
    if (uniqueTop.length >= 3) break;
  }
  return uniqueTop.join('\n\n');
};

/* Detect Order Status / Tracking Query and extract Order ID or Phone Number */
export const detectOrderTrackingQuery = (rawText = '') => {
  const s = String(rawText || '').trim();
  const lower = s.toLowerCase();
  const orderIdMatch = s.match(/\b(ORD-\d{3,10})\b/i);
  const phoneMatch = s.match(/(?:\+?880|01)[-\s\d]{8,14}/);
  const hasTrackIntent =
    Boolean(orderIdMatch) ||
    lower.includes('order status') ||
    lower.includes('track order') ||
    lower.includes('my order') ||
    lower.includes('check order') ||
    s.includes('অর্ডার স্ট্যাটাস') ||
    s.includes('অর্ডারের অবস্থা') ||
    s.includes('অর্ডার ট্র্যাক') ||
    s.includes('আমার অর্ডার') ||
    ((lower.includes('status') || s.includes('স্ট্যাটাস') || s.includes('কবে পাবো') || s.includes('অবস্থা')) &&
      (lower.includes('order') || s.includes('অর্ডার') || Boolean(phoneMatch)));

  if (!hasTrackIntent) return null;
  return {
    orderId: orderIdMatch ? orderIdMatch[1].toUpperCase() : '',
    phone: phoneMatch ? phoneMatch[0].replace(/[^\d+]/g, '') : ''
  };
};

/* Run evaluation of the Knowledge-First Hybrid Flow Engine */
export const evaluateFlowTurn = ({
  inputText = '',
  payloadId = '',
  flowConfig = DEFAULT_FLOW_CONFIG,
  sessionState = { current_step: 'IDLE', data: {} },
  businessName = 'AutoReply Business',
  businessProfile = null,
  knowledgeBase = '',
  aiCostPolicy = DEFAULT_AI_COST_POLICY,
  planTier = 'free',
  hasByokKey = false,
  hasPlatformKey = false
}) => {
  const cfg = mergeFlowConfig(flowConfig);
  const rawText = String(inputText || '').trim();
  const lowerText = rawText.toLowerCase();
  const payload = String(payloadId || '').trim().toUpperCase();
  const currentStep = sessionState?.current_step || 'IDLE';
  const sessData = { ...(sessionState?.data || {}) };
  const botMode = cfg.botMode || aiCostPolicy?.globalBotMode || 'flow';

  const makeButtons = () =>
    (cfg.menuButtons || []).slice(0, 10).map((b, idx) => ({
      id: b.id || `BTN_${idx + 1}`,
      title: b.title,
      action: b.action,
      replyText: b.replyText || ''
    }));

  const findButtonByAction = (act) =>
    (cfg.menuButtons || []).find((b) => String(b.action || '').toUpperCase() === act && b.docText && b.docText.trim());

  const formatDocPreview = (docText = '', heading = '') => {
    const cleanLines = String(docText || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !/^\[Sheet:/.test(l) && !/^={4,}$/.test(l))
      .slice(0, 10);
    return `${heading}\n\n${cleanLines.join('\n')}`.trim();
  };

  const formatProductsText = (specificDocText = '') => {
    const btnDoc = specificDocText || findButtonByAction('SHOW_PRODUCTS')?.docText || '';
    const header = `${businessName} এর প্রোডাক্ট ও প্যাকেজসমূহ:`;
    if (btnDoc.trim()) {
      return `${formatDocPreview(btnDoc, header)}\n\nঅর্ডার করতে চাইলে "অর্ডার করুন" বাটনে ক্লিক করুন।`;
    }
    const services = businessProfile?.servicesOffered || '';
    const kbLines = String(knowledgeBase || '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#') && !/^\[/.test(l))
      .slice(0, 6);

    if (services) {
      const paymentNote = businessProfile?.paymentMethods ? `\nপেমেন্ট: ${businessProfile.paymentMethods}` : '';
      return `${header}\n\n• ${services}${paymentNote}\n\nঅর্ডার করতে চাইলে নিচের "অর্ডার করুন" বাটনে ক্লিক করুন।`;
    }
    if (kbLines.length > 0) {
      return `${header}\n\n${kbLines.join('\n')}\n\nঅর্ডার করতে চাইলে "অর্ডার করুন" বাটনে ক্লিক করুন।`;
    }
    return `${header}\n\nআমাদের Google Sheet ও ক্যাটালগে সংযুক্ত সকল প্যাকেজ পাওয়া যাচ্ছে। কোনটি সম্পর্কে জানতে চান বা অর্ডার করতে চান?`;
  };

  const formatFaqText = (specificDocText = '') => {
    const btnDoc = specificDocText || findButtonByAction('SHOW_FAQ')?.docText || '';
    const header = `${businessName} সাধারণ তথ্য (FAQ):`;
    if (btnDoc.trim()) {
      return formatDocPreview(btnDoc, header);
    }
    const parts = [];
    if (businessProfile?.workingHours) parts.push(`• সময়: ${businessProfile.workingHours}`);
    if (businessProfile?.paymentMethods) parts.push(`• পেমেন্ট: ${businessProfile.paymentMethods}`);
    if (businessProfile?.deliveryPolicy) parts.push(`• ডেলিভারি: ${businessProfile.deliveryPolicy}`);
    if (businessProfile?.supportPhone) parts.push(`• সাপোর্ট ফোন: ${businessProfile.supportPhone}`);
    if (businessProfile?.websiteUrl) parts.push(`• ওয়েবসাইট: ${businessProfile.websiteUrl}`);
    if (parts.length > 0) {
      return `${header}\n\n${parts.join('\n')}`;
    }
    return `${businessName} FAQ: আমরা বিকাশ, নগদ, রকেট ও ব্যাংক ট্রান্সফার গ্রহণ করি এবং দ্রুত ডেলিভারি সুবিধা দিই।`;
  };

  /* 0. Cancel / Reset command always exits an active order funnel */
  if (lowerText === 'cancel' || lowerText === 'menu' || lowerText === 'বাতিল' || payload === 'MAIN_MENU') {
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      replyText: renderBrandTemplate(cfg.welcomeMessage, { businessName }),
      buttons: makeButtons(),
      nextSession: { current_step: 'IDLE', data: {} }
    };
  }

  /* If aiCostPolicy / Admin / Master permits AI */
  const tier = String(planTier || 'free').toLowerCase();
  const requireByok = aiCostPolicy?.requireByokForFreeAndStarter !== false;
  const freeOrStarter = tier === 'free' || tier === 'starter';
  const isAdminOrMasterAssigned = botMode === 'hybrid' || botMode === 'ai';
  const canUseAi = hasByokKey || (hasPlatformKey && (isAdminOrMasterAssigned || !requireByok || !freeOrStarter));

  /* Multi-Step Order Capture Funnel */
  if (currentStep === 'ASK_PACKAGE') {
    const nextData = { ...sessData, selected_package: rawText };
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      replyText: renderBrandTemplate(cfg.orderPrompts.askName, { businessName, packageName: rawText }),
      buttons: [],
      nextSession: { current_step: 'ASK_NAME', data: nextData }
    };
  }
  if (currentStep === 'ASK_NAME') {
    const nextData = { ...sessData, customer_name: rawText };
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      replyText: renderBrandTemplate(cfg.orderPrompts.askPhone, { businessName, customerName: rawText }),
      buttons: [],
      nextSession: { current_step: 'ASK_PHONE', data: nextData }
    };
  }
  if (currentStep === 'ASK_PHONE') {
    const nextData = { ...sessData, phone_number: rawText };
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      replyText: renderBrandTemplate(cfg.orderPrompts.askRequirements, { businessName, phone: rawText }),
      buttons: [],
      nextSession: { current_step: 'ASK_REQUIREMENTS', data: nextData }
    };
  }
  if (currentStep === 'ASK_REQUIREMENTS') {
    const orderId = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const completedOrder = {
      order_id: orderId,
      customer_name: sessData.customer_name || 'Customer',
      phone_number: sessData.phone_number || '',
      selected_package: sessData.selected_package || 'Standard Package',
      customer_requirements: rawText
    };
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      completedOrder,
      replyText: renderBrandTemplate(cfg.orderPrompts.confirmSuccess, {
        businessName,
        orderId,
        packageName: completedOrder.selected_package,
        phone: completedOrder.phone_number,
        customerName: completedOrder.customer_name
      }),
      buttons: makeButtons(),
      nextSession: { current_step: 'IDLE', data: {} }
    };
  }

  /* 1. Interactive Menu Button Tap Payload */
  if (payload) {
    const matchedBtn = (cfg.menuButtons || []).find(
      (b) => String(b.id).toUpperCase() === payload || String(b.action).toUpperCase() === payload
    );
    const action = matchedBtn?.action || payload;
    if (action === 'SHOW_PRODUCTS') {
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: formatProductsText(matchedBtn?.docText || ''),
        buttons: makeButtons(),
        nextSession: { current_step: 'IDLE', data: {} }
      };
    }
    if (action === 'SHOW_FAQ') {
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: formatFaqText(matchedBtn?.docText || ''),
        buttons: makeButtons(),
        nextSession: { current_step: 'IDLE', data: {} }
      };
    }
    if (action === 'START_ORDER') {
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: renderBrandTemplate(cfg.orderPrompts.askPackage, { businessName }),
        buttons: [],
        nextSession: { current_step: 'ASK_PACKAGE', data: {} }
      };
    }
    if (action === 'TRACK_ORDER') {
      return {
        handledByFlow: true,
        route: 'TRACK_ORDER',
        orderQuery: { orderId: '', phone: '' },
        buttons: makeButtons(),
        nextSession: { current_step: 'IDLE', data: {} }
      };
    }
    if (action === 'CUSTOM_REPLY' && (matchedBtn?.docText || matchedBtn?.replyText)) {
      const replyOut = matchedBtn.docText
        ? formatDocPreview(matchedBtn.docText, matchedBtn.replyText ? renderBrandTemplate(matchedBtn.replyText, { businessName }) : matchedBtn.title)
        : renderBrandTemplate(matchedBtn.replyText, { businessName });
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: replyOut,
        buttons: makeButtons(),
        nextSession: { current_step: 'IDLE', data: {} }
      };
    }
  }

  /* 2. KNOWLEDGE BASE RESTRICTED CHECK FIRST ([DO NOT ANSWER] / Blocked Keywords -> Human Handoff) */
  const kbGuard = parseKbGuard(knowledgeBase, cfg.blockedKeywords, cfg.handoffMessage);
  const isBlockedTopic = kbGuard.blockedTerms.some((term) => term && lowerText.includes(term));
  if (isBlockedTopic) {
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      replyText: renderBrandTemplate(kbGuard.handoffMessage, { businessName }),
      buttons: makeButtons(),
      nextSession: { current_step: 'IDLE', data: {} }
    };
  }

  if (botMode === 'ai' && canUseAi) {
    return {
      handledByFlow: false,
      route: 'AI_FALLBACK',
      canUseAi: true,
      nextSession: sessionState
    };
  }

  /* 3. Live Order Tracking Detection (ORD-xxxxx or "order status" / "আমার অর্ডার") BEFORE Start Order */
  const trackReq = detectOrderTrackingQuery(rawText);
  if (trackReq) {
    return {
      handledByFlow: true,
      route: 'TRACK_ORDER',
      orderQuery: trackReq,
      buttons: makeButtons(),
      nextSession: { current_step: 'IDLE', data: {} }
    };
  }

  /* 4. Welcome / Greeting Keywords & Numeric Shortcuts */
  const isGreeting = (cfg.welcomeKeywords || []).some((kw) => {
    const k = String(kw || '').trim().toLowerCase();
    return k && (lowerText === k || lowerText.startsWith(`${k} `));
  });
  if (isGreeting || lowerText === '1' || lowerText === '2' || lowerText === '3') {
    if (lowerText === '1') {
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: formatProductsText(),
        buttons: makeButtons(),
        nextSession: { current_step: 'IDLE', data: {} }
      };
    }
    if (lowerText === '2') {
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: formatFaqText(),
        buttons: makeButtons(),
        nextSession: { current_step: 'IDLE', data: {} }
      };
    }
    if (lowerText === '3') {
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: renderBrandTemplate(cfg.orderPrompts.askPackage, { businessName }),
        buttons: [],
        nextSession: { current_step: 'ASK_PACKAGE', data: {} }
      };
    }
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      replyText: renderBrandTemplate(cfg.welcomeMessage, { businessName }),
      buttons: makeButtons(),
      nextSession: { current_step: 'IDLE', data: {} }
    };
  }

  /* 5. Explicit START_ORDER / TRACK_ORDER keyword rules take precedence so "অর্ডার করতে চাই" starts funnel cleanly */
  for (const rule of cfg.keywordRules || []) {
    if (rule.action !== 'START_ORDER' && rule.action !== 'TRACK_ORDER') continue;
    const kwList = String(rule.keywords || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (kwList.some((kw) => lowerText.includes(kw))) {
      if (rule.action === 'TRACK_ORDER') {
        return {
          handledByFlow: true,
          route: 'TRACK_ORDER',
          orderQuery: detectOrderTrackingQuery(rawText) || { orderId: '', phone: '' },
          buttons: makeButtons(),
          nextSession: { current_step: 'IDLE', data: {} }
        };
      }
      return {
        handledByFlow: true,
        route: 'DIRECT_REPLY',
        replyText: renderBrandTemplate(cfg.orderPrompts.askPackage, { businessName }),
        buttons: [],
        nextSession: { current_step: 'ASK_PACKAGE', data: {} }
      };
    }
  }

  /* 6. KNOWLEDGE BASE + BUTTON ATTACHED DOCS SEARCH (Check if answer exists inside KB or Button files!) */
  const buttonDocs = (cfg.menuButtons || []).map((b) => b.docText).filter((t) => t && t.trim());
  const kbDirectAnswer = searchDocSnippetMatch(rawText, [...buttonDocs, kbGuard.searchableKbText]);
  if (kbDirectAnswer) {
    return {
      handledByFlow: true,
      route: 'DIRECT_REPLY',
      replyText: kbDirectAnswer,
      buttons: makeButtons(),
      nextSession: { current_step: 'IDLE', data: {} }
    };
  }

  /* 7. Remaining Keyword Auto-Reply Rules */
  for (const rule of cfg.keywordRules || []) {
    if (rule.action === 'START_ORDER' || rule.action === 'TRACK_ORDER') continue;
    const kwList = String(rule.keywords || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const matched = kwList.some((kw) => lowerText.includes(kw));
    if (matched) {
      if (rule.action === 'SHOW_PRODUCTS') {
        return {
          handledByFlow: true,
          route: 'DIRECT_REPLY',
          replyText: formatProductsText(),
          buttons: makeButtons(),
          nextSession: { current_step: 'IDLE', data: {} }
        };
      }
      if (rule.action === 'SHOW_FAQ') {
        return {
          handledByFlow: true,
          route: 'DIRECT_REPLY',
          replyText: formatFaqText(),
          buttons: makeButtons(),
          nextSession: { current_step: 'IDLE', data: {} }
        };
      }
      if (rule.replyText) {
        return {
          handledByFlow: true,
          route: 'DIRECT_REPLY',
          replyText: renderBrandTemplate(rule.replyText, { businessName }),
          buttons: makeButtons(),
          nextSession: { current_step: 'IDLE', data: {} }
        };
      }
    }
  }

  /* 8. Hybrid AI Fallback (ONLY if mode != 'flow' and allowed) OR Default Fallback Menu */
  if (botMode !== 'flow' && canUseAi) {
    return {
      handledByFlow: false,
      route: 'AI_FALLBACK',
      canUseAi: true,
      nextSession: sessionState
    };
  }

  return {
    handledByFlow: true,
    route: 'DIRECT_REPLY',
    replyText: renderBrandTemplate(cfg.fallbackMessage, { businessName }),
    buttons: makeButtons(),
    nextSession: { current_step: 'IDLE', data: {} }
  };
};
