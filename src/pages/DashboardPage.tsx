import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Mic,
  Moon,
  Package,
  Plus,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { AnimatedCounter } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { formatINR, formatReadableDate, getLocalDateString } from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const { state, metrics, setActiveView, getCustomerBalance, toggleReminder } = useShop();
  const [briefingMode, setBriefingMode] = useState<'morning' | 'evening'>('morning');

  const today = getLocalDateString(0);

  const recentTransactions = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'Sale' | 'Expense' | 'Credit' | 'Repayment';
      title: string;
      amount: number;
      date: string;
      createdAt: string;
      source: 'voice' | 'manual';
    }> = [];

    for (const s of state.sales) {
      items.push({
        id: s.id,
        kind: 'Sale',
        title: s.description,
        amount: s.amount,
        date: s.date,
        createdAt: s.createdAt,
        source: s.source,
      });
    }
    for (const e of state.expenses) {
      items.push({
        id: e.id,
        kind: 'Expense',
        title: `${e.category} — ${e.description}`,
        amount: e.amount,
        date: e.date,
        createdAt: e.createdAt,
        source: e.source,
      });
    }
    for (const ct of state.creditTransactions) {
      const cust = state.customers.find((c) => c.id === ct.customerId);
      items.push({
        id: ct.id,
        kind: ct.type === 'credit' ? 'Credit' : 'Repayment',
        title: `${cust?.name || 'Customer'} • ${ct.note}`,
        amount: ct.amount,
        date: ct.date,
        createdAt: ct.createdAt,
        source: ct.source,
      });
    }

    return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  }, [state.sales, state.expenses, state.creditTransactions, state.customers]);

  const pendingCustomers = useMemo(() => {
    return state.customers
      .map((c) => ({ customer: c, balance: getCustomerBalance(c.id) }))
      .filter((x) => x.balance > 0)
      .sort((a, b) => b.balance - a.balance);
  }, [state.customers, getCustomerBalance]);

  const maxWeeklyVal = Math.max(
    1000,
    ...metrics.weeklyChart.map((d) => Math.max(d.sales, d.expenses)),
  );

  const todayCreditAdded = state.creditTransactions
    .filter((t) => t.date === today && t.type === 'credit')
    .reduce((sum, t) => sum + t.amount, 0);
  const todayRepayments = state.creditTransactions
    .filter((t) => t.date === today && t.type === 'repayment')
    .reduce((sum, t) => sum + t.amount, 0);

  const urgentLowStock = [...metrics.outOfStockProducts, ...metrics.lowStockProducts].slice(0, 4);
  const openReminders = state.reminders.filter((r) => !r.completed).slice(0, 4);
  const suppliersDue = state.suppliers.filter((s) => s.pendingPayment > 0);

  return (
    <div className="space-y-6">
      {/* Top Voice Quick Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-[#E2D9CB] bg-[#253A2E] p-5 sm:p-6 text-[#FAF8F3] shadow-sm">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#D8874A] uppercase">
            Voice-First Shop Control
          </p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl">
            “Sollunga, KadaiKural Kekuthu!”
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#EDE5D7]/80">
            Speak a sale, customer credit, repayment, stock update, or ask for any balance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="accent" onClick={() => setActiveView('voice')}>
            <Mic className="h-4 w-4" />
            Open Voice Assistant
          </Button>
          <Button
            variant="outline"
            className="border-[#FAF8F3]/25 bg-[#354B3B] text-[#FAF8F3] hover:bg-[#354B3B]/80"
            onClick={() => setActiveView('sales')}
          >
            <Plus className="h-4 w-4" />
            Quick Sale
          </Button>
        </div>
      </div>

      {/* 4 Key KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card hover onClick={() => setActiveView('sales')}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
              Today&apos;s Sales
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#354B3B]/10 text-[#253A2E]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-serif text-4xl text-[#253A2E]">
            <AnimatedCounter value={metrics.todaySales} currency />
          </p>
          <p className="mt-1.5 text-xs text-[#777467]">
            Yesterday: {formatINR(metrics.yesterdaySales)}
          </p>
        </Card>

        <Card hover onClick={() => setActiveView('expenses')}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
              Today&apos;s Expenses
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3DFCC] text-[#9E5622]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-serif text-4xl text-[#292821]">
            <AnimatedCounter value={metrics.todayExpenses} currency />
          </p>
          <p className="mt-1.5 text-xs text-[#777467]">
            Yesterday: {formatINR(metrics.yesterdayExpenses)}
          </p>
        </Card>

        <Card hover onClick={() => setActiveView('udhaar')}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
              Customer Credit
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3DFCC] text-[#D8874A]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-serif text-4xl text-[#D8874A]">
            <AnimatedCounter value={metrics.totalPendingCredit} currency />
          </p>
          <p className="mt-1.5 text-xs text-[#777467]">
            Across {metrics.customersWithCreditCount} active udhaar accounts
          </p>
        </Card>

        <Card hover onClick={() => setActiveView('insights')}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
              Estimated Profit
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#68886C]/15 text-[#354B3B]">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-serif text-4xl text-[#354B3B]">
            <AnimatedCounter value={metrics.estimatedProfit} currency />
          </p>
          <p className="mt-1.5 text-xs text-[#777467]">
            Estimated net after stock cost &amp; expenses
          </p>
        </Card>
      </div>

      {/* Weekly Chart + Daily Intelligence Panel */}
      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
        {/* Weekly Sales vs Expenses Bar Visualization */}
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-serif text-2xl text-[#292821]">Weekly Cash Flow</h2>
              <p className="text-xs text-[#777467]">
                Live sales &amp; expenses across the last 7 days
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#253A2E]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#253A2E]" />
                Sales
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#D8874A]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D8874A]" />
                Expenses
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-52 pt-4">
            {metrics.weeklyChart.map((day, idx) => {
              const saleH = Math.max(6, Math.round((day.sales / maxWeeklyVal) * 100));
              const expH = Math.max(4, Math.round((day.expenses / maxWeeklyVal) * 100));
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end">
                  <div className="flex items-end gap-1 sm:gap-1.5 h-40 w-full justify-center">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${saleH}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      title={`Sales: ${formatINR(day.sales)}`}
                      className="w-3 sm:w-4 rounded-t-md bg-[#253A2E]"
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${expH}%` }}
                      transition={{ duration: 0.6, delay: idx * 0.05 + 0.08, ease: [0.22, 1, 0.36, 1] }}
                      title={`Expenses: ${formatINR(day.expenses)}`}
                      className="w-3 sm:w-4 rounded-t-md bg-[#D8874A]"
                    />
                  </div>
                  <span className="mt-2 text-[11px] font-medium text-[#777467]">{day.label}</span>
                  <span className="text-[10px] font-semibold text-[#292821] hidden sm:block">
                    {formatINR(day.sales)}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Daily Intelligence Panel (Morning Briefing / Evening Closing) */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {briefingMode === 'morning' ? (
                  <Sun className="h-5 w-5 text-[#D8874A]" />
                ) : (
                  <Moon className="h-5 w-5 text-[#354B3B]" />
                )}
                <h2 className="font-serif text-2xl text-[#292821]">Daily Intelligence</h2>
              </div>

              <div className="inline-flex rounded-xl border border-[#E2D9CB] bg-[#F5F0E6] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setBriefingMode('morning')}
                  className={`rounded-lg px-2.5 py-1 font-semibold cursor-pointer ${
                    briefingMode === 'morning'
                      ? 'bg-[#253A2E] text-[#FAF8F3]'
                      : 'text-[#777467]'
                  }`}
                >
                  Morning
                </button>
                <button
                  type="button"
                  onClick={() => setBriefingMode('evening')}
                  className={`rounded-lg px-2.5 py-1 font-semibold cursor-pointer ${
                    briefingMode === 'evening'
                      ? 'bg-[#253A2E] text-[#FAF8F3]'
                      : 'text-[#777467]'
                  }`}
                >
                  Closing
                </button>
              </div>
            </div>

            {briefingMode === 'morning' ? (
              <div className="mt-4 space-y-2.5 rounded-2xl border border-[#E2D9CB] bg-[#F5F0E6]/80 p-4 text-sm text-[#292821]">
                <p className="font-semibold text-[#253A2E]">Good morning! Here is your shop brief:</p>
                <ul className="space-y-2 text-[#777467]">
                  <li>
                    • Yesterday&apos;s sales were{' '}
                    <strong className="text-[#292821]">{formatINR(metrics.yesterdaySales)}</strong>.
                  </li>
                  <li>
                    • <strong className="text-[#292821]">{pendingCustomers.length} customers</strong>{' '}
                    have pending payments ({formatINR(metrics.totalPendingCredit)}).
                  </li>
                  <li>
                    •{' '}
                    {urgentLowStock.length > 0 ? (
                      <>
                        <strong className="text-[#9E5622]">
                          {urgentLowStock.map((p) => p.name).slice(0, 3).join(', ')}
                        </strong>{' '}
                        {urgentLowStock.length === 1 ? 'is' : 'are'} running low.
                      </>
                    ) : (
                      'All inventory levels look healthy.'
                    )}
                  </li>
                  <li>
                    •{' '}
                    {suppliersDue.length > 0 ? (
                      <>
                        Supplier payment due:{' '}
                        <strong className="text-[#292821]">
                          {suppliersDue[0].name} ({formatINR(suppliersDue[0].pendingPayment)})
                        </strong>
                        .
                      </>
                    ) : (
                      'No supplier payments pending today.'
                    )}
                  </li>
                </ul>
              </div>
            ) : (
              <div className="mt-4 space-y-2 rounded-2xl border border-[#E2D9CB] bg-[#F5F0E6]/80 p-4 text-sm">
                <p className="font-semibold text-[#253A2E] mb-2">Evening Closing Summary</p>
                <div className="flex justify-between py-1 border-b border-[#E2D9CB]/60">
                  <span className="text-[#777467]">Total Sales Today</span>
                  <span className="font-bold text-[#253A2E]">{formatINR(metrics.todaySales)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E2D9CB]/60">
                  <span className="text-[#777467]">Total Expenses Today</span>
                  <span className="font-bold text-[#9B4134]">{formatINR(metrics.todayExpenses)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E2D9CB]/60">
                  <span className="text-[#777467]">Credit Added Today</span>
                  <span className="font-bold text-[#D8874A]">{formatINR(todayCreditAdded)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#E2D9CB]/60">
                  <span className="text-[#777467]">Repayments Received</span>
                  <span className="font-bold text-[#354B3B]">{formatINR(todayRepayments)}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#777467]">Estimated Profit</span>
                  <span className="font-bold text-[#253A2E]">
                    {formatINR(metrics.estimatedProfit)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setActiveView('insights')}>
              Full Business Intelligence
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </Card>
      </div>

      {/* Bottom Grid: Recent Transactions, Low Stock, Pending Customer Payments, Upcoming Reminders */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Transactions */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-2xl text-[#292821]">Recent Transactions</h2>
            <button
              type="button"
              onClick={() => setActiveView('sales')}
              className="text-xs font-semibold text-[#354B3B] hover:underline cursor-pointer"
            >
              View all sales
            </button>
          </div>
          <div className="space-y-2.5">
            {recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-[#E2D9CB]/80 bg-[#F5F0E6]/60 px-3.5 py-2.5"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        tx.kind === 'Sale' || tx.kind === 'Repayment'
                          ? 'green'
                          : tx.kind === 'Credit'
                            ? 'orange'
                            : 'red'
                      }
                    >
                      {tx.kind}
                    </Badge>
                    {tx.source === 'voice' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#354B3B]">
                        <Mic className="h-3 w-3" /> Voice
                      </span>
                    )}
                    <span className="text-[11px] text-[#777467]">{formatReadableDate(tx.date)}</span>
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-[#292821]">{tx.title}</p>
                </div>
                <span className="font-bold text-sm text-[#292821] shrink-0">
                  {tx.kind === 'Expense' ? '-' : '+'}
                  {formatINR(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Low Stock + Pending Udhaar + Reminders */}
        <div className="space-y-6">
          {/* Low-Stock Products */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#D8874A]" />
                <h2 className="font-serif text-2xl text-[#292821]">Low-Stock Products</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('inventory')}
                className="text-xs font-semibold text-[#354B3B] hover:underline cursor-pointer"
              >
                Manage stock
              </button>
            </div>
            {urgentLowStock.length === 0 ? (
              <p className="text-sm text-[#68886C]">All items are sufficiently stocked.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {urgentLowStock.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-[#D8874A]/35 bg-[#F3DFCC]/45 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#292821]">{p.name}</p>
                      <p className="text-[11px] text-[#777467]">{p.supplierName}</p>
                    </div>
                    <Badge variant={p.quantity === 0 ? 'red' : 'orange'}>
                      <AlertTriangle className="h-3 w-3" />
                      {p.quantity} {p.unit}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Pending Customer Payments */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-2xl text-[#292821]">Pending Customer Payments</h2>
              <button
                type="button"
                onClick={() => setActiveView('udhaar')}
                className="text-xs font-semibold text-[#354B3B] hover:underline cursor-pointer"
              >
                Open Udhaar
              </button>
            </div>
            <div className="space-y-2">
              {pendingCustomers.slice(0, 4).map(({ customer, balance }) => (
                <div
                  key={customer.id}
                  className="flex items-center justify-between rounded-xl bg-[#F5F0E6]/75 px-3.5 py-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#292821]">{customer.name}</p>
                    <p className="text-[11px] text-[#777467]">{customer.area || customer.phone}</p>
                  </div>
                  <span className="font-bold text-sm text-[#D8874A]">{formatINR(balance)}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Upcoming Reminders */}
          <Card>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#354B3B]" />
                <h2 className="font-serif text-2xl text-[#292821]">Upcoming Reminders</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('reminders')}
                className="text-xs font-semibold text-[#354B3B] hover:underline cursor-pointer"
              >
                All reminders
              </button>
            </div>
            <div className="space-y-2">
              {openReminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => toggleReminder(rem.id)}
                    className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7C927B] hover:text-[#253A2E]" />
                    <span className="truncate text-sm font-medium text-[#292821]">{rem.title}</span>
                  </button>
                  <Badge variant={rem.dueDate < today ? 'red' : 'muted'} className="shrink-0">
                    {formatReadableDate(rem.dueDate)}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
