import React, { useEffect } from 'react';
import { 
  LayoutDashboard, 
  Share2, 
  CalendarClock,
  KeyRound, 
  FileSpreadsheet, 
  ShoppingBag, 
  MessageSquareCode, 
  UserCheck,
  LifeBuoy,
  X 
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  setActiveTab,
  ordersCount = 0,
  allowedMenus = null,
  userProfile = null,
  isMobileOpen = false,
  onCloseMobile
}) {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'social-media', label: 'Social Media', icon: Share2 },
    { id: 'auto-post', label: 'Auto Post & Scheduler', icon: CalendarClock },
    { id: 'api-integrations', label: 'Google Drive & AI Keys', icon: KeyRound },
    { id: 'ai-config', label: 'Business & Sheets AI', icon: FileSpreadsheet },
    { id: 'orders', label: 'Orders & Leads', icon: ShoppingBag, badge: ordersCount > 0 ? ordersCount : null },
    { id: 'simulator', label: 'Chat Simulator', icon: MessageSquareCode },
    { id: 'profile', label: 'Profile & Subscription', icon: UserCheck },
  ].filter((item) => !Array.isArray(allowedMenus) || allowedMenus.includes(item.id));

  useEffect(() => {
    if (!isMobileOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && onCloseMobile) onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const handleSelectNav = (tabId) => {
    setActiveTab(tabId);
    if (onCloseMobile) onCloseMobile();
  };

  const renderSidebarContent = (isDrawer = false) => (
    <aside
      className={`${
        isDrawer ? 'w-72 max-w-[82vw] shadow-2xl' : 'w-64'
      } border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col justify-between shrink-0 h-full select-none`}
    >
      {/* Mobile Drawer Top Header */}
      {isDrawer && (
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Dashboard Navigation
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close dashboard menu"
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scrollable Nav Item List (if items grow) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        <p className="px-3 py-2 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
          Management
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelectNav(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Permanently Fixed Bottom Card */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-900 shrink-0">
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-1">
            <LifeBuoy className="w-4 h-4" />
            <span>Need Help Configuring?</span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-normal">
            Configure your page tokens in Social Media and grab webhook endpoints from Social Media APIs.
          </p>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        {renderSidebarContent(false)}
      </div>

      {/* Mobile Slide-Over Drawer (< md) */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard Navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full animate-fade-in">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
