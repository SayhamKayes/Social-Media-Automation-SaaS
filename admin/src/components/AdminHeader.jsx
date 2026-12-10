import React from 'react';
import { 
  Crown, 
  LogOut, 
  ExternalLink,
  Layers,
  Menu,
  X
} from 'lucide-react';

export default function AdminHeader({
  adminUser,
  settings = {},
  isMobileSidebarOpen = false,
  onToggleMobileSidebar,
  onLogout
}) {
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1'));

  const clientPortalUrl =
    (settings?.live_client_host_url && settings.live_client_host_url.trim()) ||
    import.meta.env.VITE_CLIENT_PORTAL_URL ||
    (isLocalHost ? 'http://localhost:3000' : 'https://skzbot.vercel.app');

  return (
    <header className="h-14 sm:h-16 border-b border-purple-900/30 bg-slate-950/90 backdrop-blur-md sticky top-0 z-30 px-3 sm:px-6 flex items-center justify-between gap-2 select-none shrink-0">
      <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
        {onToggleMobileSidebar && (
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-label={isMobileSidebarOpen ? 'Close admin navigation menu' : 'Open admin navigation menu'}
            aria-expanded={isMobileSidebarOpen}
            className="md:hidden w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 flex items-center justify-center shrink-0 transition"
          >
            {isMobileSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        )}

        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-600/30 shrink-0">
          <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
              SKzBOT Master Console
            </h1>
            <span className="hidden sm:inline-flex text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
              Super Admin
            </span>
          </div>
          <p className="hidden sm:block text-[11px] text-slate-400 truncate">
            Enterprise Multi-Tenant Infrastructure Manager
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
        {/* Engine Status Clean Indicator */}
        <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Engine Status: Online</span>
        </div>

        {/* Client Portal Live Link (Opens in New Window) */}
        <a 
          href={clientPortalUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-medium border border-slate-800 transition"
          title={`Open Client Portal (${clientPortalUrl})`}
        >
          <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="hidden sm:inline">Client Portal</span>
          <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
        </a>

        {adminUser && (
          <div className="flex items-center space-x-3 pl-2 border-l border-slate-800">
            <div className="text-right hidden sm:block">
              <span className="block text-xs font-bold text-white leading-tight">
                {adminUser.full_name || 'Sayham Kayes'}
              </span>
              <span className="block text-[10px] text-purple-300 font-medium">
                {adminUser.email}
              </span>
            </div>

            <button
              onClick={onLogout}
              aria-label="Admin Session Access"
              className="p-2 rounded-xl bg-slate-900 hover:bg-purple-900/30 text-slate-400 hover:text-purple-300 border border-slate-800 transition"
              title="Admin Session Access"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
