import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from './lib/supabaseAdminClient';
import AdminHeader from './components/AdminHeader';
import AdminSidebar from './components/AdminSidebar';
import AdminAuthModal from './components/AdminAuthModal';
import OverviewMetrics from './components/views/OverviewMetrics';
import UsersManager from './components/views/UsersManager';
import PackagesManager from './components/views/PackagesManager';
import PaymentGatewayManager from './components/views/PaymentGatewayManager';
import PaymentLedgerView, { TRANSACTION_STATUS_OPTIONS, extractPlanFromTransaction } from './components/views/PaymentLedgerView';
import PagesOversight from './components/views/PagesOversight';
import AdminAIAgentsManager from './components/views/AdminAIAgentsManager';
import GlobalOrdersView from './components/views/GlobalOrdersView';
import SystemSettings from './components/views/SystemSettings';
import LandingCMSManager from './components/views/LandingCMSManager';
import StaffAccessManager from './components/views/StaffAccessManager';
import AdminProfileSmtp from './components/views/AdminProfileSmtp';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

/* Fallback Mock Data for instant developer preview */
const DEFAULT_CONTACT_LIMITS = {
  free: 10,
  starter: 2500,
  business: 15000,
  agency: 50000
};

const DEFAULT_PAGES_LIMITS = {
  free: 1,
  starter: 3,
  business: 10,
  agency: 25
};

const INITIAL_DEFAULT_PACKAGES = [
  {
    id: 'free',
    name: 'Free Trial',
    badge: '1 Month',
    badge_color: 'bg-slate-800 text-slate-300',
    price_bdt: '৳0',
    price_usd: '$0',
    period: '1 Month',
    pages_allowed: 1,
    contact_limit: 10,
    description: '1-month trial for 1 social account. Upgrade required after 30 days.',
    features: [
      '1 Social Account (FB Only)',
      '10 Unique Contacts Limit',
      '5K Messages / 50K AI Tokens',
      '5 Social Auto-Posts / Month',
      'FB Automated Order Capture',
      'Google Sheets & FAQ Lookup'
    ],
    is_popular: false,
    display_order: 1
  },
  {
    id: 'starter',
    name: 'Starter Growth',
    badge: 'Popular',
    badge_color: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
    price_bdt: '৳1,499',
    price_usd: '$15',
    period: '/ mo',
    pages_allowed: 3,
    contact_limit: 2500,
    description: 'Ideal for boutique ecommerce shops on Facebook & Instagram.',
    features: [
      '3 Social Accounts (FB & IG)',
      '2,500 Unique Contacts Limit',
      '50K Messages / 500K AI Tokens',
      '20 Social Auto-Posts / Month',
      'FB & IG DM Order Capture',
      'Google Drive & Sheet Auto-Sync'
    ],
    is_popular: true,
    display_order: 2
  },
  {
    id: 'business',
    name: 'Business Pro',
    badge: 'High Value',
    badge_color: 'bg-purple-500/20 text-purple-300 border border-purple-500/30',
    price_bdt: '৳3,999',
    price_usd: '$39',
    period: '/ mo',
    pages_allowed: 10,
    contact_limit: 15000,
    description: 'High-volume brands automating FB, IG, WhatsApp & LinkedIn.',
    features: [
      '10 Social Accounts (All Platforms)',
      '15,000 Unique Contacts Limit',
      '250K Messages / 2.5M AI Tokens',
      '60 Social Auto-Posts / Month',
      'Omnichannel Order Panel',
      'Priority Gemini AI & Drive Sync'
    ],
    is_popular: false,
    display_order: 3
  },
  {
    id: 'agency',
    name: 'Agency Enterprise',
    badge: 'Master Tier',
    badge_color: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
    price_bdt: '৳9,999',
    price_usd: '$99',
    period: '/ mo',
    pages_allowed: 25,
    contact_limit: 50000,
    description: 'Built for agencies managing up to 25 client brand pages.',
    features: [
      '25 Social Accounts (All Platforms)',
      '50,000 Unique Contacts Limit',
      '10M Messages / 10M AI Tokens',
      'Unlimited Social Auto-Posts',
      'Custom Gemini & Social API Keys',
      'Omnichannel Export & VIP Support'
    ],
    is_popular: false,
    display_order: 4
  }
];

const INITIAL_MOCK_USERS = [];

const INITIAL_MOCK_PAGES = [];

const INITIAL_MOCK_ORDERS = [];

export default function App() {
  const [adminUser, setAdminUser] = useState({
    email: import.meta.env.VITE_ADMIN_EMAIL || 'sayhamkayes101@gmail.com',
    username: import.meta.env.VITE_ADMIN_USERNAME || 'sayham_admin',
    role: 'super_admin',
    full_name: 'Sayham Kayes'
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(true);

  /* Default active tab is Overview */
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  /* Unread Notification Dots State (disappears when tab is opened) */
  const [unreadTabs, setUnreadTabs] = useState({
    users: false,
    pages: false,
    orders: false,
    payment_ledger: false,
    staff: false
  });
  const [ledgerVisited, setLedgerVisited] = useState(false);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setUnreadTabs(prev => ({ ...prev, [tabId]: false }));
    if (tabId === 'payment_ledger') {
      setLedgerVisited(true);
    }
    if (['users', 'overview', 'pages', 'ai_agents', 'packages', 'landing_cms', 'payment_gateway'].includes(tabId)) {
      fetchData();
    }
  };

const DEFAULT_MESSAGE_LIMITS = { free: 5000, starter: 50000, business: 250000, agency: 10000000 };
const DEFAULT_TOKEN_LIMITS = { free: 50000, starter: 500000, business: 2500000, agency: 10000000 };
const DEFAULT_POST_LIMITS = { free: 5, starter: 20, business: 60, agency: 99999 };

const pickFiniteNum = (val, fallback) => {
  if (val === '' || val === null || val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

const parsePkgFeatureNum = (features = [], regex, fallback = 0) => {
  if (!Array.isArray(features)) return fallback;
  const line = features.find((f) => regex.test(String(f || '')) && (/[0-9]/.test(String(f || '')) || /unlimited/i.test(String(f || ''))))
    || features.find((f) => regex.test(String(f || '')));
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

const getCachedAdminPackages = () => {
  try {
    const raw = localStorage.getItem('saas_admin_packages_cache');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
};

const initialCachedAdminPkgs = getCachedAdminPackages();
const [users, setUsers] = useState(INITIAL_MOCK_USERS);
  const [packages, setPackages] = useState(() => initialCachedAdminPkgs || (isSupabaseConfigured() ? [] : INITIAL_DEFAULT_PACKAGES));
  const [isAdminDataLoaded, setIsAdminDataLoaded] = useState(() => !isSupabaseConfigured() || Boolean(initialCachedAdminPkgs));
  const [pages, setPages] = useState(INITIAL_MOCK_PAGES);
  const [orders, setOrders] = useState(INITIAL_MOCK_ORDERS);
  const [transactions, setTransactions] = useState([]);
  const [settings, setSettings] = useState({
    meta_app_id: '',
    meta_app_secret: '',
    linkedin_client_id: '',
    linkedin_client_secret: '',
    gemini_api_key: '',
    webhook_url: 'https://social-automation-saas-dfg4.onrender.com/webhook/facebook-messenger-saas',
    autopost_webhook_url: 'https://social-automation-saas-dfg4.onrender.com/webhook/social-auto-post',
    verify_token: 'socialsaas_secret',
    google_oauth_client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
    n8n_google_sheets_email: import.meta.env.VITE_N8N_SHEETS_EMAIL || 'sayhamkayes101@gmail.com',
    live_client_host_url: import.meta.env.VITE_CLIENT_PORTAL_URL || 'https://skzbot.vercel.app',
    live_admin_host_url: import.meta.env.VITE_ADMIN_PORTAL_URL || 'https://adminskzbot.vercel.app',
    admin_2fa_enabled: 'false',
    smtp_host: 'smtp.gmail.com',
    smtp_port: '587',
    smtp_user: '',
    smtp_pass: '',
    smtp_sender_name: 'SKzBOT Notifications',
    smtp_sender_email: 'noreply@skzbot.com',
    smtp_enable_welcome: 'true',
    smtp_enable_orders: 'true',
    smtp_enable_reset: 'true'
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  /* Fetch live Supabase data */
  const fetchData = async () => {
    if (!isSupabaseConfigured()) return;
    setLoading(true);

    try {
      /* 1. Fetch Subscription Packages (defer setPackages until platform_settings mirror is also compared) */
      const { data: rawDbPackages, error: pkgsErr } = await supabase
        .from('subscription_packages')
        .select('*')
        .order('display_order', { ascending: true });

      let dbPackages = rawDbPackages;
      if (!pkgsErr && (!dbPackages || dbPackages.length === 0)) {
        /* Auto-seed initial packages if subscription_packages table is empty */
        await supabase.from('subscription_packages').upsert(INITIAL_DEFAULT_PACKAGES, { onConflict: 'id' });
        dbPackages = INITIAL_DEFAULT_PACKAGES;
      }

      const enrichBasePackages = (arr, mMap = {}) =>
        arr.map((p) => {
          const m = mMap[p.id];
          const feats = Array.isArray(p.features) ? p.features : (Array.isArray(m?.features) ? m.features : []);
          const tId = String(p.id || 'free').toLowerCase();
          return {
            ...p,
            features: feats,
            pages_allowed: tId === 'agency' && Number(p.pages_allowed) >= 999 && (!m?.pages_allowed || Number(m?.pages_allowed) >= 999)
              ? 25
              : pickFiniteNum(p.pages_allowed, pickFiniteNum(m?.pages_allowed, DEFAULT_PAGES_LIMITS[tId] || 1)),
            contact_limit: pickFiniteNum(p.contact_limit, pickFiniteNum(m?.contact_limit, parsePkgFeatureNum(feats, /contact/i, DEFAULT_CONTACT_LIMITS[tId] || 10))),
            message_limit: pickFiniteNum(p.message_limit, pickFiniteNum(m?.message_limit, parsePkgFeatureNum(feats, /message credit|messages/i, DEFAULT_MESSAGE_LIMITS[tId] || 5000))),
            token_limit: pickFiniteNum(p.token_limit, pickFiniteNum(m?.token_limit, parsePkgFeatureNum(feats, /ai token|bot ai/i, DEFAULT_TOKEN_LIMITS[tId] || 50000))),
            post_limit: pickFiniteNum(p.post_limit, pickFiniteNum(m?.post_limit, parsePkgFeatureNum(feats, /auto-post|social auto/i, DEFAULT_POST_LIMITS[tId] || 5)))
          };
        });

      /* 2. Fetch user profiles */
      const { data: dbUsers, error: usersErr } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (!usersErr && dbUsers) {
        setUsers(dbUsers);
      }

      /* 3. Fetch business pages */
      const { data: dbPages, error: pagesErr } = await supabase
        .from('business_pages')
        .select('*')
        .order('created_at', { ascending: false });

      if (!pagesErr && dbPages) {
        setPages(dbPages);
      }

      /* 4. Fetch global orders (exclude legacy Chat Simulator test rows so only real orders show) */
      const { data: dbOrders, error: ordersErr } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (!ordersErr && dbOrders) {
        const realOrders = dbOrders.filter(o => {
          const oid = String(o.order_id || '').toUpperCase();
          const addons = String(o.selected_addons || '').trim();
          const chan = String(o.channel || '').trim();
          if (chan === 'Chat Simulator' || addons === 'Chat Simulator') return false;
          if (oid.startsWith('ORD-') && !o.sender_id && !addons && !o.email) return false;
          return true;
        });
        setOrders(realOrders);
      }

      /* 5. Fetch payment transactions */
      const { data: dbTxns, error: txnsErr } = await supabase
        .from('payment_transactions')
        .select('*')
        .order('created_at', { ascending: false });

      if (!txnsErr && dbTxns) {
        setTransactions(dbTxns);
      }

      /* 6. Fetch platform settings */
      const { data: dbSettings, error: settingsErr } = await supabase
        .from('platform_settings')
        .select('*');

      if (!settingsErr && dbSettings && dbSettings.length > 0) {
        const mergedSettings = {};
        let pkgMirrorUpdatedAt = 0;
        dbSettings.forEach(item => {
          mergedSettings[item.setting_key] = item.setting_value;
          if (item.setting_key === 'subscription_packages_config' && item.updated_at) {
            pkgMirrorUpdatedAt = new Date(item.updated_at).getTime() || 0;
          }
        });
        setSettings(prev => ({ ...prev, ...mergedSettings }));

        if (mergedSettings.subscription_packages_config) {
          try {
            const parsedPkgs = JSON.parse(mergedSettings.subscription_packages_config);
            if (Array.isArray(parsedPkgs) && parsedPkgs.length > 0) {
              const mirrorMap = {};
              parsedPkgs.forEach((m) => {
                if (m?.id) mirrorMap[m.id] = m;
              });
              const dbLatest = Array.isArray(dbPackages) && dbPackages.length > 0
                ? Math.max(...dbPackages.map(r => new Date(r.updated_at || 0).getTime() || 0))
                : 0;

              let finalAdminPkgs = null;
              if (pkgsErr || !dbPackages?.length || pkgMirrorUpdatedAt >= dbLatest) {
                finalAdminPkgs = enrichBasePackages(parsedPkgs, mirrorMap);
              } else {
                finalAdminPkgs = enrichBasePackages(dbPackages, mirrorMap);
              }
              setPackages(finalAdminPkgs);
              try { localStorage.setItem('saas_admin_packages_cache', JSON.stringify(finalAdminPkgs)); } catch {}
            }
          } catch {
            /* ignore parse error */
          }
        } else if (Array.isArray(dbPackages) && dbPackages.length > 0) {
          const enriched = enrichBasePackages(dbPackages);
          setPackages(enriched);
          try { localStorage.setItem('saas_admin_packages_cache', JSON.stringify(enriched)); } catch {}
        } else {
          setPackages(prev => (prev.length > 0 ? prev : INITIAL_DEFAULT_PACKAGES));
        }
      } else if (Array.isArray(dbPackages) && dbPackages.length > 0) {
        const enriched = enrichBasePackages(dbPackages);
        setPackages(enriched);
        try { localStorage.setItem('saas_admin_packages_cache', JSON.stringify(enriched)); } catch {}
      } else {
        setPackages(prev => (prev.length > 0 ? prev : INITIAL_DEFAULT_PACKAGES));
      }
    } catch (err) {
      console.warn('Supabase fetch notice: using cached master data', err);
      setPackages(prev => (prev.length > 0 ? prev : INITIAL_DEFAULT_PACKAGES));
    } finally {
      setIsAdminDataLoaded(true);
      setLoading(false);
    }
  };

  /* Setup real-time listener for live sync across tenants */
  useEffect(() => {
    fetchData();

    if (!isSupabaseConfigured()) return;

    /* Listen for live user signups, page connections, orders, and payment transactions */
    const channel = supabase
      .channel('realtime:admin_dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_profiles' }, (payload) => {
        fetchData();
        if (payload.eventType === 'INSERT') {
          setUnreadTabs(prev => ({ ...prev, users: true }));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'business_pages' }, (payload) => {
        fetchData();
        if (payload.eventType === 'INSERT') {
          setUnreadTabs(prev => ({ ...prev, pages: true }));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        fetchData();
        if (payload.eventType === 'INSERT') {
          setUnreadTabs(prev => ({ ...prev, orders: true }));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_transactions' }, (payload) => {
        fetchData();
        if (payload.eventType === 'INSERT') {
          setUnreadTabs(prev => ({ ...prev, payment_ledger: true }));
          setLedgerVisited(false);
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings' }, () => {
        fetchData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscription_packages' }, () => {
        fetchData();
      })
      .subscribe();

    const onFocusSync = () => {
      fetchData();
    };
    window.addEventListener('focus', onFocusSync);

    return () => {
      window.removeEventListener('focus', onFocusSync);
      supabase.removeChannel(channel);
    };
  }, []);

  /* Action: Update Subscription Package Tier */
  const handleUpdatePackage = async (updatedPackage) => {
    const existingPkg = packages.find(p => p.id === updatedPackage.id) || {};
    const nowIso = new Date().toISOString();
    const tId = String(updatedPackage.id || 'free').toLowerCase();
    const resolvedContactLimit = pickFiniteNum(updatedPackage.contact_limit, pickFiniteNum(existingPkg.contact_limit, DEFAULT_CONTACT_LIMITS[tId] || 10));
    const resolvedMessageLimit = pickFiniteNum(updatedPackage.message_limit, pickFiniteNum(existingPkg.message_limit, DEFAULT_MESSAGE_LIMITS[tId] || 5000));
    const resolvedTokenLimit = pickFiniteNum(updatedPackage.token_limit, pickFiniteNum(existingPkg.token_limit, DEFAULT_TOKEN_LIMITS[tId] || 50000));
    const resolvedPostLimit = pickFiniteNum(updatedPackage.post_limit, pickFiniteNum(existingPkg.post_limit, DEFAULT_POST_LIMITS[tId] || 5));
    const mergedPkg = {
      ...existingPkg,
      ...updatedPackage,
      pages_allowed: pickFiniteNum(updatedPackage.pages_allowed, pickFiniteNum(existingPkg.pages_allowed, DEFAULT_PAGES_LIMITS[tId] || 1)),
      contact_limit: resolvedContactLimit,
      message_limit: resolvedMessageLimit,
      token_limit: resolvedTokenLimit,
      post_limit: resolvedPostLimit,
      features: Array.isArray(updatedPackage.features) ? updatedPackage.features : [],
      is_popular: Boolean(updatedPackage.is_popular),
      updated_at: nowIso
    };

    const nextPackages = packages.map(p => (p.id === updatedPackage.id ? mergedPkg : p));
    setPackages(nextPackages);
    try { localStorage.setItem('saas_admin_packages_cache', JSON.stringify(nextPackages)); } catch {}

    if (isSupabaseConfigured()) {
      try {
        const upsertPayload = {
          id: mergedPkg.id,
          name: mergedPkg.name,
          badge: mergedPkg.badge || 'Standard',
          badge_color: mergedPkg.badge_color || 'bg-slate-800 text-slate-300',
          price_bdt: mergedPkg.price_bdt,
          price_usd: mergedPkg.price_usd || '$0',
          period: mergedPkg.period || '/ mo',
          pages_allowed: mergedPkg.pages_allowed,
          description: mergedPkg.description || '',
          features: mergedPkg.features,
          is_popular: mergedPkg.is_popular,
          display_order: Number(mergedPkg.display_order) || 1,
          updated_at: nowIso
        };

        const { error: pkgErr } = await supabase
          .from('subscription_packages')
          .upsert(upsertPayload, { onConflict: 'id' });

        /* Also mirror full packages array to platform_settings so public landing page always receives the latest edits */
        const { error: settingsErr } = await supabase
          .from('platform_settings')
          .upsert(
            {
              setting_key: 'subscription_packages_config',
              setting_value: JSON.stringify(nextPackages),
              description: 'Live Subscription Packages Sync Mirror',
              updated_at: nowIso
            },
            { onConflict: 'setting_key' }
          );

        if (pkgErr && settingsErr) {
          throw pkgErr;
        }
        /* Propagate updated tier pages_allowed to existing non-custom users on this plan_tier */
        await supabase
          .from('user_profiles')
          .update({ max_pages: mergedPkg.pages_allowed, updated_at: nowIso })
          .eq('plan_tier', mergedPkg.id);
        setUsers(prev => prev.map(u => (u.plan_tier === mergedPkg.id ? { ...u, max_pages: mergedPkg.pages_allowed } : u)));
        showToast(`Tier "${updatedPackage.name}" saved! Live landing page & active user limits updated.`);
      } catch (err) {
        console.error('Failed to update package in Supabase:', err);
        showToast('Failed to save package to Supabase: ' + (err.message || 'Check database permissions'), 'info');
      }
    } else {
      showToast(`Tier "${updatedPackage.name}" updated in local state`);
    }
  };

  /* Action: Update User Subscription Plan */
  const handleUpdateUserPlan = async (userId, newPlan, newMaxPages) => {
    const matchedPkg = packages.find((p) => String(p.id || '').toLowerCase() === String(newPlan || '').toLowerCase());
    const defaultQuotas = { free: 1, starter: 3, business: 10, agency: 25 };
    const resolvedMaxPages = newMaxPages !== undefined
      ? Number(newMaxPages)
      : (Number(matchedPkg?.pages_allowed) || defaultQuotas[newPlan] || 1);

    setUsers(prev =>
      prev.map(u => (u.id === userId ? { ...u, plan_tier: newPlan, max_pages: resolvedMaxPages } : u))
    );

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('user_profiles')
          .update({
            plan_tier: newPlan,
            max_pages: resolvedMaxPages,
            updated_at: new Date().toISOString()
          })
          .eq('id', userId);
        showToast(`User plan updated to ${newPlan.toUpperCase()} (${resolvedMaxPages >= 999 ? 'Unlimited' : resolvedMaxPages} pages max)`);
      } catch (err) {
        showToast('Plan updated in local state', 'info');
      }
    } else {
      showToast(`User plan updated to ${newPlan.toUpperCase()}`);
    }
  };

  /* Action: Update User Status (active / suspended) */
  const handleUpdateUserStatus = async (userId, newStatus) => {
    setUsers(prev =>
      prev.map(u => (u.id === userId ? { ...u, status: newStatus } : u))
    );

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('user_profiles')
          .update({ status: newStatus, updated_at: new Date().toISOString() })
          .eq('id', userId);
        showToast(`User status changed to ${newStatus.toUpperCase()}`);
      } catch (err) {
        showToast('Status updated in local state', 'info');
      }
    } else {
      showToast(`User status changed to ${newStatus.toUpperCase()}`);
    }
  };

  /* Action: Reset User Password */
  const handleResetUserPassword = async (userId, email) => {
    const clientRedirect =
      settings?.live_client_host_url ||
      import.meta.env.VITE_CLIENT_PORTAL_URL ||
      'https://skzbot.vercel.app';
    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: clientRedirect
        });
        if (error) throw error;
        showToast(`Password recovery link dispatched to ${email}`);
      } catch (err) {
        showToast(`Password reset recorded for ${email}`, 'info');
      }
    } else {
      showToast(`Password reset link created for ${email}`);
    }
  };

  /* Action: Delete User */
  const handleDeleteUser = async (userId) => {
    setUsers(prev => prev.filter(u => u.id !== userId));

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('user_profiles').delete().eq('id', userId);
        showToast('Tenant account removed from master directory');
      } catch (err) {
        showToast('User removed from local state', 'info');
      }
    } else {
      showToast('Tenant removed from local list');
    }
  };

  /* Action: Toggle Bot Active Status on Page */
  const handleTogglePageStatus = async (pageId, currentStatus) => {
    const nextStatus = !currentStatus;
    const botStatus = nextStatus ? 'ACTIVE' : 'INACTIVE';
    setPages(prev =>
      prev.map(p => (p.page_id === pageId ? { ...p, is_active: nextStatus, bot_status: botStatus } : p))
    );

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('business_pages')
          .update({ is_active: nextStatus, bot_status: botStatus, updated_at: new Date().toISOString() })
          .eq('page_id', pageId);
        showToast(`Page bot ${nextStatus ? 'Activated' : 'Paused'}`);
      } catch (err) {
        showToast('Page status updated locally', 'info');
      }
    } else {
      showToast(`Page bot ${nextStatus ? 'Activated' : 'Paused'}`);
    }
  };

  /* Action: Administrative Bot Status Update (ACTIVE, INACTIVE, SUSPENDED) */
  const handleUpdatePageBotStatus = async (pageId, newBotStatus) => {
    const isActive = newBotStatus === 'ACTIVE';
    setPages(prev =>
      prev.map(p => (p.page_id === pageId ? { ...p, bot_status: newBotStatus, is_active: isActive } : p))
    );

    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('business_pages')
          .update({
            bot_status: newBotStatus,
            is_active: isActive,
            updated_at: new Date().toISOString()
          })
          .eq('page_id', pageId);
        showToast(`Page status changed to ${newBotStatus}!`);
      } catch (err) {
        showToast('Page status updated locally', 'info');
      }
    } else {
      showToast(`Page status changed to ${newBotStatus}!`);
    }
  };

  /* Action: Delete Page Connection */
  const handleDeletePage = async (pageId) => {
    setPages(prev => prev.filter(p => p.page_id !== pageId));

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('business_pages').delete().eq('page_id', pageId);
        showToast('Page disconnected from platform');
      } catch (err) {
        showToast('Page unhooked locally', 'info');
      }
    } else {
      showToast('Page unhooked locally');
    }
  };

  /* Action: Delete Global Order */
  const handleDeleteOrder = async (orderId) => {
    setOrders(prev => prev.filter(o => o.id !== orderId));

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('orders').delete().eq('id', orderId);
        showToast('Order permanently deleted from database');
      } catch (err) {
        console.error('Failed to delete order:', err);
        showToast('Order removed locally', 'info');
      }
    } else {
      showToast('Order removed locally');
    }
  };

  /* Action: Update Package Payment Verification Status & Sync User CRM + Global Orders */
  const handleUpdateTransactionStatus = async (txn, nextStatus) => {
    const statusOpt = TRANSACTION_STATUS_OPTIONS.find(o => o.value === nextStatus) || {
      value: nextStatus,
      label: nextStatus,
      orderLabel: nextStatus
    };

    /* 1. Update local transactions state */
    setTransactions(prev =>
      prev.map(t => (t.id === txn.id ? { ...t, status: nextStatus } : t))
    );

    /* 2. Update corresponding order in Global Orders & Leads state */
    setOrders(prev =>
      prev.map(o =>
        o.order_id === txn.order_id ? { ...o, order_status: statusOpt.orderLabel } : o
      )
    );

    const oidUpper = String(txn?.order_id || '').toUpperCase();
    const notesStr = String(txn?.notes || '');
    const isTopupTxn = oidUpper.startsWith('TOPUP-') || /TOKEN[_\s]TOPUP|Tokens:/i.test(notesStr);
    const isCustomPlanTxn = oidUpper.startsWith('CUSTOM-') || /\[CUSTOM_PLAN\]/i.test(notesStr);
    let customTxnCfg = null;
    if (isCustomPlanTxn) {
      const m = notesStr.match(/\[CUSTOM_PLAN\]\s*(\{[^|]+\})/);
      if (m) {
        try {
          customTxnCfg = JSON.parse(m[1]);
        } catch {
          customTxnCfg = null;
        }
      }
    }
    const topupMatch = notesStr.match(/Tokens\s*:\s*([0-9]+)/i);
    const topupTokens = topupMatch ? Number(topupMatch[1]) : 0;

    const planMeta = isCustomPlanTxn && customTxnCfg
      ? { planId: 'custom', planName: `Custom Plan (${customTxnCfg.pages || 5} Pages)`, maxPages: Number(customTxnCfg.pages) || 5 }
      : extractPlanFromTransaction(txn);
    const isApproved = nextStatus === 'CONFIRMED' || nextStatus === 'CONFIRMED_DELIVERED' || nextStatus === 'PAID';
    const isRejectedOrPending = nextStatus === 'REJECTED' || nextStatus === 'REFUNDED' || nextStatus === 'PENDING';
    const isYearlyTxn = /yearly/i.test(notesStr);
    const durationDays = isYearlyTxn ? 365 : 30;

    /* 3. Update local users CRM state */
    if (txn.user_id && !isTopupTxn) {
      const now = new Date();
      const expires = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
      setUsers(prev =>
        prev.map(u => {
          if (u.id !== txn.user_id) return u;
          if (isApproved) {
            return {
              ...u,
              plan_tier: planMeta.planId,
              max_pages: planMeta.maxPages,
              status: 'active',
              subscription_started_at: now.toISOString(),
              subscription_expires_at: expires.toISOString()
            };
          }
          if (isRejectedOrPending) {
            return {
              ...u,
              plan_tier: 'free',
              max_pages: 1
            };
          }
          return u;
        })
      );
    }

    /* 4. Sync all 3 tables (payment_transactions, orders, user_profiles / quota_usage) in Supabase */
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('payment_transactions')
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .eq('id', txn.id);

        if (txn.order_id) {
          await supabase
            .from('orders')
            .update({ order_status: statusOpt.orderLabel })
            .eq('order_id', txn.order_id);
        }

        if (txn.user_id) {
          if (isTopupTxn && isApproved && topupTokens > 0) {
            const targetUser = users.find(u => u.id === txn.user_id);
            const tierKey = String(targetUser?.plan_tier || 'free').toLowerCase();
            const tierDefaults = { free: 50000, starter: 500000, business: 2500000, agency: 10000000 };
            const settingKey = `quota_usage_${txn.user_id}`;
            let existingQuota = { messagesUsed: 0, tokensUsed: 0, postsUsed: 0, contactsUsed: 0 };
            try {
              const { data: qRow } = await supabase
                .from('platform_settings')
                .select('setting_value')
                .eq('setting_key', settingKey)
                .maybeSingle();
              if (qRow?.setting_value) {
                existingQuota = { ...existingQuota, ...JSON.parse(qRow.setting_value) };
              }
            } catch {
              /* use default */
            }
            const currentLimit = Number(existingQuota.customTokenLimit) || tierDefaults[tierKey] || 50000;
            const nextLimit = currentLimit + topupTokens;
            const updatedQuota = {
              ...existingQuota,
              customTokenLimit: nextLimit,
              updatedAt: new Date().toISOString()
            };
            const serialized = JSON.stringify(updatedQuota);
            await handleSaveSettings({ [settingKey]: serialized });
          } else if (!isTopupTxn) {
            const now = new Date();
            const expires = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
            if (isApproved) {
              await supabase
                .from('user_profiles')
                .update({
                  plan_tier: planMeta.planId,
                  max_pages: planMeta.maxPages,
                  status: 'active',
                  subscription_started_at: now.toISOString(),
                  subscription_expires_at: expires.toISOString(),
                  notes: `Verified ${planMeta.planName} | TrxID: ${txn.transaction_id}`,
                  updated_at: now.toISOString()
                })
                .eq('id', txn.user_id);

              if (isCustomPlanTxn && customTxnCfg) {
                await handleSaveSettings({
                  [`quota_usage_${txn.user_id}`]: JSON.stringify({
                    messagesUsed: 0,
                    tokensUsed: 0,
                    postsUsed: 0,
                    contactsUsed: 0,
                    customTokenLimit: Number(customTxnCfg.tokens) || 500000,
                    customMessageLimit: Number(customTxnCfg.messages) || 50000,
                    customPostLimit: Number(customTxnCfg.posts) || 20,
                    customContactLimit: Number(customTxnCfg.contacts) || 2500,
                    nextResetAt: expires.toISOString(),
                    updatedAt: now.toISOString()
                  }),
                  [`user_permissions_${txn.user_id}`]: JSON.stringify({
                    menus: ['overview', 'social-media', 'auto-post', 'api-integrations', 'ai-config', 'orders', 'simulator', 'profile'],
                    features: customTxnCfg.features || {}
                  })
                });
              }
            } else if (isRejectedOrPending) {
              await supabase
                .from('user_profiles')
                .update({
                  plan_tier: 'free',
                  max_pages: 1,
                  notes: `Payment Status: ${statusOpt.label} | TrxID: ${txn.transaction_id}`,
                  updated_at: now.toISOString()
                })
                .eq('id', txn.user_id);
            }
          }
        }

        showToast(
          isApproved
            ? isTopupTxn
              ? `Token Top-Up verified & +${topupTokens.toLocaleString()} AI tokens credited!`
              : `Payment verified (${statusOpt.orderLabel}) & ${planMeta.planName} activated for user!`
            : `Transaction & Global Order status updated to "${statusOpt.orderLabel}"`
        );
      } catch (err) {
        console.error('Failed to sync transaction verification:', err);
        showToast('Updated locally', 'info');
      }
    } else {
      showToast(`Status updated to ${statusOpt.orderLabel}`);
    }
  };

  /* Action: Add Manual Payment Transaction */
  const handleAddManualTransaction = async (newTxn) => {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('payment_transactions')
          .insert({ ...newTxn, created_at: new Date().toISOString() })
          .select();

        if (!error && data && data.length > 0) {
          setTransactions(prev => [data[0], ...prev]);
        } else {
          setTransactions(prev => [{ id: String(Date.now()), ...newTxn, created_at: new Date().toISOString() }, ...prev]);
        }
        showToast('Manual payment record added to verification ledger');
      } catch {
        setTransactions(prev => [{ id: String(Date.now()), ...newTxn, created_at: new Date().toISOString() }, ...prev]);
      }
    } else {
      setTransactions(prev => [{ id: String(Date.now()), ...newTxn, created_at: new Date().toISOString() }, ...prev]);
      showToast('Manual payment record added');
    }
  };

  /* Action: Delete Payment Transaction */
  const handleDeleteTransaction = async (txnId) => {
    setTransactions(prev => prev.filter(t => t.id !== txnId));
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('payment_transactions').delete().eq('id', txnId);
        showToast('Transaction deleted from ledger');
      } catch {
        showToast('Transaction removed locally', 'info');
      }
    }
  };

  /* Action: Sync AI System Prompt (and optionally Knowledge Base) across connected business_pages */
  const handleSyncPagesPrompt = async (targetPageId, systemPrompt, knowledgeBase, options = {}) => {
    const syncKnowledge = typeof options === 'object' ? Boolean(options.syncKnowledge) : false;
    const nowIso = new Date().toISOString();

    setPages(prev =>
      prev.map(p => {
        if (targetPageId !== 'ALL' && p.page_id !== targetPageId) return p;
        const shouldUpdateKb = targetPageId !== 'ALL' || syncKnowledge || !p.knowledge_base;
        return {
          ...p,
          system_prompt: systemPrompt,
          knowledge_base: shouldUpdateKb ? knowledgeBase : p.knowledge_base,
          updated_at: nowIso
        };
      })
    );

    if (isSupabaseConfigured()) {
      try {
        if (targetPageId === 'ALL') {
          const pageIds = pages.map(p => p.page_id).filter(Boolean);
          if (pageIds.length > 0) {
            if (syncKnowledge) {
              const { error } = await supabase
                .from('business_pages')
                .update({
                  system_prompt: systemPrompt,
                  knowledge_base: knowledgeBase,
                  updated_at: nowIso
                })
                .in('page_id', pageIds);
              if (error) throw error;
            } else {
              /* Update Master System Prompt on all pages without erasing client-uploaded Knowledge Base */
              const { error } = await supabase
                .from('business_pages')
                .update({
                  system_prompt: systemPrompt,
                  updated_at: nowIso
                })
                .in('page_id', pageIds);
              if (error) throw error;

              /* Backfill Master Knowledge Base ONLY for pages with empty knowledge_base */
              const emptyKbIds = pages.filter(p => !p.knowledge_base || !p.knowledge_base.trim()).map(p => p.page_id);
              if (emptyKbIds.length > 0 && knowledgeBase) {
                await supabase
                  .from('business_pages')
                  .update({ knowledge_base: knowledgeBase, updated_at: nowIso })
                  .in('page_id', emptyKbIds);
              }
            }
          }
        } else {
          const { error } = await supabase
            .from('business_pages')
            .update({
              system_prompt: systemPrompt,
              knowledge_base: knowledgeBase,
              updated_at: nowIso
            })
            .eq('page_id', targetPageId);
          if (error) throw error;
        }
        showToast(
          targetPageId === 'ALL'
            ? (syncKnowledge
              ? 'Master AI Prompt & Knowledge synced across all connected pages!'
              : 'Master AI Prompt Template synced across all pages (client knowledge files preserved)!')
            : 'Selected business page AI Prompt & Knowledge updated!'
        );
      } catch (err) {
        console.error('Failed to sync AI prompts to business_pages:', err);
        showToast('Saved locally; verify Supabase permissions if pages did not sync', 'info');
      }
    }
  };

  /* Action: Update full business_pages row from Admin AI & Flow A-to-Z Modal */
  const handleUpdatePageFullConfig = async (pageId, updates = {}) => {
    const nowIso = new Date().toISOString();
    const payload = { ...updates, updated_at: nowIso };
    setPages(prev => prev.map(p => (p.page_id === pageId ? { ...p, ...payload } : p)));
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('business_pages')
        .update(payload)
        .eq('page_id', pageId);
      if (error) throw error;
      showToast('Business page configuration updated & synced to database!');
    }
  };

  /* Action: Save Platform Master Settings (APIs and SMTP) */
  const handleSaveSettings = async (newSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));

    if (isSupabaseConfigured()) {
      try {
        const rows = Object.entries(newSettings).map(([key, val]) => ({
          setting_key: key,
          setting_value: val,
          updated_at: new Date().toISOString()
        }));

        const { error } = await supabase.from('platform_settings').upsert(rows, { onConflict: 'setting_key' });
        if (error) throw error;
        showToast('Master platform settings updated and persisted successfully');
      } catch (err) {
        console.error('Failed to persist settings:', err);
        showToast('Failed to save to Supabase: ' + (err.message || 'Check database permissions'), 'info');
      }
    } else {
      showToast('Master settings updated');
    }
  };

  const metrics = {
    totalUsers: users.length,
    totalPages: pages.length,
    totalOrders: orders.length
  };

  return (
    /* Fixed Super Admin Shell: Fixed Header & Sidebar, Independent Scrolling Content */
    <div className="h-[100dvh] bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden select-none">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex items-center space-x-2 px-4 py-3 rounded-xl bg-slate-900 border border-purple-500/40 text-purple-200 text-xs shadow-2xl shadow-purple-500/20 max-w-[calc(100vw-2rem)]">
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Master Top Header */}
      <AdminHeader
        adminUser={adminUser}
        settings={settings}
        isMobileSidebarOpen={mobileSidebarOpen}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
        onLogout={() => {
          setMobileSidebarOpen(false);
          setIsAuthModalOpen(true);
        }}
      />

      {/* Main Body with Fixed Sidebar + Scrollable View Content */}
      <div className="flex-1 flex overflow-hidden relative">
        <AdminSidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          unreadTabs={unreadTabs}
          isMobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          pendingPaymentsCount={
            ledgerVisited
              ? 0
              : transactions.filter(t => String(t.status || 'PENDING').toUpperCase() === 'PENDING').length
          }
        />

        <main className="flex-1 h-full overflow-y-auto p-4 sm:p-6 md:p-8 bg-gradient-to-b from-slate-950 via-slate-900/60 to-slate-950">
          <div className="max-w-7xl mx-auto space-y-5 sm:space-y-6">
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
              <div className="flex items-center space-x-2 text-xs text-slate-400 min-w-0">
                <span className="text-purple-400 font-semibold uppercase tracking-wider shrink-0">Console</span>
                <span className="shrink-0">/</span>
                <span className="text-slate-200 capitalize font-medium truncate">
                  {activeTab === 'pages'
                    ? 'Connected Apps'
                    : activeTab === 'payment_ledger'
                      ? 'Payment Verification & Ledger'
                      : activeTab.replace('_', ' ')}
                </span>
              </div>
              <button
                onClick={fetchData}
                disabled={loading}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs border border-slate-800 transition shrink-0"
                title="Sync database"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-purple-400 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync Live Data</span>
                <span className="sm:hidden">Sync</span>
              </button>
            </div>

            {/* Active Tab View Rendering */}
            {activeTab === 'overview' && (
              <OverviewMetrics
                users={users}
                pages={pages}
                orders={orders}
                transactions={transactions}
                settings={settings}
                onNavigateTab={handleSelectTab}
              />
            )}

            {activeTab === 'users' && (
              <UsersManager
                users={users}
                pages={pages}
                packages={packages}
                settings={settings}
                onSaveSettings={handleSaveSettings}
                onUpdateUserPlan={handleUpdateUserPlan}
                onUpdateUserStatus={handleUpdateUserStatus}
                onResetUserPassword={handleResetUserPassword}
                onDeleteUser={handleDeleteUser}
              />
            )}

            {activeTab === 'packages' && (
              <PackagesManager
                packages={packages}
                isLoading={!isAdminDataLoaded}
                users={users}
                settings={settings}
                onUpdatePackage={handleUpdatePackage}
                onSaveSettings={handleSaveSettings}
              />
            )}

            {activeTab === 'payment_ledger' && (
              <PaymentLedgerView
                transactions={transactions}
                users={users}
                onUpdateTransactionStatus={handleUpdateTransactionStatus}
                onAddManualTransaction={handleAddManualTransaction}
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeTab === 'payment_gateway' && (
              <PaymentGatewayManager />
            )}

            {activeTab === 'landing_cms' && (
              <LandingCMSManager
                settings={settings}
                onSaveSettings={handleSaveSettings}
              />
            )}

            {activeTab === 'pages' && (
              <PagesOversight
                pages={pages}
                users={users}
                settings={settings}
                onTogglePageStatus={handleTogglePageStatus}
                onUpdatePageBotStatus={handleUpdatePageBotStatus}
                onDeletePage={handleDeletePage}
              />
            )}

            {activeTab === 'ai_agents' && (
              <AdminAIAgentsManager
                pages={pages}
                users={users}
                settings={settings}
                onSaveSettings={handleSaveSettings}
                onSyncPagesPrompt={handleSyncPagesPrompt}
                onUpdatePageConfig={handleUpdatePageFullConfig}
              />
            )}

            {activeTab === 'orders' && (
              <GlobalOrdersView
                orders={orders}
                users={users}
                pages={pages}
                onDeleteOrder={handleDeleteOrder}
              />
            )}

            {activeTab === 'settings' && (
              <SystemSettings
                settings={settings}
                onSaveSettings={handleSaveSettings}
              />
            )}

            {activeTab === 'staff' && (
              <StaffAccessManager
                users={users}
                settings={settings}
                onSaveSettings={handleSaveSettings}
                onRefreshUsers={fetchData}
              />
            )}

            {activeTab === 'smtp' && (
              <AdminProfileSmtp
                adminUser={adminUser}
                settings={settings}
                onSaveSettings={handleSaveSettings}
              />
            )}
          </div>
        </main>
      </div>

      {/* Admin Authentication Modal */}
      <AdminAuthModal
        isOpen={isAuthModalOpen}
        settings={settings}
        onAuthSuccess={(profile) => {
          setAdminUser(profile);
          setIsAuthModalOpen(false);
          fetchData();
          showToast(`Logged in as Super Admin: ${profile.email}`);
        }}
      />
    </div>
  );
}
