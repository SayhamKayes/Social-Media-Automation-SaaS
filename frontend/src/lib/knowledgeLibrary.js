import { supabase, isSupabaseConfigured } from './supabaseClient';

/* Plan Quota Limits for Messages, Bot AI Tokens, Unique Contacts, and Social Auto-Posts */
export const PLAN_QUOTA_LIMITS = {
  free: {
    id: 'free',
    name: 'Free Trial',
    priceBDT: '৳0',
    pagesAllowed: 1,
    contactLimit: 10,
    contactLabel: '10 Unique',
    messageLimit: 5000,
    messageLabel: '5K / Month',
    tokenLimit: 50000,
    tokenLabel: '50K / Month',
    postLimit: 5,
    postLabel: '5 / Month'
  },
  starter: {
    id: 'starter',
    name: 'Starter Growth',
    priceBDT: '৳1,499',
    pagesAllowed: 3,
    contactLimit: 2500,
    contactLabel: '2,500 Unique',
    messageLimit: 50000,
    messageLabel: '50K / Month',
    tokenLimit: 500000,
    tokenLabel: '500K / Month',
    postLimit: 20,
    postLabel: '20 / Month'
  },
  business: {
    id: 'business',
    name: 'Business Pro',
    priceBDT: '৳3,999',
    pagesAllowed: 10,
    contactLimit: 15000,
    contactLabel: '15,000 Unique',
    messageLimit: 250000,
    messageLabel: '250K / Month',
    tokenLimit: 2500000,
    tokenLabel: '2.5M / Month',
    postLimit: 60,
    postLabel: '60 / Month'
  },
  agency: {
    id: 'agency',
    name: 'Agency Enterprise',
    priceBDT: '৳9,999',
    pagesAllowed: 25,
    contactLimit: 50000,
    contactLabel: '50,000 Unique',
    messageLimit: 10000000,
    messageLabel: '10M / Month',
    tokenLimit: 10000000,
    tokenLabel: '10M / Month',
    postLimit: 99999,
    postLabel: 'Unlimited'
  }
};

export const getPlanQuotaConfig = (tier = 'free') => {
  const key = String(tier || 'free').toLowerCase();
  return PLAN_QUOTA_LIMITS[key] || PLAN_QUOTA_LIMITS.free;
};

/* Calculate Next Monthly Token Reset Date for a User Profile */
export const getNextTokenResetDate = (userProfile = null, usageData = null) => {
  if (usageData?.nextResetAt) {
    const customDate = new Date(usageData.nextResetAt);
    if (!isNaN(customDate.getTime())) return customDate;
  }
  if (userProfile?.subscription_expires_at) {
    const exp = new Date(userProfile.subscription_expires_at);
    if (!isNaN(exp.getTime())) return exp;
  }
  const baseDate = userProfile?.subscription_started_at
    ? new Date(userProfile.subscription_started_at)
    : userProfile?.created_at
      ? new Date(userProfile.created_at)
      : new Date();

  const nextReset = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
  /* If that 30-day mark is in the past, roll forward to the next 30-day cycle */
  const now = new Date();
  while (nextReset < now) {
    nextReset.setTime(nextReset.getTime() + 30 * 24 * 60 * 60 * 1000);
  }
  return nextReset;
};

/* Read User Monthly Token / Message / Post Usage & Custom Limits */
export const getLocalQuotaUsage = (userId = 'default') => {
  try {
    const raw = localStorage.getItem(`saas_quota_usage_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        messagesUsed: Number(parsed.messagesUsed) || 0,
        tokensUsed: Number(parsed.tokensUsed) || 0,
        postsUsed: Number(parsed.postsUsed) || 0,
        contactsUsed: Number(parsed.contactsUsed) || 0,
        customTokenLimit: parsed.customTokenLimit ? Number(parsed.customTokenLimit) : null,
        customMessageLimit: parsed.customMessageLimit ? Number(parsed.customMessageLimit) : null,
        customPostLimit: parsed.customPostLimit ? Number(parsed.customPostLimit) : null,
        customContactLimit: parsed.customContactLimit ? Number(parsed.customContactLimit) : null,
        nextResetAt: parsed.nextResetAt || null
      };
    }
  } catch {
    /* ignore parse error */
  }
  return {
    messagesUsed: 0,
    tokensUsed: 0,
    postsUsed: 0,
    contactsUsed: 0,
    customTokenLimit: null,
    customMessageLimit: null,
    customPostLimit: null,
    customContactLimit: null,
    nextResetAt: null
  };
};

/* Sync User Quota Usage from Supabase platform_settings (and backfill local usage if Supabase is behind) */
export const fetchSupabaseQuotaUsage = async (userId) => {
  const localUser = getLocalQuotaUsage(userId);
  const localDefault = userId && userId !== 'default' ? getLocalQuotaUsage('default') : null;
  const bestLocal =
    localDefault &&
    (localDefault.tokensUsed > localUser.tokensUsed ||
      localDefault.messagesUsed > localUser.messagesUsed ||
      localDefault.postsUsed > localUser.postsUsed ||
      localDefault.contactsUsed > localUser.contactsUsed)
      ? {
          ...localUser,
          messagesUsed: Math.max(localUser.messagesUsed, localDefault.messagesUsed),
          tokensUsed: Math.max(localUser.tokensUsed, localDefault.tokensUsed),
          postsUsed: Math.max(localUser.postsUsed, localDefault.postsUsed),
          contactsUsed: Math.max(localUser.contactsUsed, localDefault.contactsUsed)
        }
      : localUser;

  if (!isSupabaseConfigured() || !userId || userId === 'default') {
    return bestLocal;
  }

  try {
    const { data } = await supabase
      .from('platform_settings')
      .select('setting_value')
      .eq('setting_key', `quota_usage_${userId}`)
      .maybeSingle();

    if (data?.setting_value) {
      const parsed = JSON.parse(data.setting_value);
      const dbUsage = {
        messagesUsed: Number(parsed.messagesUsed) || 0,
        tokensUsed: Number(parsed.tokensUsed) || 0,
        postsUsed: Number(parsed.postsUsed) || 0,
        contactsUsed: Number(parsed.contactsUsed) || 0,
        customTokenLimit: parsed.customTokenLimit ? Number(parsed.customTokenLimit) : null,
        customMessageLimit: parsed.customMessageLimit ? Number(parsed.customMessageLimit) : null,
        customPostLimit: parsed.customPostLimit ? Number(parsed.customPostLimit) : null,
        customContactLimit: parsed.customContactLimit ? Number(parsed.customContactLimit) : null,
        nextResetAt: parsed.nextResetAt || null
      };

      /* Supabase is the authoritative source of truth for live quota (prevents stale simulator cache from overwriting DB resets) */
      localStorage.setItem(`saas_quota_usage_${userId}`, JSON.stringify(dbUsage));
      return dbUsage;
    }

    /* No row in Supabase yet: if user has any local usage, persist it to Supabase so Admin Panel sees it */
    if (bestLocal.tokensUsed > 0 || bestLocal.messagesUsed > 0 || bestLocal.postsUsed > 0 || bestLocal.contactsUsed > 0) {
      const initialSync = { ...bestLocal, updatedAt: new Date().toISOString() };
      localStorage.setItem(`saas_quota_usage_${userId}`, JSON.stringify(initialSync));
      await supabase.from('platform_settings').upsert(
        {
          setting_key: `quota_usage_${userId}`,
          setting_value: JSON.stringify(initialSync),
          updated_at: new Date().toISOString()
        },
        { onConflict: 'setting_key' }
      );
      return initialSync;
    }
  } catch {
    /* fallback to local */
  }
  return bestLocal;
};

/* Get Effective Quota Limits + Remaining Counts for a User (Dynamically reads Admin-edited packages first) */
export const getEffectiveUserQuota = (userProfile = null, usageOverride = null, livePackages = null) => {
  const planTier = String(userProfile?.plan_tier || 'free').toLowerCase();
  const basePlan = getPlanQuotaConfig(planTier);
  const usage = usageOverride || getLocalQuotaUsage(userProfile?.id || 'default');
  let pkgList = Array.isArray(livePackages) && livePackages.length > 0 ? livePackages : null;
  if (!pkgList && typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('saas_live_packages_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) pkgList = parsed;
      }
    } catch {
      /* ignore cache error */
    }
  }
  const matchedLivePkg = pkgList
    ? pkgList.find((p) => String(p.id || '').toLowerCase() === planTier)
    : null;

  const pickFiniteNum = (val, fallback) => {
    if (val === '' || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };

  const parsePkgFeatNum = (regex, fallback) => {
    if (!matchedLivePkg || !Array.isArray(matchedLivePkg.features)) return fallback;
    const line = matchedLivePkg.features.find((f) => regex.test(String(f || '')) && (/[0-9]/.test(String(f || '')) || /unlimited/i.test(String(f || ''))))
      || matchedLivePkg.features.find((f) => regex.test(String(f || '')));
    if (!line) return fallback;
    if (/unlimited/i.test(line)) return 99999;
    const m = String(line).match(/([0-9][0-9.,]*)\s*([kmb])?/i);
    if (!m) return fallback;
    const n = Number(m[1].replace(/,/g, ''));
    if (!Number.isFinite(n) || n < 0) return fallback;
    const suf = (m[2] || '').toUpperCase();
    if (suf === 'K') return Math.round(n * 1000);
    if (suf === 'M') return Math.round(n * 1000000);
    if (suf === 'B') return Math.round(n * 1000000000);
    return Math.round(n);
  };

  const tierTokenLimit = pickFiniteNum(matchedLivePkg?.token_limit, parsePkgFeatNum(/ai token|bot ai/i, basePlan.tokenLimit));
  const tierMessageLimit = pickFiniteNum(matchedLivePkg?.message_limit, parsePkgFeatNum(/message credit|messages/i, basePlan.messageLimit));
  const tierPostLimit = pickFiniteNum(matchedLivePkg?.post_limit, parsePkgFeatNum(/auto-post|social auto/i, basePlan.postLimit));
  const tierContactLimit = pickFiniteNum(matchedLivePkg?.contact_limit, parsePkgFeatNum(/contact/i, basePlan.contactLimit));

  const tokenLimit = pickFiniteNum(usage.customTokenLimit, tierTokenLimit);
  const messageLimit = pickFiniteNum(usage.customMessageLimit, tierMessageLimit);
  const postLimit = pickFiniteNum(usage.customPostLimit, tierPostLimit);
  const contactLimit = pickFiniteNum(usage.customContactLimit, tierContactLimit);

  const tokensUsed = Number(usage.tokensUsed) || 0;
  const messagesUsed = Number(usage.messagesUsed) || 0;
  const postsUsed = Number(usage.postsUsed) || 0;
  const contactsUsed = Number(usage.contactsUsed) || 0;

  const tokensRemaining = Math.max(0, tokenLimit - tokensUsed);
  const messagesRemaining = Math.max(0, messageLimit - messagesUsed);
  const postsRemaining = Math.max(0, postLimit - postsUsed);
  const contactsRemaining = Math.max(0, contactLimit - contactsUsed);

  const isTokenExhausted = tokensUsed >= tokenLimit;
  const isMessageExhausted = messagesUsed >= messageLimit;
  const isContactExhausted = contactsUsed >= contactLimit;
  const nextResetDate = getNextTokenResetDate(userProfile, usage);

  return {
    planName: matchedLivePkg?.name || basePlan.name,
    priceBDT: matchedLivePkg?.price_bdt || basePlan.priceBDT,
    tokenLimit,
    tokensUsed,
    tokensRemaining,
    isTokenExhausted,
    messageLimit,
    messagesUsed,
    messagesRemaining,
    isMessageExhausted,
    postLimit,
    postsUsed,
    postsRemaining,
    contactLimit,
    contactsUsed,
    contactsRemaining,
    isContactExhausted,
    nextResetDate
  };
};

export const incrementQuotaUsage = async (userId = 'default', { messages = 0, tokens = 0, posts = 0, contacts = 0 }) => {
  const current = await fetchSupabaseQuotaUsage(userId);
  const updated = {
    ...current,
    messagesUsed: current.messagesUsed + messages,
    tokensUsed: current.tokensUsed + tokens,
    postsUsed: current.postsUsed + posts,
    contactsUsed: (current.contactsUsed || 0) + contacts,
    updatedAt: new Date().toISOString()
  };

  localStorage.setItem(`saas_quota_usage_${userId}`, JSON.stringify(updated));

  if (isSupabaseConfigured() && userId && userId !== 'default') {
    try {
      await supabase.from('platform_settings').upsert(
        {
          setting_key: `quota_usage_${userId}`,
          setting_value: JSON.stringify(updated),
          updated_at: new Date().toISOString()
        },
        { onConflict: 'setting_key' }
      );
    } catch {
      /* ignore sync error */
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('saas-quota-updated', { detail: { userId, usage: updated } }));
  }

  return updated;
};

/* Native browser .docx, .xlsx/.xls, .pdf, .txt, .md, .csv, and .json document text extractor */
export const extractTextFromDocument = async (file) => {
  if (!file) return '';
  const fileName = (file.name || '').toLowerCase();

  if (
    fileName.endsWith('.txt') ||
    fileName.endsWith('.md') ||
    fileName.endsWith('.csv') ||
    fileName.endsWith('.json')
  ) {
    return (await file.text()).trim();
  }

  /* Excel (.xlsx / .xls) extraction via SheetJS */
  if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
    const XLSX = await import('xlsx');
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetsOut = [];
    workbook.SheetNames.forEach((sheetName) => {
      const ws = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      const cleanRows = rows
        .map((r) => r.map((c) => String(c ?? '').trim()).filter(Boolean).join(' | '))
        .filter(Boolean);
      if (cleanRows.length > 0) {
        sheetsOut.push(`[Sheet: ${sheetName}]\n${cleanRows.join('\n')}`);
      }
    });
    return sheetsOut.join('\n\n').trim();
  }

  /* Text-based PDF (.pdf) extraction via pdfjs-dist */
  if (fileName.endsWith('.pdf')) {
    const pdfjsLib = await import('pdfjs-dist');
    const pdfWorkerMod = await import('pdfjs-dist/build/pdf.worker.mjs?url');
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerMod.default;
    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
    const pageTexts = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const linesMap = [];
      let currentLine = [];
      let lastY = null;
      (textContent.items || []).forEach((item) => {
        const str = String(item.str || '').trim();
        if (!str) return;
        const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.length > 0) linesMap.push(currentLine.join(' '));
          currentLine = [str];
        } else {
          currentLine.push(str);
        }
        if (y !== null) lastY = y;
      });
      if (currentLine.length > 0) linesMap.push(currentLine.join(' '));
      const joined = linesMap.join('\n').trim();
      if (joined) pageTexts.push(joined);
    }
    return pageTexts.join('\n\n').trim();
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  let offset = 0;
  while (offset + 30 < bytes.length) {
    const signature = view.getUint32(offset, true);
    if (signature !== 0x04034b50) {
      offset += 1;
      continue;
    }

    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const fileNameLength = view.getUint16(offset + 26, true);
    const extraFieldLength = view.getUint16(offset + 28, true);

    const nameBytes = bytes.subarray(offset + 30, offset + 30 + fileNameLength);
    const entryName = new TextDecoder('utf-8').decode(nameBytes);
    const dataStart = offset + 30 + fileNameLength + extraFieldLength;

    if (entryName === 'word/document.xml') {
      let actualEnd = dataStart + compressedSize;
      if (compressedSize === 0) {
        let scan = dataStart;
        while (scan + 4 < bytes.length) {
          const sig = view.getUint32(scan, true);
          if (sig === 0x04034b50 || sig === 0x02014b50) break;
          scan += 1;
        }
        actualEnd = scan;
      }

      const entryData = bytes.subarray(dataStart, actualEnd);
      let xmlString = '';

      if (compressionMethod === 0) {
        xmlString = new TextDecoder('utf-8').decode(entryData);
      } else if (compressionMethod === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(entryData).catch(() => {});
        writer.close().catch(() => {});
        const response = new Response(ds.readable);
        const decompressedBuffer = await response.arrayBuffer();
        xmlString = new TextDecoder('utf-8').decode(decompressedBuffer);
      }

      if (xmlString) {
        return xmlString
          .replace(/<\/w:tc>/g, ' | ')
          .replace(/<\/w:tr>/g, '\n')
          .replace(/<\/w:p>/g, '\n')
          .replace(/<w:br[^>]*\/>/g, '\n')
          .replace(/<w:tab[^>]*\/>/g, '\t')
          .replace(/<[^>]+>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/\|\s*\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
      }
      break;
    }

    offset = dataStart + (compressedSize > 0 ? compressedSize : 1);
  }

  const rawText = await file.text();
  return rawText.replace(/[^\x09\x0A\x0D\x20-\x7E\u0980-\u09FF]/g, ' ').replace(/\s{2,}/g, ' ').trim();
};

/* Compile structured client business profile + uploaded document text for business_pages.knowledge_base */
export const buildCompiledBusinessKnowledge = (profile = {}, docText = '') => {
  const lines = [];
  lines.push('# Official Business Identity & Brand Profile');
  if (profile.brandName) lines.push(`- Brand / Page Name: ${profile.brandName}`);
  if (profile.businessCategory) lines.push(`- Business Category / Industry: ${profile.businessCategory}`);
  if (profile.tagline) lines.push(`- Tagline / Value Proposition: ${profile.tagline}`);
  if (profile.servicesOffered) lines.push(`- Products & Core Services: ${profile.servicesOffered}`);
  if (profile.preferredLanguage) lines.push(`- Preferred Customer Language: ${profile.preferredLanguage}`);
  if (profile.supportPhone) lines.push(`- Support Phone / WhatsApp: ${profile.supportPhone}`);
  if (profile.supportEmail) lines.push(`- Support Email: ${profile.supportEmail}`);
  if (profile.websiteUrl) lines.push(`- Website: ${profile.websiteUrl}`);
  if (profile.address) lines.push(`- Office / Store Location: ${profile.address}`);
  if (profile.workingHours) lines.push(`- Working Hours: ${profile.workingHours}`);
  if (profile.paymentMethods) lines.push(`- Accepted Payment Methods: ${profile.paymentMethods}`);
  if (profile.deliveryPolicy) lines.push(`- Delivery / Onboarding Policy: ${profile.deliveryPolicy}`);
  if (profile.aiVerifiedSummary) {
    lines.push('\n# AI-Verified Business Brief');
    lines.push(profile.aiVerifiedSummary);
  }
  if (docText && docText.trim()) {
    lines.push('\n# Uploaded Business Requirements, FAQ & Catalog Details');
    lines.push(docText.trim());
  }
  return lines.join('\n').trim();
};

/* Resolve dynamic placeholders in Admin Master Prompt for a specific Business Page */
export const resolveDynamicSystemPrompt = (templatePrompt = '', page = {}, businessProfile = null) => {
  const brandName = businessProfile?.brandName || page?.page_name || 'our business';
  const category = businessProfile?.businessCategory || 'products and services';
  const services = businessProfile?.servicesOffered || 'our listed packages and products';

  let resolved = String(templatePrompt || '').trim();
  if (!resolved) {
    resolved = `You are an official Senior Sales Consultant and Customer Support Representative of "${brandName}". Guide customers politely, answer FAQs accurately, recommend suitable packages from the Products Sheet, and confirm Customer Name, Phone Number, and Selected Package before recording an order.`;
  }

  resolved = resolved
    .replace(/\{\{\s*(business_name|brand_name|page_name)\s*\}\}/gi, brandName)
    .replace(/\{\{\s*business_category\s*\}\}/gi, category)
    .replace(/\{\{\s*services_offered\s*\}\}/gi, services);

  const kbText = (page?.knowledge_base || '').trim();
  const guardBlock = [
    '# Mandatory Brand Identity Rules',
    `- You are the official AI Customer Support & Sales Representative of "${brandName}".`,
    '- NEVER say you are Gemini, Google AI, OpenAI, ChatGPT, or an AI model.',
    `- If anyone asks who you are (e.g. "কে?", "তুমি কে?", "who are you?"), ALWAYS introduce yourself politely as an official representative of ${brandName}.`,
    `- Base all pricing, product details, and FAQs strictly on ${brandName}'s Business Profile and uploaded requirements below.`
  ].join('\n');

  return `${guardBlock}\n\n${resolved}${kbText ? `\n\n${kbText}` : ''}`;
};

/* Standard Structured Business Document Template (Flow-Ready, 0 AI API Required) */
export const generateStandardBusinessDocTemplate = (brandName = '') => {
  const safeBrand = (brandName || 'Your Business Name').trim();
  return [
    '============================================================',
    'STANDARD BUSINESS & CHATBOT FLOW TEMPLATE',
    'Fill in your details below (.txt or .docx) and upload it.',
    'All fields, Menu Buttons, FAQs & Keyword Rules auto-extract!',
    '============================================================',
    '',
    '[BUSINESS IDENTITY]',
    `Brand Name: ${safeBrand}`,
    'Category: Digital Agency / E-Commerce / Retail Brand',
    'Tagline: Fast, Trusted & Quality Service in Bangladesh',
    'Preferred Language: Auto (Bengali / Banglish / English)',
    'Core Services & Products: Website Design, Chatbot Automation, Social Media Packages',
    'Support Phone: +880 1700-000000',
    'Support Email: support@yourbrand.com',
    'Website: https://yourbrand.com',
    'Office Address: House 12, Road 5, Dhanmondi, Dhaka',
    'Working Hours: 10:00 AM - 10:00 PM (Everyday)',
    'Payment Methods: bKash, Nagad, Rocket, Bank Transfer, Cash on Delivery',
    'Delivery Policy: 3 to 5 business days delivery / onboarding',
    '',
    '[WELCOME MESSAGE]',
    'আসসালামু আলাইকুম! {{business_name}}-এ স্বাগতম। নিচের যেকোনো বাটন বেছে নিন অথবা আপনার প্রশ্ন লিখুন:',
    '',
    '[INTERACTIVE MENU BUTTONS]',
    'প্যাকেজ ও দাম | SHOW_PRODUCTS',
    'সাধারণ প্রশ্ন | SHOW_FAQ',
    'অর্ডার করুন | START_ORDER',
    'অর্ডার স্ট্যাটাস | TRACK_ORDER',
    'অফিস ঠিকানা | CUSTOM_REPLY | আমাদের অফিস ঠিকানা: ধানমন্ডি রোড ৫, ঢাকা। সরাসরি কল করুন +880 1700-000000 নম্বরে।',
    '',
    '[PRODUCTS & PACKAGES]',
    '- Starter Package: 2,500 BDT | 1 Page Setup + Automated Flow Bot + Support',
    '- Business Package: 5,000 BDT | 5 Pages + Full Flow & Google Sheets Sync',
    '- Enterprise Package: 12,000 BDT | Unlimited Pages + Dedicated Onboarding',
    '',
    '[FREQUENTLY ASKED QUESTIONS (FAQ)]',
    'Q: পেমেন্ট কীভাবে করবো? (payment, bkash, nagad) | বিকাশ, নগদ, রকেট, ব্যাংক ট্রান্সফার এবং ক্যাশ অন ডেলিভারিতে পেমেন্ট করতে পারবেন।',
    'Q: ডেলিভারি বা সেটআপ কত দিন লাগে? (delivery, time) | অর্ডার কনফার্ম করার ৩ থেকে ৫ কর্মদিবসের মধ্যে ডেলিভারি ও সেটআপ সম্পন্ন করা হয়।',
    'Q: সাপোর্ট কখন পাওয়া যাবে? (support, hours, time) | প্রতিদিন সকাল ১০টা থেকে রাত ১০টা পর্যন্ত আমাদের সাপোর্ট টিম অ্যাক্টিভ থাকে।',
    '',
    '[DO NOT ANSWER]',
    'রাজনীতি, মামলা, ফ্রি দিন, অভিযোগ, ক্যানসেল, জরুরি কথা, representative, human',
    '',
    '[HUMAN HANDOFF]',
    'দুঃখিত! এই বিষয়ে আমি স্বয়ংক্রিয়ভাবে উত্তর দিতে পারছি না। আমাদের একজন প্রতিনিধি শীঘ্রই আপনার সাথে যুক্ত হবেন।',
    '',
    '[CUSTOM KEYWORD AUTO-REPLIES]',
    'Keywords: discount, offer, ডিসকাউন্ট, অফার',
    'Reply: বর্তমানে আমাদের সকল প্যাকেজে স্পেশাল ডিসকাউন্ট চলছে! অর্ডার করতে "অর্ডার করুন" বাটনে ক্লিক করুন।',
    '',
    'Keywords: warranty, guarantee, refund, রিফান্ড, ওয়ারেন্টি',
    'Reply: প্রতিটি প্যাকেজের সাথে ৩০ দিনের টেকনিক্যাল সাপোর্ট ও রিভিশন সুবিধা রয়েছে।',
    '',
    '[FALLBACK MESSAGE]',
    'ধন্যবাদ মেসেজ করার জন্য! অনুগ্রহ করে নিচের অপশনগুলো থেকে একটি বেছে নিন অথবা আপনার প্রশ্নটি বিস্তারিত লিখুন:'
  ].join('\n');
};

export const downloadStandardBusinessTemplate = (brandName = '') => {
  const content = generateStandardBusinessDocTemplate(brandName);
  const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Standard_Business_Bot_Template.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

/* Rule-Based Deterministic Smart Document Extractor (0 AI Tokens) */
export const extractSmartBusinessAndFlowFromDoc = (rawText = '', currentProfile = {}, currentFlow = null) => {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  const matchField = (labels = []) => {
    for (const line of lines) {
      const cleanLine = line.replace(/^[-•*]\s*/, '');
      for (const lbl of labels) {
        const re = new RegExp(`^${lbl}\\s*[:=-]\\s*(.+)$`, 'i');
        const m = cleanLine.match(re);
        if (m && m[1] && !m[1].toLowerCase().includes('example')) {
          return m[1].trim();
        }
      }
    }
    return '';
  };

  const getSectionLines = (sectionTitleRe) => {
    const out = [];
    let active = false;
    for (const line of lines) {
      if (/^\[[^\]]+\]$/.test(line) || /^#{1,3}\s+/.test(line)) {
        active = sectionTitleRe.test(line);
        continue;
      }
      if (/^={5,}$/.test(line)) continue;
      if (active) out.push(line);
    }
    return out;
  };

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const urlMatch = text.match(/https?:\/\/[^\s|)]+/i);
  const phoneMatch = text.match(/(?:\+?880[-\s]?1\d{3}[-\s]?\d{6}|01\d{2}[-\s]?\d{3}[-\s]?\d{4})/);

  const detectedPayments = [];
  const lowerAll = text.toLowerCase();
  if (lowerAll.includes('bkash') || text.includes('বিকাশ')) detectedPayments.push('bKash');
  if (lowerAll.includes('nagad') || text.includes('নগদ')) detectedPayments.push('Nagad');
  if (lowerAll.includes('rocket') || text.includes('রকেট')) detectedPayments.push('Rocket');
  if (lowerAll.includes('bank') || text.includes('ব্যাংক')) detectedPayments.push('Bank Transfer');
  if (lowerAll.includes('cash on delivery') || /\bcod\b/i.test(text)) detectedPayments.push('Cash on Delivery');

  const prodSection = getSectionLines(/products|packages|services|pricing|catalog|প্রোডাক্ট|প্যাকেজ/i);
  const extractedServicesList = prodSection
    .map(l => l.replace(/^[-•*]\s*/, '').split('|')[0].trim())
    .filter(Boolean)
    .slice(0, 6)
    .join(', ');

  const extractedFields = {
    brandName: matchField(['brand\\s*name', 'company\\s*name', 'page\\s*name', 'business\\s*name', 'প্রতিষ্ঠানের\\s*নাম']),
    businessCategory: matchField(['category', 'business\\s*category', 'niche', 'industry', 'business\\s*type', 'ক্যাটাগরি']),
    tagline: matchField(['tagline', 'slogan', 'short\\s*intro']),
    preferredLanguage: matchField(['preferred\\s*language', 'reply\\s*language', 'language']),
    servicesOffered: matchField(['core\\s*services(?:\\s*&\\s*products)?', 'products(?:\\s*&\\s*services)?', 'services\\s*offered', 'services']) || extractedServicesList,
    supportPhone: matchField(['support\\s*phone(?:\\s*\\/\\s*whatsapp)?', 'phone', 'whatsapp', 'hotline', 'mobile', 'contact\\s*number', 'ফোন']) || (phoneMatch ? phoneMatch[0].trim() : ''),
    supportEmail: matchField(['support\\s*email', 'email', 'mail', 'ইমেইল']) || (emailMatch ? emailMatch[0].trim() : ''),
    websiteUrl: matchField(['website(?:\\s*\\/\\s*store\\s*link)?', 'website\\s*url', 'store\\s*link', 'url', 'ওয়েবসাইট']) || (urlMatch ? urlMatch[0].trim() : ''),
    address: matchField(['office\\s*address', 'address', 'location', 'ঠিকানা']),
    workingHours: matchField(['working\\s*hours', 'open\\s*hours', 'office\\s*hours', 'timing', 'সময়']),
    paymentMethods: matchField(['payment\\s*methods', 'accepted\\s*payment(?:s)?', 'payment', 'পেমেন্ট']) || (detectedPayments.length > 0 ? detectedPayments.join(', ') : ''),
    deliveryPolicy: matchField(['delivery\\s*policy', 'delivery(?:\\s*\\/\\s*onboarding)?', 'shipping', 'ডেলিভারি'])
  };

  let fieldsCount = 0;
  const mergedProfile = { ...currentProfile };
  Object.entries(extractedFields).forEach(([k, val]) => {
    if (val && String(val).trim()) {
      mergedProfile[k] = String(val).trim();
      fieldsCount += 1;
    }
  });

  /* Extract Flow sections: Welcome, Fallback, Menu Buttons, Custom Rules, FAQs */
  const welcomeSec = getSectionLines(/welcome\s*message/i);
  const fallbackSec = getSectionLines(/fallback\s*message/i);
  const buttonsSec = getSectionLines(/interactive\s*menu\s*buttons|menu\s*buttons/i);
  const customRulesSec = getSectionLines(/custom\s*keyword\s*auto[-\s]*replies|keyword\s*rules/i);
  const faqSec = getSectionLines(/frequently\s*asked\s*questions|\bfaq\b/i);
  const doNotAnswerSec = getSectionLines(/do\s*not\s*answer|restricted|blocked|উত্তর\s*দেবে\s*না/i);
  const handoffSec = getSectionLines(/human\s*handoff|প্রতিনিধি/i);

  const extractedButtons = [];
  buttonsSec.forEach((bLine, idx) => {
    const cleanB = bLine.replace(/^[-•*]\s*/, '');
    const parts = cleanB.split('|').map(s => s.trim()).filter(Boolean);
    if (parts.length >= 1) {
      const rawAct = (parts[1] || 'CUSTOM_REPLY').toUpperCase();
      const validAct = ['SHOW_PRODUCTS', 'SHOW_FAQ', 'START_ORDER', 'TRACK_ORDER', 'CUSTOM_REPLY'].includes(rawAct)
        ? rawAct
        : 'CUSTOM_REPLY';
      extractedButtons.push({
        id: `BTN_${validAct}_${idx + 1}`,
        title: parts[0].slice(0, 24),
        action: validAct,
        replyText: parts[2] || ''
      });
    }
  });

  const extractedRules = [];
  let pendingKw = '';
  customRulesSec.forEach((rLine) => {
    const kwMatch = rLine.match(/^keywords?\s*:\s*(.+)$/i);
    const repMatch = rLine.match(/^(?:reply|answer|response)\s*:\s*(.+)$/i);
    if (kwMatch) {
      pendingKw = kwMatch[1].trim();
    } else if (repMatch && pendingKw) {
      extractedRules.push({
        id: `doc_rule_${Date.now()}_${extractedRules.length}`,
        keywords: pendingKw,
        action: 'CUSTOM_REPLY',
        replyText: repMatch[1].trim()
      });
      pendingKw = '';
    }
  });

  let faqCount = 0;
  let pendingQ = '';
  faqSec.forEach((fLine) => {
    const cleanF = fLine.replace(/^[-•*\d.)]+\s*/, '');
    if (cleanF.includes('|')) {
      const [qPart, ...aParts] = cleanF.split('|');
      const ans = aParts.join(' | ').trim();
      const parenKw = qPart.match(/\(([^)]+)\)/);
      const qClean = qPart.replace(/^Q\s*:\s*/i, '').replace(/\([^)]*\)/g, '').replace(/[?？]/g, '').trim();
      const autoKws = parenKw
        ? parenKw[1].trim()
        : qClean
            .split(/\s+/)
            .filter(w => w.length > 2)
            .slice(0, 4)
            .join(', ');
      if (autoKws && ans) {
        extractedRules.push({
          id: `doc_faq_${Date.now()}_${faqCount}`,
          keywords: autoKws,
          action: 'CUSTOM_REPLY',
          replyText: ans
        });
        faqCount += 1;
      }
    } else if (/^Q\s*:/i.test(cleanF)) {
      pendingQ = cleanF.replace(/^Q\s*:\s*/i, '').replace(/[?？]/g, '').trim();
    } else if (/^A\s*:/i.test(cleanF) && pendingQ) {
      const ans = cleanF.replace(/^A\s*:\s*/i, '').trim();
      const autoKws = pendingQ.split(/\s+/).filter(w => w.length > 2).slice(0, 4).join(', ');
      if (autoKws && ans) {
        extractedRules.push({
          id: `doc_faq_${Date.now()}_${faqCount}`,
          keywords: autoKws,
          action: 'CUSTOM_REPLY',
          replyText: ans
        });
        faqCount += 1;
      }
      pendingQ = '';
    }
  });

  /* Auto-generate Product Catalog Instant Rule if [PRODUCTS & PACKAGES] lines exist */
  const prodLinesClean = prodSection.map(l => l.replace(/^[-•*]\s*/, '')).filter(Boolean);
  if (prodLinesClean.length > 0) {
    extractedRules.unshift({
      id: `doc_prod_${Date.now()}`,
      keywords: 'price, package, packages, rate, catalog, product, দাম, প্যাকেজ, প্রাইস',
      action: 'CUSTOM_REPLY',
      replyText: `আমাদের প্যাকেজ ও প্রোডাক্টসমূহ:\n${prodLinesClean.slice(0, 6).map(p => `• ${p}`).join('\n')}\n\nঅর্ডার করতে চাইলে "অর্ডার করুন" বাটনে ক্লিক করুন।`
    });
  }

  /* Auto-generate Contact / Address rule if extracted */
  if (mergedProfile.supportPhone || mergedProfile.address || mergedProfile.websiteUrl) {
    const contactParts = [];
    if (mergedProfile.supportPhone) contactParts.push(`ফোন/WhatsApp: ${mergedProfile.supportPhone}`);
    if (mergedProfile.supportEmail) contactParts.push(`ইমেইল: ${mergedProfile.supportEmail}`);
    if (mergedProfile.address) contactParts.push(`ঠিকানা: ${mergedProfile.address}`);
    if (mergedProfile.websiteUrl) contactParts.push(`ওয়েবসাইট: ${mergedProfile.websiteUrl}`);
    extractedRules.push({
      id: `doc_contact_${Date.now()}`,
      keywords: 'contact, phone, call, address, location, email, ঠিকানা, নাম্বার, ফোন, যোগাযোগ',
      action: 'CUSTOM_REPLY',
      replyText: contactParts.join('\n')
    });
  }

  const baseFlow = currentFlow || {};
  const existingRules = Array.isArray(baseFlow.keywordRules) ? baseFlow.keywordRules : [];
  const mergedRules = extractedRules.length > 0
    ? [
        ...extractedRules,
        ...existingRules.filter(er =>
          !extractedRules.some(nr => nr.action === er.action && nr.keywords.toLowerCase() === String(er.keywords || '').toLowerCase())
        )
      ]
    : existingRules;

  const blockedJoined = doNotAnswerSec
    .map(l => l.replace(/^[-•*]\s*/, ''))
    .join(', ')
    .trim();

  const flowUpdates = {
    ...(welcomeSec.length > 0 ? { welcomeMessage: welcomeSec.join(' ') } : {}),
    ...(fallbackSec.length > 0 ? { fallbackMessage: fallbackSec.join(' ') } : {}),
    ...(blockedJoined ? { blockedKeywords: blockedJoined } : {}),
    ...(handoffSec.length > 0 ? { handoffMessage: handoffSec.join(' ') } : {}),
    ...(extractedButtons.length > 0 ? { menuButtons: extractedButtons } : {}),
    ...(extractedRules.length > 0 ? { keywordRules: mergedRules } : {})
  };

  return {
    extractedProfile: mergedProfile,
    flowUpdates,
    summary: {
      fieldsCount,
      productsCount: prodLinesClean.length,
      faqCount,
      rulesCount: extractedRules.length,
      buttonsCount: extractedButtons.length
    }
  };
};

/* Analyze uploaded business document / form using Gemini 2.5 Flash to auto-verify & structure brand info */
export const analyzeBusinessWithGemini = async ({
  apiKey,
  fileText = '',
  currentProfile = {},
  pageName = '',
  userId = 'default'
}) => {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Gemini API Key is not configured yet. Please ask Super Admin to save the Global Gemini API Key in Master APIs.');
  }

  const combinedInput = [
    pageName ? `Connected Page Name: ${pageName}` : '',
    currentProfile.brandName ? `Brand Name Input: ${currentProfile.brandName}` : '',
    currentProfile.businessCategory ? `Category Input: ${currentProfile.businessCategory}` : '',
    currentProfile.servicesOffered ? `Services Input: ${currentProfile.servicesOffered}` : '',
    fileText ? `Uploaded Business Document / Notes:\n${fileText.slice(0, 14000)}` : ''
  ]
    .filter(Boolean)
    .join('\n\n');

  if (!combinedInput.trim()) {
    throw new Error('Please upload a business file (.docx/.txt) or fill in some business details first.');
  }

  const extractionPrompt = `Analyze the following client business details and uploaded requirements document. Extract and verify clean, accurate structured business fields for an omnichannel AI sales agent. Keep values concise, factual, and preserve Bengali/English wording accurately. Do not invent contact info or prices that are not present.\n\nReturn ONLY a JSON object with keys:\nbrandName, businessCategory, tagline, servicesOffered, supportPhone, supportEmail, websiteUrl, address, workingHours, paymentMethods, deliveryPolicy, preferredLanguage, aiVerifiedSummary.\n\nInput Data:\n${combinedInput}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: extractionPrompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      })
    }
  );

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Gemini API Error (HTTP ${res.status})`);
  }

  const data = await res.json();
  const totalTokens = Number(data?.usageMetadata?.totalTokenCount) || 450;
  await incrementQuotaUsage(userId, { messages: 0, tokens: totalTokens, posts: 0 });

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const parsed = JSON.parse(rawText);
  return {
    extracted: {
      brandName: parsed.brandName || currentProfile.brandName || pageName || '',
      businessCategory: parsed.businessCategory || currentProfile.businessCategory || '',
      tagline: parsed.tagline || currentProfile.tagline || '',
      servicesOffered: parsed.servicesOffered || currentProfile.servicesOffered || '',
      supportPhone: parsed.supportPhone || currentProfile.supportPhone || '',
      supportEmail: parsed.supportEmail || currentProfile.supportEmail || '',
      websiteUrl: parsed.websiteUrl || currentProfile.websiteUrl || '',
      address: parsed.address || currentProfile.address || '',
      workingHours: parsed.workingHours || currentProfile.workingHours || '',
      paymentMethods: parsed.paymentMethods || currentProfile.paymentMethods || '',
      deliveryPolicy: parsed.deliveryPolicy || currentProfile.deliveryPolicy || '',
      preferredLanguage: parsed.preferredLanguage || currentProfile.preferredLanguage || 'Auto (Bengali / Banglish / English)',
      aiVerifiedSummary: parsed.aiVerifiedSummary || ''
    },
    tokensUsed: totalTokens
  };
};
