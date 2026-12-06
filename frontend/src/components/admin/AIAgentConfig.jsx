import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Building2,
  Plus,
  RefreshCw,
  ExternalLink,
  LogOut,
  FolderGit2,
  Upload,
  FileText,
  Sparkles,
  Bot,
  GitBranch,
  Trash2,
  Download,
  X,
  ChevronRight
} from 'lucide-react';
import {
  DEFAULT_FLOW_CONFIG,
  mergeFlowConfig
} from '../../lib/flowEngine';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  extractGoogleId,
  getSavedGoogleSession,
  saveGoogleSession,
  connectGoogleDriveAndSheets,
  listUserSpreadsheets,
  createChatbotSpreadsheet,
  shareDriveFilesBatch
} from '../../lib/googleWorkspaceApi';
import {
  extractTextFromDocument,
  buildCompiledBusinessKnowledge,
  downloadStandardBusinessTemplate,
  extractSmartBusinessAndFlowFromDoc
} from '../../lib/knowledgeLibrary';

const EMPTY_BUSINESS_PROFILE = {
  brandName: '',
  businessCategory: '',
  tagline: '',
  servicesOffered: '',
  supportPhone: '',
  supportEmail: '',
  websiteUrl: '',
  address: '',
  workingHours: '10:00 AM to 10:00 PM (Daily)',
  paymentMethods: 'bKash, Nagad, Rocket, Bank Transfer',
  deliveryPolicy: '3 to 5 business days delivery / onboarding',
  preferredLanguage: 'Auto (Bengali / Banglish / English)',
  aiVerifiedSummary: '',
  aiVerified: false,
  uploadedDocName: '',
  uploadedDocText: ''
};

export default function AIAgentConfig({ pages = [], userProfile = null, onUpdatePageConfig, onUpgradePlan }) {
  const userId = userProfile?.id || 'default';
  const [selectedPageId, setSelectedPageId] = useState(pages[0]?.page_id || '');
  const [brandDisplayName, setBrandDisplayName] = useState('');
  const [businessProfile, setBusinessProfile] = useState(EMPTY_BUSINESS_PROFILE);

  const [productsSheetId, setProductsSheetId] = useState('');
  const [faqSheetId, setFaqSheetId] = useState('');
  const [ordersSheetId, setOrdersSheetId] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  /* Master Platform Config fetched from Supabase */
  const [googleClientId, setGoogleClientId] = useState(
    () => import.meta.env.VITE_GOOGLE_CLIENT_ID || localStorage.getItem('saas_google_client_id') || ''
  );
  const [n8nSheetsEmail, setN8nSheetsEmail] = useState('sayhamkayes101@gmail.com');
  const [defaultFlowTemplate, setDefaultFlowTemplate] = useState(null);
  const [flowConfig, setFlowConfig] = useState(DEFAULT_FLOW_CONFIG);
  const [activeSectionModal, setActiveSectionModal] = useState(null); /* 'business' | 'flow' | 'sheets' | null */

  /* Google Drive Session & Auto-Share States */
  const [googleSession, setGoogleSession] = useState(() => getSavedGoogleSession(userId));
  const [spreadsheets, setSpreadsheets] = useState([]);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [creatingSheet, setCreatingSheet] = useState(false);
  const [showClientIdHelp, setShowClientIdHelp] = useState(false);
  const [shareStatusInfo, setShareStatusInfo] = useState(null);

  const docInputRef = useRef(null);

  const expiresAt = userProfile?.subscription_expires_at
    ? new Date(userProfile.subscription_expires_at)
    : userProfile?.created_at
      ? new Date(new Date(userProfile.created_at).getTime() + 30 * 24 * 60 * 60 * 1000)
      : null;
  const isSubscriptionExpired = expiresAt ? (new Date() > expiresAt) : false;
  const isFreeTrial = (userProfile?.plan_tier || 'free').toLowerCase() === 'free';
  const isFreeTrialExpired = isFreeTrial && isSubscriptionExpired;
  const [adminUserBotMode, setAdminUserBotMode] = useState('');

  /* Fetch Admin global Google OAuth Client ID, n8n Gmail & Default Flow Template (auto-sync on tab focus) */
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const fetchAdminSync = () => {
      const keys = [
        'google_oauth_client_id',
        'n8n_google_sheets_email',
        'default_bot_flow_template'
      ];
      if (userId && userId !== 'default') {
        keys.push(`user_bot_mode_${userId}`);
      }
      supabase
        .from('platform_settings')
        .select('setting_key, setting_value')
        .in('setting_key', keys)
        .then(({ data }) => {
          if (!data) return;
          data.forEach((row) => {
            if (row.setting_key === 'google_oauth_client_id' && row.setting_value?.trim()) {
              setGoogleClientId(row.setting_value.trim());
              localStorage.setItem('saas_google_client_id', row.setting_value.trim());
            }
            if (row.setting_key === 'n8n_google_sheets_email' && row.setting_value?.trim()) {
              setN8nSheetsEmail(row.setting_value.trim());
            }
            if (row.setting_key === 'default_bot_flow_template' && row.setting_value) {
              setDefaultFlowTemplate(row.setting_value);
            }
            if (userId && row.setting_key === `user_bot_mode_${userId}` && row.setting_value !== undefined) {
              setAdminUserBotMode((row.setting_value || '').trim());
            }
          });
        });
    };

    fetchAdminSync();
    window.addEventListener('focus', fetchAdminSync);
    return () => window.removeEventListener('focus', fetchAdminSync);
  }, [userId]);

  /* Load spreadsheets automatically if Google session already active */
  useEffect(() => {
    if (googleSession?.accessToken) {
      handleRefreshSpreadsheets(googleSession.accessToken, true);
    }
  }, [googleSession?.accessToken]);

  /* Load Selected Page Sheets & Structured Business Profile from Supabase / localStorage */
  useEffect(() => {
    if (!selectedPageId && pages.length > 0) {
      setSelectedPageId(pages[0].page_id);
      return;
    }
    const currentPage = pages.find(p => p.page_id === selectedPageId);
    if (!currentPage) return;

    setProductsSheetId(currentPage.products_sheet_id || '');
    setFaqSheetId(currentPage.faq_sheet_id || '');
    setOrdersSheetId(currentPage.orders_sheet_id || '');
    setBrandDisplayName(currentPage.page_name || '');
    setShareStatusInfo(null);

    const loadProfile = async () => {
      let savedProfile = null;
      try {
        const localRaw = localStorage.getItem(`saas_business_profile_${currentPage.page_id}`);
        if (localRaw) savedProfile = JSON.parse(localRaw);
      } catch {
        savedProfile = null;
      }

      if (isSupabaseConfigured()) {
        try {
          const { data } = await supabase
            .from('platform_settings')
            .select('setting_value')
            .eq('setting_key', `business_profile_${currentPage.page_id}`)
            .maybeSingle();
          if (data?.setting_value) {
            savedProfile = JSON.parse(data.setting_value);
          }
        } catch {
          /* fallback to local/page knowledge_base */
        }
      }

      setBusinessProfile({
        ...EMPTY_BUSINESS_PROFILE,
        brandName: currentPage.page_name || '',
        uploadedDocText: (!savedProfile?.uploadedDocText && currentPage.knowledge_base) ? currentPage.knowledge_base : '',
        ...(savedProfile || {})
      });

      /* Load per-page Flow Configuration (flow_cfg_<page_id>) */
      let savedFlow = null;
      try {
        const localFlow = localStorage.getItem(`saas_flow_cfg_${currentPage.page_id}`);
        if (localFlow) savedFlow = JSON.parse(localFlow);
      } catch {
        savedFlow = null;
      }

      if (isSupabaseConfigured()) {
        try {
          const { data: flowRow } = await supabase
            .from('platform_settings')
            .select('setting_value')
            .eq('setting_key', `flow_cfg_${currentPage.page_id}`)
            .maybeSingle();
          if (flowRow?.setting_value) {
            savedFlow = JSON.parse(flowRow.setting_value);
          }
        } catch {
          /* ignore */
        }
      }

      const mergedFlow = mergeFlowConfig(savedFlow, defaultFlowTemplate);
      if (!savedFlow?.botMode && adminUserBotMode) {
        mergedFlow.botMode = adminUserBotMode;
      }
      setFlowConfig(mergedFlow);
    };

    loadProfile();
  }, [selectedPageId, pages, defaultFlowTemplate, adminUserBotMode]);

  const handleRefreshSpreadsheets = async (tokenOverride, silent = false) => {
    const token = tokenOverride || googleSession?.accessToken;
    if (!token) return;
    setGoogleBusy(true);
    try {
      const files = await listUserSpreadsheets(token);
      setSpreadsheets(files);
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Could not load spreadsheets from Google Drive.');
      if (String(err.message || '').toLowerCase().includes('invalid credentials')) {
        saveGoogleSession(userId, null);
        setGoogleSession(null);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleConnectGoogle = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    if (!googleClientId.trim()) {
      setShowClientIdHelp(true);
      setErrorMsg('Please set your Google OAuth Client ID (either in Super Admin Master APIs or below) to enable 1-click Google Drive Sign-In.');
      return;
    }
    localStorage.setItem('saas_google_client_id', googleClientId.trim());
    setGoogleBusy(true);
    try {
      const sess = await connectGoogleDriveAndSheets(googleClientId.trim(), userId);
      setGoogleSession(sess);
      const files = await listUserSpreadsheets(sess.accessToken);
      setSpreadsheets(files);
      setSuccessMsg(`Connected Google Drive & Sheets (${sess.email || 'Active'})!`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message || 'Google Sign-In was cancelled or failed.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const attemptAutoShareWithN8n = async (sheetIds = [], tokenOverride) => {
    const token = tokenOverride || googleSession?.accessToken;
    if (!token || !n8nSheetsEmail.trim()) return null;

    const batchRes = await shareDriveFilesBatch(token, sheetIds, n8nSheetsEmail.trim());
    if (batchRes.sharedCount > 0 && batchRes.manualIds.length === 0) {
      setShareStatusInfo({
        type: 'success',
        message: 'Google Sheet Editor permissions automatically synced with your AI Bot Engine.'
      });
    } else if (batchRes.manualIds.length > 0) {
      setShareStatusInfo({
        type: 'warning',
        message: `Selected existing Sheet(s) were created outside this app. Click "Open Sheet" > Share and add "${n8nSheetsEmail.trim()}" as Editor so the AI chatbot can read Products/FAQs and save Orders.`
      });
    }
    return batchRes;
  };

  const handleCreateReadySheet = async () => {
    if (!googleSession?.accessToken) return;
    setErrorMsg('');
    setSuccessMsg('');
    setCreatingSheet(true);
    try {
      const currentPage = pages.find(p => p.page_id === selectedPageId);
      const created = await createChatbotSpreadsheet(
        googleSession.accessToken,
        brandDisplayName || currentPage?.page_name || 'AutoReply Business',
        n8nSheetsEmail
      );
      setSpreadsheets(prev => [created, ...prev]);
      setProductsSheetId(created.id);
      setFaqSheetId(created.id);
      setOrdersSheetId(created.id);

      if (created.sharedWithN8n) {
        setShareStatusInfo({
          type: 'success',
          message: 'Created & automatically synced Editor permissions for your AI Bot Engine!'
        });
      }

      if (selectedPageId && onUpdatePageConfig) {
        await onUpdatePageConfig(selectedPageId, {
          products_sheet_id: created.id,
          faq_sheet_id: created.id,
          orders_sheet_id: created.id
        });
      }
      setSuccessMsg(
        `Created "${created.name}" with Products, FAQ & Orders tabs and automatically connected all 3 Sheet IDs!`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create Google Sheet.');
    } finally {
      setCreatingSheet(false);
    }
  };

  const handleDisconnectGoogle = () => {
    saveGoogleSession(userId, null);
    setGoogleSession(null);
    setSpreadsheets([]);
    setShareStatusInfo(null);
  };

  const handleApplySheetToAll = async (sheetId) => {
    const clean = extractGoogleId(sheetId);
    setProductsSheetId(clean);
    setFaqSheetId(clean);
    setOrdersSheetId(clean);
    if (clean && googleSession?.accessToken) {
      await attemptAutoShareWithN8n([clean]);
    }
  };

  const handleSelectSingleSheet = async (setter, sheetId) => {
    const clean = extractGoogleId(sheetId);
    setter(clean);
    if (clean && googleSession?.accessToken) {
      await attemptAutoShareWithN8n([clean]);
    }
  };

  /* Document Upload (.docx / .txt / .md / .csv) */
  const handleDocumentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const extractedText = await extractTextFromDocument(file);
      if (!extractedText) {
        setErrorMsg(`Could not extract readable text from "${file.name}". Please upload a valid .docx, .txt, .md, or .csv file.`);
        return;
      }

      const nextProfileBase = {
        ...businessProfile,
        uploadedDocName: file.name,
        uploadedDocText: extractedText
      };
      const { extractedProfile, flowUpdates, summary } = extractSmartBusinessAndFlowFromDoc(
        extractedText,
        nextProfileBase,
        flowConfig
      );
      setBusinessProfile(extractedProfile);
      if (extractedProfile.brandName && !brandDisplayName.trim()) {
        setBrandDisplayName(extractedProfile.brandName);
      }
      if (Object.keys(flowUpdates).length > 0) {
        setFlowConfig(prev => ({
          ...prev,
          ...flowUpdates
        }));
      }
      setSuccessMsg(
        `Smart Extractor loaded "${file.name}" (${extractedText.length} chars): ${summary.fieldsCount} business field(s), ${summary.buttonsCount} button(s), and ${summary.rulesCount} flow rule(s) extracted! Click "Save Business & Sheets Config" to sync.`
      );
    } catch (err) {
      setErrorMsg('Failed to read uploaded file: ' + (err.message || 'Invalid format'));
    } finally {
      e.target.value = '';
    }
  };

  const handleButtonFileUpload = async (e, btnIdx) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const extractedText = await extractTextFromDocument(file);
      if (!extractedText) {
        setErrorMsg(`Could not read text from "${file.name}". Note: scanned image PDFs are not supported without OCR.`);
        return;
      }
      const next = [...(flowConfig.menuButtons || [])];
      next[btnIdx] = {
        ...next[btnIdx],
        docName: file.name,
        docText: extractedText.slice(0, 6000)
      };
      setFlowConfig(prev => ({ ...prev, menuButtons: next }));
      setSuccessMsg(`Attached "${file.name}" to Button #${btnIdx + 1}! Click "Save Business & Sheets Config" to publish.`);
    } catch (err) {
      setErrorMsg('Failed to parse button file: ' + (err.message || 'Unsupported format'));
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedPageId) {
      setErrorMsg('Please select a connected business account first.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    const cleanProducts = extractGoogleId(productsSheetId);
    const cleanFaq = extractGoogleId(faqSheetId);
    const cleanOrders = extractGoogleId(ordersSheetId);

    setProductsSheetId(cleanProducts);
    setFaqSheetId(cleanFaq);
    setOrdersSheetId(cleanOrders);

    const finalBrandName = (brandDisplayName || businessProfile.brandName || '').trim();
    const updatedProfile = {
      ...businessProfile,
      brandName: finalBrandName,
      updatedAt: new Date().toISOString()
    };
    const compiledKnowledge = buildCompiledBusinessKnowledge(updatedProfile, updatedProfile.uploadedDocText);

    try {
      await onUpdatePageConfig(selectedPageId, {
        ...(finalBrandName ? { page_name: finalBrandName } : {}),
        knowledge_base: compiledKnowledge,
        products_sheet_id: cleanProducts,
        faq_sheet_id: cleanFaq,
        orders_sheet_id: cleanOrders,
        updated_at: new Date().toISOString()
      });

      /* Persist structured Business Profile & Flow Config to localStorage & Supabase platform_settings for Admin, Simulator & n8n sync */
      const nextFlowPayload = {
        ...flowConfig,
        botMode: flowConfig.botMode || adminUserBotMode || 'flow',
        updatedAt: new Date().toISOString()
      };
      localStorage.setItem(`saas_business_profile_${selectedPageId}`, JSON.stringify(updatedProfile));
      localStorage.setItem(`saas_flow_cfg_${selectedPageId}`, JSON.stringify(nextFlowPayload));
      if (isSupabaseConfigured()) {
        await supabase.from('platform_settings').upsert(
          [
            {
              setting_key: `business_profile_${selectedPageId}`,
              setting_value: JSON.stringify(updatedProfile),
              description: `Structured Business Identity & Uploaded Knowledge for ${finalBrandName || selectedPageId}`,
              updated_at: new Date().toISOString()
            },
            {
              setting_key: `flow_cfg_${selectedPageId}`,
              setting_value: JSON.stringify(nextFlowPayload),
              description: `Hybrid Bot Flow Rules & Mode for ${finalBrandName || selectedPageId}`,
              updated_at: new Date().toISOString()
            }
          ],
          { onConflict: 'setting_key' }
        );
      }

      /* Auto-share any selected sheets with Admin's n8n Gmail */
      if (googleSession?.accessToken && n8nSheetsEmail) {
        await attemptAutoShareWithN8n([cleanProducts, cleanFaq, cleanOrders]);
      }

      setBusinessProfile(updatedProfile);
      setActiveSectionModal(null);
      setSuccessMsg('Business Profile, Flow Rules & Google Sheets saved and synced to Database!');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save Business & Google Sheet configuration.');
    } finally {
      setLoading(false);
    }
  };

  if (pages.length === 0) {
    return (
      <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800">
        <FileSpreadsheet className="w-12 h-12 text-slate-600 mx-auto mb-3" />
        <h3 className="text-base font-bold text-white">No Connected Business Accounts</h3>
        <p className="text-xs text-slate-400 mt-1">
          Please connect at least one social media business account before configuring your Brand Identity and Google Sheets.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Business Identity, Knowledge &amp; Google Sheets</h2>
          <p className="text-sm text-slate-400 mt-1">
            Upload your business requirements, let AI verify your brand details, and connect your Google Sheets for automated replies and order logging.
          </p>
        </div>

        <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold shrink-0 self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Synced to Live AI Agent</span>
        </span>
      </div>

      {/* 1-Month Free Trial Expired Warning */}
      {isFreeTrialExpired && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-amber-200 shadow-xl">
          <div className="flex items-start sm:items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                1-Month Free Trial Has Expired (Payment Required)
              </p>
              <p className="text-xs text-amber-300/80 mt-0.5 leading-relaxed">
                Your 30-day trial period has ended. Business details &amp; Google Sheet mappings remain saved, but automated AI bot responses are suspended until a paid subscription package is activated.
              </p>
            </div>
          </div>
          {onUpgradePlan && (
            <button
              type="button"
              onClick={onUpgradePlan}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 transition"
            >
              Upgrade &amp; Pay Now
            </button>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1-Click Google Drive & Sheets Connection Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/30 via-slate-900 to-slate-900 border border-emerald-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <FolderGit2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex flex-wrap items-center gap-2">
                <span>Google Drive &amp; Sheets Direct Sync</span>
                {googleSession && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Connected{googleSession.email ? `: ${googleSession.email}` : ''}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Sign in once to create a ready-to-use Sheet or select existing Sheets from your Drive for instant AI bot sync.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {googleSession ? (
              <>
                <button
                  type="button"
                  onClick={handleCreateReadySheet}
                  disabled={creatingSheet}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md shadow-emerald-600/25 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{creatingSheet ? 'Creating Sheet...' : 'Create New Sheet'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRefreshSpreadsheets(googleSession.accessToken)}
                  disabled={googleBusy}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  title="Refresh Google Sheets List"
                >
                  <RefreshCw className={`w-4 h-4 ${googleBusy ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleDisconnectGoogle}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-rose-400 transition"
                  title="Disconnect Google Account"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={googleBusy}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-600/25 disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{googleBusy ? 'Connecting...' : 'Sign in with Google Drive'}</span>
              </button>
            )}
          </div>
        </div>

        {shareStatusInfo && (
          <div className={`p-3 rounded-xl border text-xs flex items-start space-x-2 ${
            shareStatusInfo.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}>
            {shareStatusInfo.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{shareStatusInfo.message}</span>
          </div>
        )}

        {(showClientIdHelp || !googleClientId) && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Google OAuth Client ID (Auto-inherited from Master Admin or enter here)
            </label>
            <input
              type="text"
              value={googleClientId}
              onChange={(e) => {
                setGoogleClientId(e.target.value);
                localStorage.setItem('saas_google_client_id', e.target.value.trim());
              }}
              placeholder="1234567890-abcxyz.apps.googleusercontent.com"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>
        )}

        {googleSession && spreadsheets.length > 0 && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
                Quick-Select One Sheet for Products, FAQ &amp; Orders
              </label>
              <select
                value={productsSheetId}
                onChange={(e) => handleApplySheetToAll(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="">Select a spreadsheet from your Google Drive...</option>
                {spreadsheets.map((file) => (
                  <option key={file.id} value={file.id}>
                    {file.name} ({file.id.slice(0, 14)}...)
                  </option>
                ))}
              </select>
            </div>
            {productsSheetId && (
              <a
                href={`https://docs.google.com/spreadsheets/d/${extractGoogleId(productsSheetId)}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold shrink-0 self-end sm:self-center"
              >
                <span>Open Sheet</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Select Business Account + Editable Page / Brand Display Name */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center space-x-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>Select Connected Social Account</span>
            </label>
            <select
              value={selectedPageId}
              onChange={(e) => setSelectedPageId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            >
              {pages.map((p) => (
                <option key={p.page_id} value={p.page_id}>
                  {p.page_name} (ID: {p.page_id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Official Business / Brand Name (AI Identity)
            </label>
            <input
              type="text"
              required
              value={brandDisplayName}
              onChange={(e) => {
                setBrandDisplayName(e.target.value);
                setBusinessProfile(prev => ({ ...prev, brandName: e.target.value }));
              }}
              placeholder="e.g. SKzLAB Digital Agency"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* 3 Collapsed Interactive Trigger Cards (Click to Open Popup Modal) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setActiveSectionModal('business')}
            className="p-5 rounded-2xl bg-slate-900 hover:bg-slate-800/80 border border-purple-500/35 hover:border-purple-400 text-left transition group shadow-lg space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                <Bot className="w-5 h-5 text-purple-400" />
              </div>
              <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-purple-300 group-hover:translate-x-0.5 transition">
                <span>Open Editor</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Business Details &amp; Knowledge File Upload</h3>
              <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                {businessProfile.uploadedDocName
                  ? `Doc Ready: ${businessProfile.uploadedDocName}`
                  : businessProfile.businessCategory
                    ? `${businessProfile.businessCategory} • Brand Info Ready`
                    : 'Upload .docx/.xlsx/.pdf or enter brand info'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveSectionModal('flow')}
            className="p-5 rounded-2xl bg-slate-900 hover:bg-slate-800/80 border border-emerald-500/35 hover:border-emerald-400 text-left transition group shadow-lg space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <GitBranch className="w-5 h-5 text-emerald-400" />
              </div>
              <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-300 group-hover:translate-x-0.5 transition">
                <span>Open Builder</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Automated Bot Flow Builder</h3>
              <p className="text-[11px] text-slate-400 mt-1">
                {(flowConfig.menuButtons || []).length} Menu Button(s) • {(flowConfig.keywordRules || []).length} Keyword Rule(s)
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveSectionModal('sheets')}
            className="p-5 rounded-2xl bg-slate-900 hover:bg-slate-800/80 border border-sky-500/35 hover:border-sky-400 text-left transition group shadow-lg space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-sky-400" />
              </div>
              <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-sky-300 group-hover:translate-x-0.5 transition">
                <span>Open Sheets</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Google Sheets Integration</h3>
              <p className="text-[11px] text-slate-400 mt-1">
                {[productsSheetId, faqSheetId, ordersSheetId].filter(Boolean).length} of 3 Sheets Linked (Products, FAQ &amp; Orders)
              </p>
            </div>
          </button>
        </div>

        {/* POPUP MODAL 1: Business Details & Knowledge File Upload */}
        {activeSectionModal === 'business' && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-900 border border-purple-500/35 shadow-2xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center space-x-2 text-white font-bold text-base">
                    <Bot className="w-5 h-5 text-purple-400" />
                    <span>Business Details &amp; Knowledge File Upload</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Upload a Word/Excel/PDF/Text file to auto-extract details or edit fields directly.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadStandardBusinessTemplate(brandDisplayName)}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600/15 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-xs font-bold transition"
                    title="Download pre-formatted Standard Business Doc Template"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Standard Template</span>
                  </button>
                  <input
                    ref={docInputRef}
                    type="file"
                    accept=".docx,.xlsx,.xls,.csv,.pdf,.txt,.md"
                    onChange={handleDocumentUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-xs font-bold transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Doc / Excel / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSectionModal(null)}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

          {businessProfile.uploadedDocName && (
            <div className="px-3.5 py-2 rounded-xl bg-purple-500/10 border border-purple-500/25 text-xs text-purple-200 flex items-center justify-between">
              <span className="inline-flex items-center space-x-2">
                <FileText className="w-4 h-4 text-purple-400" />
                <span>Loaded Document: <strong>{businessProfile.uploadedDocName}</strong></span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {(businessProfile.uploadedDocText || '').length.toLocaleString()} chars
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Business Category / Niche
              </label>
              <input
                type="text"
                value={businessProfile.businessCategory}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, businessCategory: e.target.value }))}
                placeholder="e.g. Software Agency / Clothing Brand"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Tagline / Short Intro
              </label>
              <input
                type="text"
                value={businessProfile.tagline}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, tagline: e.target.value }))}
                placeholder="e.g. Fast AI & Web Solutions in Bangladesh"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Preferred Reply Language
              </label>
              <select
                value={businessProfile.preferredLanguage}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, preferredLanguage: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              >
                <option value="Auto (Bengali / Banglish / English)">Auto (Match Customer: Bengali / Banglish / English)</option>
                <option value="Bengali Primary">Bengali Primary</option>
                <option value="English Primary">English Primary</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Core Products &amp; Services Offered
            </label>
            <input
              type="text"
              value={businessProfile.servicesOffered}
              onChange={(e) => setBusinessProfile(prev => ({ ...prev, servicesOffered: e.target.value }))}
              placeholder="e.g. Website Design, Facebook Chatbot Setup, Social Media Marketing Packages"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Support Phone / WhatsApp
              </label>
              <input
                type="text"
                value={businessProfile.supportPhone}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, supportPhone: e.target.value }))}
                placeholder="e.g. +880 17XX-XXXXXX"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Support Email
              </label>
              <input
                type="email"
                value={businessProfile.supportEmail}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, supportEmail: e.target.value }))}
                placeholder="e.g. support@yourbrand.com"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Website / Store Link
              </label>
              <input
                type="text"
                value={businessProfile.websiteUrl}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, websiteUrl: e.target.value }))}
                placeholder="e.g. https://yourbrand.com"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Working Hours
              </label>
              <input
                type="text"
                value={businessProfile.workingHours}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, workingHours: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Accepted Payment Methods
              </label>
              <input
                type="text"
                value={businessProfile.paymentMethods}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, paymentMethods: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Delivery / Onboarding Policy
              </label>
              <input
                type="text"
                value={businessProfile.deliveryPolicy}
                onChange={(e) => setBusinessProfile(prev => ({ ...prev, deliveryPolicy: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {businessProfile.aiVerifiedSummary && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI-Verified Business Summary</span>
              </p>
              <p className="text-xs text-slate-200 leading-relaxed">{businessProfile.aiVerifiedSummary}</p>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Full Business Requirements, FAQs &amp; Uploaded Knowledge Text
            </label>
            <textarea
              rows={6}
              value={businessProfile.uploadedDocText}
              onChange={(e) => setBusinessProfile(prev => ({ ...prev, uploadedDocText: e.target.value }))}
              placeholder="Paste any extra rules, pricing notes, FAQs, or upload a .docx/.txt file above..."
              className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-purple-500 leading-relaxed"
            />
          </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveSectionModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{loading ? 'Saving...' : 'Save & Sync Details'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* POPUP MODAL 2: Automated Bot Flow Builder */}
        {activeSectionModal === 'flow' && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-900 border border-emerald-500/35 shadow-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center space-x-2 text-white font-bold text-base">
                    <GitBranch className="w-5 h-5 text-emerald-400" />
                    <span>Automated Bot Flow Builder</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Configure welcome triggers, greetings, clickable menu buttons, keyword rules &amp; human handoff.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSectionModal(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

          {/* Welcome Triggers + Welcome Message + Restricted / Human Handoff Guard */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Welcome Message Triggers (Comma Separated)
                </label>
                <input
                  type="text"
                  value={Array.isArray(flowConfig.welcomeKeywords) ? flowConfig.welcomeKeywords.join(', ') : (flowConfig.welcomeKeywords || '')}
                  onChange={(e) => {
                    const arr = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                    setFlowConfig(prev => ({ ...prev, welcomeKeywords: arr.length > 0 ? arr : e.target.value }));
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
                  value={flowConfig.welcomeMessage}
                  onChange={(e) => setFlowConfig(prev => ({ ...prev, welcomeMessage: e.target.value }))}
                  placeholder="Welcome to {{business_name}}! Choose an option below:"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-950 border border-amber-500/25">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-amber-300 mb-1.5">
                  Do Not Answer Topics (Comma Separated — Handoff to Human)
                </label>
                <input
                  type="text"
                  value={flowConfig.blockedKeywords || ''}
                  onChange={(e) => setFlowConfig(prev => ({ ...prev, blockedKeywords: e.target.value }))}
                  placeholder="e.g. রাজনীতি, মামলা, ফ্রি দিন, অভিযোগ, human, agent"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-amber-300 mb-1.5">
                  Human Handoff Reply (When Topic Should Not Be Answered)
                </label>
                <input
                  type="text"
                  value={flowConfig.handoffMessage || ''}
                  onChange={(e) => setFlowConfig(prev => ({ ...prev, handoffMessage: e.target.value }))}
                  placeholder="আমাদের একজন প্রতিনিধি শীঘ্রই আপনার সাথে যুক্ত হবেন।"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Dynamic Interactive Menu Buttons */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Interactive Menu Buttons ({(flowConfig.menuButtons || []).length} Active — Messenger, WhatsApp &amp; Simulator)
              </label>
              <button
                type="button"
                onClick={() => {
                  const nextBtns = [
                    ...(flowConfig.menuButtons || []),
                    {
                      id: `BTN_CUSTOM_${Date.now()}`,
                      title: 'নতুন বাটন',
                      action: 'CUSTOM_REPLY',
                      replyText: 'ধন্যবাদ! অনুগ্রহ করে আপনার বিস্তারিত প্রশ্ন লিখুন অথবা অর্ডার করুন।'
                    }
                  ];
                  setFlowConfig(prev => ({ ...prev, menuButtons: nextBtns }));
                }}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition"
              >
                <Plus className="w-3 h-3" />
                <span>Add Menu Button</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {(flowConfig.menuButtons || []).map((btn, idx) => (
                <div key={btn.id || idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase text-emerald-400">
                    <span>Button #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (flowConfig.menuButtons || []).filter((_, i) => i !== idx);
                        setFlowConfig(prev => ({ ...prev, menuButtons: next }));
                      }}
                      className="p-1 rounded hover:bg-rose-500/20 text-rose-400 transition"
                      title="Delete Menu Button"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>

                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Button Label</span>
                    <input
                      type="text"
                      value={btn.title || ''}
                      onChange={(e) => {
                        const next = [...(flowConfig.menuButtons || [])];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setFlowConfig(prev => ({ ...prev, menuButtons: next }));
                      }}
                      placeholder="e.g. প্যাকেজ ও দাম"
                      className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                    />
                  </div>

                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Button Action</span>
                    <select
                      value={btn.action || 'SHOW_PRODUCTS'}
                      onChange={(e) => {
                        const next = [...(flowConfig.menuButtons || [])];
                        next[idx] = { ...next[idx], action: e.target.value };
                        setFlowConfig(prev => ({ ...prev, menuButtons: next }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-emerald-300 text-xs"
                    >
                      <option value="SHOW_PRODUCTS">Read Products Sheet / File</option>
                      <option value="SHOW_FAQ">Read FAQ Sheet / File</option>
                      <option value="START_ORDER">Start Order Funnel</option>
                      <option value="TRACK_ORDER">Track Order Status (Live DB)</option>
                      <option value="CUSTOM_REPLY">Send Custom Reply / File</option>
                    </select>
                  </div>

                  {btn.action === 'CUSTOM_REPLY' && (
                    <div>
                      <span className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Custom Reply Text</span>
                      <input
                        type="text"
                        value={btn.replyText || ''}
                        onChange={(e) => {
                          const next = [...(flowConfig.menuButtons || [])];
                          next[idx] = { ...next[idx], replyText: e.target.value };
                          setFlowConfig(prev => ({ ...prev, menuButtons: next }));
                        }}
                        placeholder="Reply when customer taps this button..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                      />
                    </div>
                  )}

                  {btn.action !== 'TRACK_ORDER' && (
                    <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center space-x-1 px-2 py-1 rounded-md bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white border border-purple-500/30 text-[10px] font-bold cursor-pointer transition">
                          <Upload className="w-3 h-3" />
                          <span>{btn.docName ? 'Replace Doc/Excel/PDF' : 'Attach Doc/Excel/PDF'}</span>
                          <input
                            type="file"
                            accept=".docx,.xlsx,.xls,.csv,.pdf,.txt,.md"
                            onChange={(e) => handleButtonFileUpload(e, idx)}
                            className="hidden"
                          />
                        </label>
                        {btn.docName && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...(flowConfig.menuButtons || [])];
                              next[idx] = { ...next[idx], docName: '', docText: '' };
                              setFlowConfig(prev => ({ ...prev, menuButtons: next }));
                            }}
                            className="text-[10px] text-rose-400 hover:text-rose-300 font-semibold"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      {btn.docName && (
                        <p className="text-[10px] text-emerald-300 font-mono truncate">
                          File: {btn.docName}
                        </p>
                      )}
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
                onClick={() => {
                  const next = [
                    ...(flowConfig.keywordRules || []),
                    {
                      id: `rule_${Date.now()}`,
                      keywords: 'discount, offer, ডিসকাউন্ট',
                      action: 'CUSTOM_REPLY',
                      replyText: 'আমাদের চলমান অফার জানতে প্যাকেজ লিস্ট দেখুন অথবা অর্ডার বাটনে ক্লিক করুন।'
                    }
                  ];
                  setFlowConfig(prev => ({ ...prev, keywordRules: next }));
                }}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition"
              >
                <Plus className="w-3 h-3" />
                <span>Add Keyword Rule</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {(flowConfig.keywordRules || []).map((rule, rIdx) => (
                <div key={rule.id || rIdx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
                  <div className="md:col-span-4">
                    <span className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Keywords (comma separated)</span>
                    <input
                      type="text"
                      value={rule.keywords}
                      onChange={(e) => {
                        const next = [...flowConfig.keywordRules];
                        next[rIdx] = { ...next[rIdx], keywords: e.target.value };
                        setFlowConfig(prev => ({ ...prev, keywordRules: next }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <span className="text-[9px] font-bold uppercase text-slate-500 block mb-1">Flow Action</span>
                      <select
                        value={rule.action}
                        onChange={(e) => {
                          const next = [...flowConfig.keywordRules];
                          next[rIdx] = { ...next[rIdx], action: e.target.value };
                          setFlowConfig(prev => ({ ...prev, keywordRules: next }));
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
                    <span className="text-[9px] font-bold uppercase text-slate-500 block mb-1">
                      {rule.action === 'CUSTOM_REPLY' ? 'Instant Reply Text' : 'Sheet / Funnel Action'}
                    </span>
                    <input
                      type="text"
                      disabled={rule.action !== 'CUSTOM_REPLY'}
                      value={rule.action === 'CUSTOM_REPLY' ? rule.replyText : 'Handled dynamically by Flow'}
                      onChange={(e) => {
                        const next = [...flowConfig.keywordRules];
                        next[rIdx] = { ...next[rIdx], replyText: e.target.value };
                        setFlowConfig(prev => ({ ...prev, keywordRules: next }));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs disabled:opacity-50"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        const next = flowConfig.keywordRules.filter((_, i) => i !== rIdx);
                        setFlowConfig(prev => ({ ...prev, keywordRules: next }));
                      }}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-rose-400 transition"
                      title="Remove Rule"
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
              value={flowConfig.fallbackMessage}
              onChange={(e) => setFlowConfig(prev => ({ ...prev, fallbackMessage: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveSectionModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{loading ? 'Saving...' : 'Save & Sync Flow'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* POPUP MODAL 3: Google Sheets Integration */}
        {activeSectionModal === 'sheets' && (
          <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-sky-500/35 shadow-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center space-x-2 text-white font-bold text-base">
                    <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                    <span>Google Sheets Integration (Products, FAQ &amp; Orders)</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Select spreadsheets from your Google Drive or paste any Google Sheet Link/ID below. Clear to remove.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSectionModal(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Products Sheet ID
                </label>
                {productsSheetId && (
                  <button type="button" onClick={() => setProductsSheetId('')} className="text-[10px] text-rose-400 font-semibold">
                    Remove
                  </button>
                )}
              </div>
              {spreadsheets.length > 0 && (
                <select
                  value={spreadsheets.some(f => f.id === productsSheetId) ? productsSheetId : ''}
                  onChange={(e) => e.target.value && handleSelectSingleSheet(setProductsSheetId, e.target.value)}
                  className="w-full mb-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="">Choose from Google Drive...</option>
                  {spreadsheets.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={productsSheetId}
                onChange={(e) => setProductsSheetId(e.target.value)}
                placeholder="Paste Google Sheet URL or ID..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  FAQ Sheet ID
                </label>
                {faqSheetId && (
                  <button type="button" onClick={() => setFaqSheetId('')} className="text-[10px] text-rose-400 font-semibold">
                    Remove
                  </button>
                )}
              </div>
              {spreadsheets.length > 0 && (
                <select
                  value={spreadsheets.some(f => f.id === faqSheetId) ? faqSheetId : ''}
                  onChange={(e) => e.target.value && handleSelectSingleSheet(setFaqSheetId, e.target.value)}
                  className="w-full mb-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="">Choose from Google Drive...</option>
                  {spreadsheets.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={faqSheetId}
                onChange={(e) => setFaqSheetId(e.target.value)}
                placeholder="Paste Google Sheet URL or ID..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Orders Sheet ID
                </label>
                {ordersSheetId && (
                  <button type="button" onClick={() => setOrdersSheetId('')} className="text-[10px] text-rose-400 font-semibold">
                    Remove
                  </button>
                )}
              </div>
              {spreadsheets.length > 0 && (
                <select
                  value={spreadsheets.some(f => f.id === ordersSheetId) ? ordersSheetId : ''}
                  onChange={(e) => e.target.value && handleSelectSingleSheet(setOrdersSheetId, e.target.value)}
                  className="w-full mb-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300 text-xs focus:outline-none focus:border-emerald-500"
                >
                  <option value="">Choose from Google Drive...</option>
                  {spreadsheets.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={ordersSheetId}
                onChange={(e) => setOrdersSheetId(e.target.value)}
                placeholder="Paste Google Sheet URL or ID..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveSectionModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{loading ? 'Saving...' : 'Save & Sync Sheets'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition shadow-lg shadow-indigo-600/30 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving & Syncing All...' : 'Save Business & Sheets Config'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
