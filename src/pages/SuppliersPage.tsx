import React, { useState } from 'react';
import {
  BellPlus,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Phone,
  Plus,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { AnimatedCounter } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card, Modal } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { Supplier } from '../types';
import { formatINR, formatReadableDate, getLocalDateString } from '../utils/formatters';

export const SuppliersPage: React.FC = () => {
  const {
    state,
    metrics,
    addSupplier,
    updateSupplier,
    recordSupplierPurchase,
    paySupplier,
    addReminder,
    addToast,
  } = useShop();

  const [supModal, setSupModal] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [productsText, setProductsText] = useState('');
  const [pendingPayment, setPendingPayment] = useState('0');
  const [supError, setSupError] = useState('');

  const [purchaseModal, setPurchaseModal] = useState<Supplier | null>(null);
  const [items, setItems] = useState('');
  const [totalAmt, setTotalAmt] = useState('');
  const [paidAmt, setPaidAmt] = useState('');
  const [purchaseError, setPurchaseError] = useState('');

  const [payModal, setPayModal] = useState<Supplier | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const reorderProducts = state.products.filter((p) => state.reorderList.includes(p.id));

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setProductsText('');
    setPendingPayment('0');
    setSupError('');
    setSupModal(true);
  };

  const openEdit = (s: Supplier) => {
    setEditing(s);
    setName(s.name);
    setPhone(s.phone);
    setProductsText(s.productsSupplied.join(', '));
    setPendingPayment(String(s.pendingPayment));
    setSupError('');
    setSupModal(true);
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setSupError('Supplier name is required.');
      return;
    }
    const productsSupplied = productsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editing) {
      updateSupplier(editing.id, {
        name: name.trim(),
        phone: phone.trim() || '+91 98400 00000',
        productsSupplied,
        pendingPayment: Math.max(0, Number(pendingPayment) || 0),
      });
      addToast({ type: 'success', title: `${name.trim()} updated` });
    } else {
      addSupplier({
        name: name.trim(),
        phone: phone.trim() || '+91 98400 00000',
        productsSupplied,
        pendingPayment: Math.max(0, Number(pendingPayment) || 0),
        lastPurchaseDate: getLocalDateString(0),
      });
      addToast({ type: 'success', title: `${name.trim()} added` });
    }
    setSupModal(false);
  };

  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseModal) return;
    const total = Number(totalAmt);
    const paid = Number(paidAmt) || 0;
    if (!items.trim() || !Number.isFinite(total) || total <= 0) {
      setPurchaseError('Enter items purchased and a valid bill amount.');
      return;
    }
    recordSupplierPurchase(purchaseModal.id, items.trim(), Math.round(total), Math.round(paid));
    addToast({
      type: 'success',
      title: `Purchase logged from ${purchaseModal.name}`,
      description: `Bill ${formatINR(Math.round(total))}, Paid ${formatINR(Math.round(paid))}`,
    });
    setPurchaseModal(null);
    setItems('');
    setTotalAmt('');
    setPaidAmt('');
    setPurchaseError('');
  };

  const handlePaySupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    paySupplier(payModal.id, Math.round(amt));
    addToast({
      type: 'success',
      title: `Paid ${payModal.name}`,
      description: `${formatINR(Math.round(amt))} recorded and added to expenses.`,
    });
    setPayModal(null);
    setPayAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#292821]">
            Supplier Management
          </h1>
          <p className="mt-1 text-sm text-[#777467]">
            Keep track of wholesale distributors, pending bills, purchase history, and reorder
            lists.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Supplier
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Total Suppliers
          </span>
          <p className="mt-2 font-serif text-4xl text-[#292821]">{state.suppliers.length}</p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Pending Supplier Dues
          </span>
          <p className="mt-2 font-serif text-4xl text-[#D8874A]">
            <AnimatedCounter value={metrics.pendingSupplierPayments} currency />
          </p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Items Queued for Reorder
          </span>
          <p className="mt-2 font-serif text-4xl text-[#253A2E]">{reorderProducts.length}</p>
        </Card>
      </div>

      {/* Supplier Profiles Grid */}
      <div className="grid gap-5 lg:grid-cols-3">
        {state.suppliers.map((sup) => {
          const history = state.supplierPurchases.filter((sp) => sp.supplierId === sup.id);
          return (
            <Card key={sup.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDE5D7] text-[#253A2E]">
                      <Truck className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-[#292821]">{sup.name}</h2>
                      <p className="flex items-center gap-1 text-xs text-[#777467]">
                        <Phone className="h-3 w-3" /> {sup.phone}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEdit(sup)}
                    aria-label={`Edit ${sup.name}`}
                    className="rounded-lg p-1.5 text-[#777467] hover:bg-[#EDE5D7] cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {sup.productsSupplied.map((item) => (
                    <Badge key={item} variant="muted">
                      {item}
                    </Badge>
                  ))}
                </div>

                <div className="mt-4 rounded-xl bg-[#F5F0E6] p-3.5 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[#777467] uppercase">
                      Pending Payment
                    </span>
                    <p
                      className={`font-serif text-2xl ${
                        sup.pendingPayment > 0 ? 'text-[#D8874A]' : 'text-[#68886C]'
                      }`}
                    >
                      {formatINR(sup.pendingPayment)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-[#777467]">Last purchase</span>
                    <p className="text-xs font-semibold text-[#292821]">
                      {formatReadableDate(sup.lastPurchaseDate)}
                    </p>
                  </div>
                </div>

                {history.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#777467] mb-2">
                      Recent Purchases
                    </p>
                    <div className="space-y-1.5">
                      {history.slice(0, 2).map((h) => (
                        <div
                          key={h.id}
                          className="rounded-lg border border-[#E2D9CB]/70 bg-[#F5F0E6]/50 px-2.5 py-2 text-xs"
                        >
                          <p className="font-medium text-[#292821]">{h.items}</p>
                          <p className="text-[#777467]">
                            Bill {formatINR(h.amount)} • Paid {formatINR(h.paidAmount)} •{' '}
                            {formatReadableDate(h.date)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E2D9CB] pt-3">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPurchaseModal(sup);
                    setPurchaseError('');
                  }}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Log Purchase
                </Button>
                {sup.pendingPayment > 0 && (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setPayModal(sup);
                      setPayAmount(String(sup.pendingPayment));
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Pay Due
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    addReminder({
                      title: `Pay ${sup.name}${sup.pendingPayment > 0 ? ` (${formatINR(sup.pendingPayment)})` : ''}`,
                      category: 'Supplier payment',
                      dueDate: getLocalDateString(1),
                      amount: sup.pendingPayment || undefined,
                      relatedName: sup.name,
                      source: 'manual',
                    });
                    addToast({
                      type: 'success',
                      title: 'Supplier reminder created',
                      description: `Scheduled for tomorrow for ${sup.name}.`,
                    });
                  }}
                >
                  <BellPlus className="h-3.5 w-3.5" />
                  Remind
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Reorder List Section */}
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <ClipboardList className="h-5 w-5 text-[#D8874A]" />
          <h2 className="font-serif text-2xl text-[#292821]">Active Reorder List</h2>
        </div>
        {reorderProducts.length === 0 ? (
          <p className="text-sm text-[#777467]">
            No products queued for reorder yet. Flag any low-stock item from Inventory.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {reorderProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/70 px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-sm text-[#292821]">{p.name}</p>
                  <p className="text-xs text-[#777467]">
                    From {p.supplierName} • Currently {p.quantity} {p.unit}
                  </p>
                </div>
                <Badge variant="orange">Min {p.minStock}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Add/Edit Supplier Modal */}
      <Modal
        open={supModal}
        onClose={() => setSupModal(false)}
        title={editing ? 'Edit Supplier' : 'Add Supplier'}
      >
        <form onSubmit={handleSaveSupplier} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Products Supplied (comma separated)
            </label>
            <input
              type="text"
              value={productsText}
              onChange={(e) => setProductsText(e.target.value)}
              placeholder="Rice, Oil, Sugar"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Pending Payment (₹)
            </label>
            <input
              type="number"
              min={0}
              value={pendingPayment}
              onChange={(e) => setPendingPayment(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
            />
          </div>
          {supError && <p className="text-xs text-[#C76B5D]">{supError}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setSupModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Supplier
            </Button>
          </div>
        </form>
      </Modal>

      {/* Log Purchase Modal */}
      <Modal
        open={Boolean(purchaseModal)}
        onClose={() => setPurchaseModal(null)}
        title={`Log Purchase — ${purchaseModal?.name || ''}`}
      >
        <form onSubmit={handleSavePurchase} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Items Purchased
            </label>
            <input
              type="text"
              value={items}
              onChange={(e) => setItems(e.target.value)}
              placeholder="e.g., 20 Milk packets, 10 Bread loaves"
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Total Bill (₹)
              </label>
              <input
                type="number"
                min={1}
                value={totalAmt}
                onChange={(e) => setTotalAmt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Paid Now (₹)
              </label>
              <input
                type="number"
                min={0}
                value={paidAmt}
                onChange={(e) => setPaidAmt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          {purchaseError && <p className="text-xs text-[#C76B5D]">{purchaseError}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setPurchaseModal(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Record Purchase
            </Button>
          </div>
        </form>
      </Modal>

      {/* Pay Supplier Modal */}
      <Modal
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        title={`Pay ${payModal?.name || ''}`}
        subtitle={`Current pending due: ${formatINR(payModal?.pendingPayment || 0)}`}
      >
        <form onSubmit={handlePaySupplier} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">
              Payment Amount (₹)
            </label>
            <input
              type="number"
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setPayModal(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Confirm Payment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
