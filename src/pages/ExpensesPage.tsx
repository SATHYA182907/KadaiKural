import React, { useMemo, useState } from 'react';
import { Edit3, Mic, Plus, Search, Trash2, Wallet } from 'lucide-react';
import { AnimatedCounter } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { ExpenseCategory, ExpenseRecord } from '../types';
import { formatINR, formatReadableDate, getLocalDateString } from '../utils/formatters';

const CATEGORIES: ExpenseCategory[] = [
  'Inventory purchases',
  'Electricity',
  'Rent',
  'Transport',
  'Salary',
  'Miscellaneous',
];

export const ExpensesPage: React.FC = () => {
  const { state, addExpense, updateExpense, deleteExpense, setActiveView, addToast } = useShop();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | ExpenseCategory>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRecord | null>(null);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Inventory purchases');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getLocalDateString(0));
  const [formError, setFormError] = useState('');

  const today = getLocalDateString(0);
  const weekCutoff = getLocalDateString(-6);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.expenses.filter((e) => {
      if (catFilter !== 'all' && e.category !== catFilter) return false;
      if (dateFilter === 'today' && e.date !== today) return false;
      if (dateFilter === 'week' && e.date < weekCutoff) return false;
      if (q && !e.description.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.expenses, search, catFilter, dateFilter, today, weekCutoff]);

  const totalFiltered = useMemo(
    () => filtered.reduce((sum, e) => sum + e.amount, 0),
    [filtered],
  );

  const openCreate = () => {
    setEditing(null);
    setAmount('');
    setCategory('Inventory purchases');
    setDescription('');
    setDate(today);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (exp: ExpenseRecord) => {
    setEditing(exp);
    setAmount(String(exp.amount));
    setCategory(exp.category);
    setDescription(exp.description);
    setDate(exp.date);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setFormError('Enter a valid amount greater than ₹0.');
      return;
    }
    if (!description.trim()) {
      setFormError('Enter an expense description.');
      return;
    }

    if (editing) {
      updateExpense(editing.id, {
        amount: Math.round(num),
        category,
        description: description.trim(),
        date,
      });
      addToast({ type: 'success', title: 'Expense updated' });
    } else {
      addExpense({
        amount: Math.round(num),
        category,
        description: description.trim(),
        date,
        source: 'manual',
      });
      addToast({
        type: 'success',
        title: 'Expense added',
        description: `${formatINR(Math.round(num))} under ${category}`,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#292821]">Expenses</h1>
          <p className="mt-1 text-sm text-[#777467]">
            Monitor stock purchases, utility bills, transport, rent, and staff wages.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => setActiveView('voice')}>
            <Mic className="h-4 w-4 text-[#354B3B]" />
            Speak Expense
          </Button>
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Category Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Filtered Total
          </span>
          <p className="mt-2 font-serif text-4xl text-[#292821]">
            <AnimatedCounter value={totalFiltered} currency />
          </p>
        </Card>
        {(['Inventory purchases', 'Electricity', 'Transport'] as ExpenseCategory[]).map((cat) => {
          const sum = state.expenses
            .filter((e) => e.category === cat)
            .reduce((acc, e) => acc + e.amount, 0);
          return (
            <Card key={cat}>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
                {cat}
              </span>
              <p className="mt-2 font-serif text-3xl text-[#9E5622]">
                <AnimatedCounter value={sum} currency />
              </p>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777467]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search expenses..."
            className="w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] py-2.5 pl-10 pr-4 text-sm text-[#292821]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by expense category"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'all' | ExpenseCategory)}
            className="rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#292821]"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {(['all', 'today', 'week'] as const).map((df) => (
            <button
              key={df}
              type="button"
              onClick={() => setDateFilter(df)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize cursor-pointer ${
                dateFilter === df
                  ? 'bg-[#253A2E] text-[#FAF8F3]'
                  : 'border border-[#E2D9CB] bg-[#FAF8F3] text-[#777467]'
              }`}
            >
              {df === 'all' ? 'All Dates' : df}
            </button>
          ))}
        </div>
      </div>

      {/* Expenses List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-6 w-6" />}
          title="No expenses found"
          description="Adjust your filters or add a new shop expense."
          action={
            <Button variant="primary" onClick={openCreate}>
              Add Expense
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((exp) => (
            <Card key={exp.id} className="p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="orange">{exp.category}</Badge>
                  {exp.source === 'voice' && (
                    <Badge variant="muted">
                      <Mic className="h-3 w-3" /> Voice
                    </Badge>
                  )}
                  <span className="text-xs text-[#777467]">{formatReadableDate(exp.date)}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#292821]">{exp.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-serif text-2xl text-[#9B4134] mr-2">
                  {formatINR(exp.amount)}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(exp)}
                  aria-label={`Edit expense ${exp.description}`}
                  className="rounded-xl p-2 text-[#777467] hover:bg-[#EDE5D7] hover:text-[#292821] cursor-pointer"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteExpense(exp.id);
                    addToast({ type: 'info', title: 'Expense deleted' });
                  }}
                  aria-label={`Delete expense ${exp.description}`}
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
        title={editing ? 'Edit Expense' : 'Add Expense'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Amount (₹)
            </label>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 800"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2.5 text-sm text-[#292821]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Vegetables & milk crates"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm text-[#292821]"
            />
          </div>
          {formError && <p className="text-xs font-medium text-[#C76B5D]">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Update Expense' : 'Save Expense'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
