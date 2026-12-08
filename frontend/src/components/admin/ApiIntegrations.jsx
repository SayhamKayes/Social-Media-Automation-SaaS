import React, { useState, useEffect } from 'react';
import {
  Bot,
  ExternalLink,
  Save,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  FolderGit2,
  Plus,
  RefreshCw,
  LogOut,
  Lock,
  Sparkles,
  Trash2
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  getSavedGoogleSession,
  saveGoogleSession,
  connectGoogleDriveAndSheets,
  listUserSpreadsheets,
  listUserDriveFolders,
  createAutoPostSpreadsheet,
  ensureAutoReplyDriveHierarchy,
  ensureAutoReplyContentSheet,
  ensureContentTabOnSpreadsheet,
  shareDriveFilesBatch
} from '../../lib/googleWorkspaceApi';

export default function ApiIntegrations({
  userProfile = null,
  userPermissions = null,
  onUpgradePlan
}) {
  const userId = userProfile?.id || '';
  const storageUid = userId || 'default';
  const rawPlanTier = String(userProfile?.plan_tier || 'free').toLowerCase();
  const canUseDriveSync = userPermissions?.features
    ? Boolean(userPermissions.features.allow_drive_sync)
    : ['starter', 'business', 'agency'].includes(rawPlanTier);

  const [savedSuccess, setSavedSuccess] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  /* BYOK Gemini API Key */
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [savingGemini, setSavingGemini] = useState(false);

  /* Saved Sheet & Drive Folder Links (stored silently in state/DB, inputs show placeholders unless typing manually) */
  const [googleSheetLink, setGoogleSheetLink] = useState(
    () => localStorage.getItem('saas_user_sheet_link') || ''
  );
  const [upcomingFolderLink, setUpcomingFolderLink] = useState(
    () => localStorage.getItem('saas_user_drive_upcoming_link') || localStorage.getItem('saas_user_drive_link') || ''
  );
  const [postedFolderLink, setPostedFolderLink] = useState(
    () => localStorage.getItem('saas_user_drive_posted_link') || ''
  );
  const [manualSheetInput, setManualSheetInput] = useState('');
  const [manualUpcomingInput, setManualUpcomingInput] = useState('');
  const [manualPostedInput, setManualPostedInput] = useState('');

  const [googleClientId, setGoogleClientId] = useState(
    () => import.meta.env.VITE_GOOGLE_CLIENT_ID || localStorage.getItem('saas_google_client_id') || ''
  );
  const [n8nSheetsEmail, setN8nSheetsEmail] = useState('sayhamkayes101@gmail.com');
  const [googleSession, setGoogleSession] = useState(() => getSavedGoogleSession(storageUid));
  const [driveSheets, setDriveSheets] = useState([]);
  const [driveFolders, setDriveFolders] = useState([]);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [savingGoogleLinks, setSavingGoogleLinks] = useState(false);

  /* Load user's saved Gemini BYOK Key, OAuth Client ID, and Sheet/Drive Links from Supabase */
  useEffect(() => {
    setGoogleSession(getSavedGoogleSession(storageUid));
    const fetchSettings = async () => {
      if (!isSupabaseConfigured()) return;
      try {
        const { data, error } = await supabase.from('platform_settings').select('*');
        if (error || !data) return;

        const map = {};
        data.forEach((item) => {
          map[item.setting_key] = item.setting_value;
        });

        if (map.google_oauth_client_id && map.google_oauth_client_id.trim()) {
          setGoogleClientId(map.google_oauth_client_id.trim());
          localStorage.setItem('saas_google_client_id', map.google_oauth_client_id.trim());
        }
        if (map.n8n_google_sheets_email && map.n8n_google_sheets_email.trim()) {
          setN8nSheetsEmail(map.n8n_google_sheets_email.trim());
        }

        if (userId) {
          if (Object.prototype.hasOwnProperty.call(map, `user_gemini_key_${userId}`)) {
            const dbKey = (map[`user_gemini_key_${userId}`] || '').trim();
            setGeminiApiKey(dbKey);
            if (dbKey) localStorage.setItem('saas_gemini_api_key', dbKey);
            else localStorage.removeItem('saas_gemini_api_key');
          }
          if (Object.prototype.hasOwnProperty.call(map, `user_sheet_link_${userId}`)) {
            const sl = (map[`user_sheet_link_${userId}`] || '').trim();
            setGoogleSheetLink(sl);
            if (sl) localStorage.setItem('saas_user_sheet_link', sl);
            else localStorage.removeItem('saas_user_sheet_link');
          }
          const upcomingVal = (map[`user_drive_upcoming_link_${userId}`] ?? map[`user_drive_link_${userId}`] ?? '').trim();
          if (
            Object.prototype.hasOwnProperty.call(map, `user_drive_upcoming_link_${userId}`) ||
            Object.prototype.hasOwnProperty.call(map, `user_drive_link_${userId}`)
          ) {
            setUpcomingFolderLink(upcomingVal);
            if (upcomingVal) {
              localStorage.setItem('saas_user_drive_upcoming_link', upcomingVal);
              localStorage.setItem('saas_user_drive_link', upcomingVal);
            } else {
              localStorage.removeItem('saas_user_drive_upcoming_link');
              localStorage.removeItem('saas_user_drive_link');
            }
          }
          if (Object.prototype.hasOwnProperty.call(map, `user_drive_posted_link_${userId}`)) {
            const pl = (map[`user_drive_posted_link_${userId}`] || '').trim();
            setPostedFolderLink(pl);
            if (pl) localStorage.setItem('saas_user_drive_posted_link', pl);
            else localStorage.removeItem('saas_user_drive_posted_link');
          }
        }
      } catch (err) {
        console.warn('Could not load integration settings:', err);
      }
    };

    fetchSettings();
  }, [userId, storageUid]);

  /* Load Drive Sheets & Folders lists when Google OAuth session is active */
  useEffect(() => {
    if (googleSession?.accessToken) {
      refreshGoogleWorkspaceLists(googleSession.accessToken, true);
    }
  }, [googleSession?.accessToken]);

  const refreshGoogleWorkspaceLists = async (tokenOverride, silent = false) => {
    const token = tokenOverride || googleSession?.accessToken;
    if (!token) return;
    setGoogleBusy(true);
    try {
      const [sheetsList, foldersList] = await Promise.all([
        listUserSpreadsheets(token),
        listUserDriveFolders(token)
      ]);
      setDriveSheets(sheetsList);
      setDriveFolders(foldersList);
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Could not load Google Drive items.');
      if (String(err.message || '').toLowerCase().includes('invalid credentials')) {
        saveGoogleSession(storageUid, null);
        setGoogleSession(null);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const syncSheetAndDriveToDb = async (sheetUrl, upcomingUrl, postedUrl) => {
    if (sheetUrl) localStorage.setItem('saas_user_sheet_link', sheetUrl);
    else localStorage.removeItem('saas_user_sheet_link');

    if (upcomingUrl) {
      localStorage.setItem('saas_user_drive_upcoming_link', upcomingUrl);
      localStorage.setItem('saas_user_drive_link', upcomingUrl);
    } else {
      localStorage.removeItem('saas_user_drive_upcoming_link');
      localStorage.removeItem('saas_user_drive_link');
    }

    if (postedUrl) localStorage.setItem('saas_user_drive_posted_link', postedUrl);
    else localStorage.removeItem('saas_user_drive_posted_link');

    if (isSupabaseConfigured() && userId) {
      const nowIso = new Date().toISOString();
      await supabase.from('platform_settings').upsert(
        [
          { setting_key: `user_sheet_link_${userId}`, setting_value: sheetUrl, updated_at: nowIso },
          { setting_key: `user_drive_link_${userId}`, setting_value: upcomingUrl, updated_at: nowIso },
          { setting_key: `user_drive_upcoming_link_${userId}`, setting_value: upcomingUrl, updated_at: nowIso },
          { setting_key: `user_drive_posted_link_${userId}`, setting_value: postedUrl, updated_at: nowIso }
        ],
        { onConflict: 'setting_key' }
      );
    }
    window.dispatchEvent(new CustomEvent('saas-google-links-updated'));
  };

  /* Sign in with Google Drive -> Auto-create/link Content Sheet + Upcoming Post & Posted Content folders */
  const handleConnectGoogleDrive = async () => {
    setErrorMsg('');
    setSavedSuccess('');
    if (!googleClientId.trim()) {
      setErrorMsg('Please ask Super Admin to set Google OAuth Client ID in Master APIs & Gateway, or enter it below.');
      return;
    }
    setGoogleBusy(true);
    try {
      const sess = await connectGoogleDriveAndSheets(googleClientId.trim(), storageUid);
      setGoogleSession(sess);

      const [sheetsList, hierarchy] = await Promise.all([
        listUserSpreadsheets(sess.accessToken),
        ensureAutoReplyDriveHierarchy(sess.accessToken, n8nSheetsEmail)
      ]);
      const sheetRes = await ensureAutoReplyContentSheet(sess.accessToken, n8nSheetsEmail, sheetsList);

      setDriveSheets(sheetRes.sheetsList || sheetsList);
      setDriveFolders(hierarchy.foldersList || []);

      const nextSheet = !googleSheetLink.trim() ? sheetRes.webViewLink : googleSheetLink.trim();
      const shouldUpdateFolders =
        !upcomingFolderLink.trim() ||
        !postedFolderLink.trim() ||
        hierarchy.createdAny ||
        upcomingFolderLink.includes(hierarchy.rootFolder.id);
      const nextUpcoming = shouldUpdateFolders ? hierarchy.upcomingUrl : upcomingFolderLink.trim();
      const nextPosted = shouldUpdateFolders ? hierarchy.postedUrl : postedFolderLink.trim();

      setGoogleSheetLink(nextSheet);
      setUpcomingFolderLink(nextUpcoming);
      setPostedFolderLink(nextPosted);
      await syncSheetAndDriveToDb(nextSheet, nextUpcoming, nextPosted);

      const createdParts = [];
      if (sheetRes.created) createdParts.push('Content Queue Sheet');
      if (hierarchy.createdAny) createdParts.push('Upcoming Post & Posted Content folders');
      setSavedSuccess(
        createdParts.length > 0
          ? `Google Drive connected (${sess.email || 'Active'}) & auto-created ${createdParts.join(' + ')}!`
          : `Google Drive connected (${sess.email || 'Active'})! Existing Content Sheet & Drive folders linked.`
      );
      setTimeout(() => setSavedSuccess(''), 5000);
    } catch (err) {
      setErrorMsg(err.message || 'Google Drive Sign-In cancelled or failed.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleAutoCreateContentSheet = async () => {
    if (!googleSession?.accessToken) return;
    setGoogleBusy(true);
    setErrorMsg('');
    setSavedSuccess('');
    try {
      const created = await createAutoPostSpreadsheet(
        googleSession.accessToken,
        'AutoReply AI Social Content Queue',
        n8nSheetsEmail
      );
      setDriveSheets((prev) => [created, ...prev]);
      setGoogleSheetLink(created.webViewLink);
      setManualSheetInput('');
      await syncSheetAndDriveToDb(created.webViewLink, upcomingFolderLink.trim(), postedFolderLink.trim());
      setSavedSuccess(`Created "${created.name}" and linked automatically!`);
      setTimeout(() => setSavedSuccess(''), 4500);
    } catch (err) {
      setErrorMsg(err.message || 'Could not create Google Sheet.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleAutoCreateDriveFolders = async (target = 'both') => {
    if (!googleSession?.accessToken) return;
    setGoogleBusy(true);
    setErrorMsg('');
    setSavedSuccess('');
    try {
      const hierarchy = await ensureAutoReplyDriveHierarchy(googleSession.accessToken, n8nSheetsEmail);
      setDriveFolders(hierarchy.foldersList || []);

      const nextUpcoming = (target === 'upcoming' || target === 'both') ? hierarchy.upcomingUrl : upcomingFolderLink.trim();
      const nextPosted = (target === 'posted' || target === 'both') ? hierarchy.postedUrl : postedFolderLink.trim();

      setUpcomingFolderLink(nextUpcoming);
      setPostedFolderLink(nextPosted);
      setManualUpcomingInput('');
      setManualPostedInput('');
      await syncSheetAndDriveToDb(googleSheetLink.trim(), nextUpcoming, nextPosted);

      setSavedSuccess(
        `Synced "Upcoming Post" & "Posted Content" inside "${hierarchy.rootFolder.name}" cleanly!`
      );
      setTimeout(() => setSavedSuccess(''), 4500);
    } catch (err) {
      setErrorMsg(err.message || 'Could not create Google Drive folders.');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSaveSheetAndDrive = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedSuccess('');
    setSavingGoogleLinks(true);
    try {
      const cleanSheet = (manualSheetInput.trim() || googleSheetLink.trim());
      const cleanUpcoming = (manualUpcomingInput.trim() || upcomingFolderLink.trim());
      const cleanPosted = (manualPostedInput.trim() || postedFolderLink.trim());

      setGoogleSheetLink(cleanSheet);
      setUpcomingFolderLink(cleanUpcoming);
      setPostedFolderLink(cleanPosted);

      if (googleSession?.accessToken && cleanSheet) {
        await ensureContentTabOnSpreadsheet(googleSession.accessToken, cleanSheet);
      }

      await syncSheetAndDriveToDb(cleanSheet, cleanUpcoming, cleanPosted);
      setManualSheetInput('');
      setManualUpcomingInput('');
      setManualPostedInput('');

      let autoShareNote = '';
      if (googleSession?.accessToken && n8nSheetsEmail) {
        const shareRes = await shareDriveFilesBatch(
          googleSession.accessToken,
          [cleanSheet, cleanUpcoming, cleanPosted].filter(Boolean),
          n8nSheetsEmail
        );
        if (shareRes.sharedCount > 0) {
          autoShareNote = ` Editor access synced.`;
        }
      }

      setSavedSuccess(`Google Sheet & Drive Folders saved and synced!${autoShareNote}`);
      setTimeout(() => setSavedSuccess(''), 4500);
    } catch (err) {
      setErrorMsg('Failed to save Sheet & Drive links: ' + (err.message || 'Error'));
    } finally {
      setSavingGoogleLinks(false);
    }
  };

  const handleSaveGeminiKey = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSavedSuccess('');
    setSavingGemini(true);
    try {
      const cleanGemini = geminiApiKey.trim();
      if (cleanGemini) {
        localStorage.setItem('saas_gemini_api_key', cleanGemini);
      } else {
        localStorage.removeItem('saas_gemini_api_key');
      }

      if (isSupabaseConfigured() && userId) {
        await supabase.from('platform_settings').upsert(
          {
            setting_key: `user_gemini_key_${userId}`,
            setting_value: cleanGemini,
            description: `Custom BYOK Gemini API Key for user ${userId}`,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'setting_key' }
        );
      }

      setSavedSuccess(
        cleanGemini
          ? 'Your custom Gemini API Key has been saved and synced!'
          : 'Gemini API Key cleared. Platform Master default will apply if included in your plan.'
      );
      setTimeout(() => setSavedSuccess(''), 3500);
    } catch (err) {
      setErrorMsg('Failed to save Gemini API Key: ' + (err.message || 'Error'));
    } finally {
      setSavingGemini(false);
    }
  };

  const handleDeleteGeminiKey = async () => {
    setGeminiApiKey('');
    localStorage.removeItem('saas_gemini_api_key');
    if (isSupabaseConfigured() && userId) {
      await supabase
        .from('platform_settings')
        .upsert(
          {
            setting_key: `user_gemini_key_${userId}`,
            setting_value: '',
            updated_at: new Date().toISOString()
          },
          { onConflict: 'setting_key' }
        )
        .catch(() => {});
    }
    setSavedSuccess('Custom Gemini API Key deleted.');
    setTimeout(() => setSavedSuccess(''), 3500);
  };

  const isSheetConnected = Boolean(googleSheetLink.trim());
  const isDriveConnected = Boolean(googleSession?.accessToken || upcomingFolderLink.trim() || postedFolderLink.trim());

  const linkedSheetName = driveSheets.find((s) => googleSheetLink.includes(s.id))?.name || '';
  const linkedUpcomingName = driveFolders.find((f) => upcomingFolderLink.includes(f.id))?.name || '';
  const linkedPostedName = driveFolders.find((f) => postedFolderLink.includes(f.id))?.name || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Google Drive, Sheets &amp; AI API</h2>
          <p className="text-sm text-slate-400 mt-1">
            Connect Google Drive once to auto-create your Content Sheet and Upcoming/Posted folders, and manage your optional Gemini AI Key (BYOK).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center space-x-1.5 ${
            isSheetConnected
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}>
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Sheet: {isSheetConnected ? 'Connected' : 'Not Connected'}</span>
          </span>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center space-x-1.5 ${
            isDriveConnected
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}>
            <FolderGit2 className="w-3.5 h-3.5" />
            <span>Drive: {isDriveConnected ? 'Connected' : 'Not Connected'}</span>
          </span>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs sm:text-sm flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedSuccess}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs sm:text-sm flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Section 1: Google Drive & Google Sheets Setup */}
      <form onSubmit={handleSaveSheetAndDrive} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white">Connect Google Drive &amp; Content Sheet</h3>
              {!canUseDriveSync && (
                <button
                  type="button"
                  onClick={() => onUpgradePlan && onUpgradePlan()}
                  className="inline-flex items-center space-x-1 text-[10px] px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold hover:bg-amber-500/25 transition"
                >
                  <Lock className="w-3 h-3" />
                  <span>Starter+ Required for Drive Sync</span>
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Sign in with Google Drive to auto-create your <strong>Content Sheet</strong>, <strong>Upcoming Post</strong>, and <strong>Posted Content</strong> folders inside <strong>AutoReply AI Social Photos</strong>.
            </p>
          </div>

          {googleSession ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                {googleSession.email || 'Google Connected'}
              </span>
              <button
                type="button"
                onClick={() => handleAutoCreateDriveFolders('both')}
                disabled={googleBusy}
                className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/30 text-[11px] font-bold transition"
              >
                <Plus className="w-3 h-3" />
                <span>Sync Both Folders</span>
              </button>
              <button
                type="button"
                onClick={() => refreshGoogleWorkspaceLists(googleSession.accessToken)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                title="Refresh Drive Items"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${googleBusy ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => {
                  saveGoogleSession(storageUid, null);
                  setGoogleSession(null);
                  window.dispatchEvent(new CustomEvent('saas-google-links-updated'));
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                title="Disconnect Google"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleConnectGoogleDrive}
              disabled={googleBusy}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md shadow-emerald-600/25 shrink-0"
            >
              <FolderGit2 className="w-4 h-4" />
              <span>{googleBusy ? 'Connecting...' : 'Sign in with Google Drive'}</span>
            </button>
          )}
        </div>

        {!googleClientId && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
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

        {/* Content Sheet Picker */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Google Sheet (Content Queue &amp; Status Sync)</span>
              {isSheetConnected && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] normal-case font-bold">
                  {linkedSheetName ? `Linked: ${linkedSheetName}` : 'Linked'}
                </span>
              )}
            </label>
            {googleSession && (
              <button
                type="button"
                onClick={handleAutoCreateContentSheet}
                disabled={googleBusy}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/30 text-[11px] font-bold transition"
              >
                <Plus className="w-3 h-3" />
                <span>Create New Sheet</span>
              </button>
            )}
          </div>

          {googleSession && driveSheets.length > 0 && (
            <select
              value={driveSheets.find((s) => googleSheetLink.includes(s.id))?.id || ''}
              onChange={async (e) => {
                const selected = driveSheets.find((s) => s.id === e.target.value);
                if (selected) {
                  const url = selected.webViewLink || `https://docs.google.com/spreadsheets/d/${selected.id}/edit`;
                  setGoogleSheetLink(url);
                  setManualSheetInput('');
                  await ensureContentTabOnSpreadsheet(googleSession.accessToken, selected.id);
                  await syncSheetAndDriveToDb(url, upcomingFolderLink.trim(), postedFolderLink.trim());
                }
              }}
              className="w-full mb-2 px-3 py-2 rounded-lg bg-slate-950 border border-emerald-500/30 text-emerald-300 text-xs focus:outline-none focus:border-emerald-500"
            >
              <option value="">Select existing Google Sheet from Drive...</option>
              {driveSheets.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}

          <input
            type="text"
            value={manualSheetInput}
            onChange={(e) => setManualSheetInput(e.target.value)}
            placeholder={
              isSheetConnected
                ? 'Content Sheet is linked cleanly (Paste a different Google Sheet link here to override)'
                : 'Your Google Sheet link will be placed here (e.g. https://docs.google.com/spreadsheets/d/...)'
            }
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Two Drive Folders: Upcoming Post & Posted Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <FolderGit2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Upcoming Post Folder</span>
                {upcomingFolderLink.trim() && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] normal-case font-bold">
                    {linkedUpcomingName || 'Linked'}
                  </span>
                )}
              </label>
              {googleSession && (
                <button
                  type="button"
                  onClick={() => handleAutoCreateDriveFolders('upcoming')}
                  disabled={googleBusy}
                  className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/30 text-[10px] font-bold transition"
                >
                  <Plus className="w-3 h-3" />
                  <span>Sync Upcoming</span>
                </button>
              )}
            </div>

            {googleSession && driveFolders.length > 0 && (
              <select
                value={driveFolders.find((f) => upcomingFolderLink.includes(f.id))?.id || ''}
                onChange={async (e) => {
                  const selected = driveFolders.find((f) => f.id === e.target.value);
                  if (selected) {
                    const url = selected.webViewLink || `https://drive.google.com/drive/folders/${selected.id}`;
                    setUpcomingFolderLink(url);
                    setManualUpcomingInput('');
                    await syncSheetAndDriveToDb(googleSheetLink.trim(), url, postedFolderLink.trim());
                  }
                }}
                className="w-full mb-2 px-3 py-2 rounded-lg bg-slate-950 border border-amber-500/30 text-amber-300 text-xs focus:outline-none focus:border-amber-500"
              >
                <option value="">Select Upcoming Post Folder...</option>
                {driveFolders.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={manualUpcomingInput}
              onChange={(e) => setManualUpcomingInput(e.target.value)}
              placeholder={
                upcomingFolderLink.trim()
                  ? 'Upcoming Post folder linked cleanly (Paste custom URL to override)'
                  : 'Your Upcoming Post folder link will be placed here (e.g. https://drive.google.com/drive/folders/...)'
              }
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <FolderGit2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>Posted Content Folder</span>
                {postedFolderLink.trim() && (
                  <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] normal-case font-bold">
                    {linkedPostedName || 'Linked'}
                  </span>
                )}
              </label>
              {googleSession && (
                <button
                  type="button"
                  onClick={() => handleAutoCreateDriveFolders('posted')}
                  disabled={googleBusy}
                  className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-[10px] font-bold transition"
                >
                  <Plus className="w-3 h-3" />
                  <span>Sync Posted</span>
                </button>
              )}
            </div>

            {googleSession && driveFolders.length > 0 && (
              <select
                value={driveFolders.find((f) => postedFolderLink.includes(f.id))?.id || ''}
                onChange={async (e) => {
                  const selected = driveFolders.find((f) => f.id === e.target.value);
                  if (selected) {
                    const url = selected.webViewLink || `https://drive.google.com/drive/folders/${selected.id}`;
                    setPostedFolderLink(url);
                    setManualPostedInput('');
                    await syncSheetAndDriveToDb(googleSheetLink.trim(), upcomingFolderLink.trim(), url);
                  }
                }}
                className="w-full mb-2 px-3 py-2 rounded-lg bg-slate-950 border border-indigo-500/30 text-indigo-300 text-xs focus:outline-none focus:border-indigo-500"
              >
                <option value="">Select Posted Content Folder...</option>
                {driveFolders.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={manualPostedInput}
              onChange={(e) => setManualPostedInput(e.target.value)}
              placeholder={
                postedFolderLink.trim()
                  ? 'Posted Content folder linked cleanly (Paste custom URL to override)'
                  : 'Your Posted Content folder link will be placed here (e.g. https://drive.google.com/drive/folders/...)'
              }
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/70">
          <p className="text-[11px] text-slate-400">
            Business &amp; Sheets AI spreadsheet also works here cleanly (a <code className="text-emerald-300">Content</code> tab is auto-added).
          </p>
          <button
            type="submit"
            disabled={savingGoogleLinks}
            className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-600/25 shrink-0 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{savingGoogleLinks ? 'Saving...' : 'Save Sheet & Drive Folders'}</span>
          </button>
        </div>
      </form>

      {/* Section 2: Custom Google Gemini AI API Key (BYOK) */}
      <form onSubmit={handleSaveGeminiKey} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Bot className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Custom Google Gemini AI API Key</h3>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              geminiApiKey.trim()
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : (rawPlanTier === 'free' || rawPlanTier === 'starter')
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
            }`}>
              {geminiApiKey.trim()
                ? 'Using Your BYOK Key'
                : (rawPlanTier === 'free' || rawPlanTier === 'starter')
                  ? 'BYOK Key Required for AI on Free & Starter'
                  : 'Using Platform Master Default'}
            </span>
          </div>
          <div className="flex items-center space-x-3">
            {geminiApiKey.trim() && (
              <button
                type="button"
                onClick={handleDeleteGeminiKey}
                className="inline-flex items-center space-x-1 text-xs text-rose-400 hover:text-rose-300 font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Key</span>
              </button>
            )}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center space-x-1"
            >
              <span>Get Free Key</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          {(rawPlanTier === 'free' || rawPlanTier === 'starter')
            ? 'Free Trial & Starter Growth packages require your own Google AI Studio Gemini API Key for AI fallback replies (Flow Mode remains free with 0 AI tokens). Upgrade to Business Pro or higher to include Platform Master AI.'
            : 'Optional: Enter your own Google AI Studio Gemini API Key to override the platform master key. If you leave it empty, Platform Master AI runs automatically on your plan.'}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="password"
            placeholder="AIzaSy... (Your own Google AI Studio Key)"
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500 font-mono transition"
          />
          <button
            type="submit"
            disabled={savingGemini}
            className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-lg shadow-indigo-600/30 shrink-0 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{savingGemini ? 'Saving...' : 'Save Gemini Key'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
