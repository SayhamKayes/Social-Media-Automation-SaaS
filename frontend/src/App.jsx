import React, { useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import Navbar from './components/landing/Navbar';
import Hero from './components/landing/Hero';
import Features from './components/landing/Features';
import HowItWorks from './components/landing/HowItWorks';
import Pricing from './components/landing/Pricing';
import WorkflowShowcase from './components/landing/WorkflowShowcase';
import PaymentGatewaysSection from './components/landing/PaymentGatewaysSection';
import FAQSection from './components/landing/FAQSection';
import ContactCTASection from './components/landing/ContactCTASection';
import Footer from './components/landing/Footer';
import BackToTop from './components/landing/BackToTop';
import AuthModal from './components/auth/AuthModal';

import AdminNavbar from './components/admin/AdminNavbar';
import Sidebar from './components/admin/Sidebar';
import DashboardOverview from './components/admin/DashboardOverview';
import SocialMediaManager from './components/admin/SocialMediaManager';
import AutoPostScheduler from './components/admin/AutoPostScheduler';
import ApiIntegrations from './components/admin/ApiIntegrations';
import AIAgentConfig from './components/admin/AIAgentConfig';
import OrdersManager from './components/admin/OrdersManager';
import TestChatSimulator from './components/admin/TestChatSimulator';
import UserProfile from './components/admin/UserProfile';
import SubscriptionCheckoutModal from './components/checkout/SubscriptionCheckoutModal';
import CustomPlanBuilderModal from './components/checkout/CustomPlanBuilderModal';

import { supabase, isSupabaseConfigured } from './lib/supabaseClient';
import { fetchSupabaseQuotaUsage } from './lib/knowledgeLibrary';
import {
  DEFAULT_LANDING_CONFIG,
  DEFAULT_PAYMENT_GATEWAYS,
  DEFAULT_PACKAGES,
  DEFAULT_PRICING_DISPLAY_CONFIG,
  getCachedPackages,
  getCachedSiteConfig,
  resolveUserPermissions,
  fetchLivePackages,
  fetchLiveSiteAndPaymentConfig
} from './lib/landingContent';

export default function App() {
  /* Check initial path on page load (/dashboard or /admin) */
  const isDashboardPath = () => {
    return window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin');
  };

  const [currentView, setCurrentView] = useState(isDashboardPath() ? 'dashboard' : 'landing');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      const stored = localStorage.getItem('color-scheme');
      if (stored === 'light' || stored === 'dark') return stored;
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta?.content === 'light' || meta?.content === 'dark') return meta.content;
    } catch {
      /* ignore */
    }
    return 'dark';
  });

  const applyThemeDom = (nextTheme) => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', nextTheme);
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  useEffect(() => {
    applyThemeDom(theme);
  }, [theme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'color-scheme' && (e.newValue === 'light' || e.newValue === 'dark')) {
        setTheme(e.newValue);
        applyThemeDom(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleToggleTheme = (event) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const commitUpdate = () => {
      try {
        localStorage.setItem('color-scheme', nextTheme);
      } catch {
        /* ignore */
      }
      flushSync(() => setTheme(nextTheme));
      applyThemeDom(nextTheme);
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reducedMotion) {
      commitUpdate();
      return;
    }

    const rect = event?.currentTarget?.getBoundingClientRect?.();
    const x = event?.clientX && event.clientX > 0
      ? event.clientX
      : rect
        ? rect.left + rect.width / 2
        : window.innerWidth - 48;
    const y = event?.clientY && event.clientY > 0
      ? event.clientY
      : rect
        ? rect.top + rect.height / 2
        : 40;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );
    document.documentElement.style.setProperty('--vt-x', `${x}px`);
    document.documentElement.style.setProperty('--vt-y', `${y}px`);
    document.documentElement.style.setProperty('--vt-r', `${maxRadius}px`);

    document.startViewTransition(commitUpdate);
  };
  const [activeAdminTab, setActiveAdminTab] = useState('overview');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signup');
  const [selectedPlanForAuth, setSelectedPlanForAuth] = useState('free');
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isCustomBuilderOpen, setIsCustomBuilderOpen] = useState(false);
  const [customBuilderContext, setCustomBuilderContext] = useState({
    billingCycle: 'monthly',
    selectedCurrency: 'BDT'
  });
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState({
    plan_tier: 'free',
    max_pages: 1,
    role: 'user',
    status: 'active'
  });

  /* Data states */
  const [pages, setPages] = useState([]);
  const [orders, setOrders] = useState([]);

  /* Global Admin-Controlled Live Config (Initialized from live cache to avoid hardcoded flashes) */
  const initialCachedSite = getCachedSiteConfig();
  const initialCachedPkgs = getCachedPackages();
  const [landingConfig, setLandingConfig] = useState(() => initialCachedSite?.landingConfig || DEFAULT_LANDING_CONFIG);
  const [paymentGateways, setPaymentGateways] = useState(() => initialCachedSite?.paymentGateways || DEFAULT_PAYMENT_GATEWAYS);
  const [livePackages, setLivePackages] = useState(() => initialCachedPkgs || DEFAULT_PACKAGES);
  const [pricingDisplayConfig, setPricingDisplayConfig] = useState(() => initialCachedSite?.pricingDisplayConfig || DEFAULT_PRICING_DISPLAY_CONFIG);
  const [isLiveConfigLoaded, setIsLiveConfigLoaded] = useState(() => !isSupabaseConfigured() || Boolean(initialCachedPkgs));
  const [rawUserPermissions, setRawUserPermissions] = useState(null);

  /* Load & subscribe to live public site config, packages & payment gateways across ALL browsers */
  useEffect(() => {
    const refreshPublicState = async () => {
      const [pkgs, siteData] = await Promise.all([
        fetchLivePackages(),
        fetchLiveSiteAndPaymentConfig()
      ]);
      if (pkgs) setLivePackages(pkgs);
      if (siteData?.landingConfig) setLandingConfig(siteData.landingConfig);
      if (siteData?.paymentGateways) setPaymentGateways(siteData.paymentGateways);
      if (siteData?.pricingDisplayConfig) setPricingDisplayConfig(siteData.pricingDisplayConfig);
      setIsLiveConfigLoaded(true);
    };

    refreshPublicState();

    const handleVisibilityRefresh = () => {
      if (document.visibilityState === 'visible') {
        refreshPublicState();
      }
    };
    window.addEventListener('focus', refreshPublicState);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);

    if (!isSupabaseConfigured()) {
      return () => {
        window.removeEventListener('focus', refreshPublicState);
        document.removeEventListener('visibilitychange', handleVisibilityRefresh);
      };
    }

    const publicChannel = supabase
      .channel('realtime:public_site_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'subscription_packages' }, () => {
        fetchLivePackages().then((pkgs) => pkgs && setLivePackages(pkgs));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings' }, () => {
        fetchLivePackages().then((pkgs) => pkgs && setLivePackages(pkgs));
        fetchLiveSiteAndPaymentConfig().then((siteData) => {
          if (siteData?.landingConfig) setLandingConfig(siteData.landingConfig);
          if (siteData?.paymentGateways) setPaymentGateways(siteData.paymentGateways);
          if (siteData?.pricingDisplayConfig) setPricingDisplayConfig(siteData.pricingDisplayConfig);
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_settings' }, () => {
        fetchLiveSiteAndPaymentConfig().then((siteData) => {
          if (siteData?.paymentGateways) setPaymentGateways(siteData.paymentGateways);
        });
      })
      .subscribe();

    return () => {
      window.removeEventListener('focus', refreshPublicState);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
      supabase.removeChannel(publicChannel);
    };
  }, []);

  /* Dynamically update browser document title and meta tags from Admin Landing CMS */
  useEffect(() => {
    if (landingConfig?.brand?.siteTitle) {
      const nextTitle = landingConfig.brand.siteTitle;
      document.title = nextTitle;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute('content', nextTitle);
      const twTitle = document.querySelector('meta[name="twitter:title"]');
      if (twTitle) twTitle.setAttribute('content', nextTitle);
    }
    const brandName = `${landingConfig?.brand?.firstWord || 'SKz'}${landingConfig?.brand?.accentWord && landingConfig?.brand?.accentWord !== 'BOT' ? ' ' : ''}${landingConfig?.brand?.accentWord || 'BOT'}`.trim();
    if (brandName) {
      const appNameMeta = document.querySelector('meta[name="application-name"]');
      if (appNameMeta) appNameMeta.setAttribute('content', brandName);
      const ogSite = document.querySelector('meta[property="og:site_name"]');
      if (ogSite) ogSite.setAttribute('content', brandName);
    }
  }, [landingConfig?.brand?.siteTitle, landingConfig?.brand?.firstWord, landingConfig?.brand?.accentWord]);

  /* URL Path Synchronizer helper */
  const navigateTo = (view) => {
    setCurrentView(view);
    if (view === 'dashboard') {
      window.history.pushState({ view: 'dashboard' }, '', '/dashboard');
    } else {
      window.history.pushState({ view: 'landing' }, '', '/');
    }
  };

  /* Listen to browser Back/Forward buttons */
  useEffect(() => {
    const handlePopState = () => {
      if (isDashboardPath()) {
        setCurrentView('dashboard');
      } else {
        setCurrentView('landing');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  /* Check Supabase Auth state on mount */
  useEffect(() => {
    if (isSupabaseConfigured()) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setUser(session.user);
          loadUserData(session.user.id);
        } else {
          loadMockData();
          if (isDashboardPath()) {
            setIsAuthModalOpen(true);
            setAuthMode('login');
          }
        }
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setUser(session.user);
          loadUserData(session.user.id);
        } else {
          setUser(null);
          loadMockData();
        }
      });

      const onFocusRefresh = () => {
        supabase.auth.getSession().then(({ data: { session } }) => {
          if (session?.user) {
            loadUserData(session.user.id);
          }
        });
      };
      window.addEventListener('focus', onFocusRefresh);

      return () => {
        window.removeEventListener('focus', onFocusRefresh);
        subscription?.unsubscribe();
      };
    } else {
      loadMockData();
    }
  }, []);

  const loadMockData = () => {
    setUserProfile({
      plan_tier: 'free',
      max_pages: 1,
      role: 'user',
      status: 'active'
    });
    setPages([]);
    setOrders([]);
  };

  const loadUserData = async (userId) => {
    try {
      /* Load user profile and subscription tier */
      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (profileData) {
        setUserProfile(profileData);
      } else {
        setUserProfile({
          id: userId,
          plan_tier: 'free',
          max_pages: 1,
          role: 'user',
          status: 'active'
        });
      }

      /* Load Admin per-user menu & feature overrides if configured */
      try {
        const { data: permRow } = await supabase
          .from('platform_settings')
          .select('setting_value')
          .eq('setting_key', `user_permissions_${userId}`)
          .maybeSingle();
        setRawUserPermissions(permRow?.setting_value || null);
      } catch {
        setRawUserPermissions(null);
      }

      /* Load business pages */
      const { data: pagesData } = await supabase
        .from('business_pages')
        .select('*')
        .eq('user_id', userId);

      const loadedPages = pagesData || [];
      setPages(loadedPages);

      /* Load orders belonging to user_id OR any of the user's connected page_ids */
      const pageIdList = loadedPages.map(p => p.page_id).filter(Boolean);
      let rawOrders = [];

      const { data: userOrders } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (userOrders) {
        rawOrders = [...userOrders];
      }

      if (pageIdList.length > 0) {
        const { data: pageOrders } = await supabase
          .from('orders')
          .select('*')
          .in('page_id', pageIdList)
          .order('created_at', { ascending: false });

        if (pageOrders) {
          const existingIds = new Set(rawOrders.map(o => o.id || o.order_id));
          pageOrders.forEach(po => {
            if (!existingIds.has(po.id || po.order_id)) {
              rawOrders.push(po);
            }
          });
        }
      }

      /* Filter out platform signup/subscription rows & any legacy Chat Simulator test rows so Orders & Leads stays 100% real */
      const storeOrders = rawOrders.filter(o => {
        const oid = String(o.order_id || '').toUpperCase();
        const addons = String(o.selected_addons || '').trim();
        const chan = String(o.channel || '').trim();
        if (oid.startsWith('SIGNUP-') || oid.startsWith('SUB-')) return false;
        if (chan === 'Chat Simulator' || addons === 'Chat Simulator') return false;
        if (oid.startsWith('ORD-') && !o.sender_id && !addons && !o.email) return false;
        return true;
      });

      setOrders(storeOrders);
    } catch (err) {
      console.warn("Could not fetch Supabase data:", err);
      setPages([]);
      setOrders([]);
    }
  };

  /* Real-time subscription so Secured Orders, Revenue, and Plan status update instantaneously */
  useEffect(() => {
    if (!isSupabaseConfigured() || !user?.id) return;

    const channel = supabase
      .channel(`realtime:client_${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        loadUserData(user.id);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'business_pages' }, () => {
        loadUserData(user.id);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_profiles', filter: `id=eq.${user.id}` }, () => {
        loadUserData(user.id);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings' }, (payload) => {
        if (payload?.new?.setting_key === `quota_usage_${user.id}`) {
          fetchSupabaseQuotaUsage(user.id).then((fresh) => {
            window.dispatchEvent(new CustomEvent('saas-quota-updated', { detail: { userId: user.id, usage: fresh } }));
          });
        }
        if (payload?.new?.setting_key === `user_permissions_${user.id}`) {
          setRawUserPermissions(payload.new.setting_value || null);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const handleOpenAuth = (mode = 'signup', planId = 'free') => {
    setAuthMode(mode);
    setSelectedPlanForAuth(planId);
    setIsAuthModalOpen(true);
  };

  const handleOpenCheckout = (plan) => {
    setCheckoutPlan(plan);
    setIsCheckoutOpen(true);
  };

  const handleCheckoutSuccess = async () => {
    if (user && isSupabaseConfigured()) {
      await loadUserData(user.id);
      const freshUsage = await fetchSupabaseQuotaUsage(user.id);
      window.dispatchEvent(new CustomEvent('saas-quota-updated', { detail: { userId: user.id, usage: freshUsage } }));
    } else if (checkoutPlan && !checkoutPlan.isTokenTopup) {
      const now = new Date();
      const durationDays = checkoutPlan.billingCycle === 'yearly' ? 365 : 30;
      const expires = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
      setUserProfile(prev => ({
        ...prev,
        plan_tier: checkoutPlan.id,
        max_pages: checkoutPlan.pages_allowed || checkoutPlan.pages || 1,
        status: 'active',
        subscription_started_at: now.toISOString(),
        subscription_expires_at: expires.toISOString()
      }));
    }
    setIsCheckoutOpen(false);
    setCheckoutPlan(null);
  };

  const handleOpenCustomPlan = (ctx = {}) => {
    setCustomBuilderContext({
      billingCycle: ctx?.billingCycle === 'yearly' ? 'yearly' : (pricingDisplayConfig?.defaultBilling || 'monthly'),
      selectedCurrency: ctx?.selectedCurrency || pricingDisplayConfig?.defaultCurrency || 'BDT'
    });
    setIsCustomBuilderOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser, pendingCustomPlan = null) => {
    setUser(authenticatedUser);
    navigateTo('dashboard');
    if (isSupabaseConfigured()) {
      loadUserData(authenticatedUser.id);
    }
    if (pendingCustomPlan) {
      setIsCustomBuilderOpen(false);
      setCheckoutPlan(pendingCustomPlan);
      setIsCheckoutOpen(true);
      return;
    }
    if (checkoutPlan && checkoutPlan.id !== 'free') {
      setIsCheckoutOpen(true);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    setUser(null);
    navigateTo('landing');
  };

  /* Subscription Upgrade Handler */
  const handleUpdateSubscription = async (newPlanId, newMaxPages) => {
    setUserProfile(prev => ({
      ...prev,
      plan_tier: newPlanId,
      max_pages: newMaxPages
    }));

    if (isSupabaseConfigured() && user) {
      try {
        await supabase
          .from('user_profiles')
          .update({
            plan_tier: newPlanId,
            max_pages: newMaxPages,
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);
      } catch (err) {
        console.error('Subscription update error:', err);
      }
    }
  };

  /* Business Page Operations with Plan Quota & Expiry Guard */
  const handleSavePage = async (pageData) => {
    const isNew = !pages.some(p => p.page_id === pageData.page_id);
    const maxAllowed = Number(userProfile?.max_pages) || 1;

    /* Enforce 30-day Free Trial & Subscription expiration check */
    const startedAt = userProfile?.subscription_started_at 
      ? new Date(userProfile.subscription_started_at)
      : userProfile?.created_at 
        ? new Date(userProfile.created_at)
        : new Date();
    const expiresAt = userProfile?.subscription_expires_at 
      ? new Date(userProfile.subscription_expires_at) 
      : new Date(startedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
    const isExpired = new Date() > expiresAt;
    const isFree = (userProfile?.plan_tier || 'free').toLowerCase() === 'free';

    if (isExpired) {
      throw new Error(isFree 
        ? 'Your 1-Month Free Trial has expired. Please upgrade and pay for a package to connect pages and activate automated bot services.'
        : 'Your 30-Day Subscription has expired. Please renew your plan to connect or update pages.');
    }

    /* Enforce quota check if adding a new page */
    if (isNew && pages.length >= maxAllowed) {
      throw new Error(`Quota Reached: Your current ${userProfile?.plan_tier?.toUpperCase() || 'FREE'} plan allows a maximum of ${maxAllowed} connected account(s). Please upgrade to connect more.`);
    }

    if (isSupabaseConfigured() && user) {
      let enrichedPageData = { ...pageData };

      /* Auto-inherit Master AI System Prompt & Knowledge Base from Admin AI Agents when connecting a new page */
      if (isNew) {
        try {
          const { data: masterSettings } = await supabase
            .from('platform_settings')
            .select('setting_key, setting_value')
            .in('setting_key', ['master_ai_system_prompt', 'master_ai_knowledge_base']);

          if (masterSettings && masterSettings.length > 0) {
            const promptRow = masterSettings.find(s => s.setting_key === 'master_ai_system_prompt');
            const kbRow = masterSettings.find(s => s.setting_key === 'master_ai_knowledge_base');
            if (promptRow?.setting_value) enrichedPageData.system_prompt = promptRow.setting_value;
            if (kbRow?.setting_value) enrichedPageData.knowledge_base = kbRow.setting_value;
          }
        } catch (err) {
          console.warn('Could not inherit master AI agent defaults:', err);
        }
      }

      const { data, error } = await supabase
        .from('business_pages')
        .upsert({
          ...enrichedPageData,
          user_id: user.id,
          updated_at: new Date().toISOString()
        })
        .select();

      if (error) throw error;
      setPages((prev) => {
        const index = prev.findIndex(p => p.page_id === pageData.page_id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = data[0];
          return updated;
        }
        return [data[0], ...prev];
      });
    } else {
      setPages((prev) => {
        const index = prev.findIndex(p => p.page_id === pageData.page_id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...pageData };
          return updated;
        }
        return [pageData, ...prev];
      });
    }
  };

  const handleDeletePage = async (pageId) => {
    if (isSupabaseConfigured() && user) {
      const { error } = await supabase
        .from('business_pages')
        .delete()
        .eq('page_id', pageId);

      if (error) throw error;
    }
    setPages((prev) => prev.filter(p => p.page_id !== pageId));
  };

  const handleAddOrder = async (newOrderData) => {
    if (isSupabaseConfigured() && user) {
      try {
        const dbPayload = {
          user_id: user.id,
          page_id: newOrderData.page_id || pages[0]?.page_id || null,
          order_id: newOrderData.order_id,
          customer_name: newOrderData.customer_name,
          phone_number: newOrderData.phone_number,
          email: newOrderData.email || null,
          selected_package: newOrderData.selected_package,
          selected_addons: newOrderData.selected_addons || null,
          total_amount_bdt: Number(newOrderData.total_amount_bdt) || 0,
          order_status: newOrderData.order_status || 'Confirmed',
          customer_requirements: newOrderData.customer_requirements || null
        };

        const { data, error } = await supabase
          .from('orders')
          .insert(dbPayload)
          .select();

        if (!error && data && data.length > 0) {
          setOrders((prev) => [{ ...data[0], channel: newOrderData.channel }, ...prev]);
          return;
        }
      } catch (err) {
        console.warn('Order insert notice:', err);
      }
    }
    setOrders((prev) => [{ id: `ord_${Date.now()}`, ...newOrderData }, ...prev]);
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId || o.order_id === orderId
          ? { ...o, order_status: newStatus }
          : o
      )
    );

    if (isSupabaseConfigured() && user) {
      try {
        await supabase
          .from('orders')
          .update({ order_status: newStatus })
          .or(`id.eq.${orderId},order_id.eq.${orderId}`);
      } catch (err) {
        console.warn('Update order status notice:', err);
      }
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (isSupabaseConfigured() && user) {
      try {
        const { error } = await supabase
          .from('orders')
          .delete()
          .eq('id', orderId);
        if (error) console.error('Order deletion error:', error);
      } catch (err) {
        console.error('Delete order failed:', err);
      }
    }
    setOrders((prev) => prev.filter(o => o.id !== orderId && o.order_id !== orderId));
  };

  const handleUpdatePageConfig = async (pageId, configUpdates) => {
    if (isSupabaseConfigured() && user) {
      const { data, error } = await supabase
        .from('business_pages')
        .update(configUpdates)
        .eq('page_id', pageId)
        .select();

      if (error) throw error;
      setPages((prev) => prev.map(p => p.page_id === pageId ? { ...p, ...configUpdates } : p));
    } else {
      setPages((prev) => prev.map(p => p.page_id === pageId ? { ...p, ...configUpdates } : p));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col font-sans select-none transition-colors duration-200">
      {currentView === 'landing' ? (
        <>
          <Navbar
            user={user}
            brand={landingConfig.brand}
            showFaqNav={landingConfig.faq?.visible !== false && (landingConfig.faq?.items?.length ?? 0) > 0}
            faqNavLabel={landingConfig.faq?.navLabel || 'FAQ'}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onOpenAuth={(mode) => handleOpenAuth(mode, 'free')}
            onGoToDashboard={() => navigateTo('dashboard')}
          />
          <main className="flex-grow">
            <Hero
              heroConfig={landingConfig.hero}
              onGetStarted={() => user ? navigateTo('dashboard') : handleOpenAuth('signup', 'free')}
            />
            <Pricing
              user={user}
              userProfile={userProfile}
              livePackages={livePackages}
              isLiveConfigLoaded={isLiveConfigLoaded}
              pricingConfig={landingConfig.pricing}
              pricingDisplayConfig={pricingDisplayConfig}
              onGoToDashboard={() => navigateTo('dashboard')}
              onOpenCustomPlan={handleOpenCustomPlan}
              onSelectPlan={(selectedTier, isCurrentPlan) => {
                if (isCurrentPlan) {
                  navigateTo('dashboard');
                  return;
                }
                if (selectedTier.id === 'free') {
                  if (user) {
                    navigateTo('dashboard');
                  } else {
                    handleOpenAuth('signup', 'free');
                  }
                } else {
                  if (user) {
                    handleOpenCheckout(selectedTier);
                  } else {
                    setCheckoutPlan(selectedTier);
                    handleOpenAuth('signup', selectedTier.id);
                  }
                }
              }}
            />
            <WorkflowShowcase />
            <Features featuresConfig={landingConfig.features} />
            <PaymentGatewaysSection
              paymentSectionConfig={landingConfig.paymentSection}
              paymentGateways={paymentGateways}
            />
            <HowItWorks howConfig={landingConfig.howItWorks} />
            <FAQSection faqConfig={landingConfig.faq} />
            <ContactCTASection
              contactConfig={landingConfig.contactCta}
              onGetStarted={() => user ? navigateTo('dashboard') : handleOpenAuth('signup', 'free')}
            />
          </main>
          <Footer
            footerConfig={landingConfig.footer}
            showFaqNav={landingConfig.faq?.visible !== false && (landingConfig.faq?.items?.length ?? 0) > 0}
            theme={theme}
          />
          <BackToTop />
        </>
      ) : (
        /* Fixed Client Dashboard Shell: Fixed Sidebar + Full Width Smooth Scrolling Right Panel */
        <div className="h-[100dvh] flex flex-col bg-slate-100 dark:bg-slate-950 overflow-hidden">
          <AdminNavbar
            user={user}
            userProfile={userProfile}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            isMobileSidebarOpen={mobileSidebarOpen}
            onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
            onLogout={handleLogout}
            onGoToLanding={() => {
              setMobileSidebarOpen(false);
              navigateTo('landing');
            }}
          />
          <div className="flex flex-1 overflow-hidden relative">
            <Sidebar
              activeTab={activeAdminTab}
              setActiveTab={setActiveAdminTab}
              ordersCount={orders.length}
              allowedMenus={resolveUserPermissions(userProfile?.plan_tier, rawUserPermissions).menus}
              userProfile={userProfile}
              isMobileOpen={mobileSidebarOpen}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
            <main className="flex-1 h-full overflow-y-auto p-4 sm:p-6 md:p-8 bg-slate-50 dark:bg-slate-950">
              <div className="w-full max-w-7xl mx-auto space-y-6">
                {!isLiveConfigLoaded ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 py-4">
                    {[1, 2, 3, 4].map((idx) => (
                      <div key={idx} className="h-36 rounded-2xl bg-slate-900/70 border border-slate-800 animate-pulse" />
                    ))}
                  </div>
                ) : (() => {
                  const userPerms = resolveUserPermissions(userProfile?.plan_tier, rawUserPermissions);
                  const visibleTab = userPerms.menus.includes(activeAdminTab)
                    ? activeAdminTab
                    : (userPerms.menus[0] || 'overview');
                  return (
                    <>
                      {visibleTab === 'overview' && (
                        <DashboardOverview
                          pages={pages}
                          orders={orders}
                          userProfile={userProfile}
                          livePackages={livePackages}
                          pricingDisplayConfig={pricingDisplayConfig}
                          userPermissions={userPerms}
                          onOpenCheckout={handleOpenCheckout}
                          onNavigate={setActiveAdminTab}
                        />
                      )}
                      {visibleTab === 'social-media' && (
                        <SocialMediaManager
                          pages={pages}
                          userProfile={userProfile}
                          livePackages={livePackages}
                          userPermissions={userPerms}
                          onSavePage={handleSavePage}
                          onDeletePage={handleDeletePage}
                          onUpgradePlan={() => setActiveAdminTab('profile')}
                        />
                      )}
                      {visibleTab === 'auto-post' && (
                        <AutoPostScheduler
                          pages={pages}
                          userProfile={userProfile}
                          livePackages={livePackages}
                          userPermissions={userPerms}
                          onUpgradePlan={() => setActiveAdminTab('profile')}
                          onOpenIntegrations={() => setActiveAdminTab('api-integrations')}
                        />
                      )}
                      {visibleTab === 'api-integrations' && (
                        <ApiIntegrations
                          pages={pages}
                          userProfile={userProfile}
                          userPermissions={userPerms}
                          onUpgradePlan={() => setActiveAdminTab('profile')}
                        />
                      )}
                      {visibleTab === 'ai-config' && (
                        <AIAgentConfig
                          pages={pages}
                          userProfile={userProfile}
                          onUpdatePageConfig={handleUpdatePageConfig}
                          onUpgradePlan={() => setActiveAdminTab('profile')}
                        />
                      )}
                      {visibleTab === 'orders' && (
                        <OrdersManager
                          orders={orders}
                          pages={pages}
                          userProfile={userProfile}
                          userPermissions={userPerms}
                          onAddOrder={handleAddOrder}
                          onUpdateOrderStatus={handleUpdateOrderStatus}
                          onDeleteOrder={handleDeleteOrder}
                        />
                      )}
                      {visibleTab === 'simulator' && (
                        <TestChatSimulator
                          pages={pages}
                          selectedPage={pages[0]}
                          userProfile={userProfile}
                          livePackages={livePackages}
                          onUpgradePlan={() => setActiveAdminTab('profile')}
                        />
                      )}
                      {visibleTab === 'profile' && (
                        <UserProfile
                          user={user}
                          userProfile={userProfile}
                          pages={pages}
                          livePackages={livePackages}
                          pricingDisplayConfig={pricingDisplayConfig}
                          onUpdateSubscription={handleUpdateSubscription}
                          onOpenCheckout={handleOpenCheckout}
                          onOpenCustomPlan={handleOpenCustomPlan}
                          onNavigateLandingPricing={() => navigateTo('landing')}
                        />
                      )}
                    </>
                  );
                })()}
              </div>
            </main>
          </div>
        </div>
      )}

      {/* Custom Plan Interactive Builder & Live Pricing Calculator Popup */}
      <CustomPlanBuilderModal
        isOpen={isCustomBuilderOpen}
        user={user}
        pricingDisplayConfig={pricingDisplayConfig}
        initialBillingCycle={customBuilderContext.billingCycle}
        initialCurrency={customBuilderContext.selectedCurrency}
        onClose={() => setIsCustomBuilderOpen(false)}
        onAuthSuccess={(authedUser, customPlanPayload) => handleAuthSuccess(authedUser, customPlanPayload)}
        onProceedCheckout={(customPlanPayload) => {
          setIsCustomBuilderOpen(false);
          handleOpenCheckout(customPlanPayload);
        }}
      />

      {/* Subscription Checkout & Payment Gateway Modal */}
      <SubscriptionCheckoutModal
        isOpen={isCheckoutOpen}
        plan={checkoutPlan}
        user={user}
        paymentGateways={paymentGateways}
        pricingDisplayConfig={pricingDisplayConfig}
        onClose={() => {
          setIsCheckoutOpen(false);
          setCheckoutPlan(null);
        }}
        onPaymentSuccess={handleCheckoutSuccess}
      />

      {/* Auth Modal with Plan Preselection and Forgot Password */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authMode}
        initialPlan={selectedPlanForAuth}
        livePackages={livePackages}
        onOpenCustomPlan={() => handleOpenCustomPlan()}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
