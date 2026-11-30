import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Home,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  Mic,
  Package,
  Receipt,
  Search,
  Settings,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Badge, BrandLogo } from '../ui/Primitives';
import { useShop } from '../../store/ShopContext';
import { AppView } from '../../types';
import { formatINR, getGreeting } from '../../utils/formatters';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, activeView, setActiveView, globalSearch, setGlobalSearch, metrics, signOut } =
    useShop();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'voice', label: 'Voice Assistant', icon: Mic },
    { id: 'sales', label: 'Sales', icon: TrendingUp },
    { id: 'expenses', label: 'Expenses', icon: Wallet },
    { id: 'udhaar', label: 'Udhaar', icon: Users },
    {
      id: 'inventory',
      label: 'Inventory',
      icon: Package,
      badge: metrics.lowStockProducts.length + metrics.outOfStockProducts.length,
    },
    { id: 'suppliers', label: 'Suppliers', icon: Truck },
    {
      id: 'reminders',
      label: 'Reminders',
      icon: Bell,
      badge: metrics.upcomingRemindersCount + metrics.overdueRemindersCount,
    },
    { id: 'insights', label: 'Insights', icon: Lightbulb },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Live global search results across customers, products, suppliers, reminders
  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ title: string; subtitle: string; view: AppView }> = [];

    for (const c of state.customers) {
      if (c.name.toLowerCase().includes(q) || c.area?.toLowerCase().includes(q)) {
        results.push({ title: c.name, subtitle: 'Customer • Udhaar', view: 'udhaar' });
      }
    }
    for (const p of state.products) {
      if (p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) {
        results.push({
          title: `${p.name} (${p.quantity} ${p.unit})`,
          subtitle: `Inventory • ${formatINR(p.sellingPrice)}`,
          view: 'inventory',
        });
      }
    }
    for (const s of state.suppliers) {
      if (s.name.toLowerCase().includes(q)) {
        results.push({
          title: s.name,
          subtitle: `Supplier • Pending ${formatINR(s.pendingPayment)}`,
          view: 'suppliers',
        });
      }
    }
    for (const r of state.reminders) {
      if (r.title.toLowerCase().includes(q)) {
        results.push({
          title: r.title,
          subtitle: `Reminder • ${r.dueDate}`,
          view: 'reminders',
        });
      }
    }
    for (const sale of state.sales.slice(0, 15)) {
      if (sale.description.toLowerCase().includes(q)) {
        results.push({
          title: `${formatINR(sale.amount)} — ${sale.description}`,
          subtitle: `Sale • ${sale.date}`,
          view: 'sales',
        });
      }
    }
    return results.slice(0, 7);
  }, [globalSearch, state]);

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; view: AppView; tone: 'orange' | 'green' }> = [];
    for (const p of [...metrics.outOfStockProducts, ...metrics.lowStockProducts]) {
      items.push({
        id: `n_stock_${p.id}`,
        title: `${p.name} is ${p.quantity === 0 ? 'out of stock' : 'running low'}`,
        detail: `${p.quantity} ${p.unit} remaining (min ${p.minStock})`,
        view: 'inventory',
        tone: 'orange',
      });
    }
    for (const r of state.reminders.filter((rem) => !rem.completed).slice(0, 4)) {
      items.push({
        id: `n_rem_${r.id}`,
        title: r.title,
        detail: `Due ${r.dueDate}${r.amount ? ` • ${formatINR(r.amount)}` : ''}`,
        view: 'reminders',
        tone: 'green',
      });
    }
    return items;
  }, [metrics.lowStockProducts, metrics.outOfStockProducts, state.reminders]);

  const handleSelectNav = (id: AppView) => {
    setActiveView(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F0E6] text-[#292821] paper-grain flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-[#E2D9CB] bg-[#FAF8F3] px-4 py-6 sticky top-0 h-screen">
        <div>
          <div className="px-2 pb-6">
            <button
              type="button"
              onClick={() => setActiveView('overview')}
              className="text-left cursor-pointer"
            >
              <BrandLogo size="md" showTagline />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              const isVoice = item.id === 'voice';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#253A2E] text-[#FAF8F3] shadow-sm'
                      : isVoice
                        ? 'bg-[#EDE5D7]/80 text-[#253A2E] hover:bg-[#EDE5D7]'
                        : 'text-[#777467] hover:bg-[#EDE5D7]/60 hover:text-[#292821]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? 'text-[#D8874A]' : isVoice ? 'text-[#354B3B]' : ''
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        isActive
                          ? 'bg-[#D8874A] text-[#FAF8F3]'
                          : 'bg-[#F3DFCC] text-[#9E5622]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                  {isVoice && !isActive && (
                    <span className="h-2 w-2 rounded-full bg-[#D8874A]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-[#E2D9CB] pt-4">
          {state.settings.demoMode && (
            <div className="rounded-xl border border-[#D8874A]/35 bg-[#F3DFCC]/70 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#9E5622]">
                <Sparkles className="h-3.5 w-3.5" />
                DEMO MODE ACTIVE
              </div>
              <p className="mt-0.5 text-[11px] text-[#777467]">
                Local-first storage • Sri Lakshmi Stores
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveView('landing')}
            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#777467] hover:bg-[#EDE5D7] hover:text-[#292821] cursor-pointer"
          >
            <Home className="h-4 w-4" />
            View Product Landing
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#292821]/40"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-72 flex-col justify-between bg-[#FAF8F3] p-5 shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-5 border-b border-[#E2D9CB]">
                  <BrandLogo size="sm" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="rounded-xl p-2 text-[#777467] hover:bg-[#EDE5D7]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <nav className="mt-4 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        className={`w-full flex items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium ${
                          isActive
                            ? 'bg-[#253A2E] text-[#FAF8F3]'
                            : 'text-[#292821] hover:bg-[#EDE5D7]'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <Badge variant="orange">{item.badge}</Badge>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>
              <div className="border-t border-[#E2D9CB] pt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setActiveView('landing');
                  }}
                  className="w-full flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-[#777467] hover:bg-[#EDE5D7]"
                >
                  <Home className="h-4 w-4" />
                  Landing Page
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="w-full flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-[#C76B5D] hover:bg-[#C76B5D]/10"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E2D9CB] bg-[#F5F0E6]/92 backdrop-blur-md px-4 sm:px-8 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] p-2.5 text-[#292821] cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm sm:text-base font-bold text-[#292821] truncate">
                    {getGreeting()}, {state.settings.ownerName}
                  </p>
                  <Badge variant="green" className="hidden sm:inline-flex">
                    {state.settings.shopName}
                  </Badge>
                  {state.settings.demoMode && (
                    <Badge variant="orange" className="lg:hidden">
                      DEMO
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-[#777467] truncate">{todayFormatted}</p>
              </div>
            </div>

            {/* Search + Actions */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Global Search */}
              <div className="relative hidden md:block w-64 lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777467]" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search customers, stock, bills..."
                  aria-label="Global shop search"
                  className="w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] py-2 pl-9 pr-3 text-sm text-[#292821] placeholder:text-[#777467]/70"
                />
                {searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-2 shadow-xl z-50">
                    {searchResults.map((res, idx) => (
                      <button
                        key={`${res.title}_${idx}`}
                        type="button"
                        onClick={() => {
                          setActiveView(res.view);
                          setGlobalSearch('');
                        }}
                        className="w-full rounded-xl px-3 py-2 text-left hover:bg-[#EDE5D7] transition-colors cursor-pointer"
                      >
                        <p className="text-sm font-medium text-[#292821] truncate">{res.title}</p>
                        <p className="text-[11px] text-[#777467]">{res.subtitle}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Voice Trigger */}
              <button
                type="button"
                onClick={() => setActiveView('voice')}
                className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-[#253A2E] px-3.5 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#354B3B] transition-colors cursor-pointer"
              >
                <Mic className="h-3.5 w-3.5 text-[#D8874A]" />
                Speak
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] p-2.5 text-[#292821] hover:bg-[#EDE5D7] cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D8874A] text-[10px] font-bold text-[#FAF8F3]">
                      {notifications.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-4 shadow-2xl z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-[#E2D9CB]">
                      <span className="text-sm font-bold text-[#292821]">Shop Alerts</span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#777467] hover:text-[#292821] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    <div className="mt-2 max-h-72 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#777467]">
                          All caught up! No urgent alerts.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setActiveView(n.view);
                              setNotifOpen(false);
                            }}
                            className="w-full rounded-xl border border-[#E2D9CB]/60 bg-[#F5F0E6]/70 p-2.5 text-left hover:bg-[#EDE5D7] cursor-pointer"
                          >
                            <p className="text-xs font-semibold text-[#292821]">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-[#777467]">{n.detail}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  aria-label="Shop profile menu"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#354B3B] text-sm font-bold text-[#FAF8F3] hover:bg-[#253A2E] cursor-pointer"
                >
                  {state.settings.shopName.slice(0, 2).toUpperCase()}
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E2D9CB] bg-[#FAF8F3] p-3 shadow-2xl z-50">
                    <div className="border-b border-[#E2D9CB] pb-2.5 mb-2">
                      <p className="text-sm font-bold text-[#292821] truncate">
                        {state.settings.shopName}
                      </p>
                      <p className="text-xs text-[#777467] truncate">{state.settings.ownerName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('settings');
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#292821] hover:bg-[#EDE5D7] cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Shop Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('landing');
                        setProfileOpen(false);
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#292821] hover:bg-[#EDE5D7] cursor-pointer"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      Landing Showcase
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#C76B5D] hover:bg-[#C76B5D]/10 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 pb-28 lg:pb-10 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation with Dominant Voice Mic */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#E2D9CB] bg-[#FAF8F3]/95 backdrop-blur-md px-2 py-1.5"
      >
        <div className="grid grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => setActiveView('overview')}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium ${
              activeView === 'overview' ? 'text-[#253A2E] font-bold' : 'text-[#777467]'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            Home
          </button>
          <button
            type="button"
            onClick={() => setActiveView('udhaar')}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium ${
              activeView === 'udhaar' ? 'text-[#253A2E] font-bold' : 'text-[#777467]'
            }`}
          >
            <Users className="h-5 w-5" />
            Udhaar
          </button>
          <div className="flex justify-center -mt-6">
            <button
              type="button"
              onClick={() => setActiveView('voice')}
              aria-label="Open Voice Assistant"
              className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-[#F5F0E6] bg-[#253A2E] text-[#FAF8F3] shadow-lg active:scale-95"
            >
              <Mic className="h-6 w-6 text-[#D8874A]" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('inventory')}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium ${
              activeView === 'inventory' ? 'text-[#253A2E] font-bold' : 'text-[#777467]'
            }`}
          >
            <Package className="h-5 w-5" />
            Stock
          </button>
          <button
            type="button"
            onClick={() => setActiveView('insights')}
            className={`flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium ${
              activeView === 'insights' ? 'text-[#253A2E] font-bold' : 'text-[#777467]'
            }`}
          >
            <Lightbulb className="h-5 w-5" />
            Insights
          </button>
        </div>
      </nav>
    </div>
  );
};
