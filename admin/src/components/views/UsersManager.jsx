import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  Users, 
  Search, 
  Key, 
  ShieldCheck, 
  ShieldAlert, 
  Edit3, 
  Trash2, 
  Mail, 
  CheckCircle2, 
  AlertCircle,
  Lock,
  X,
  RefreshCw,
  Plus,
  Eye,
  Copy,
  Check,
  Info,
  Calendar,
  Clock,
  Sparkles,
  Zap,
  ChevronDown,
  Sliders
} from 'lucide-react';
import ConfirmDeleteModal from '../ConfirmDeleteModal';

const PLAN_DEFAULT_QUOTAS = {
  free: { tokenLimit: 50000, messageLimit: 5000, postLimit: 5, contactLimit: 10, maxPages: 1 },
  starter: { tokenLimit: 500000, messageLimit: 50000, postLimit: 20, contactLimit: 2500, maxPages: 3 },
  business: { tokenLimit: 2500000, messageLimit: 250000, postLimit: 60, contactLimit: 15000, maxPages: 10 },
  agency: { tokenLimit: 10000000, messageLimit: 10000000, postLimit: 99999, contactLimit: 50000, maxPages: 25 },
  custom: { tokenLimit: 1000000, messageLimit: 100000, postLimit: 30, contactLimit: 5000, maxPages: 5 }
};

const MENU_PERMISSION_ITEMS = [
  { id: 'overview', label: 'Overview Dashboard' },
  { id: 'social-media', label: 'Social Media Accounts' },
  { id: 'auto-post', label: 'Auto Post & Drive Sync' },
  { id: 'api-integrations', label: 'Social Media APIs & Keys' },
  { id: 'ai-config', label: 'Business & Sheets AI' },
  { id: 'orders', label: 'Orders & Leads' },
  { id: 'simulator', label: 'Chat Simulator' },
  { id: 'profile', label: 'Profile & Subscription' }
];

const FEATURE_CAPABILITY_ITEMS = [
  { id: 'allow_instagram', label: 'Instagram Channel & DM' },
  { id: 'allow_whatsapp', label: 'WhatsApp Cloud & Orders' },
  { id: 'allow_linkedin', label: 'LinkedIn Auto-Post' },
  { id: 'allow_drive_sync', label: 'Google Drive Auto-Sync' },
  { id: 'allow_custom_api_keys', label: 'Custom API Keys Override' }
];

const getDefaultTierPerms = (tier = 'free') => {
  const t = String(tier || 'free').toLowerCase();
  return {
    menus: MENU_PERMISSION_ITEMS.map((m) => m.id),
    features: {
      allow_instagram: ['starter', 'business', 'agency'].includes(t),
      allow_whatsapp: ['business', 'agency'].includes(t),
      allow_linkedin: ['business', 'agency'].includes(t),
      allow_drive_sync: ['starter', 'business', 'agency'].includes(t),
      allow_custom_api_keys: ['agency'].includes(t)
    }
  };
};

export default function UsersManager({ 
  users = [], 
  pages = [],
  packages = [],
  settings = {},
  onSaveSettings,
  onUpdateUserPlan, 
  onUpdateUserStatus,
  onResetUserPassword,
  onDeleteUser
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPlan, setFilterPlan] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  /* View User Details & Token Manager Modal State */
  const [viewingUser, setViewingUser] = useState(null);
  const [copiedUuid, setCopiedUuid] = useState(false);
  const [customTokenInput, setCustomTokenInput] = useState('');
  const [savingTokenQuota, setSavingTokenQuota] = useState(false);

  /* Delete User Confirmation State */
  const [userToDelete, setUserToDelete] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  /* Password Reset Modal State */
  const [selectedUserForPassword, setSelectedUserForPassword] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordModalSuccess, setPasswordModalSuccess] = useState('');
  const [passwordModalError, setPasswordModalError] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);

  /* General Notification */
  const [actionNotice, setActionNotice] = useState('');
  const [openFeatureMenuUserId, setOpenFeatureMenuUserId] = useState(null);
  const [featurePopoverCoords, setFeaturePopoverCoords] = useState({ top: 0, left: 0, flipUp: false });
  const featureDropdownContainerRef = useRef(null);

  /* Admin Custom Plan Assign Modal State */
  const [customPlanTargetUser, setCustomPlanTargetUser] = useState(null);
  const [customBuild, setCustomBuild] = useState({
    pages: 5,
    contacts: 5000,
    tokens: 1000000,
    messages: 100000,
    posts: 40,
    features: {
      allow_instagram: true,
      allow_whatsapp: false,
      allow_linkedin: false,
      allow_drive_sync: true,
      allow_custom_api_keys: false
    }
  });
  const [savingCustomAssign, setSavingCustomAssign] = useState(false);

  const openFeaturesDropdown = (ev, userId) => {
    if (openFeatureMenuUserId === userId) {
      setOpenFeatureMenuUserId(null);
      return;
    }
    const rect = ev.currentTarget.getBoundingClientRect();
    const menuH = 380;
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < menuH && rect.top > menuH * 0.6;
    const top = flipUp ? Math.max(12, rect.top - menuH - 6) : Math.min(window.innerHeight - menuH - 12, rect.bottom + 6);
    const left = Math.max(12, Math.min(window.innerWidth - 276, rect.left));
    setFeaturePopoverCoords({ top, left, flipUp });
    setOpenFeatureMenuUserId(userId);
  };

  useEffect(() => {
    const handleDocClick = (ev) => {
      if (featureDropdownContainerRef.current && !featureDropdownContainerRef.current.contains(ev.target)) {
        setOpenFeatureMenuUserId(null);
      }
    };
    const handleScrollClose = () => {
      setOpenFeatureMenuUserId(null);
    };
    document.addEventListener('mousedown', handleDocClick);
    window.addEventListener('scroll', handleScrollClose, true);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      window.removeEventListener('scroll', handleScrollClose, true);
    };
  }, []);

  const getUserEffectivePermissions = (user) => {
    const defaults = getDefaultTierPerms(user?.plan_tier || 'free');
    const raw = settings?.[`user_permissions_${user?.id}`];
    if (!raw) return defaults;
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return {
        menus: Array.isArray(parsed?.menus) && parsed.menus.length > 0 ? parsed.menus : defaults.menus,
        features: { ...defaults.features, ...(parsed?.features || {}) }
      };
    } catch {
      return defaults;
    }
  };

  const handleToggleUserPermission = async (user, category, key) => {
    if (!onSaveSettings || !user?.id) return;
    const current = getUserEffectivePermissions(user);
    let nextPerms;
    if (category === 'menu') {
      const exists = current.menus.includes(key);
      const nextMenus = exists
        ? current.menus.filter((m) => m !== key)
        : [...current.menus, key];
      if (nextMenus.length === 0) return;
      nextPerms = { ...current, menus: nextMenus };
    } else {
      nextPerms = {
        ...current,
        features: {
          ...current.features,
          [key]: !current.features[key]
        }
      };
    }
    await onSaveSettings({
      [`user_permissions_${user.id}`]: JSON.stringify(nextPerms)
    });
    setActionNotice(`Updated menu & feature visibility for ${user.email}`);
    setTimeout(() => setActionNotice(''), 2500);
  };

  const handleResetUserPermissions = async (user) => {
    if (!onSaveSettings || !user?.id) return;
    const defaults = getDefaultTierPerms(user?.plan_tier || 'free');
    await onSaveSettings({
      [`user_permissions_${user.id}`]: JSON.stringify(defaults)
    });
    setActionNotice(`Reset features to ${String(user.plan_tier || 'free').toUpperCase()} tier defaults`);
    setTimeout(() => setActionNotice(''), 2500);
  };

  /* Helper: Parse user quota usage & custom limits from Supabase platform_settings or live packages */
  const getUserQuotaStats = (user) => {
    const planKey = String(user?.plan_tier || 'free').toLowerCase();
    const basePlan = PLAN_DEFAULT_QUOTAS[planKey] || PLAN_DEFAULT_QUOTAS.free;
    const matchedPkg = Array.isArray(packages)
      ? packages.find((p) => String(p.id || '').toLowerCase() === planKey)
      : null;
    const pickNum = (val, fallback) => {
      if (val === '' || val === null || val === undefined) return fallback;
      const num = Number(val);
      return Number.isFinite(num) && num >= 0 ? num : fallback;
    };
    const parsePkgNum = (regex, fb) => {
      if (!matchedPkg || !Array.isArray(matchedPkg.features)) return fb;
      const ln = matchedPkg.features.find((f) => regex.test(String(f || '')) && (/[0-9]/.test(String(f || '')) || /unlimited/i.test(String(f || ''))))
        || matchedPkg.features.find((f) => regex.test(String(f || '')));
      if (!ln) return fb;
      if (/unlimited/i.test(ln)) return 99999;
      const m = String(ln).match(/([0-9][0-9.,]*)\s*([kmb])?/i);
      if (!m) return fb;
      const n = Number(m[1].replace(/,/g, ''));
      if (!Number.isFinite(n) || n < 0) return fb;
      const s = (m[2] || '').toUpperCase();
      if (s === 'K') return Math.round(n * 1000);
      if (s === 'M') return Math.round(n * 1000000);
      if (s === 'B') return Math.round(n * 1000000000);
      return Math.round(n);
    };

    const settingKey = `quota_usage_${user?.id}`;
    let parsed = null;

    if (settings && settings[settingKey]) {
      try {
        parsed = JSON.parse(settings[settingKey]);
      } catch {
        parsed = null;
      }
    }

    if (!parsed && user?.id) {
      try {
        const localRaw = localStorage.getItem(`saas_quota_usage_${user.id}`);
        if (localRaw) parsed = JSON.parse(localRaw);
      } catch {
        parsed = null;
      }
    }

    const tokensUsed = Number(parsed?.tokensUsed) || 0;
    const messagesUsed = Number(parsed?.messagesUsed) || 0;
    const postsUsed = Number(parsed?.postsUsed) || 0;
    const contactsUsed = Number(parsed?.contactsUsed) || 0;
    const tierTokenLimit = pickNum(matchedPkg?.token_limit, parsePkgNum(/ai token|bot ai/i, basePlan.tokenLimit));
    const tierMessageLimit = pickNum(matchedPkg?.message_limit, parsePkgNum(/message credit|messages/i, basePlan.messageLimit));
    const tierPostLimit = pickNum(matchedPkg?.post_limit, parsePkgNum(/auto-post|social auto/i, basePlan.postLimit));
    const tierContactLimit = pickNum(matchedPkg?.contact_limit, parsePkgNum(/contact/i, basePlan.contactLimit));

    const tokenLimit = pickNum(parsed?.customTokenLimit, tierTokenLimit);
    const messageLimit = pickNum(parsed?.customMessageLimit, tierMessageLimit);
    const postLimit = pickNum(parsed?.customPostLimit, tierPostLimit);
    const contactLimit = pickNum(parsed?.customContactLimit, tierContactLimit);

    const tokensRemaining = Math.max(0, tokenLimit - tokensUsed);
    const messagesRemaining = Math.max(0, messageLimit - messagesUsed);
    const contactsRemaining = Math.max(0, contactLimit - contactsUsed);
    const isTokenExhausted = tokensUsed >= tokenLimit;
    const isContactExhausted = contactsUsed >= contactLimit;

    /* Calculate Next Token Reset Date */
    let nextResetDate = null;
    if (parsed?.nextResetAt) {
      const d = new Date(parsed.nextResetAt);
      if (!isNaN(d.getTime())) nextResetDate = d;
    }
    if (!nextResetDate && user?.subscription_expires_at) {
      const d = new Date(user.subscription_expires_at);
      if (!isNaN(d.getTime())) nextResetDate = d;
    }
    if (!nextResetDate) {
      const baseDate = user?.subscription_started_at
        ? new Date(user.subscription_started_at)
        : user?.created_at
          ? new Date(user.created_at)
          : new Date();
      nextResetDate = new Date(baseDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      const now = new Date();
      while (nextResetDate < now) {
        nextResetDate.setTime(nextResetDate.getTime() + 30 * 24 * 60 * 60 * 1000);
      }
    }

    return {
      rawParsed: parsed || {},
      tokensUsed,
      tokenLimit,
      tokensRemaining,
      isTokenExhausted,
      messagesUsed,
      messageLimit,
      messagesRemaining,
      postsUsed,
      postLimit,
      contactsUsed,
      contactLimit,
      contactsRemaining,
      isContactExhausted,
      nextResetDate
    };
  };

  /* Persist updated token quota for a user into Supabase platform_settings & localStorage */
  const handlePersistUserQuota = async (targetUser, updatedFields, successMsg) => {
    if (!targetUser?.id) return;
    setSavingTokenQuota(true);
    try {
      const currentStats = getUserQuotaStats(targetUser);
      const nextPayload = {
        messagesUsed: currentStats.messagesUsed,
        tokensUsed: currentStats.tokensUsed,
        postsUsed: currentStats.postsUsed,
        contactsUsed: currentStats.contactsUsed,
        customTokenLimit: currentStats.rawParsed.customTokenLimit || null,
        customMessageLimit: currentStats.rawParsed.customMessageLimit || null,
        customPostLimit: currentStats.rawParsed.customPostLimit || null,
        customContactLimit: currentStats.rawParsed.customContactLimit || null,
        nextResetAt: currentStats.rawParsed.nextResetAt || currentStats.nextResetDate.toISOString(),
        ...updatedFields,
        updatedAt: new Date().toISOString()
      };

      const serialized = JSON.stringify(nextPayload);
      localStorage.setItem(`saas_quota_usage_${targetUser.id}`, serialized);

      if (onSaveSettings) {
        await onSaveSettings({ [`quota_usage_${targetUser.id}`]: serialized });
      }

      if (nextPayload.customTokenLimit) {
        setCustomTokenInput(String(nextPayload.customTokenLimit));
      }
      setActionNotice(successMsg || `Token quota updated for ${targetUser.email}!`);
      setTimeout(() => setActionNotice(''), 3500);
    } catch (err) {
      alert('Failed to update user token quota: ' + (err.message || 'Unknown error'));
    } finally {
      setSavingTokenQuota(false);
    }
  };

  const handleOpenViewUser = (user) => {
    const stats = getUserQuotaStats(user);
    setCustomTokenInput(String(stats.tokenLimit));
    setViewingUser(user);
  };

  const handleCopyUuid = (uuid) => {
    if (!uuid) return;
    navigator.clipboard.writeText(uuid);
    setCopiedUuid(true);
    setTimeout(() => setCopiedUuid(false), 2000);
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.id || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPlan = filterPlan === 'all' || u.plan_tier === filterPlan;
    const matchesStatus = filterStatus === 'all' || u.status === filterStatus;
    return matchesSearch && matchesPlan && matchesStatus;
  });

  const handleOpenAssignCustomPlan = (user) => {
    const q = getUserQuotaStats(user);
    const p = getUserEffectivePermissions(user);
    setCustomBuild({
      pages: Math.max(1, Number(user.max_pages) || 5),
      contacts: Math.max(500, q.contactLimit || 5000),
      tokens: Math.max(50000, q.tokenLimit || 1000000),
      messages: Math.max(5000, q.messageLimit || 100000),
      posts: q.postLimit >= 9999 ? 100 : Math.max(5, q.postLimit || 40),
      features: { ...p.features }
    });
    setCustomPlanTargetUser(user);
  };

  const computeAdminCustomMonthlyBdt = () => {
    let rates = {
      baseFeeBdt: 300,
      perPageBdt: 250,
      per1kContactsBdt: 40,
      per100kTokensBdt: 60,
      per10kMessagesBdt: 15,
      perPostBdt: 10,
      instagramAddonBdt: 250,
      whatsappAddonBdt: 450,
      linkedinAddonBdt: 200,
      driveSyncAddonBdt: 200,
      customApiAddonBdt: 400
    };
    try {
      if (settings?.pricing_display_config) {
        const parsed = JSON.parse(settings.pricing_display_config);
        if (parsed?.customPlan?.rates) rates = { ...rates, ...parsed.customPlan.rates };
      }
    } catch {
      /* fallback defaults */
    }
    return (
      Number(rates.baseFeeBdt || 300) +
      customBuild.pages * Number(rates.perPageBdt || 250) +
      Math.round((customBuild.contacts / 1000) * Number(rates.per1kContactsBdt || 40)) +
      Math.round((customBuild.tokens / 100000) * Number(rates.per100kTokensBdt || 60)) +
      Math.round((customBuild.messages / 10000) * Number(rates.per10kMessagesBdt || 15)) +
      customBuild.posts * Number(rates.perPostBdt || 10) +
      (customBuild.features.allow_instagram ? Number(rates.instagramAddonBdt || 250) : 0) +
      (customBuild.features.allow_whatsapp ? Number(rates.whatsappAddonBdt || 450) : 0) +
      (customBuild.features.allow_linkedin ? Number(rates.linkedinAddonBdt || 200) : 0) +
      (customBuild.features.allow_drive_sync ? Number(rates.driveSyncAddonBdt || 200) : 0) +
      (customBuild.features.allow_custom_api_keys ? Number(rates.customApiAddonBdt || 400) : 0)
    );
  };

  const handleSaveCustomAssign = async (e) => {
    e.preventDefault();
    if (!customPlanTargetUser?.id) return;
    setSavingCustomAssign(true);
    try {
      if (onUpdateUserPlan) {
        await onUpdateUserPlan(customPlanTargetUser.id, 'custom', Number(customBuild.pages) || 1);
      }
      await handlePersistUserQuota(
        customPlanTargetUser,
        {
          customTokenLimit: Number(customBuild.tokens) || 500000,
          customMessageLimit: Number(customBuild.messages) || 50000,
          customPostLimit: Number(customBuild.posts) || 20,
          customContactLimit: Number(customBuild.contacts) || 2500
        },
        `Custom Plan assigned & synced for ${customPlanTargetUser.email}`
      );
      const curPerms = getUserEffectivePermissions(customPlanTargetUser);
      if (onSaveSettings) {
        await onSaveSettings({
          [`user_permissions_${customPlanTargetUser.id}`]: JSON.stringify({
            menus: curPerms.menus,
            features: customBuild.features
          })
        });
      }
      setCustomPlanTargetUser(null);
    } finally {
      setSavingCustomAssign(false);
    }
  };

  const handlePlanChange = async (userId, newPlan) => {
    if (newPlan === 'custom') {
      const targetUser = users.find((u) => u.id === userId);
      if (targetUser) handleOpenAssignCustomPlan(targetUser);
      return;
    }
    try {
      await onUpdateUserPlan(userId, newPlan);
      setActionNotice(`Plan successfully updated to ${newPlan.toUpperCase()}!`);
      setTimeout(() => setActionNotice(''), 3000);
    } catch (err) {
      alert('Failed to update plan: ' + err.message);
    }
  };

  const handleUserBotModeChange = async (userId, nextMode) => {
    if (!onSaveSettings) return;
    try {
      const updates = {
        [`user_bot_mode_${userId}`]: nextMode
      };
      const userPages = (pages || []).filter(p => p.user_id === userId);
      userPages.forEach((p) => {
        let existing = {};
        try {
          const raw = settings?.[`flow_cfg_${p.page_id}`];
          if (raw) existing = typeof raw === 'object' ? raw : JSON.parse(raw);
        } catch {
          existing = {};
        }
        updates[`flow_cfg_${p.page_id}`] = JSON.stringify({
          ...existing,
          botMode: nextMode,
          updatedAt: new Date().toISOString()
        });
      });

      await onSaveSettings(updates);
      const label = nextMode === 'ai' ? 'Full AI Agent' : nextMode === 'hybrid' ? 'Hybrid (Flow + AI)' : 'Flow-Based (Default)';
      setActionNotice(`Bot Execution Mode updated to ${label} & synced to database!`);
      setTimeout(() => setActionNotice(''), 3500);
    } catch (err) {
      alert('Failed to update bot mode: ' + err.message);
    }
  };

  const handleStatusToggle = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await onUpdateUserStatus(userId, nextStatus);
      setActionNotice(`User account status marked as ${nextStatus.toUpperCase()}`);
      setTimeout(() => setActionNotice(''), 3000);
    } catch (err) {
      alert('Failed to toggle status: ' + err.message);
    }
  };

  const handleOpenPasswordModal = (user) => {
    setSelectedUserForPassword(user);
    setNewPassword('');
    setPasswordModalSuccess('');
    setPasswordModalError('');
  };

  const handleSaveNewPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setPasswordModalError('Password must be at least 6 characters long.');
      return;
    }

    setLoadingAction(true);
    setPasswordModalError('');
    setPasswordModalSuccess('');

    try {
      await onResetUserPassword(selectedUserForPassword.id, newPassword);
      setPasswordModalSuccess(`Password for ${selectedUserForPassword.email} updated successfully!`);
      setTimeout(() => {
        setSelectedUserForPassword(null);
      }, 1500);
    } catch (err) {
      setPasswordModalError(err.message || 'Failed to update password.');
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">User Management</h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage client subscriptions, monitor remaining AI tokens, top up token limits on payment, and reset passwords.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs px-3 py-1.5 rounded-xl bg-purple-500/10 text-purple-300 border border-purple-500/20 font-bold">
            Total Accounts: {users.length}
          </span>
        </div>
      </div>

      {actionNotice && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search email or UID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
          />
        </div>

        <div>
          <select
            value={filterPlan}
            onChange={(e) => setFilterPlan(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-500 transition"
          >
            <option value="all">All Subscription Plans</option>
            <option value="free">Free Tier</option>
            <option value="starter">Starter Plan</option>
            <option value="business">Business Plan</option>
            <option value="agency">Agency Plan (25 Pages)</option>
            <option value="custom">Custom Plan</option>
          </select>
        </div>

        <div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-purple-500 transition"
          >
            <option value="all">All Account Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] font-bold">
                <th className="py-3.5 px-4">User Email / Account</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Plan &amp; Package</th>
                <th className="py-3.5 px-4">Features &amp; Menus</th>
                <th className="py-3.5 px-4">Tokens, Msg Credits &amp; Posts</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Registered</th>
                <th className="py-3.5 px-4 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-500">
                    No users match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isOwner = user.role === 'super_admin';

                  const startedAt = user.subscription_started_at 
                    ? new Date(user.subscription_started_at)
                    : user.created_at 
                      ? new Date(user.created_at)
                      : new Date();

                  const expiresAt = user.subscription_expires_at 
                    ? new Date(user.subscription_expires_at) 
                    : new Date(startedAt.getTime() + 30 * 24 * 60 * 60 * 1000);

                  const isExpired = new Date() > expiresAt;
                  const isFreeTrial = (user.plan_tier || 'free').toLowerCase() === 'free';
                  const isFreeTrialExpired = isFreeTrial && isExpired;

                  const quotaStats = getUserQuotaStats(user);
                  const resetFormatted = quotaStats.nextResetDate.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                  });

                  return (
                    <tr key={user.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white flex items-center space-x-1.5">
                          <span>{user.email}</span>
                          {isOwner && (
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                              Owner
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 font-mono">
                          UID: {user.id ? `${user.id.slice(0, 18)}...` : 'N/A'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          isOwner 
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {user.role || 'user'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={user.plan_tier || 'free'}
                          onChange={(e) => handlePlanChange(user.id, e.target.value)}
                          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-purple-900/50 text-purple-300 text-[11px] font-bold uppercase focus:outline-none focus:border-purple-500"
                        >
                          <option value="free">Free Plan</option>
                          <option value="starter">Starter</option>
                          <option value="business">Business</option>
                          <option value="agency">Agency</option>
                          <option value="custom">Custom Plan...</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleOpenAssignCustomPlan(user)}
                          className="mt-1 text-[10px] text-amber-300 hover:text-amber-200 font-semibold flex items-center space-x-1"
                        >
                          <Sliders className="w-2.5 h-2.5" />
                          <span>Configure Custom Plan</span>
                        </button>
                        <select
                          value={settings?.[`user_bot_mode_${user.id}`] || 'hybrid'}
                          onChange={(e) => handleUserBotModeChange(user.id, e.target.value)}
                          title="Assign Bot Execution Mode for this Customer"
                          className="mt-1.5 w-full max-w-[165px] px-2 py-1 rounded-lg bg-slate-950 border border-slate-700/80 text-emerald-300 text-[10px] font-semibold focus:outline-none focus:border-emerald-500"
                        >
                          <option value="hybrid">Bot: Hybrid (Flow+AI Default)</option>
                          <option value="flow">Bot: Pure Flow (0 AI Token)</option>
                          <option value="ai">Bot: Full AI Agent</option>
                        </select>
                        <span className="text-[10px] text-slate-400 block mt-1 font-mono">
                          {user.plan_tier === 'agency' ? Math.min(25, Number(user.max_pages) || 25) : (user.max_pages || 1)} Channels Max
                        </span>
                        {isFreeTrialExpired && (
                          <span className="text-[9px] text-amber-400 font-bold block mt-0.5">
                            Free Tier Expired
                          </span>
                        )}
                      </td>

                      {/* Per-User Menu & Features Checkbox Dropdown (Portal z-[9999] so never clipped by table scroll) */}
                      <td className="py-3.5 px-4">
                        {(() => {
                          const userPerms = getUserEffectivePermissions(user);
                          const isMenuOpen = openFeatureMenuUserId === user.id;
                          const totalEnabled = userPerms.menus.length + Object.values(userPerms.features).filter(Boolean).length;
                          const totalAll = MENU_PERMISSION_ITEMS.length + FEATURE_CAPABILITY_ITEMS.length;
                          return (
                            <div>
                              <button
                                type="button"
                                onMouseDown={(ev) => ev.stopPropagation()}
                                onClick={(ev) => openFeaturesDropdown(ev, user.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 hover:border-purple-500/60 text-slate-200 text-[11px] font-semibold flex items-center space-x-1.5 transition"
                              >
                                <Sliders className="w-3 h-3 text-purple-400 shrink-0" />
                                <span>Features ({totalEnabled}/{totalAll})</span>
                                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
                              </button>

                              {isMenuOpen && createPortal(
                                <div
                                  ref={featureDropdownContainerRef}
                                  style={{
                                    position: 'fixed',
                                    top: `${featurePopoverCoords.top}px`,
                                    left: `${featurePopoverCoords.left}px`,
                                    zIndex: 9999
                                  }}
                                  className="w-64 rounded-xl bg-slate-900 border border-purple-500/60 shadow-2xl shadow-black/80 p-3 space-y-2.5"
                                >
                                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                                      Visible Dashboard Menus
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleResetUserPermissions(user)}
                                      className="text-[10px] text-sky-400 hover:underline font-semibold"
                                    >
                                      Tier Default
                                    </button>
                                  </div>
                                  <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                                    {MENU_PERMISSION_ITEMS.map((m) => {
                                      const checked = userPerms.menus.includes(m.id);
                                      return (
                                        <label
                                          key={m.id}
                                          className="flex items-center space-x-2 px-1.5 py-1 rounded hover:bg-slate-800/70 cursor-pointer text-[11px] text-slate-200"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => handleToggleUserPermission(user, 'menu', m.id)}
                                            className="w-3.5 h-3.5 rounded text-purple-600 border-slate-700 bg-slate-950"
                                          />
                                          <span>{m.label}</span>
                                        </label>
                                      );
                                    })}
                                  </div>

                                  <div className="border-t border-slate-800 pt-2 space-y-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block pb-0.5">
                                      Platform &amp; Feature Locks
                                    </span>
                                    {FEATURE_CAPABILITY_ITEMS.map((f) => {
                                      const checked = Boolean(userPerms.features[f.id]);
                                      return (
                                        <label
                                          key={f.id}
                                          className="flex items-center space-x-2 px-1.5 py-1 rounded hover:bg-slate-800/70 cursor-pointer text-[11px] text-slate-200"
                                        >
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => handleToggleUserPermission(user, 'feature', f.id)}
                                            className="w-3.5 h-3.5 rounded text-emerald-600 border-slate-700 bg-slate-950"
                                          />
                                          <span>{f.label}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>,
                                document.body
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      <td className="py-3.5 px-4 font-mono">
                        <div className="space-y-1.5 min-w-[205px]">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">
                              Used: <strong className="text-amber-300">{quotaStats.tokensUsed.toLocaleString()}</strong>
                            </span>
                            <span className={`font-bold ${
                              quotaStats.isTokenExhausted ? 'text-rose-400' : 'text-purple-300'
                            }`}>
                              {quotaStats.tokensRemaining.toLocaleString()} / {quotaStats.tokenLimit.toLocaleString()} left
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                quotaStats.isTokenExhausted ? 'bg-rose-500' : 'bg-purple-500'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(3, Math.round((quotaStats.tokensUsed / quotaStats.tokenLimit) * 100)))}%` }}
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400">
                            <span>Msg: <strong className="text-emerald-400">{quotaStats.messagesUsed.toLocaleString()}</strong>/{quotaStats.messageLimit.toLocaleString()}</span>
                            <span>Contacts: <strong className={quotaStats.isContactExhausted ? 'text-rose-400' : 'text-cyan-300'}>{quotaStats.contactsUsed.toLocaleString()}</strong>/{quotaStats.contactLimit.toLocaleString()}</span>
                            <span>Posts: <strong className="text-sky-300">{quotaStats.postsUsed.toLocaleString()}</strong>/{quotaStats.postLimit >= 9999 ? '∞' : quotaStats.postLimit}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] text-slate-500">
                              Resets: {resetFormatted}
                            </span>
                            {(quotaStats.tokensUsed > 0 || quotaStats.messagesUsed > 0 || quotaStats.contactsUsed > 0) && (
                              <button
                                type="button"
                                disabled={savingTokenQuota}
                                onClick={() =>
                                  handlePersistUserQuota(
                                    user,
                                    { tokensUsed: 0, messagesUsed: 0, contactsUsed: 0 },
                                    `Reset usage counters to 0 for ${user.email}`
                                  )
                                }
                                className="px-1.5 py-0.5 rounded bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold transition"
                                title="Reset message, contact and token counters back to 0"
                              >
                                Reset (0)
                              </button>
                            )}
                            {quotaStats.isTokenExhausted && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[9px] font-bold uppercase animate-pulse">
                                Token Limit Exhausted
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleStatusToggle(user.id, user.status)}
                          className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition ${
                            user.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                              : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'active' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                          <span>{user.status || 'active'}</span>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {quotaStats.isTokenExhausted && (
                            <button
                              type="button"
                              onClick={() => handleOpenViewUser(user)}
                              className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500 hover:text-white transition flex items-center justify-center shadow-sm shadow-rose-500/20"
                              title="Token Limit Exhausted: Click to Top Up Tokens"
                            >
                              <AlertCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isFreeTrialExpired && (
                            <div className="relative group inline-block">
                              <button
                                type="button"
                                onClick={() => handleOpenViewUser(user)}
                                className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500 hover:text-slate-950 transition flex items-center justify-center shadow-sm shadow-amber-500/20"
                                title="Free tier expire"
                              >
                                <Info className="w-3.5 h-3.5" />
                              </button>
                              <div className="absolute bottom-full right-0 mb-1.5 hidden group-hover:flex flex-col items-center z-50 pointer-events-none">
                                <div className="bg-slate-900 border border-amber-500/40 text-amber-200 text-[10px] font-bold px-2.5 py-1 rounded-md shadow-xl whitespace-nowrap flex items-center space-x-1.5">
                                  <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" />
                                  <span>Free tier expire</span>
                                </div>
                                <div className="w-1.5 h-1.5 bg-slate-900 border-r border-b border-amber-500/40 transform rotate-45 -mt-0.5"></div>
                              </div>
                            </div>
                          )}

                          <button
                            onClick={() => handleOpenViewUser(user)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                            title="View User Details & Manage Tokens"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenPasswordModal(user)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-purple-600/30 text-purple-300 transition"
                            title="Reset User Password"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>
                          {!isOwner && (
                            <button
                              onClick={() => {
                                setUserToDelete(user);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-rose-400 transition"
                              title="Delete Account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Password Reset Modal */}
      {selectedUserForPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-purple-500/30 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Lock className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">Direct Password Reset</h3>
              </div>
              <button 
                onClick={() => setSelectedUserForPassword(null)}
                className="text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Set a new permanent or temporary password for: <br />
              <strong className="text-purple-300 font-mono">{selectedUserForPassword.email}</strong>
            </p>

            {passwordModalError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                {passwordModalError}
              </div>
            )}

            {passwordModalSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
                {passwordModalSuccess}
              </div>
            )}

            <form onSubmit={handleSaveNewPassword} className="space-y-4 pt-1">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  New Password (Minimum 6 characters)
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter new secure password..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-purple-500 transition"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedUserForPassword(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loadingAction}
                  className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-lg shadow-purple-600/30 disabled:opacity-50"
                >
                  {loadingAction ? 'Updating...' : 'Set New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* User Details & Token Management Modal (Eye Action) */}
      {viewingUser && (() => {
        const viewingStartedAt = viewingUser.subscription_started_at 
          ? new Date(viewingUser.subscription_started_at)
          : viewingUser.created_at 
            ? new Date(viewingUser.created_at)
            : new Date();

        const viewingExpiresAt = viewingUser.subscription_expires_at 
          ? new Date(viewingUser.subscription_expires_at) 
          : new Date(viewingStartedAt.getTime() + 30 * 24 * 60 * 60 * 1000);

        const isViewingExpired = new Date() > viewingExpiresAt;
        const isViewingFreeTrial = (viewingUser.plan_tier || 'free').toLowerCase() === 'free';
        const isViewingFreeTrialExpired = isViewingFreeTrial && isViewingExpired;

        const viewingQuota = getUserQuotaStats(viewingUser);
        const viewingResetFormatted = viewingQuota.nextResetDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-xl p-6 rounded-2xl bg-slate-900 border border-purple-500/30 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
                    <Eye className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">User Profile &amp; Token Management</h3>
                    <p className="text-xs text-slate-400">Inspect account details, remaining AI tokens, and top up token limits</p>
                  </div>
                </div>
                <button
                  onClick={() => setViewingUser(null)}
                  className="text-slate-400 hover:text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Full Unmasked UID with 1-click Copy */}
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      UID
                    </span>
                    <button
                      onClick={() => handleCopyUuid(viewingUser.id)}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 text-[11px] font-semibold transition"
                    >
                      {copiedUuid ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy UID</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs font-mono text-purple-300 break-all select-all font-semibold">
                    {viewingUser.id || 'N/A'}
                  </p>
                </div>

                {/* Token Limit Exhausted Alert inside Eye Modal */}
                {viewingQuota.isTokenExhausted && (
                  <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between shadow-lg">
                    <div className="flex items-center space-x-2.5">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      <div>
                        <p className="font-bold text-rose-300">Token Limit Exhausted (0 Remaining)</p>
                        <p className="text-[11px] text-rose-300/80 mt-0.5">
                          User has consumed all {viewingQuota.tokenLimit.toLocaleString()} AI tokens. Automatically resets on {viewingResetFormatted}, or add extra paid tokens below.
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-rose-500/20 text-rose-300 font-bold text-[10px] uppercase border border-rose-500/30 shrink-0">
                      Exhausted
                    </span>
                  </div>
                )}

                {/* Free Tier Expired Notice */}
                {isViewingFreeTrialExpired && (
                  <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between shadow-lg">
                    <div className="flex items-center space-x-2.5">
                      <Info className="w-4 h-4 text-amber-400 shrink-0" />
                      <div>
                        <p className="font-bold text-amber-300">Free Tier Expired</p>
                        <p className="text-[11px] text-amber-300/80 mt-0.5">
                          1-month Free Trial has ended. User must pay to reactivate bot operations.
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-300 font-bold text-[10px] uppercase border border-amber-500/30 shrink-0">
                      Expired
                    </span>
                  </div>
                )}

                {/* AI Token Quota & Manual Top-Up Manager Card */}
                <div className="p-4 rounded-xl bg-slate-950 border border-purple-500/30 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                        AI Token Limit &amp; Manual Top-Up
                      </h4>
                    </div>
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[10px] font-semibold">
                      <Clock className="w-3 h-3" />
                      <span>Next Token Reset: {viewingResetFormatted}</span>
                    </span>
                  </div>

                  {/* Token Counters */}
                  <div className="grid grid-cols-3 gap-2.5 text-center">
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Token Limit</span>
                      <span className="text-sm font-black font-mono text-white mt-0.5 block">
                        {viewingQuota.tokenLimit.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Tokens Used</span>
                      <span className="text-sm font-black font-mono text-amber-300 mt-0.5 block">
                        {viewingQuota.tokensUsed.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Remaining</span>
                      <span className={`text-sm font-black font-mono mt-0.5 block ${
                        viewingQuota.isTokenExhausted ? 'text-rose-400' : 'text-emerald-400'
                      }`}>
                        {viewingQuota.tokensRemaining.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Message Credits, Unique Contacts & Auto-Posts Usage Counters */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Msg Credits</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {viewingQuota.messagesUsed.toLocaleString()} / {viewingQuota.messageLimit.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Unique Contacts</span>
                      <span className={`font-mono font-bold ${viewingQuota.isContactExhausted ? 'text-rose-400' : 'text-cyan-300'}`}>
                        {viewingQuota.contactsUsed.toLocaleString()} / {viewingQuota.contactLimit.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Auto-Posts</span>
                      <span className="font-mono font-bold text-sky-300">
                        {viewingQuota.postsUsed.toLocaleString()} / {viewingQuota.postLimit >= 9999 ? 'Unlimited' : viewingQuota.postLimit}
                      </span>
                    </div>
                  </div>

                  {/* Quick Paid Token Top-Up Buttons */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Quick Add Extra Tokens (After Payment Verification)
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { label: '+10K Tokens', amount: 10000 },
                        { label: '+50K Tokens', amount: 50000 },
                        { label: '+100K Tokens', amount: 100000 },
                        { label: '+250K Tokens', amount: 250000 }
                      ].map((pack) => (
                        <button
                          key={pack.amount}
                          type="button"
                          disabled={savingTokenQuota}
                          onClick={() => {
                            const nextLimit = viewingQuota.tokenLimit + pack.amount;
                            handlePersistUserQuota(
                              viewingUser,
                              { customTokenLimit: nextLimit },
                              `Added ${pack.label} to ${viewingUser.email} (New limit: ${nextLimit.toLocaleString()})`
                            );
                          }}
                          className="py-1.5 px-2 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-200 hover:text-white border border-purple-500/30 text-[11px] font-bold transition disabled:opacity-50"
                        >
                          {pack.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Token Limit Override & Reset Used Tokens */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2 pt-1">
                    <div className="flex-1">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Set Custom Monthly Token Limit
                      </label>
                      <input
                        type="number"
                        min="1000"
                        step="1000"
                        value={customTokenInput}
                        onChange={(e) => setCustomTokenInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs font-mono focus:outline-none focus:border-purple-500"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingTokenQuota}
                      onClick={() => {
                        const val = Number(customTokenInput);
                        if (!val || val < 0) return;
                        handlePersistUserQuota(
                          viewingUser,
                          { customTokenLimit: val },
                          `Token limit set to ${val.toLocaleString()} for ${viewingUser.email}`
                        );
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shrink-0"
                    >
                      Save Limit
                    </button>
                    <button
                      type="button"
                      disabled={savingTokenQuota}
                      onClick={() => {
                        const nextCycle = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
                        handlePersistUserQuota(
                          viewingUser,
                          { tokensUsed: 0, messagesUsed: 0, contactsUsed: 0, nextResetAt: nextCycle },
                          `Used counters reset to 0 for ${viewingUser.email}`
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition shrink-0"
                      title="Reset consumed tokens back to 0 and start fresh 30-day cycle"
                    >
                      Reset Used (0)
                    </button>
                  </div>
                </div>

                {/* Grid of properties */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name</p>
                    <p className="font-semibold text-white mt-0.5">{viewingUser.full_name || 'Not Specified'}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</p>
                    <p className="font-semibold text-white mt-0.5 truncate">{viewingUser.email}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Role</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {viewingUser.role || 'user'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account Status</p>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      viewingUser.status === 'active'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-rose-500/10 text-rose-400'
                    }`}>
                      {viewingUser.status || 'active'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Subscription Tier</p>
                    <p className="font-bold text-indigo-300 uppercase mt-0.5">
                      {viewingUser.plan_tier || 'FREE'}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Allowed Pages Quota</p>
                    <p className="font-semibold text-white mt-0.5">
                      {viewingUser.plan_tier === 'agency' ? '25' : (viewingUser.max_pages || 1)} Pages
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 col-span-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Subscription Validity</p>
                        <p className="font-mono text-xs text-slate-200 mt-0.5">
                          Expires: <span className={isViewingExpired ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{viewingExpiresAt.toLocaleDateString()}</span>
                        </p>
                      </div>
                      {isViewingFreeTrialExpired ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          Free tier expire
                        </span>
                      ) : isViewingExpired ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          Expired
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          Active
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 col-span-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Registration Timestamp</p>
                    <p className="font-mono text-slate-300 mt-0.5">
                      {viewingUser.created_at ? new Date(viewingUser.created_at).toLocaleString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewingUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Admin Custom Plan Assign & Calculator Modal */}
      {customPlanTargetUser && (
        <div className="fixed inset-0 z-[9998] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Assign Custom Plan</h3>
                  <p className="text-[11px] text-slate-400">User: {customPlanTargetUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCustomPlanTargetUser(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomAssign} className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Connected Pages
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={customBuild.pages}
                    onChange={(e) => setCustomBuild((prev) => ({ ...prev, pages: Number(e.target.value) || 1 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Unique Contacts
                  </label>
                  <input
                    type="number"
                    min="10"
                    step="500"
                    value={customBuild.contacts}
                    onChange={(e) => setCustomBuild((prev) => ({ ...prev, contacts: Number(e.target.value) || 100 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-cyan-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    AI Tokens / Month
                  </label>
                  <input
                    type="number"
                    min="10000"
                    step="50000"
                    value={customBuild.tokens}
                    onChange={(e) => setCustomBuild((prev) => ({ ...prev, tokens: Number(e.target.value) || 50000 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-purple-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Message Credits / Mo
                  </label>
                  <input
                    type="number"
                    min="1000"
                    step="5000"
                    value={customBuild.messages}
                    onChange={(e) => setCustomBuild((prev) => ({ ...prev, messages: Number(e.target.value) || 5000 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Auto-Posts / Month
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={customBuild.posts}
                    onChange={(e) => setCustomBuild((prev) => ({ ...prev, posts: Number(e.target.value) || 5 }))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-indigo-950/40 border border-indigo-500/30 flex flex-col justify-center">
                  <span className="text-[10px] uppercase font-bold text-indigo-300">Calc Monthly Rate</span>
                  <span className="text-base font-black text-white">৳{computeAdminCustomMonthlyBdt().toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Enabled Platforms &amp; Modules
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {FEATURE_CAPABILITY_ITEMS.map((f) => (
                    <label key={f.id} className="flex items-center space-x-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(customBuild.features[f.id])}
                        onChange={() =>
                          setCustomBuild((prev) => ({
                            ...prev,
                            features: { ...prev.features, [f.id]: !prev.features[f.id] }
                          }))
                        }
                        className="w-4 h-4 rounded text-amber-500 border-slate-700 bg-slate-900"
                      />
                      <span>{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setCustomPlanTargetUser(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustomAssign}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-amber-500/20 disabled:opacity-50"
                >
                  {savingCustomAssign ? 'Assigning...' : 'Assign & Activate Custom Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        title="Permanently Delete User Account"
        message={`Are you sure you want to permanently delete user account "${userToDelete?.email}" (UID: ${userToDelete?.id})? This action will remove all their multi-tenant access permanently.`}
        confirmText="Yes, Delete User"
        onConfirm={async () => {
          if (userToDelete) {
            await onDeleteUser(userToDelete.id);
          }
          setIsDeleteModalOpen(false);
          setUserToDelete(null);
        }}
        onCancel={() => {
          setIsDeleteModalOpen(false);
          setUserToDelete(null);
        }}
      />
    </div>
  );
}
