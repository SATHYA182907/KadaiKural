import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Lightbulb,
  Moon,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AnimatedCounter } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { formatINR, getLocalDateString } from '../utils/formatters';

export const InsightsPage: React.FC = () => {
  const { state, metrics, setActiveView, getCustomerBalance } = useShop();
  const today = getLocalDateString(0);

  const analysis = useMemo(() => {
    const total7DaySales = metrics.weeklyChart.reduce((s, d) => s + d.sales, 0);
    const total7DayExpenses = metrics.weeklyChart.reduce((s, d) => s + d.expenses, 0);

    // Expense explanation
    const expenseDiff = metrics.todayExpenses - metrics.yesterdayExpenses;
    const todayExpensesList = state.expenses.filter((e) => e.date === today);
    const biggestTodayExpense = [...todayExpensesList].sort((a, b) => b.amount - a.amount)[0];

    const expenseSummary =
      expenseDiff > 0
        ? `Your expenses increased by ${formatINR(expenseDiff)} compared with yesterday${biggestTodayExpense ? `, mainly because of ${biggestTodayExpense.category.toLowerCase()} (${formatINR(biggestTodayExpense.amount)})` : ''}.`
        : expenseDiff < 0
          ? `Your expenses are ${formatINR(Math.abs(expenseDiff))} lower than yesterday, keeping today's cash outflow lighter.`
          : `Your expenses today (${formatINR(metrics.todayExpenses)}) match yesterday's spend.`;

    // Sales explanation
    const salesDiff = metrics.todaySales - metrics.yesterdaySales;
    const salesSummary =
      salesDiff >= 0
        ? `Today's sales (${formatINR(metrics.todaySales)}) are up by ${formatINR(salesDiff)} compared with yesterday (${formatINR(metrics.yesterdaySales)}).`
        : `Today's sales (${formatINR(metrics.todaySales)}) are currently ${formatINR(Math.abs(salesDiff))} behind yesterday (${formatINR(metrics.yesterdaySales)}).`;

    // Category breakdown
    const catTotals: Record<string, number> = {};
    for (const e of state.expenses) {
      catTotals[e.category] = (catTotals[e.category] || 0) + e.amount;
    }
    const sortedCategories = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

    // Product movement
    const sortedByDemand = [...state.products].sort(
      (a, b) => b.unitsSoldThisWeek - a.unitsSoldThisWeek,
    );
    const bestSellers = sortedByDemand.slice(0, 4);
    const slowMovers = [...sortedByDemand].reverse().slice(0, 4);

    // Credit totals
    const totalCreditAdded = state.creditTransactions
      .filter((t) => t.type === 'credit')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalRepaid = state.creditTransactions
      .filter((t) => t.type === 'repayment')
      .reduce((sum, t) => sum + t.amount, 0);
    const recoveryRate =
      totalCreditAdded > 0 ? Math.round((totalRepaid / totalCreditAdded) * 100) : 100;

    const topDebtors = state.customers
      .map((c) => ({ name: c.name, balance: getCustomerBalance(c.id) }))
      .filter((c) => c.balance > 0)
      .sort((a, b) => b.balance - a.balance);

    return {
      total7DaySales,
      total7DayExpenses,
      expenseSummary,
      salesSummary,
      sortedCategories,
      bestSellers,
      slowMovers,
      recoveryRate,
      totalCreditAdded,
      totalRepaid,
      topDebtors,
    };
  }, [metrics, state, today, getCustomerBalance]);

  const todayCreditAdded = state.creditTransactions
    .filter((t) => t.date === today && t.type === 'credit')
    .reduce((sum, t) => sum + t.amount, 0);
  const todayRepayments = state.creditTransactions
    .filter((t) => t.date === today && t.type === 'repayment')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="green">Business &amp; Daily Intelligence</Badge>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl text-[#292821]">
            Shop Intelligence
          </h1>
          <p className="mt-1 text-sm text-[#777467]">
            Plain-language explanations generated dynamically from Sri Lakshmi Stores&apos; live data.
          </p>
        </div>
        <Button variant="primary" onClick={() => setActiveView('voice')}>
          <Sparkles className="h-4 w-4 text-[#D8874A]" />
          Ask KadaiKural Anything
        </Button>
      </div>

      {/* Natural Language Insight Highlights */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-[#354B3B]/30 bg-[#FAF8F3]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#354B3B]">
            <TrendingUp className="h-4 w-4" />
            Sales &amp; Margin Pulse
          </div>
          <p className="mt-3 font-serif text-2xl text-[#292821] leading-snug">
            {analysis.salesSummary}
          </p>
          <p className="mt-3 text-xs text-[#777467]">
            7-day revenue: <strong>{formatINR(analysis.total7DaySales)}</strong> • Estimated today
            net profit: <strong>{formatINR(metrics.estimatedProfit)}</strong>
          </p>
        </Card>

        <Card className="border-[#D8874A]/35 bg-[#FAF8F3]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9E5622]">
            <Lightbulb className="h-4 w-4" />
            Expense Explanation
          </div>
          <p className="mt-3 font-serif text-2xl text-[#292821] leading-snug">
            {analysis.expenseSummary}
          </p>
          <p className="mt-3 text-xs text-[#777467]">
            7-day expenses: <strong>{formatINR(analysis.total7DayExpenses)}</strong>
          </p>
        </Card>
      </div>

      {/* Morning Briefing & Evening Closing Side-by-Side */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sun className="h-5 w-5 text-[#D8874A]" />
              <h2 className="font-serif text-2xl text-[#292821]">Morning Briefing</h2>
            </div>
            <Badge variant="orange">Opening View</Badge>
          </div>
          <div className="space-y-2.5 rounded-2xl bg-[#F5F0E6] p-4 text-sm text-[#292821]">
            <p>
              • Yesterday&apos;s sales closed at{' '}
              <strong>{formatINR(metrics.yesterdaySales)}</strong>.
            </p>
            <p>
              • <strong>{analysis.topDebtors.length} customers</strong> have pending payments
              totaling <strong>{formatINR(metrics.totalPendingCredit)}</strong>.
            </p>
            <p>
              •{' '}
              {metrics.lowStockProducts.length + metrics.outOfStockProducts.length > 0 ? (
                <>
                  Items needing attention:{' '}
                  <strong>
                    {[...metrics.outOfStockProducts, ...metrics.lowStockProducts]
                      .map((p) => p.name)
                      .join(', ')}
                  </strong>
                  .
                </>
              ) : (
                'All products are above minimum stock levels.'
              )}
            </p>
            <p>
              • Supplier payments pending:{' '}
              <strong>{formatINR(metrics.pendingSupplierPayments)}</strong>.
            </p>
            <p>
              • Open reminders:{' '}
              <strong>
                {metrics.upcomingRemindersCount + metrics.overdueRemindersCount} tasks
              </strong>
              .
            </p>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Moon className="h-5 w-5 text-[#354B3B]" />
              <h2 className="font-serif text-2xl text-[#292821]">Evening Closing</h2>
            </div>
            <Badge variant="green">End-of-Day Tally</Badge>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F5F0E6] p-3">
              <span className="text-[11px] text-[#777467]">Total Sales</span>
              <p className="font-serif text-2xl text-[#253A2E]">
                <AnimatedCounter value={metrics.todaySales} currency />
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F0E6] p-3">
              <span className="text-[11px] text-[#777467]">Total Expenses</span>
              <p className="font-serif text-2xl text-[#9B4134]">
                <AnimatedCounter value={metrics.todayExpenses} currency />
              </p>
            </div>
            <div className="rounded-xl bg-[#F5F0E6] p-3">
              <span className="text-[11px] text-[#777467]">Credit Added</span>
              <p className="font-serif text-2xl text-[#D8874A]">{formatINR(todayCreditAdded)}</p>
            </div>
            <div className="rounded-xl bg-[#F5F0E6] p-3">
              <span className="text-[11px] text-[#777467]">Repayments</span>
              <p className="font-serif text-2xl text-[#354B3B]">{formatINR(todayRepayments)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Product Velocity + Expense Breakdown + Credit Health */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Best-Selling & Slow-Moving Products */}
        <Card>
          <h2 className="font-serif text-2xl text-[#292821] mb-3">Best-Selling Products</h2>
          <div className="space-y-2.5">
            {analysis.bestSellers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl bg-[#F5F0E6]/75 px-3 py-2 text-sm"
              >
                <span className="font-semibold text-[#292821]">{p.name}</span>
                <Badge variant="green">
                  <ArrowUpRight className="h-3 w-3" /> {p.unitsSoldThisWeek} {p.unit}/wk
                </Badge>
              </div>
            ))}
          </div>

          <h3 className="font-serif text-xl text-[#292821] mt-6 mb-3">Slow-Moving Items</h3>
          <div className="space-y-2">
            {analysis.slowMovers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-[#E2D9CB]/70 px-3 py-2 text-xs"
              >
                <span className="font-medium text-[#777467]">{p.name}</span>
                <span className="inline-flex items-center gap-1 text-[#9E5622] font-semibold">
                  <TrendingDown className="h-3 w-3" /> {p.unitsSoldThisWeek} {p.unit}/wk
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Biggest Expenses */}
        <Card>
          <h2 className="font-serif text-2xl text-[#292821] mb-3">Biggest Expense Categories</h2>
          <div className="space-y-3">
            {analysis.sortedCategories.map(([cat, total]) => {
              const max = Math.max(1, analysis.sortedCategories[0]?.[1] || 1);
              const pct = Math.round((total / max) * 100);
              return (
                <div key={cat}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-[#292821]">{cat}</span>
                    <span className="text-[#9E5622]">{formatINR(total)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EDE5D7] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#D8874A]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Credit & Stock Trends */}
        <Card>
          <h2 className="font-serif text-2xl text-[#292821] mb-3">Credit &amp; Stock Health</h2>
          <div className="rounded-2xl bg-[#F5F0E6] p-4">
            <span className="text-xs font-semibold text-[#777467] uppercase">
              Udhaar Repayment Rate
            </span>
            <p className="mt-1 font-serif text-4xl text-[#253A2E]">{analysis.recoveryRate}%</p>
            <p className="mt-1 text-xs text-[#777467]">
              {formatINR(analysis.totalRepaid)} repaid out of {formatINR(analysis.totalCreditAdded)}{' '}
              total credit issued
            </p>
          </div>

          <div className="mt-4 rounded-2xl border border-[#D8874A]/40 bg-[#F3DFCC]/50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#9E5622]">
              <AlertTriangle className="h-4 w-4" />
              Stock Replenishment Priority
            </div>
            <p className="mt-1.5 text-xs text-[#292821]">
              {metrics.lowStockProducts.length + metrics.outOfStockProducts.length} items are at or
              below minimum stock. Estimated inventory value on shelves:{' '}
              <strong>{formatINR(metrics.inventoryValue)}</strong>.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
