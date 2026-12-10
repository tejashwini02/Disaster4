import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Box,
  Building2,
  ClipboardList,
  Database,
  Flame,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Route,
  Settings,
  Shield,
  Truck,
  X,
} from 'lucide-react';
import { useResq } from '../context/ResqContext';
import type { PageId } from '../types';

interface NavGroup {
  label: string;
  items: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Command',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'emergencies', label: 'Emergency Management', icon: Flame },
      { id: 'monitoring', label: 'Live Monitoring', icon: Activity },
    ],
  },
  {
    label: 'Supply & Fleet',
    items: [
      { id: 'inventory', label: 'Supply & Inventory', icon: Box },
      { id: 'suppliers', label: 'Supplier Network', icon: Building2 },
      { id: 'vehicles', label: 'Vehicle Tracking', icon: Truck },
      { id: 'routes', label: 'Route Planning', icon: Route },
      { id: 'requests', label: 'Relief Requests', icon: ClipboardList },
    ],
  },
  {
    label: 'Intelligence & System',
    items: [
      { id: 'command', label: 'AI Command Centre', icon: Bot },
      { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Command Dashboard',
  emergencies: 'Emergency Management',
  monitoring: 'Live Monitoring',
  inventory: 'Supply & Inventory',
  suppliers: 'Supplier Network',
  vehicles: 'Vehicle Tracking',
  routes: 'Route Planning',
  requests: 'Relief Requests',
  command: 'AI Command Centre',
  reports: 'Reports & Analytics',
  settings: 'Settings',
};

export function AppShell({
  activePage,
  onNavigate,
  children,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: React.ReactNode;
}) {
  const {
    user,
    isCloudSynced,
    cloudSeeded,
    signInWithGoogle,
    signOutUser,
    seedCloudWorkspace,
    toast,
    clearToast,
    agentLogs,
  } = useResq();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingApprovals = agentLogs.filter((l) => l.approvalStatus === 'Pending Approval').length;

  const handleNav = (id: PageId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#080D1A] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#0B1222] border-r border-slate-800/90 z-30">
        <div className="px-5 py-4 border-b border-slate-800/90 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-600/15 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-slate-50 font-display whitespace-nowrap">
              RESQ
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Emergency Coordination
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-medium text-slate-500">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'command' && pendingApprovals > 0 && (
                      <span className="text-xs font-mono tabular-nums text-orange-400 shrink-0">
                        {pendingApprovals}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800/90 space-y-3">
          <div className="text-xs text-slate-400 space-y-1">
            <div className="font-medium text-slate-200">
              {isCloudSynced ? 'Cloud Firestore Synced' : 'Simulated Demo Mode'}
            </div>
            <div className="truncate text-[11px] text-slate-400">
              {user ? user.email : 'Local session · Sign in to persist'}
            </div>
          </div>
          {user ? (
            <button
              type="button"
              onClick={signOutUser}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In with Google
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0B1222] border-r border-slate-800 flex flex-col z-10">
            <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <span className="text-base font-bold text-slate-50 font-display">RESQ</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-100 rounded-lg cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="px-3 pb-1 text-[11px] font-medium text-slate-500">
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                            : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
            <div className="p-4 border-t border-slate-800">
              {user ? (
                <button
                  type="button"
                  onClick={signOutUser}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out ({user.displayName || 'Coordinator'})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In with Google
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean Top Header */}
        <header className="sticky top-0 z-20 bg-[#080D1A]/95 backdrop-blur border-b border-slate-800/90 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-xs text-slate-400 truncate">
                RESQ / {PAGE_TITLES[activePage]}
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-50 truncate">
                {PAGE_TITLES[activePage]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNav('emergencies')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-red-600 text-white hover:bg-red-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Register Emergency
            </button>
          </div>
        </header>

        {/* Data Source / Cloud Seed Notice Banner */}
        {!isCloudSynced && (
          <div className="bg-[#0F172A] border-b border-slate-800 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-amber-300">
              Simulated Demo Mode — Displaying sample relief operations. Sign in with Google to persist records in Cloud Firestore.
            </span>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Connect Cloud Workspace
            </button>
          </div>
        )}

        {isCloudSynced && !cloudSeeded && (
          <div className="bg-[#0F172A] border-b border-blue-500/30 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-blue-200">
              Cloud Firestore connected ({user?.email}). Load the starter emergency scenario or register new incidents directly.
            </span>
            <button
              type="button"
              onClick={seedCloudWorkspace}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Load Demo Scenario to Firestore
            </button>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="px-4 sm:px-6 pt-3">
            <div
              className={`rounded-lg border px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm ${
                toast.type === 'error'
                  ? 'bg-red-950/60 border-red-500/40 text-red-200'
                  : toast.type === 'success'
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-200'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={clearToast}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Dismiss message"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
