import React, { useMemo, useState } from 'react';
import { Mic, Plus, Search, Trash2, TrendingUp } from 'lucide-react';
import { AnimatedCounter } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { SaleRecord } from '../types';
import { formatINR, formatReadableDate, getLocalDateString } from '../utils/formatters';

export const SalesPage: React.FC = () => {
  const { state, addSale, deleteSale, setActiveView, addToast } = useShop();
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<SaleRecord['paymentMethod']>('Cash');
  const [date, setDate] = useState(getLocalDateString(0));
  const [formError, setFormError] = useState('');

  const today = getLocalDateString(0);
  const weekCutoff = getLocalDateString(-6);
  const monthPrefix = today.slice(0, 7);

  const summaries = useMemo(() => {
    const daily = state.sales.filter((s) => s.date === today).reduce((sum, s) => sum + s.amount, 0);
    const weekly = state.sales.filter((s) => s.date >= weekCutoff).reduce((sum, s) => sum + s.amount, 0);
    const monthly = state.sales
      .filter((s) => s.date.startsWith(monthPrefix))
      .reduce((sum, s) => sum + s.amount, 0);
    return { daily, weekly, monthly };
  }, [state.sales, today, weekCutoff, monthPrefix]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.sales.filter((s) => {
      if (dateFilter === 'today' && s.date !== today) return false;
      if (dateFilter === 'week' && s.date < weekCutoff) return false;
      if (dateFilter === 'month' && !s.date.startsWith(monthPrefix)) return false;
      if (
        q &&
        !s.description.toLowerCase().includes(q) &&
        !s.paymentMethod.toLowerCase().includes(q) &&
        !(s.itemsSummary || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.sales, search, dateFilter, today, weekCutoff, monthPrefix]);

  const paymentSplit = useMemo(() => {
    const totals = { Cash: 0, UPI: 0, Card: 0 };
    for (const s of filteredSales) {
      totals[s.paymentMethod] += s.amount;
    }
    const grand = Math.max(1, totals.Cash + totals.UPI + totals.Card);
    return { totals, grand };
  }, [filteredSales]);

  const handleCreateSale = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setFormError('Enter a valid sale amount greater than ₹0.');
      return;
    }
    if (!description.trim()) {
      setFormError('Enter a short description for this sale.');
      return;
    }
    addSale({
      amount: Math.round(num),
      description: description.trim(),
      paymentMethod,
      date,
      source: 'manual',
    });
    addToast({
      type: 'success',
      title: 'Sale recorded',
      description: `${formatINR(Math.round(num))} (${paymentMethod}) added.`,
    });
    setAmount('');
    setDescription('');
    setFormError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#292821]">Sales Ledger</h1>
          <p className="mt-1 text-sm text-[#777467]">
            Track daily counter totals, UPI vs Cash collections, and voice-captured sales.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => setActiveView('voice')}>
            <Mic className="h-4 w-4 text-[#354B3B]" />
            Speak Sale
          </Button>
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Record Sale
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <span className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
            Daily Sales (Today)
          </span>
          <p className="mt-2 font-serif text-4xl text-[#253A2E]">
            <AnimatedCounter value={summaries.daily} currency />
          </p>
        </Card>
        <Card>
          <span className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
            Weekly Sales (7 Days)
          </span>
          <p className="mt-2 font-serif text-4xl text-[#292821]">
            <AnimatedCounter value={summaries.weekly} currency />
          </p>
        </Card>
        <Card>
          <span className="text-xs font-semibold tracking-wider text-[#777467] uppercase">
            Monthly Sales
          </span>
          <p className="mt-2 font-serif text-4xl text-[#354B3B]">
            <AnimatedCounter value={summaries.monthly} currency />
          </p>
        </Card>
      </div>

      {/* Payment Method Visual Bar */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-serif text-xl text-[#292821]">Payment Mix (Filtered View)</h2>
          <span className="text-xs text-[#777467]">{filteredSales.length} transactions</span>
        </div>
        <div className="space-y-2.5">
          {(['Cash', 'UPI', 'Card'] as const).map((method) => {
            const val = paymentSplit.totals[method];
            const pct = Math.round((val / paymentSplit.grand) * 100);
            return (
              <div key={method}>
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[#292821]">{method}</span>
                  <span className="text-[#777467]">
                    {formatINR(val)} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EDE5D7] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      method === 'Cash'
                        ? 'bg-[#253A2E]'
                        : method === 'UPI'
                          ? 'bg-[#D8874A]'
                          : 'bg-[#7C927B]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777467]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sales by note, payment method, or items..."
            className="w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] py-2.5 pl-10 pr-4 text-sm text-[#292821]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'today', 'week', 'month'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setDateFilter(f)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize cursor-pointer ${
                dateFilter === f
                  ? 'bg-[#253A2E] text-[#FAF8F3]'
                  : 'border border-[#E2D9CB] bg-[#FAF8F3] text-[#777467] hover:text-[#292821]'
              }`}
            >
              {f === 'all' ? 'All Time' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Sales Table/List */}
      {filteredSales.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="h-6 w-6" />}
          title="No matching sales entries"
          description="Try clearing your search filter or record a new sale manually or via voice."
          action={
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              Record Sale
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredSales.map((sale) => (
            <Card key={sale.id} className="p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="green">{sale.paymentMethod}</Badge>
                  {sale.source === 'voice' && (
                    <Badge variant="muted">
                      <Mic className="h-3 w-3" /> Voice
                    </Badge>
                  )}
                  <span className="text-xs text-[#777467]">{formatReadableDate(sale.date)}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#292821]">{sale.description}</p>
                {sale.itemsSummary && (
                  <p className="text-xs text-[#777467]">Items: {sale.itemsSummary}</p>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-serif text-2xl text-[#253A2E]">{formatINR(sale.amount)}</span>
                <button
                  type="button"
                  onClick={() => {
                    deleteSale(sale.id);
                    addToast({ type: 'info', title: 'Sale deleted' });
                  }}
                  aria-label={`Delete sale ${sale.description}`}
                  className="rounded-xl p-2 text-[#777467] hover:bg-[#C76B5D]/15 hover:text-[#C76B5D] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record New Sale"
        subtitle="Add a manual sale entry to Sri Lakshmi Stores."
      >
        <form onSubmit={handleCreateSale} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Sale Amount (₹)
            </label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 1200"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Evening counter groceries"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as SaleRecord['paymentMethod'])}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2.5 text-sm text-[#292821]"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2.5 text-sm text-[#292821]"
              />
            </div>
          </div>
          {formError && <p className="text-xs font-medium text-[#C76B5D]">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Sale
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
