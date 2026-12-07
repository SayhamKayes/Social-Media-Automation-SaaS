import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Save,
  BookOpen,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Globe,
  Zap,
  ShieldCheck,
  X,
  Plus,
  Trash2,
  GitBranch,
  Building2,
  FileSpreadsheet,
  Sliders,
  Download
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseAdminClient';
import {
  extractTextFromDocument,
  downloadStandardBusinessTemplate,
  extractSmartBusinessAndFlowFromDoc
} from '../../lib/smartDocExtractor';

const extractGoogleSheetId = (val = '') => {
  const s = String(val || '').trim();
  const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : s;
};

const parseJsonSafe = (val, fallback) => {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

const DEFAULT_MASTER_PROMPT = `You are an official Senior Sales Consultant and Customer Support Representative for {{business_name}}. Your primary goal is to represent {{business_name}} authentically, understand the customer's requirements, recommend suitable packages from the Products Google Sheet, answer FAQs from the FAQ Google Sheet and Knowledge Base, and secure confirmed orders.

# Communication Tone & Style
- Polite, welcoming, helpful, and human (match the customer's language: Bengali / Banglish / English).
- NEVER say you are Gemini, Google AI, OpenAI, ChatGPT, or an AI model. Always introduce yourself as an official representative of {{business_name}}.
- Keep messages clean, concise, and easy to read on mobile.
- Strictly confirm Customer Name, Phone Number, and Selected Package before recording an order in Orders Sheet.`;

const DEFAULT_MASTER_KNOWLEDGE = `# Business Policies & FAQ
- Working Hours: 10:00 AM - 10:00 PM (Everyday)
- Payment Methods: bKash, Nagad, Rocket, Bank Transfer, Visa/Mastercard
- Delivery/Onboarding Timeline: 3-5 business days for Standard Packages.
- Revision Policy: Up to 3 free revisions included with every base package.`;

const DEFAULT_FLOW_TEMPLATE = {
  botMode: 'hybrid',
  welcomeKeywords: ['hi', 'hello', 'hey', 'start', 'menu', 'assalamualaikum', 'salam', 'হ্যালো', 'হাই', 'শুরু', 'মেনু'],
  welcomeMessage: 'আসসালামু আলাইকুম! {{business_name}}-এ স্বাগতম। নিচের যেকোনো অপশন বেছে নিন অথবা আপনার প্রশ্ন লিখুন:',
  blockedKeywords: '',
  handoffMessage: 'দুঃখিত! এই বিষয়ে আমি স্বয়ংক্রিয়ভাবে উত্তর দিতে পারছি না। আমাদের একজন প্রতিনিধি শীঘ্রই আপনার সাথে যুক্ত হবেন।',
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
    confirmSuccess: 'অর্ডার কনফার্ম হয়েছে! আপনার অর্ডার আইডি: {{order_id}}। প্যাকেজ: {{package}}। আমাদের টিম শীঘ্রই {{phone}} নম্বরে যোগাযোগ করবে।'
  },
  fallbackMessage: 'ধন্যবাদ মেসেজ করার জন্য! অনুগ্রহ করে নিচের অপশনগুলো থেকে একটি বেছে নিন অথবা আপনার প্রশ্নটি বিস্তারিত লিখুন:'
};

const EMPTY_BUSINESS_PROFILE = {
  brandName: '',
  businessCategory: '',
  tagline: '',
  servicesOffered: '',
  supportPhone: '',
  supportEmail: '',
  websiteUrl: '',
  workingHours: '10:00 AM to 10:00 PM (Daily)',
  paymentMethods: 'bKash, Nagad, Rocket, Bank Transfer',
  deliveryPolicy: '3 to 5 business days delivery / onboarding',
  preferredLanguage: 'Auto (Bengali / Banglish / English)',
  uploadedDocName: '',
  uploadedDocText: ''
};

function mergeFlow(raw, fallbackTemplate = DEFAULT_FLOW_TEMPLATE) {
  const base = parseJsonSafe(fallbackTemplate, DEFAULT_FLOW_TEMPLATE) || DEFAULT_FLOW_TEMPLATE;
  const custom = parseJsonSafe(raw, {}) || {};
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
    ...DEFAULT_FLOW_TEMPLATE,
    ...base,
    ...custom,
    blockedKeywords: custom.blockedKeywords !== undefined ? custom.blockedKeywords : (base.blockedKeywords || ''),
    handoffMessage: custom.handoffMessage || base.handoffMessage || DEFAULT_FLOW_TEMPLATE.handoffMessage,
    welcomeKeywords: Array.isArray(custom.welcomeKeywords)
      ? (custom.welcomeKeywords.length > 0 ? custom.welcomeKeywords : DEFAULT_FLOW_TEMPLATE.welcomeKeywords)
      : typeof custom.welcomeKeywords === 'string' && custom.welcomeKeywords.trim()
        ? custom.welcomeKeywords.split(',').map((s) => s.trim()).filter(Boolean)
        : Array.isArray(base.welcomeKeywords)
          ? base.welcomeKeywords
          : DEFAULT_FLOW_TEMPLATE.welcomeKeywords,
    menuButtons:
      Array.isArray(custom.menuButtons) && custom.menuButtons.length > 0
        ? mapButtons(custom.menuButtons)
        : Array.isArray(base.menuButtons) && base.menuButtons.length > 0
          ? mapButtons(base.menuButtons)
          : DEFAULT_FLOW_TEMPLATE.menuButtons,
    keywordRules:
      Array.isArray(custom.keywordRules) && custom.keywordRules.length > 0
        ? custom.keywordRules
        : Array.isArray(base.keywordRules) && base.keywordRules.length > 0
          ? base.keywordRules
          : DEFAULT_FLOW_TEMPLATE.keywordRules,
    orderPrompts: {
      ...DEFAULT_FLOW_TEMPLATE.orderPrompts,
      ...(base.orderPrompts || {}),
      ...(custom.orderPrompts || {})
    }
  };
}

function compileBusinessKnowledgeText(profile = {}, rawKb = '') {
  const lines = [];
  if (profile.brandName) lines.push(`Brand Name: ${profile.brandName}`);
  if (profile.businessCategory) lines.push(`Business Category: ${profile.businessCategory}`);
  if (profile.tagline) lines.push(`Tagline: ${profile.tagline}`);
  if (profile.servicesOffered) lines.push(`Core Products & Services: ${profile.servicesOffered}`);
  if (profile.supportPhone) lines.push(`Support Phone / WhatsApp: ${profile.supportPhone}`);
  if (profile.supportEmail) lines.push(`Support Email: ${profile.supportEmail}`);
  if (profile.websiteUrl) lines.push(`Website: ${profile.websiteUrl}`);
  if (profile.workingHours) lines.push(`Working Hours: ${profile.workingHours}`);
  if (profile.paymentMethods) lines.push(`Accepted Payment Methods: ${profile.paymentMethods}`);
  if (profile.deliveryPolicy) lines.push(`Delivery / Onboarding Policy: ${profile.deliveryPolicy}`);
  const headerBlock = lines.length > 0 ? `# Business Identity & Operations\n${lines.join('\n')}\n\n` : '';
  const body = (profile.uploadedDocText || rawKb || '').trim();
  return `${headerBlock}${body}`.trim();
}

export default function AdminAIAgentsManager({
  pages = [],
  users = [],
  settings = {},
  onSaveSettings,
  onSyncPagesPrompt,
  onUpdatePageConfig
}) {
  const [targetScope, setTargetScope] = useState('ALL_MASTER');
  const [preserveClientKnowledge, setPreserveClientKnowledge] = useState(true);
  const [systemPrompt, setSystemPrompt] = useState(
    settings?.master_ai_system_prompt || DEFAULT_MASTER_PROMPT
  );
  const [knowledgeBase, setKnowledgeBase] = useState(
    settings?.master_ai_knowledge_base || DEFAULT_MASTER_KNOWLEDGE
  );

  /* Global Bot Engine Policy & Default Flow Template */
  const [costPolicy, setCostPolicy] = useState(() =>
    parseJsonSafe(settings?.ai_cost_policy, {
      globalBotMode: 'hybrid',
      requireByokForFreeAndStarter: true
    })
  );
  const [globalFlow, setGlobalFlow] = useState(() =>
    mergeFlow(settings?.default_bot_flow_template, DEFAULT_FLOW_TEMPLATE)
  );

  /* Popup Modals State: 'prompt' | 'knowledge' | 'engine' | null */
  const [activeTopModal, setActiveTopModal] = useState(null);

  /* Per-Page A-to-Z Modal State */
  const [editingPage, setEditingPage] = useState(null);
  const [pageModalTab, setPageModalTab] = useState('engine_flow');
  const [pageDraft, setPageDraft] = useState(null);
  const [syncToUserDefault, setSyncToUserDefault] = useState(true);

  const [saving, setSaving] = useState(false);
  const [syncingPageId, setSyncingPageId] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const promptFileRef = useRef(null);
  const knowledgeFileRef = useRef(null);
  const pageDocFileRef = useRef(null);
  const [uploadedPromptDocName, setUploadedPromptDocName] = useState('');
  const [uploadedKnowledgeDocName, setUploadedKnowledgeDocName] = useState('');

  useEffect(() => {
    if (settings?.ai_cost_policy) {
      setCostPolicy(
        parseJsonSafe(settings.ai_cost_policy, {
          globalBotMode: 'hybrid',
          requireByokForFreeAndStarter: true
        })
      );
    }
    if (settings?.default_bot_flow_template) {
      setGlobalFlow(mergeFlow(settings.default_bot_flow_template, DEFAULT_FLOW_TEMPLATE));
    }
  }, [settings?.ai_cost_policy, settings?.default_bot_flow_template]);

  useEffect(() => {
    if (targetScope === 'ALL_MASTER') {
      setSystemPrompt(settings?.master_ai_system_prompt || DEFAULT_MASTER_PROMPT);
      setKnowledgeBase(settings?.master_ai_knowledge_base || DEFAULT_MASTER_KNOWLEDGE);
    } else {
      const selected = pages.find(p => p.page_id === targetScope);
      if (selected) {
        setSystemPrompt(selected.system_prompt || settings?.master_ai_system_prompt || DEFAULT_MASTER_PROMPT);
        setKnowledgeBase(selected.knowledge_base || settings?.master_ai_knowledge_base || DEFAULT_MASTER_KNOWLEDGE);
      }
    }
  }, [targetScope, settings?.master_ai_system_prompt, settings?.master_ai_knowledge_base, pages]);

  const getOwnerEmail = (userId) => {
    const found = users.find(u => u.id === userId);
    return found ? found.email : 'Tenant Account';
  };

  const showTempSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4500);
  };

  const handleApplyTemplate = (type) => {
    if (type === 'agency') {
      setSystemPrompt(DEFAULT_MASTER_PROMPT);
    } else if (type === 'ecommerce') {
      setSystemPrompt(
        'You are a friendly and enthusiastic Customer Sales Assistant for an online retail store. Help customers find products, check stock sizes/colors, calculate total delivery costs, and take delivery address and phone number for cash-on-delivery orders. Always confirm customer order details before finalizing.'
      );
    } else if (type === 'support') {
      setSystemPrompt(
        'You are a calm, highly empathetic 24/7 Customer Support Specialist. Your mission is to solve customer technical issues, answer FAQs clearly, and escalate urgent problems to our human team when requested.'
      );
    }
  };

  const handleDocumentUpload = async (e, targetBox) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');
    setSuccessMsg('');

    try {
      const extractedText = await extractTextFromDocument(file);
      if (!extractedText) {
        setErrorMsg(`Could not extract readable text from "${file.name}". Please ensure it is a valid .docx or .txt file.`);
        return;
      }

      if (targetBox === 'prompt') {
        setSystemPrompt(extractedText);
        setUploadedPromptDocName(file.name);
        showTempSuccess(`Loaded "${file.name}" into AI System Prompt!`);
      } else if (targetBox === 'knowledge') {
        setKnowledgeBase(extractedText);
        setUploadedKnowledgeDocName(file.name);
        showTempSuccess(`Loaded "${file.name}" into Universal Knowledge Base!`);
      } else if (targetBox === 'page_doc' && pageDraft) {
        const nextBaseProfile = {
          ...pageDraft.profile,
          uploadedDocName: file.name,
          uploadedDocText: extractedText
        };
        const { extractedProfile, flowUpdates, summary } = extractSmartBusinessAndFlowFromDoc(
          extractedText,
          nextBaseProfile,
          pageDraft.flow
        );
        setPageDraft(prev => ({
          ...prev,
          pageName: extractedProfile.brandName || prev.pageName,
          profile: extractedProfile,
          flow: {
            ...prev.flow,
            ...flowUpdates
          }
        }));
        showTempSuccess(
          `Smart Extractor parsed "${file.name}": ${summary.fieldsCount} fields, ${summary.buttonsCount} buttons & ${summary.rulesCount} rules applied for ${editingPage?.page_name || 'page'}!`
        );
      }
    } catch (err) {
      setErrorMsg('Failed to read document file: ' + (err.message || 'Invalid format'));
    } finally {
      e.target.value = '';
    }
  };

  const handleAdminButtonFileUpload = async (e, scope, btnIdx) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const extractedText = await extractTextFromDocument(file);
      if (!extractedText) {
        setErrorMsg(`Could not extract readable text from "${file.name}".`);
        return;
      }
      const snippet = extractedText.slice(0, 6000);
      if (scope === 'global') {
        const next = [...(globalFlow.menuButtons || [])];
        next[btnIdx] = { ...next[btnIdx], docName: file.name, docText: snippet };
        setGlobalFlow(prev => ({ ...prev, menuButtons: next }));
        showTempSuccess(`Attached "${file.name}" to Global Button #${btnIdx + 1}!`);
      } else if (scope === 'page' && pageDraft) {
        const nextBtns = [...(pageDraft.flow.menuButtons || [])];
        nextBtns[btnIdx] = { ...nextBtns[btnIdx], docName: file.name, docText: snippet };
        setPageDraft(prev => ({ ...prev, flow: { ...prev.flow, menuButtons: nextBtns } }));
        showTempSuccess(`Attached "${file.name}" to Page Button #${btnIdx + 1}!`);
      }
    } catch (err) {
      setErrorMsg('Failed to read button file: ' + (err.message || 'Unsupported format'));
    } finally {
      e.target.value = '';
    }
  };
  const handleSaveGlobalOrScope = async (sectionLabel = 'Configuration') => {
    setSaving(true);
    setErrorMsg('');
    try {
      if (targetScope === 'ALL_MASTER') {
        const nextFlowTpl = {
          ...globalFlow,
          botMode: costPolicy.globalBotMode || 'flow',
          updatedAt: new Date().toISOString()
        };

        if (onSaveSettings) {
          await onSaveSettings({
            master_ai_system_prompt: systemPrompt,
            master_ai_knowledge_base: knowledgeBase,
            ai_cost_policy: JSON.stringify({
              ...costPolicy,
              updatedAt: new Date().toISOString()
            }),
            default_bot_flow_template: JSON.stringify(nextFlowTpl)
          });
        }

        if (onSyncPagesPrompt && (activeTopModal === 'prompt' || activeTopModal === 'knowledge' || !activeTopModal)) {
          await onSyncPagesPrompt('ALL', systemPrompt, knowledgeBase, {
            syncKnowledge: activeTopModal === 'knowledge' ? !preserveClientKnowledge : !preserveClientKnowledge
          });
        }

        showTempSuccess(`${sectionLabel} saved and synced across all ${pages.length} connected page(s)!`);
      } else {
        if (onSyncPagesPrompt) {
          await onSyncPagesPrompt(targetScope, systemPrompt, knowledgeBase, { syncKnowledge: true });
        }
        const pg = pages.find(p => p.page_id === targetScope);
        showTempSuccess(`${sectionLabel} updated for "${pg?.page_name || targetScope}" in database!`);
      }
      setActiveTopModal(null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sync configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncSinglePageToMaster = async (page) => {
    setSyncingPageId(page.page_id);
    setErrorMsg('');
    try {
      const masterPrompt = settings?.master_ai_system_prompt || systemPrompt;
      const masterKb = settings?.master_ai_knowledge_base || knowledgeBase;
      if (onSyncPagesPrompt) {
        await onSyncPagesPrompt(page.page_id, masterPrompt, masterKb, { syncKnowledge: !page.knowledge_base });
      }
      showTempSuccess(`"${page.page_name}" synced with Universal Prompt & Knowledge Base!`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sync page.');
    } finally {
      setSyncingPageId(null);
    }
  };

  const handlePageBotModeChange = async (page, nextMode) => {
    if (!onSaveSettings) return;
    try {
      const existingFlow = parseJsonSafe(settings?.[`flow_cfg_${page.page_id}`], {});
      const nextPayload = {
        ...existingFlow,
        botMode: nextMode,
        updatedAt: new Date().toISOString()
      };
      await onSaveSettings({
        [`flow_cfg_${page.page_id}`]: JSON.stringify(nextPayload)
      });
      showTempSuccess(`Bot mode for "${page.page_name}" updated to ${nextMode.toUpperCase()}!`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update page bot mode.');
    }
  };

  /* Open Complete A-to-Z Modal for any Connected Business Page */
  const openPageEditorModal = (page, initialTab = 'engine_flow') => {
    const savedBiz = parseJsonSafe(settings?.[`business_profile_${page.page_id}`], {});
    const savedFlowRaw = parseJsonSafe(settings?.[`flow_cfg_${page.page_id}`], null);
    const mergedPageFlow = mergeFlow(savedFlowRaw, globalFlow);
    const userAssignedMode = settings?.[`user_bot_mode_${page.user_id}`];
    if (!savedFlowRaw?.botMode && userAssignedMode) {
      mergedPageFlow.botMode = userAssignedMode;
    }

    setPageDraft({
      pageName: page.page_name || '',
      productsSheetId: page.products_sheet_id || '',
      faqSheetId: page.faq_sheet_id || '',
      ordersSheetId: page.orders_sheet_id || '',
      systemPrompt: page.system_prompt || settings?.master_ai_system_prompt || DEFAULT_MASTER_PROMPT,
      knowledgeBase: page.knowledge_base || settings?.master_ai_knowledge_base || DEFAULT_MASTER_KNOWLEDGE,
      kbManuallyEdited: false,
      profile: {
        ...EMPTY_BUSINESS_PROFILE,
        brandName: page.page_name || '',
        uploadedDocText: (!savedBiz?.uploadedDocText && page.knowledge_base) ? page.knowledge_base : '',
        ...(savedBiz || {})
      },
      flow: mergedPageFlow
    });
    setEditingPage(page);
    setPageModalTab(initialTab);
    setSyncToUserDefault(true);
    setErrorMsg('');
  };

  const handleSavePageAtoZ = async (e) => {
    if (e) e.preventDefault();
    if (!editingPage || !pageDraft) return;
    setSaving(true);
    setErrorMsg('');

    try {
      const cleanBrand = (pageDraft.pageName || pageDraft.profile.brandName || editingPage.page_name || '').trim();
      const updatedBizProfile = {
        ...pageDraft.profile,
        brandName: cleanBrand,
        updatedAt: new Date().toISOString()
      };
      const finalKnowledge = pageDraft.kbManuallyEdited
        ? pageDraft.knowledgeBase
        : compileBusinessKnowledgeText(updatedBizProfile, pageDraft.knowledgeBase);

      const pageDbPayload = {
        page_name: cleanBrand || editingPage.page_name,
        products_sheet_id: extractGoogleSheetId(pageDraft.productsSheetId),
        faq_sheet_id: extractGoogleSheetId(pageDraft.faqSheetId),
        orders_sheet_id: extractGoogleSheetId(pageDraft.ordersSheetId),
        system_prompt: pageDraft.systemPrompt,
        knowledge_base: finalKnowledge
      };

      if (onUpdatePageConfig) {
        await onUpdatePageConfig(editingPage.page_id, pageDbPayload);
      } else if (isSupabaseConfigured()) {
        const { error } = await supabase
          .from('business_pages')
          .update({ ...pageDbPayload, updated_at: new Date().toISOString() })
          .eq('page_id', editingPage.page_id);
        if (error) throw error;
      }

      const nextPageFlow = {
        ...pageDraft.flow,
        updatedAt: new Date().toISOString()
      };

      if (onSaveSettings) {
        const settingsUpdates = {
          [`business_profile_${editingPage.page_id}`]: JSON.stringify(updatedBizProfile),
          [`flow_cfg_${editingPage.page_id}`]: JSON.stringify(nextPageFlow)
        };
        if (syncToUserDefault && editingPage.user_id) {
          settingsUpdates[`user_bot_mode_${editingPage.user_id}`] = nextPageFlow.botMode || 'flow';
        }
        await onSaveSettings(settingsUpdates);
      }

      showTempSuccess(`Full A-to-Z config for "${cleanBrand || editingPage.page_id}" saved and synced to Supabase!`);
      setEditingPage(null);
      setPageDraft(null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save page A-to-Z configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Compact Top Popup Trigger Buttons */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-2xl font-black text-white tracking-tight">AI Agents &amp; Knowledge Master</h2>
            <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
              Central DB Sync
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Control Target Sync Scope, open Universal Prompt / Knowledge Popups, and configure every connected page A to Z dynamically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTopModal('prompt')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/35 text-xs font-bold transition shadow-sm"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Guidelines</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTopModal('knowledge')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/35 text-xs font-bold transition shadow-sm"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Knowledge Base</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTopModal('engine')}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600 text-sky-200 hover:text-white border border-sky-500/35 text-xs font-bold transition shadow-sm"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Global Engine</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1. Target Synchronization Scope (Always On Top) */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-purple-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg">
        <div className="space-y-1.5 flex-1">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
            <Globe className="w-3.5 h-3.5 text-purple-400" />
            <span>Target Synchronization Scope</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={targetScope}
              onChange={(e) => setTargetScope(e.target.value)}
              className="w-full lg:w-auto min-w-[340px] px-4 py-2.5 rounded-xl bg-slate-950 border border-purple-500/30 text-white text-xs font-semibold focus:outline-none focus:border-purple-500"
            >
              <option value="ALL_MASTER">
                Master Global Sync (All {pages.length} Connected Pages + Future Pages)
              </option>
              {pages.map((p) => (
                <option key={p.page_id} value={p.page_id}>
                  Specific Page: {p.page_name} ({getOwnerEmail(p.user_id)})
                </option>
              ))}
            </select>

            {targetScope !== 'ALL_MASTER' && (
              <button
                type="button"
                onClick={() => setTargetScope('ALL_MASTER')}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold transition"
              >
                Reset to Global Scope
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 font-medium">
            Global Mode: <strong className="text-emerald-300 uppercase">{costPolicy.globalBotMode || 'flow'}</strong>
          </span>
          <span className="text-slate-700">|</span>
          <button
            type="button"
            onClick={() => handleSaveGlobalOrScope('Master Sync')}
            disabled={saving}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-md shadow-purple-600/25 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {saving
                ? 'Syncing...'
                : targetScope === 'ALL_MASTER'
                  ? 'Sync Master to All Pages'
                  : 'Save Selected Scope'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Connected Business Pages Knowledge, Flow & A-to-Z Sync (Directly Underneath Target Scope) */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-950/60">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>Connected Business Pages ({pages.length}) — Knowledge, Flow &amp; Bot Engine Control</span>
          </h3>
          <span className="text-[11px] text-slate-400">
            Click either menu on any page to inspect &amp; edit everything A to Z in real time
          </span>
        </div>

        {pages.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No business pages connected yet. Any new page connected by a user will automatically inherit your Universal Prompt, Knowledge Base &amp; Default Bot Engine.
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {pages.map((page) => {
              const masterPrompt = settings?.master_ai_system_prompt || DEFAULT_MASTER_PROMPT;
              const isPromptSynced = page.system_prompt === masterPrompt;
              const clientBizProfile = parseJsonSafe(settings?.[`business_profile_${page.page_id}`], null);
              const hasClientKnowledge = Boolean(clientBizProfile || (page.knowledge_base && page.knowledge_base.trim()));
              const hasSheets = Boolean(page.products_sheet_id || page.faq_sheet_id || page.orders_sheet_id);
              const pageFlow = parseJsonSafe(settings?.[`flow_cfg_${page.page_id}`], null);
              const userAssignedMode = settings?.[`user_bot_mode_${page.user_id}`];
              const activeMode = pageFlow?.botMode || userAssignedMode || costPolicy.globalBotMode || 'flow';
              const isScopeFocused = targetScope === page.page_id;

              return (
                <div
                  key={page.page_id}
                  className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 transition ${
                    isScopeFocused ? 'bg-purple-950/20 border-l-2 border-purple-500' : 'hover:bg-slate-800/30'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{page.page_name}</span>
                      <span className="text-[10px] font-mono text-slate-500">ID: {page.page_id}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          activeMode === 'flow'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : activeMode === 'ai'
                              ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                              : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        }`}
                      >
                        Mode: {activeMode}
                      </span>
                      {isPromptSynced ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Universal Prompt Synced
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Custom Prompt
                        </span>
                      )}
                      {hasClientKnowledge && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {clientBizProfile?.uploadedDocName ? `Doc: ${clientBizProfile.uploadedDocName}` : 'Business Info Ready'}
                        </span>
                      )}
                      {hasSheets && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Sheets Linked
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Owner: <span className="text-slate-300">{getOwnerEmail(page.user_id)}</span>
                      {clientBizProfile?.businessCategory && (
                        <span className="ml-2 text-purple-300">• {clientBizProfile.businessCategory}</span>
                      )}
                    </p>
                  </div>

                  {/* Two Dedicated Per-Page Edit Menus + Quick Sync & Mode Control */}
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activeMode}
                      onChange={(e) => handlePageBotModeChange(page, e.target.value)}
                      title="Quick Change Bot Mode for this Page"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-emerald-500/30 text-emerald-300 text-xs font-semibold focus:outline-none focus:border-emerald-500"
                    >
                      <option value="flow">Mode: Flow (Default)</option>
                      <option value="hybrid">Mode: Hybrid</option>
                      <option value="ai">Mode: Full AI</option>
                    </select>

                    {/* Menu 1: Open Full Flow, Bot Engine, Business Details & Sheets (A-Z) */}
                    <button
                      type="button"
                      onClick={() => openPageEditorModal(page, 'engine_flow')}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold transition"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>Edit Flow &amp; Business (A-Z)</span>
                    </button>

                    {/* Menu 2: Open Page System Prompt & Knowledge Base */}
                    <button
                      type="button"
                      onClick={() => openPageEditorModal(page, 'prompt_kb')}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-purple-400" />
                      <span>Prompt &amp; Knowledge</span>
                    </button>

                    <button
                      type="button"
                      disabled={syncingPageId === page.page_id}
                      onClick={() => handleSyncSinglePageToMaster(page)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-xs font-bold transition disabled:opacity-50"
                      title="Overwrite Prompt from Universal Master"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncingPageId === page.page_id ? 'animate-spin' : ''}`} />
                      <span>Sync Master</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* POPUP MODAL 1: AI System Prompt & Sales Guidelines */}
      {activeTopModal === 'prompt' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-purple-500/35 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2 text-white font-bold text-lg">
                  <Bot className="w-5 h-5 text-purple-400" />
                  <span>AI System Prompt &amp; Sales Guidelines</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Scope: <strong className="text-purple-300">{targetScope === 'ALL_MASTER' ? 'Universal Master (All Pages)' : targetScope}</strong>. Upload a .docx/.txt or edit guidelines directly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopModal(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Presets:</span>
                {['agency', 'ecommerce', 'support'].map((tplKey) => (
                  <button
                    key={tplKey}
                    type="button"
                    onClick={() => handleApplyTemplate(tplKey)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 font-medium capitalize transition"
                  >
                    {tplKey === 'agency' ? 'Agency Sales' : tplKey === 'ecommerce' ? 'E-Commerce' : 'Support Rep'}
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-2">
                {uploadedPromptDocName && (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-purple-500/15 text-purple-300 text-[11px] font-medium border border-purple-500/30">
                    <FileText className="w-3 h-3" />
                    <span className="max-w-[140px] truncate">{uploadedPromptDocName}</span>
                  </span>
                )}
                <input
                  ref={promptFileRef}
                  type="file"
                  accept=".docx,.xlsx,.xls,.csv,.pdf,.txt,.md"
                  onChange={(e) => handleDocumentUpload(e, 'prompt')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => promptFileRef.current?.click()}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-xs font-bold transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Doc / Excel / PDF</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400 font-semibold mr-1">Insert Variable:</span>
                {['{{business_name}}', '{{business_category}}', '{{services_offered}}'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSystemPrompt((prev) => `${prev}${prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${tag}`)}
                    className="px-2 py-0.5 rounded-md bg-purple-500/15 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 font-mono transition"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {targetScope === 'ALL_MASTER' && (
                <label className="inline-flex items-center space-x-2 text-xs text-emerald-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={preserveClientKnowledge}
                    onChange={(e) => setPreserveClientKnowledge(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-emerald-500"
                  />
                  <span>Preserve client uploaded Knowledge Base files</span>
                </label>
              )}
            </div>

            <textarea
              rows={10}
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="w-full p-4 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTopModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveGlobalOrScope('AI System Prompt')}
                className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Syncing...' : 'Save & Sync Prompt'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP MODAL 2: Universal Knowledge Base */}
      {activeTopModal === 'knowledge' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-emerald-500/35 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2 text-white font-bold text-lg">
                  <BookOpen className="w-5 h-5 text-emerald-400" />
                  <span>Universal Knowledge Base (All Pages Default)</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Shared FAQs, policies, and business instructions available across connected pages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopModal(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {targetScope === 'ALL_MASTER' ? (
                <label className="inline-flex items-center space-x-2 text-xs text-emerald-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={!preserveClientKnowledge}
                    onChange={(e) => setPreserveClientKnowledge(!e.target.checked)}
                    className="rounded border-slate-700 bg-slate-950 text-emerald-500"
                  />
                  <span>Overwrite existing client Knowledge Base files on all pages when saving</span>
                </label>
              ) : (
                <span className="text-xs text-slate-400">Updating selected page: {targetScope}</span>
              )}

              <div className="flex items-center space-x-2">
                {uploadedKnowledgeDocName && (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-medium border border-emerald-500/30">
                    <FileText className="w-3 h-3" />
                    <span className="max-w-[140px] truncate">{uploadedKnowledgeDocName}</span>
                  </span>
                )}
                <input
                  ref={knowledgeFileRef}
                  type="file"
                  accept=".docx,.xlsx,.xls,.csv,.pdf,.txt,.md"
                  onChange={(e) => handleDocumentUpload(e, 'knowledge')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => knowledgeFileRef.current?.click()}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Doc / Excel / PDF</span>
                </button>
              </div>
            </div>

            <textarea
              rows={11}
              value={knowledgeBase}
              onChange={(e) => setKnowledgeBase(e.target.value)}
              className="w-full p-4 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm font-mono focus:outline-none focus:border-emerald-500 leading-relaxed"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTopModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveGlobalOrScope('Universal Knowledge Base')}
                className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Syncing...' : 'Save & Sync Knowledge'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POPUP MODAL 3: Global Bot Engine & Default Flow Settings */}
      {activeTopModal === 'engine' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-sky-500/35 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2 text-white font-bold text-lg">
                  <Zap className="w-5 h-5 text-sky-400" />
                  <span>Global Bot Engine &amp; Default Flow Settings</span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Master defaults inherited by all connected &amp; future business pages unless overridden per page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopModal(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Global Default Bot Mode
                </label>
                <select
                  value={costPolicy.globalBotMode || 'hybrid'}
                  onChange={(e) => setCostPolicy(prev => ({ ...prev, globalBotMode: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-semibold focus:outline-none focus:border-sky-500"
                >
                  <option value="hybrid">Hybrid Mode (Flow-First + AI Fallback - Default)</option>
                  <option value="flow">Pure Flow-Based Mode (0 AI Token)</option>
                  <option value="ai">Full AI Agent Mode (Always Use Gemini)</option>
                </select>
              </div>

              <div className="flex items-center p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <label className="flex items-start space-x-2.5 text-xs text-slate-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={costPolicy.requireByokForFreeAndStarter !== false}
                    onChange={(e) => setCostPolicy(prev => ({ ...prev, requireByokForFreeAndStarter: e.target.checked }))}
                    className="mt-0.5 rounded border-slate-700 bg-slate-900 text-emerald-500"
                  />
                  <span>
                    <strong className="text-emerald-300 block">Require Own Gemini Key (BYOK) for Free &amp; Starter Tiers</strong>
                    <span className="text-[11px] text-slate-400 block mt-0.5">
                      Free &amp; Starter plans strictly use Flow replies (0 AI cost) unless the customer adds their own Gemini API Key. Business/Agency/Custom plans use Platform Master AI automatically.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Default Welcome Triggers (Comma Separated)
                </label>
                <input
                  type="text"
                  value={Array.isArray(globalFlow.welcomeKeywords) ? globalFlow.welcomeKeywords.join(', ') : (globalFlow.welcomeKeywords || '')}
                  onChange={(e) => {
                    const arr = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                    setGlobalFlow(prev => ({ ...prev, welcomeKeywords: arr.length > 0 ? arr : e.target.value }));
                  }}
                  placeholder="hi, hello, hey, start, menu, হ্যালো, হাই"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Default Flow Welcome Greeting
                </label>
                <input
                  type="text"
                  value={globalFlow.welcomeMessage || ''}
                  onChange={(e) => setGlobalFlow(prev => ({ ...prev, welcomeMessage: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3.5 rounded-xl bg-slate-950 border border-amber-500/25">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
                  Do Not Answer Topics (Comma Separated — Handoff to Human)
                </label>
                <input
                  type="text"
                  value={globalFlow.blockedKeywords || ''}
                  onChange={(e) => setGlobalFlow(prev => ({ ...prev, blockedKeywords: e.target.value }))}
                  placeholder="e.g. রাজনীতি, মামলা, ফ্রি দিন, human, agent"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
                  Default Human Handoff Message
                </label>
                <input
                  type="text"
                  value={globalFlow.handoffMessage || ''}
                  onChange={(e) => setGlobalFlow(prev => ({ ...prev, handoffMessage: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Default Interactive Menu Buttons ({(globalFlow.menuButtons || []).length} Active)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setGlobalFlow(prev => ({
                      ...prev,
                      menuButtons: [
                        ...(prev.menuButtons || []),
                        {
                          id: `BTN_GLOBAL_${Date.now()}`,
                          title: 'নতুন বাটন',
                          action: 'CUSTOM_REPLY',
                          replyText: 'ধন্যবাদ! অনুগ্রহ করে আপনার প্রশ্ন লিখুন অথবা অর্ডার করুন।'
                        }
                      ]
                    }))
                  }
                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Menu Button</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(globalFlow.menuButtons || []).map((btn, idx) => (
                  <div key={btn.id || idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold text-emerald-400">
                      <span>Button #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (globalFlow.menuButtons || []).filter((_, i) => i !== idx);
                          setGlobalFlow(prev => ({ ...prev, menuButtons: next }));
                        }}
                        className="p-1 rounded hover:bg-rose-500/20 text-rose-400 transition"
                        title="Delete Button"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={btn.title || ''}
                      onChange={(e) => {
                        const next = [...(globalFlow.menuButtons || [])];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setGlobalFlow(prev => ({ ...prev, menuButtons: next }));
                      }}
                      placeholder="Button Title"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                    />
                    <select
                      value={btn.action || 'SHOW_PRODUCTS'}
                      onChange={(e) => {
                        const next = [...(globalFlow.menuButtons || [])];
                        next[idx] = { ...next[idx], action: e.target.value };
                        setGlobalFlow(prev => ({ ...prev, menuButtons: next }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-300 text-xs"
                    >
                      <option value="SHOW_PRODUCTS">Read Products Sheet / File</option>
                      <option value="SHOW_FAQ">Read FAQ Sheet / File</option>
                      <option value="START_ORDER">Start Order Funnel</option>
                      <option value="TRACK_ORDER">Track Order Status (Live DB)</option>
                      <option value="CUSTOM_REPLY">Send Custom Reply / File</option>
                    </select>
                    {btn.action === 'CUSTOM_REPLY' && (
                      <input
                        type="text"
                        value={btn.replyText || ''}
                        onChange={(e) => {
                          const next = [...(globalFlow.menuButtons || [])];
                          next[idx] = { ...next[idx], replyText: e.target.value };
                          setGlobalFlow(prev => ({ ...prev, menuButtons: next }));
                        }}
                        placeholder="Custom reply text..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                      />
                    )}
                    {btn.action !== 'TRACK_ORDER' && (
                      <div className="pt-1 border-t border-slate-800/80 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center space-x-1 px-2 py-1 rounded bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-[10px] font-bold cursor-pointer transition">
                            <Upload className="w-3 h-3" />
                            <span>{btn.docName ? 'Replace File' : 'Attach Doc/Excel/PDF'}</span>
                            <input
                              type="file"
                              accept=".docx,.xlsx,.xls,.csv,.pdf,.txt,.md"
                              onChange={(e) => handleAdminButtonFileUpload(e, 'global', idx)}
                              className="hidden"
                            />
                          </label>
                          {btn.docName && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...(globalFlow.menuButtons || [])];
                                next[idx] = { ...next[idx], docName: '', docText: '' };
                                setGlobalFlow(prev => ({ ...prev, menuButtons: next }));
                              }}
                              className="text-[10px] text-rose-400 font-semibold"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        {btn.docName && <p className="text-[10px] text-emerald-300 font-mono truncate">{btn.docName}</p>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Default Flow Fallback Message
              </label>
              <input
                type="text"
                value={globalFlow.fallbackMessage || ''}
                onChange={(e) => setGlobalFlow(prev => ({ ...prev, fallbackMessage: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTopModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveGlobalOrScope('Global Bot Engine & Default Flow')}
                className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Global Engine Defaults'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PER-PAGE FULL A-TO-Z MODAL (Bot Engine + Flow Builder + Business Details + Sheets + Prompt & KB) */}
      {editingPage && pageDraft && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-emerald-500/35 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <GitBranch className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-lg font-bold text-white">{pageDraft.pageName || editingPage.page_name}</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-800 text-slate-300">
                    ID: {editingPage.page_id}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Owner: <span className="text-slate-200">{getOwnerEmail(editingPage.user_id)}</span> — Complete A-to-Z Admin Configuration
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingPage(null);
                  setPageDraft(null);
                }}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition self-end sm:self-auto"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Section Tabs */}
            <div className="px-5 pt-3 border-b border-slate-800 bg-slate-950/50 flex flex-wrap gap-2">
              {[
                { id: 'engine_flow', label: 'Bot Engine & Flow Builder', icon: Zap },
                { id: 'business', label: 'Business Details & Doc', icon: Building2 },
                { id: 'sheets', label: 'Google Sheets IDs', icon: FileSpreadsheet },
                { id: 'prompt_kb', label: 'System Prompt & Knowledge', icon: BookOpen }
              ].map((t) => {
                const Icon = t.icon;
                const isActive = pageModalTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPageModalTab(t.id)}
                    className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition ${
                      isActive
                        ? 'border-emerald-400 text-emerald-300 bg-slate-900'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleSavePageAtoZ} className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* TAB 1: BOT ENGINE & FLOW BUILDER */}
              {pageModalTab === 'engine_flow' && (
                <div className="space-y-5">
                  {/* Embedded Bot Engine Controls inside Page Editor */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2 text-xs font-bold text-white uppercase tracking-wider">
                        <Zap className="w-4 h-4 text-emerald-400" />
                        <span>Bot Engine &amp; Execution Mode (This Page + Customer Default)</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={() => setPageDraft(prev => ({ ...prev, flow: mergeFlow({}, globalFlow) }))}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-sky-300 transition"
                        >
                          Pull Defaults from Global Engine
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPage(null);
                            setPageDraft(null);
                            setActiveTopModal('engine');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600 text-[11px] font-semibold text-sky-200 hover:text-white border border-sky-500/30 transition"
                        >
                          Open Global Bot Engine
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                          Bot Mode for this Page
                        </label>
                        <select
                          value={pageDraft.flow.botMode || 'flow'}
                          onChange={(e) =>
                            setPageDraft(prev => ({
                              ...prev,
                              flow: { ...prev.flow, botMode: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs font-semibold focus:outline-none focus:border-emerald-500"
                        >
                          <option value="flow">Pure Flow-Based (Default)</option>
                          <option value="hybrid">Hybrid Mode (Flow-First + AI Fallback)</option>
                          <option value="ai">Full AI Agent (Gemini)</option>
                        </select>
                      </div>

                      <div className="flex items-center p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={syncToUserDefault}
                            onChange={(e) => setSyncToUserDefault(e.target.checked)}
                            className="rounded border-slate-700 bg-slate-950 text-emerald-500"
                          />
                          <span>Also sync this mode as the Owner&apos;s Customer Default (`user_bot_mode`)</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Welcome Triggers + Welcome Greeting + Do Not Answer / Handoff Guard */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Welcome Message Triggers (Comma Separated)
                        </label>
                        <input
                          type="text"
                          value={Array.isArray(pageDraft.flow.welcomeKeywords) ? pageDraft.flow.welcomeKeywords.join(', ') : (pageDraft.flow.welcomeKeywords || '')}
                          onChange={(e) => {
                            const arr = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                            setPageDraft(prev => ({
                              ...prev,
                              flow: { ...prev.flow, welcomeKeywords: arr.length > 0 ? arr : e.target.value }
                            }));
                          }}
                          placeholder="hi, hello, hey, start, menu, হ্যালো, হাই"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                          Welcome Message Greeting
                        </label>
                        <input
                          type="text"
                          value={pageDraft.flow.welcomeMessage || ''}
                          onChange={(e) =>
                            setPageDraft(prev => ({
                              ...prev,
                              flow: { ...prev.flow, welcomeMessage: e.target.value }
                            }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950 border border-amber-500/25">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
                          Do Not Answer Topics (Handoff to Human)
                        </label>
                        <input
                          type="text"
                          value={pageDraft.flow.blockedKeywords || ''}
                          onChange={(e) =>
                            setPageDraft(prev => ({
                              ...prev,
                              flow: { ...prev.flow, blockedKeywords: e.target.value }
                            }))
                          }
                          placeholder="e.g. রাজনীতি, মামলা, ফ্রি দিন, human, agent"
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300 mb-1">
                          Human Handoff Message
                        </label>
                        <input
                          type="text"
                          value={pageDraft.flow.handoffMessage || ''}
                          onChange={(e) =>
                            setPageDraft(prev => ({
                              ...prev,
                              flow: { ...prev.flow, handoffMessage: e.target.value }
                            }))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Menu Buttons */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Interactive Menu Buttons ({(pageDraft.flow.menuButtons || []).length} Active)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setPageDraft(prev => ({
                            ...prev,
                            flow: {
                              ...prev.flow,
                              menuButtons: [
                                ...(prev.flow.menuButtons || []),
                                {
                                  id: `BTN_PAGE_${Date.now()}`,
                                  title: 'নতুন বাটন',
                                  action: 'CUSTOM_REPLY',
                                  replyText: 'ধন্যবাদ! আমাদের অফার বা বিস্তারিত জানতে মেসেজ করুন।'
                                }
                              ]
                            }
                          }))
                        }
                        className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Menu Button</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {(pageDraft.flow.menuButtons || []).map((btn, idx) => (
                        <div key={btn.id || idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                          <div className="flex items-center justify-between text-[10px] font-bold text-emerald-400">
                            <span>Button #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const next = (pageDraft.flow.menuButtons || []).filter((_, i) => i !== idx);
                                setPageDraft(prev => ({ ...prev, flow: { ...prev.flow, menuButtons: next } }));
                              }}
                              className="p-1 rounded hover:bg-rose-500/20 text-rose-400 transition"
                              title="Remove Button"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={btn.title || ''}
                            onChange={(e) => {
                              const nextBtns = [...(pageDraft.flow.menuButtons || [])];
                              nextBtns[idx] = { ...nextBtns[idx], title: e.target.value };
                              setPageDraft(prev => ({
                                ...prev,
                                flow: { ...prev.flow, menuButtons: nextBtns }
                              }));
                            }}
                            placeholder="Button Title"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                          />
                          <select
                            value={btn.action || 'SHOW_PRODUCTS'}
                            onChange={(e) => {
                              const nextBtns = [...(pageDraft.flow.menuButtons || [])];
                              nextBtns[idx] = { ...nextBtns[idx], action: e.target.value };
                              setPageDraft(prev => ({
                                ...prev,
                                flow: { ...prev.flow, menuButtons: nextBtns }
                              }));
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-300 text-xs"
                          >
                            <option value="SHOW_PRODUCTS">Read Products Sheet / File</option>
                            <option value="SHOW_FAQ">Read FAQ Sheet / File</option>
                            <option value="START_ORDER">Start Order Funnel</option>
                            <option value="TRACK_ORDER">Track Order Status (Live DB)</option>
                            <option value="CUSTOM_REPLY">Send Custom Reply / File</option>
                          </select>
                          {btn.action === 'CUSTOM_REPLY' && (
                            <input
                              type="text"
                              value={btn.replyText || ''}
                              onChange={(e) => {
                                const nextBtns = [...(pageDraft.flow.menuButtons || [])];
                                nextBtns[idx] = { ...nextBtns[idx], replyText: e.target.value };
                                setPageDraft(prev => ({
                                  ...prev,
                                  flow: { ...prev.flow, menuButtons: nextBtns }
                                }));
                              }}
                              placeholder="Custom reply text..."
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                            />
                          )}
                          {btn.action !== 'TRACK_ORDER' && (
                            <div className="pt-1 border-t border-slate-800/80 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <label className="inline-flex items-center space-x-1 px-2 py-1 rounded bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-[10px] font-bold cursor-pointer transition">
                                  <Upload className="w-3 h-3" />
                                  <span>{btn.docName ? 'Replace File' : 'Attach Doc/Excel/PDF'}</span>
                                  <input
                                    type="file"
                                    accept=".docx,.xlsx,.xls,.csv,.pdf,.txt,.md"
                                    onChange={(e) => handleAdminButtonFileUpload(e, 'page', idx)}
                                    className="hidden"
                                  />
                                </label>
                                {btn.docName && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextBtns = [...(pageDraft.flow.menuButtons || [])];
                                      nextBtns[idx] = { ...nextBtns[idx], docName: '', docText: '' };
                                      setPageDraft(prev => ({ ...prev, flow: { ...prev.flow, menuButtons: nextBtns } }));
                                    }}
                                    className="text-[10px] text-rose-400 font-semibold"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                              {btn.docName && <p className="text-[10px] text-emerald-300 font-mono truncate">{btn.docName}</p>}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Keyword Auto-Reply Rules */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Keyword Auto-Reply Rules
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setPageDraft(prev => ({
                            ...prev,
                            flow: {
                              ...prev.flow,
                              keywordRules: [
                                ...(prev.flow.keywordRules || []),
                                {
                                  id: `rule_${Date.now()}`,
                                  keywords: 'discount, offer, ডিসকাউন্ট',
                                  action: 'CUSTOM_REPLY',
                                  replyText: 'আমাদের চলমান অফার জানতে প্যাকেজ লিস্ট দেখুন।'
                                }
                              ]
                            }
                          }))
                        }
                        className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Rule</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(pageDraft.flow.keywordRules || []).map((rule, rIdx) => (
                        <div key={rule.id || rIdx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
                          <div className="md:col-span-4">
                            <input
                              type="text"
                              value={rule.keywords || ''}
                              onChange={(e) => {
                                const next = [...pageDraft.flow.keywordRules];
                                next[rIdx] = { ...next[rIdx], keywords: e.target.value };
                                setPageDraft(prev => ({ ...prev, flow: { ...prev.flow, keywordRules: next } }));
                              }}
                              placeholder="Keywords (comma separated)"
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                            />
                          </div>
                          <div className="md:col-span-3">
                            <select
                              value={rule.action}
                              onChange={(e) => {
                                const next = [...pageDraft.flow.keywordRules];
                                next[rIdx] = { ...next[rIdx], action: e.target.value };
                                setPageDraft(prev => ({ ...prev, flow: { ...prev.flow, keywordRules: next } }));
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-300 text-xs"
                            >
                              <option value="SHOW_PRODUCTS">Read Products Sheet / File</option>
                              <option value="SHOW_FAQ">Read FAQ Sheet / File</option>
                              <option value="START_ORDER">Start Order Funnel</option>
                              <option value="TRACK_ORDER">Track Order Status (Live DB)</option>
                              <option value="CUSTOM_REPLY">Send Custom Reply</option>
                            </select>
                          </div>
                          <div className="md:col-span-4">
                            <input
                              type="text"
                              disabled={rule.action !== 'CUSTOM_REPLY'}
                              value={rule.action === 'CUSTOM_REPLY' ? (rule.replyText || '') : 'Handled dynamically by Flow'}
                              onChange={(e) => {
                                const next = [...pageDraft.flow.keywordRules];
                                next[rIdx] = { ...next[rIdx], replyText: e.target.value };
                                setPageDraft(prev => ({ ...prev, flow: { ...prev.flow, keywordRules: next } }));
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs disabled:opacity-50"
                            />
                          </div>
                          <div className="md:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                const next = pageDraft.flow.keywordRules.filter((_, i) => i !== rIdx);
                                setPageDraft(prev => ({ ...prev, flow: { ...prev.flow, keywordRules: next } }));
                              }}
                              className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-rose-400 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Fallback Message */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                      Default Fallback Message
                    </label>
                    <input
                      type="text"
                      value={pageDraft.flow.fallbackMessage || ''}
                      onChange={(e) =>
                        setPageDraft(prev => ({
                          ...prev,
                          flow: { ...prev.flow, fallbackMessage: e.target.value }
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: BUSINESS DETAILS & DOC */}
              {pageModalTab === 'business' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-400">
                      Configure this customer&apos;s Business Identity &amp; Knowledge document directly from Admin Panel.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadStandardBusinessTemplate(pageDraft.pageName)}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Standard Template</span>
                      </button>
                      <input
                        ref={pageDocFileRef}
                        type="file"
                        accept=".docx,.xlsx,.xls,.csv,.pdf,.txt,.md"
                        onChange={(e) => handleDocumentUpload(e, 'page_doc')}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => pageDocFileRef.current?.click()}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-xs font-bold transition"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Client Doc / Excel / PDF</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Official Brand Name</label>
                      <input
                        type="text"
                        value={pageDraft.pageName}
                        onChange={(e) =>
                          setPageDraft(prev => ({
                            ...prev,
                            pageName: e.target.value,
                            profile: { ...prev.profile, brandName: e.target.value }
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Business Category</label>
                      <input
                        type="text"
                        value={pageDraft.profile.businessCategory || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, businessCategory: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Reply Language</label>
                      <input
                        type="text"
                        value={pageDraft.profile.preferredLanguage || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, preferredLanguage: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Core Products &amp; Services</label>
                      <input
                        type="text"
                        value={pageDraft.profile.servicesOffered || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, servicesOffered: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Support Phone / WhatsApp</label>
                      <input
                        type="text"
                        value={pageDraft.profile.supportPhone || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, supportPhone: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Support Email</label>
                      <input
                        type="text"
                        value={pageDraft.profile.supportEmail || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, supportEmail: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Website / Store Link</label>
                      <input
                        type="text"
                        value={pageDraft.profile.websiteUrl || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, websiteUrl: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Working Hours</label>
                      <input
                        type="text"
                        value={pageDraft.profile.workingHours || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, workingHours: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Accepted Payments</label>
                      <input
                        type="text"
                        value={pageDraft.profile.paymentMethods || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, paymentMethods: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase text-slate-400 mb-1">Delivery / Onboarding Policy</label>
                      <input
                        type="text"
                        value={pageDraft.profile.deliveryPolicy || ''}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, deliveryPolicy: e.target.value } }))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] font-semibold uppercase text-slate-400">
                        Full Requirements, FAQs &amp; Uploaded Knowledge Text {pageDraft.profile.uploadedDocName ? `(${pageDraft.profile.uploadedDocName})` : ''}
                      </label>
                      {(pageDraft.profile.uploadedDocText || pageDraft.profile.uploadedDocName) && (
                        <button
                          type="button"
                          onClick={() =>
                            setPageDraft(prev => ({
                              ...prev,
                              knowledgeBase: '',
                              profile: { ...prev.profile, uploadedDocName: '', uploadedDocText: '' }
                            }))
                          }
                          className="text-[10px] text-rose-400 hover:text-rose-300 font-bold"
                        >
                          Remove Doc / Clear Text
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={6}
                      value={pageDraft.profile.uploadedDocText || ''}
                      onChange={(e) => setPageDraft(prev => ({ ...prev, profile: { ...prev.profile, uploadedDocText: e.target.value } }))}
                      className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: GOOGLE SHEETS IDS */}
              {pageModalTab === 'sheets' && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400">
                    Paste either a full Google Spreadsheet URL or the Sheet ID directly. Values update `business_pages` in Supabase immediately for n8n &amp; Simulator.
                  </p>
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-semibold uppercase text-slate-400">Products &amp; Packages Sheet ID</label>
                        {pageDraft.productsSheetId && (
                          <button type="button" onClick={() => setPageDraft(prev => ({ ...prev, productsSheetId: '' }))} className="text-[10px] text-rose-400 font-bold">
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={pageDraft.productsSheetId}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, productsSheetId: e.target.value }))}
                        placeholder="Google Sheet URL or ID (leave empty to remove)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-semibold uppercase text-slate-400">FAQ Knowledge Sheet ID</label>
                        {pageDraft.faqSheetId && (
                          <button type="button" onClick={() => setPageDraft(prev => ({ ...prev, faqSheetId: '' }))} className="text-[10px] text-rose-400 font-bold">
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={pageDraft.faqSheetId}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, faqSheetId: e.target.value }))}
                        placeholder="Google Sheet URL or ID (leave empty to remove)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-semibold uppercase text-slate-400">Orders Logging Sheet ID</label>
                        {pageDraft.ordersSheetId && (
                          <button type="button" onClick={() => setPageDraft(prev => ({ ...prev, ordersSheetId: '' }))} className="text-[10px] text-rose-400 font-bold">
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={pageDraft.ordersSheetId}
                        onChange={(e) => setPageDraft(prev => ({ ...prev, ordersSheetId: e.target.value }))}
                        placeholder="Google Sheet URL or ID (leave empty to remove)"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: PER-PAGE PROMPT & KNOWLEDGE BASE */}
              {pageModalTab === 'prompt_kb' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-400">Custom overrides for this connected page</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPageDraft(prev => ({
                            ...prev,
                            systemPrompt: settings?.master_ai_system_prompt || DEFAULT_MASTER_PROMPT
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white text-[11px] font-bold transition"
                      >
                        Load Universal Prompt
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPageDraft(prev => ({
                            ...prev,
                            kbManuallyEdited: true,
                            knowledgeBase: settings?.master_ai_knowledge_base || DEFAULT_MASTER_KNOWLEDGE
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-bold transition"
                      >
                        Load Universal Knowledge
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">Page AI System Prompt</label>
                    <textarea
                      rows={6}
                      value={pageDraft.systemPrompt}
                      onChange={(e) => setPageDraft(prev => ({ ...prev, systemPrompt: e.target.value }))}
                      className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-slate-400 mb-1">Page Knowledge Base</label>
                    <textarea
                      rows={6}
                      value={pageDraft.knowledgeBase}
                      onChange={(e) =>
                        setPageDraft(prev => ({
                          ...prev,
                          kbManuallyEdited: true,
                          knowledgeBase: e.target.value
                        }))
                      }
                      className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono leading-relaxed"
                    />
                  </div>
                </div>
              )}

              {/* Modal Sticky Footer */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center space-x-2 text-[11px] text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>All changes sync immediately to Supabase &amp; live n8n automation</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPage(null);
                      setPageDraft(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-600/25 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving A-Z...' : 'Save Page Config (A-Z)'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
