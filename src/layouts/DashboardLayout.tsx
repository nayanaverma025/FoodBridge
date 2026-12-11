import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Bot,
  ClipboardList,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackagePlus,
  Route,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import type { AppRoute } from '../types';

interface DashboardLayoutProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenAssistant: () => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeRoute,
  onNavigate,
  onOpenAssistant,
  children,
}) => {
  const { profile, isDemoMode, isAdmin, switchDemoRole, logout } = useAuth();
  const { notifications, markRead } = useFoodBridge();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const roleDashboardRoute: AppRoute =
    profile?.role === 'ngo'
      ? 'ngo-dashboard'
      : profile?.role === 'volunteer'
      ? 'volunteer-dashboard'
      : profile?.role === 'admin'
      ? 'admin'
      : 'donor-dashboard';

  const navGroups: Array<{
    title: string;
    items: Array<{ route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }>;
  }> = [
    {
      title: 'Workspace',
      items: [
        { route: roleDashboardRoute, label: 'Role Dashboard', icon: LayoutDashboard },
        { route: 'donations', label: 'Food Marketplace', icon: Store },
        { route: 'add-donation', label: 'Add Donation', icon: PackagePlus },
        { route: 'smart-matching', label: 'Smart Matching', icon: Compass },
        { route: 'live-map', label: 'Live Map', icon: MapPin },
      ],
    },
    {
      title: 'Operations',
      items: [
        { route: 'requests', label: 'Requests', icon: ClipboardList },
        { route: 'tracking', label: 'Donation Tracking', icon: Route },
        { route: 'volunteer-dashboard', label: 'Volunteer Dispatch', icon: Truck },
        { route: 'analytics', label: 'Impact Analytics', icon: BarChart3 },
      ],
    },
    {
      title: 'Account',
      items: [
        { route: 'profile', label: 'Profile & Settings', icon: UserCircle },
        ...(isAdmin ? [{ route: 'admin' as AppRoute, label: 'Admin Console', icon: ShieldCheck }] : []),
      ],
    },
  ];

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <button
          onClick={() => handleNav('landing')}
          className="text-left font-display text-lg font-bold tracking-tight text-[#166534] whitespace-nowrap shrink-0"
        >
          FoodBridge
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {isDemoMode && (
        <div className="mx-3 mt-3 p-2.5 rounded-lg bg-[#FACC15]/20 border border-[#FACC15]/50">
          <div className="text-[11px] font-semibold text-[#1F2937] mb-1.5">
            Interactive Demo Mode
          </div>
          <div className="grid grid-cols-2 gap-1">
            {(['donor', 'ngo', 'volunteer', 'admin'] as const).map((r) => (
              <button
                key={r}
                onClick={() => {
                  switchDemoRole(r);
                  onNavigate(
                    r === 'donor'
                      ? 'donor-dashboard'
                      : r === 'ngo'
                      ? 'ngo-dashboard'
                      : r === 'volunteer'
                      ? 'volunteer-dashboard'
                      : 'admin'
                  );
                }}
                className={`px-2 py-1 text-xs font-medium rounded capitalize transition-colors ${
                  profile?.role === r
                    ? 'bg-[#166534] text-white'
                    : 'bg-white text-[#1F2937] hover:bg-slate-50 border border-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-1.5 text-xs font-medium text-slate-400">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.route;
                return (
                  <button
                    key={item.route + item.label}
                    onClick={() => handleNav(item.route)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#166534] text-white'
                        : 'text-[#1F2937] hover:bg-[#F8FAF8]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-slate-500'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-2">
        <button
          onClick={onOpenAssistant}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#10B981]/12 text-[#166534] hover:bg-[#10B981]/20 text-sm font-medium transition-colors whitespace-nowrap"
        >
          <Bot className="w-4 h-4" />
          <span>Ask AI Assistant</span>
        </button>
        <div className="px-2 py-1.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#1F2937] truncate">
              {profile?.organisationName || profile?.fullName || 'Guest'}
            </div>
            <div className="text-[11px] text-slate-500 capitalize">
              {profile?.role || 'member'} {isDemoMode ? '· Sample' : '· Live'}
            </div>
          </div>
          <button
            onClick={async () => {
              await logout();
              onNavigate('landing');
            }}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const routeTitles: Partial<Record<AppRoute, string>> = {
    'donor-dashboard': 'Donor Dashboard',
    'ngo-dashboard': 'NGO Dashboard',
    'volunteer-dashboard': 'Volunteer Dashboard',
    donations: 'Surplus Food Marketplace',
    'add-donation': 'Add New Food Donation',
    'donation-details': 'Donation Details',
    'smart-matching': 'Smart NGO Matching',
    'live-map': 'Live Redistribution Map',
    requests: 'Request Management',
    tracking: 'Donation Lifecycle Tracking',
    analytics: 'Impact Analytics',
    profile: 'User & Organisation Profile',
    admin: 'Platform Admin Console',
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#1F2937] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/30" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">FoodBridge</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-[#1F2937] truncate">
                {routeTitles[activeRoute] || 'Workspace'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg border border-slate-200 hover:bg-[#F8FAF8] text-slate-700 transition-colors"
                aria-label="Open notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#166534] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-[#1F2937]">
                      Notifications ({unreadCount} unread)
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-800"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 mt-1">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.notificationId}
                          onClick={async () => {
                            await markRead(n.notificationId);
                            setNotifOpen(false);
                            if (n.linkRoute) onNavigate(n.linkRoute);
                          }}
                          className={`w-full text-left py-2.5 px-2 rounded-lg hover:bg-[#F8FAF8] transition-colors ${
                            !n.read ? 'bg-[#10B981]/5' : ''
                          }`}
                        >
                          <div className="text-xs font-semibold text-[#1F2937]">{n.title}</div>
                          <div className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={onOpenAssistant}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#10B981] text-xs font-medium text-[#1F2937] transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#166534]" />
              <span>AI Assistant</span>
            </button>

            <button
              onClick={() => onNavigate('add-donation')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <PackagePlus className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Donate Food</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
