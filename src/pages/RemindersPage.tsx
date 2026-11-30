import React, { useMemo, useState } from 'react';
import { Bell, CheckCircle2, Circle, Mic, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { ReminderCategory } from '../types';
import { formatINR, formatReadableDate, getLocalDateString } from '../utils/formatters';

const REMINDER_CATEGORIES: ReminderCategory[] = [
  'Supplier payment',
  'Customer payment',
  'Inventory',
  'Personal business task',
  'Purchase order',
];

export const RemindersPage: React.FC = () => {
  const {
    state,
    addReminder,
    toggleReminder,
    deleteReminder,
    getReminderStatus,
    setActiveView,
    addToast,
  } = useShop();

  const [tab, setTab] = useState<'upcoming' | 'overdue' | 'completed'>('upcoming');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('Purchase order');
  const [dueDate, setDueDate] = useState(getLocalDateString(1));
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');

  const grouped = useMemo(() => {
    const upcoming = state.reminders.filter((r) => getReminderStatus(r) === 'upcoming');
    const overdue = state.reminders.filter((r) => getReminderStatus(r) === 'overdue');
    const completed = state.reminders.filter((r) => getReminderStatus(r) === 'completed');
    return { upcoming, overdue, completed };
  }, [state.reminders, getReminderStatus]);

  const activeList = grouped[tab];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please describe the reminder.');
      return;
    }
    addReminder({
      title: title.trim(),
      category,
      dueDate,
      amount: amount ? Math.max(0, Number(amount)) : undefined,
      source: 'manual',
    });
    addToast({ type: 'success', title: 'Reminder saved' });
    setTitle('');
    setAmount('');
    setFormError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#292821]">Smart Reminders</h1>
          <p className="mt-1 text-sm text-[#777467]">
            Never miss supplier payments, udhaar follow-ups, or morning stock orders.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => setActiveView('voice')}>
            <Mic className="h-4 w-4 text-[#354B3B]" />
            Speak Reminder
          </Button>
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Reminder
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'upcoming', label: `Upcoming (${grouped.upcoming.length})` },
            { id: 'overdue', label: `Overdue (${grouped.overdue.length})` },
            { id: 'completed', label: `Completed (${grouped.completed.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-[#253A2E] text-[#FAF8F3]'
                : 'border border-[#E2D9CB] bg-[#FAF8F3] text-[#777467]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeList.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title={`No ${tab} reminders`}
          description={
            tab === 'overdue'
              ? 'Great job—nothing is overdue right now.'
              : 'Create a reminder manually or speak "Remind me tomorrow to order oil".'
          }
          action={
            tab !== 'overdue' ? (
              <Button variant="primary" onClick={() => setModalOpen(true)}>
                Add Reminder
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {activeList.map((rem) => (
            <Card key={rem.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    toggleReminder(rem.id);
                    addToast({
                      type: 'success',
                      title: rem.completed ? 'Marked as pending' : 'Reminder completed',
                    });
                  }}
                  aria-label={`Toggle completion for ${rem.title}`}
                  className="mt-0.5 text-[#354B3B] hover:text-[#253A2E] cursor-pointer"
                >
                  {rem.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-[#68886C]" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        tab === 'overdue' ? 'red' : rem.completed ? 'muted' : 'orange'
                      }
                    >
                      {rem.category}
                    </Badge>
                    {rem.source === 'voice' && (
                      <Badge variant="green">
                        <Mic className="h-3 w-3" /> Voice
                      </Badge>
                    )}
                    <span className="text-xs text-[#777467]">
                      Due {formatReadableDate(rem.dueDate)}
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-sm font-semibold ${
                      rem.completed ? 'line-through text-[#777467]' : 'text-[#292821]'
                    }`}
                  >
                    {rem.title}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {rem.amount !== undefined && rem.amount > 0 && (
                  <span className="font-serif text-xl text-[#253A2E]">
                    {formatINR(rem.amount)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    deleteReminder(rem.id);
                    addToast({ type: 'info', title: 'Reminder removed' });
                  }}
                  aria-label={`Delete reminder ${rem.title}`}
                  className="rounded-lg p-1.5 text-[#777467] hover:bg-[#C76B5D]/15 hover:text-[#C76B5D] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Business Reminder">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Order 10 litres sunflower oil"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ReminderCategory)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2.5 text-sm"
              >
                {REMINDER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Optional Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Leave blank if not payment related"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          {formError && <p className="text-xs text-[#C76B5D]">{formError}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Reminder
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
