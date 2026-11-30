import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Copy,
  MessageSquareHeart,
  Mic,
  Plus,
  Search,
  UserPlus,
  Users,
} from 'lucide-react';
import { AnimatedCounter } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { Customer } from '../types';
import { formatINR, formatReadableDate, getLocalDateString } from '../utils/formatters';

export const UdhaarPage: React.FC = () => {
  const {
    state,
    addCustomer,
    addCreditTransaction,
    getCustomerBalance,
    setActiveView,
    addToast,
    metrics,
  } = useShop();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'settled'>('all');
  const [sortBy, setSortBy] = useState<'balance_desc' | 'balance_asc' | 'name'>('balance_desc');

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    state.customers[0]?.id || '',
  );

  // Modals
  const [newCustOpen, setNewCustOpen] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custArea, setCustArea] = useState('');
  const [custError, setCustError] = useState('');

  const [txModal, setTxModal] = useState<{ open: boolean; type: 'credit' | 'repayment'; customer?: Customer }>({
    open: false,
    type: 'credit',
  });
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState('');

  const [reminderPreviewCust, setReminderPreviewCust] = useState<Customer | null>(null);
  const [customReminderMsg, setCustomReminderMsg] = useState('');

  const enrichedCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.customers
      .map((c) => {
        const balance = getCustomerBalance(c.id);
        const txs = state.creditTransactions
          .filter((t) => t.customerId === c.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return { customer: c, balance, txs };
      })
      .filter(({ customer, balance }) => {
        if (statusFilter === 'pending' && balance <= 0) return false;
        if (statusFilter === 'settled' && balance > 0) return false;
        if (
          q &&
          !customer.name.toLowerCase().includes(q) &&
          !customer.phone.toLowerCase().includes(q) &&
          !(customer.area || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'balance_desc') return b.balance - a.balance;
        if (sortBy === 'balance_asc') return a.balance - b.balance;
        return a.customer.name.localeCompare(b.customer.name);
      });
  }, [state.customers, state.creditTransactions, getCustomerBalance, search, statusFilter, sortBy]);

  const activeDetail =
    enrichedCustomers.find((x) => x.customer.id === selectedCustomerId) || enrichedCustomers[0];

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim()) {
      setCustError('Customer name is required.');
      return;
    }
    const created = addCustomer({
      name: custName.trim(),
      phone: custPhone.trim() || '+91 98400 00000',
      area: custArea.trim() || 'Local Neighbourhood',
    });
    setSelectedCustomerId(created.id);
    setCustName('');
    setCustPhone('');
    setCustArea('');
    setCustError('');
    setNewCustOpen(false);
    addToast({ type: 'success', title: `${created.name} added to Udhaar Guardian` });
  };

  const handleRecordTx = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCust = txModal.customer || activeDetail?.customer;
    if (!targetCust) return;
    const num = Number(txAmount);
    if (!Number.isFinite(num) || num <= 0) {
      setTxError('Enter an amount greater than ₹0.');
      return;
    }
    addCreditTransaction({
      customerId: targetCust.id,
      type: txModal.type,
      amount: Math.round(num),
      note:
        txNote.trim() ||
        (txModal.type === 'credit' ? 'Counter credit entry' : 'Customer repayment'),
      date: getLocalDateString(0),
      source: 'manual',
    });
    addToast({
      type: 'success',
      title: txModal.type === 'credit' ? 'Credit recorded' : 'Repayment recorded',
      description: `${targetCust.name}: ${formatINR(Math.round(num))}`,
    });
    setTxAmount('');
    setTxNote('');
    setTxError('');
    setTxModal({ open: false, type: 'credit' });
  };

  const openFriendlyReminder = (cust: Customer, balance: number) => {
    setReminderPreviewCust(cust);
    setCustomReminderMsg(
      `Vanakkam ${cust.name}! Gentle reminder from ${state.settings.shopName}: your current udhaar balance is ${formatINR(balance)}. Whenever convenient, you can settle via UPI or at the shop. Nandri!`,
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="orange">Udhaar Guardian</Badge>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl text-[#292821]">
            Customer Credit Ledger
          </h1>
          <p className="mt-1 text-sm text-[#777467]">
            Balances calculate dynamically from every credit and repayment. Always review before
            sending reminders.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => setActiveView('voice')}>
            <Mic className="h-4 w-4 text-[#354B3B]" />
            Speak Credit / Repayment
          </Button>
          <Button variant="primary" onClick={() => setNewCustOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Add Customer
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Total Outstanding Udhaar
          </span>
          <p className="mt-2 font-serif text-4xl text-[#D8874A]">
            <AnimatedCounter value={metrics.totalPendingCredit} currency />
          </p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Active Credit Customers
          </span>
          <p className="mt-2 font-serif text-4xl text-[#253A2E]">
            {metrics.customersWithCreditCount}
          </p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Total Customers Tracked
          </span>
          <p className="mt-2 font-serif text-4xl text-[#292821]">{state.customers.length}</p>
        </Card>
      </div>

      {/* Search, Filter & Sort */}
      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777467]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer by name, phone, or street..."
            className="w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] py-2.5 pl-10 pr-4 text-sm text-[#292821]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'pending', 'settled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#253A2E] text-[#FAF8F3]'
                  : 'border border-[#E2D9CB] bg-[#FAF8F3] text-[#777467]'
              }`}
            >
              {st}
            </button>
          ))}
          <select
            aria-label="Sort customers"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'balance_desc' | 'balance_asc' | 'name')
            }
            className="rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#292821]"
          >
            <option value="balance_desc">Highest Balance</option>
            <option value="balance_asc">Lowest Balance</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Master-Detail Customer Ledger */}
      {enrichedCustomers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No matching customers"
          description="Try adjusting your filter or add a new customer."
          action={
            <Button variant="primary" onClick={() => setNewCustOpen(true)}>
              Add Customer
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.15fr]">
          {/* Customer List */}
          <div className="space-y-3">
            {enrichedCustomers.map(({ customer, balance, txs }) => {
              const isSelected = activeDetail?.customer.id === customer.id;
              return (
                <button
                  key={customer.id}
                  type="button"
                  onClick={() => setSelectedCustomerId(customer.id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#253A2E] bg-[#FAF8F3] shadow-md'
                      : 'border-[#E2D9CB] bg-[#FAF8F3]/75 hover:bg-[#FAF8F3]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-base font-bold text-[#292821]">{customer.name}</p>
                      <p className="text-xs text-[#777467]">
                        {customer.area} • {customer.phone}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-serif text-2xl ${
                          balance > 0 ? 'text-[#D8874A]' : 'text-[#68886C]'
                        }`}
                      >
                        {formatINR(balance)}
                      </p>
                      <Badge variant={balance > 0 ? 'orange' : 'green'}>
                        {balance > 0 ? 'Pending' : 'Settled'}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-[#777467]">
                    {txs.length} {txs.length === 1 ? 'transaction' : 'transactions'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Customer History & Actions */}
          {activeDetail && (
            <Card className="h-fit sticky top-24">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2D9CB] pb-4">
                <div>
                  <h2 className="font-serif text-3xl text-[#292821]">
                    {activeDetail.customer.name}
                  </h2>
                  <p className="text-xs text-[#777467]">
                    {activeDetail.customer.phone} • {activeDetail.customer.area}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777467]">
                    Outstanding Balance
                  </span>
                  <p className="font-serif text-4xl text-[#D8874A]">
                    {formatINR(activeDetail.balance)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <Button
                  variant="accent"
                  size="sm"
                  onClick={() =>
                    setTxModal({
                      open: true,
                      type: 'credit',
                      customer: activeDetail.customer,
                    })
                  }
                >
                  <Plus className="h-4 w-4" />
                  Add Credit
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    setTxModal({
                      open: true,
                      type: 'repayment',
                      customer: activeDetail.customer,
                    })
                  }
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  Record Repayment
                </Button>
                {activeDetail.balance > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      openFriendlyReminder(activeDetail.customer, activeDetail.balance)
                    }
                  >
                    <MessageSquareHeart className="h-4 w-4 text-[#354B3B]" />
                    Prepare Friendly Reminder
                  </Button>
                )}
              </div>

              <div className="mt-6">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#777467] mb-3">
                  Transaction History
                </h3>
                {activeDetail.txs.length === 0 ? (
                  <p className="text-sm text-[#777467]">No credit history recorded yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {activeDetail.txs.map((tx) => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between rounded-xl border border-[#E2D9CB]/80 bg-[#F5F0E6]/65 px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                              tx.type === 'credit'
                                ? 'bg-[#F3DFCC] text-[#9E5622]'
                                : 'bg-[#68886C]/15 text-[#253A2E]'
                            }`}
                          >
                            {tx.type === 'credit' ? (
                              <ArrowUpRight className="h-4 w-4" />
                            ) : (
                              <ArrowDownLeft className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#292821]">{tx.note}</p>
                            <p className="text-[11px] text-[#777467]">
                              {formatReadableDate(tx.date)} •{' '}
                              {tx.type === 'credit' ? 'Credit added' : 'Repayment'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-bold text-sm shrink-0 ${
                            tx.type === 'credit' ? 'text-[#D8874A]' : 'text-[#354B3B]'
                          }`}
                        >
                          {tx.type === 'credit' ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* New Customer Modal */}
      <Modal open={newCustOpen} onClose={() => setNewCustOpen(false)} title="Add Customer">
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Name</label>
            <input
              type="text"
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="e.g., Meenakshi"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Phone</label>
            <input
              type="text"
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="+91 98400 12345"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Neighbourhood / Street
            </label>
            <input
              type="text"
              value={custArea}
              onChange={(e) => setCustArea(e.target.value)}
              placeholder="e.g., East Mada St"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          {custError && <p className="text-xs text-[#C76B5D]">{custError}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setNewCustOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Customer
            </Button>
          </div>
        </form>
      </Modal>

      {/* Credit / Repayment Modal */}
      <Modal
        open={txModal.open}
        onClose={() => setTxModal({ open: false, type: 'credit' })}
        title={txModal.type === 'credit' ? 'Add Customer Credit' : 'Record Repayment'}
        subtitle={txModal.customer ? `Customer: ${txModal.customer.name}` : undefined}
      >
        <form onSubmit={handleRecordTx} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Amount (₹)
            </label>
            <input
              type="number"
              min={1}
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="e.g., 300"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Note</label>
            <input
              type="text"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              placeholder={
                txModal.type === 'credit' ? 'e.g., Milk & rice provisions' : 'e.g., Paid via UPI'
              }
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2.5 text-sm"
            />
          </div>
          {txError && <p className="text-xs text-[#C76B5D]">{txError}</p>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setTxModal({ open: false, type: 'credit' })}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Confirm &amp; Save
            </Button>
          </div>
        </form>
      </Modal>

      {/* Friendly Reminder Preview Modal (never auto-sends!) */}
      <Modal
        open={Boolean(reminderPreviewCust)}
        onClose={() => setReminderPreviewCust(null)}
        title="Review Payment Reminder"
        subtitle="KadaiKural never sends customer messages automatically. Edit and copy below when ready."
      >
        <div className="space-y-4">
          <textarea
            rows={4}
            value={customReminderMsg}
            onChange={(e) => setCustomReminderMsg(e.target.value)}
            className="w-full rounded-2xl border border-[#E2D9CB] bg-[#F5F0E6]/70 p-3.5 text-sm text-[#292821]"
          />
          <div className="flex flex-wrap justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(customReminderMsg);
                addToast({
                  type: 'success',
                  title: 'Reminder copied',
                  description: `Ready to paste in WhatsApp/SMS for ${reminderPreviewCust?.name}.`,
                });
                setReminderPreviewCust(null);
              }}
            >
              <Copy className="h-4 w-4" />
              Copy Message
            </Button>
            <Button variant="ghost" onClick={() => setReminderPreviewCust(null)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
