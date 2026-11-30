import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ClipboardList,
  Edit3,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AnimatedCounter } from '../components/animations/MotionPrimitives';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui/Primitives';
import { useShop } from '../store/ShopContext';
import { Product } from '../types';
import { formatINR, formatReadableDate } from '../utils/formatters';

export const InventoryPage: React.FC = () => {
  const {
    state,
    metrics,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    toggleReorderItem,
    addToast,
  } = useShop();

  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'reorder'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Dairy');
  const [quantity, setQuantity] = useState('10');
  const [unit, setUnit] = useState('packets');
  const [purchasePrice, setPurchasePrice] = useState('25');
  const [sellingPrice, setSellingPrice] = useState('30');
  const [minStock, setMinStock] = useState('10');
  const [supplierName, setSupplierName] = useState(state.suppliers[0]?.name || 'Kumar Suppliers');
  const [formError, setFormError] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter((p) => {
      if (stockFilter === 'low' && !(p.quantity > 0 && p.quantity <= p.minStock)) return false;
      if (stockFilter === 'out' && p.quantity !== 0) return false;
      if (stockFilter === 'reorder' && !state.reorderList.includes(p.id)) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q) &&
        !p.supplierName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.products, state.reorderList, search, stockFilter]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setCategory('Grains & Staples');
    setQuantity('20');
    setUnit('packets');
    setPurchasePrice('40');
    setSellingPrice('48');
    setMinStock('10');
    setSupplierName(state.suppliers[0]?.name || 'Sri Grocery Wholesale');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setCategory(p.category);
    setQuantity(String(p.quantity));
    setUnit(p.unit);
    setPurchasePrice(String(p.purchasePrice));
    setSellingPrice(String(p.sellingPrice));
    setMinStock(String(p.minStock));
    setSupplierName(p.supplierName);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    const payload = {
      name: name.trim(),
      category: category.trim() || 'General',
      quantity: Math.max(0, Number(quantity) || 0),
      unit: unit.trim() || 'units',
      purchasePrice: Math.max(1, Number(purchasePrice) || 1),
      sellingPrice: Math.max(1, Number(sellingPrice) || 1),
      minStock: Math.max(0, Number(minStock) || 0),
      supplierName: supplierName.trim() || 'Local Wholesale',
    };
    if (editing) {
      updateProduct(editing.id, payload);
      addToast({ type: 'success', title: `${payload.name} updated` });
    } else {
      addProduct(payload);
      addToast({ type: 'success', title: `${payload.name} added to inventory` });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#292821]">Inventory &amp; Stock</h1>
          <p className="mt-1 text-sm text-[#777467]">
            Monitor stock levels, spot low-stock warnings early, and prepare supplier reorder lists.
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Total Products
          </span>
          <p className="mt-2 font-serif text-4xl text-[#292821]">{state.products.length}</p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Low-Stock Products
          </span>
          <p className="mt-2 font-serif text-4xl text-[#D8874A]">
            {metrics.lowStockProducts.length}
          </p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Out-of-Stock
          </span>
          <p className="mt-2 font-serif text-4xl text-[#C76B5D]">
            {metrics.outOfStockProducts.length}
          </p>
        </Card>
        <Card>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777467]">
            Inventory Value
          </span>
          <p className="mt-2 font-serif text-4xl text-[#253A2E]">
            <AnimatedCounter value={metrics.inventoryValue} currency />
          </p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777467]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, category, or supplier..."
            className="w-full rounded-xl border border-[#E2D9CB] bg-[#FAF8F3] py-2.5 pl-10 pr-4 text-sm text-[#292821]"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'low', label: `Low Stock (${metrics.lowStockProducts.length})` },
            { id: 'out', label: `Out of Stock (${metrics.outOfStockProducts.length})` },
            { id: 'reorder', label: `Reorder List (${state.reorderList.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStockFilter(tab.id as 'all' | 'low' | 'out' | 'reorder')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                stockFilter === tab.id
                  ? 'bg-[#253A2E] text-[#FAF8F3]'
                  : 'border border-[#E2D9CB] bg-[#FAF8F3] text-[#777467]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="No products match this filter"
          description="Try viewing all items or add a new product to Sri Lakshmi Stores."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((p) => {
            const isOut = p.quantity === 0;
            const isLow = p.quantity > 0 && p.quantity <= p.minStock;
            const onReorder = state.reorderList.includes(p.id);
            return (
              <Card
                key={p.id}
                className={
                  isOut
                    ? 'border-[#C76B5D]/50 bg-[#C76B5D]/5'
                    : isLow
                      ? 'border-[#D8874A]/50'
                      : ''
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777467]">
                      {p.category}
                    </span>
                    <h3 className="text-lg font-bold text-[#292821]">{p.name}</h3>
                    <p className="text-xs text-[#777467]">Supplier: {p.supplierName}</p>
                  </div>
                  {isOut ? (
                    <Badge variant="red">Out of stock</Badge>
                  ) : isLow ? (
                    <Badge variant="orange">
                      <AlertTriangle className="h-3 w-3" /> Low stock
                    </Badge>
                  ) : (
                    <Badge variant="green">In stock</Badge>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F5F0E6] p-3">
                  <div>
                    <span className="text-[11px] text-[#777467]">Available</span>
                    <p className="font-serif text-2xl text-[#292821]">
                      {p.quantity} <span className="text-sm font-sans text-[#777467]">{p.unit}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => adjustStock(p.id, -1, 'Manual counter deduction')}
                      aria-label={`Decrease ${p.name} stock`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2D9CB] bg-[#FAF8F3] hover:bg-[#EDE5D7] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStock(p.id, 5, 'Manual quick restock (+5)')}
                      aria-label={`Add 5 to ${p.name} stock`}
                      className="flex h-8 px-2 items-center justify-center rounded-lg bg-[#253A2E] text-xs font-semibold text-[#FAF8F3] hover:bg-[#354B3B] cursor-pointer"
                    >
                      +5
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex justify-between text-xs text-[#777467]">
                  <span>Buy: {formatINR(p.purchasePrice)}</span>
                  <span>Sell: {formatINR(p.sellingPrice)}</span>
                  <span>Min: {p.minStock}</span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2D9CB] pt-3">
                  <button
                    type="button"
                    onClick={() => toggleReorderItem(p.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      onReorder
                        ? 'bg-[#D8874A] text-[#FAF8F3]'
                        : 'bg-[#EDE5D7] text-[#292821] hover:bg-[#E2D9CB]'
                    }`}
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    {onReorder ? 'In Reorder List' : 'Add to Reorder'}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="rounded-lg p-1.5 text-[#777467] hover:bg-[#EDE5D7] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteProduct(p.id);
                        addToast({ type: 'info', title: `${p.name} removed` });
                      }}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-lg p-1.5 text-[#777467] hover:bg-[#C76B5D]/15 hover:text-[#C76B5D] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Stock Movement History */}
      <Card>
        <h2 className="font-serif text-2xl text-[#292821] mb-3">Recent Stock Movements</h2>
        <div className="space-y-2">
          {state.stockMovements.slice(0, 6).map((sm) => (
            <div
              key={sm.id}
              className="flex items-center justify-between rounded-xl bg-[#F5F0E6]/70 px-3.5 py-2 text-sm"
            >
              <div>
                <span className="font-semibold text-[#292821]">{sm.productName}</span>
                <span className="ml-2 text-xs text-[#777467]">• {sm.reason}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#777467]">{formatReadableDate(sm.date)}</span>
                <Badge variant={sm.delta >= 0 ? 'green' : 'orange'}>
                  {sm.delta >= 0 ? `+${sm.delta}` : sm.delta}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Product' : 'Add Product'}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">Qty</label>
              <input
                type="number"
                min={0}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Min Stock
              </label>
              <input
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                min={1}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#777467] uppercase">
                Selling Price (₹)
              </label>
              <input
                type="number"
                min={1}
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#777467] uppercase">Supplier</label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E2D9CB] bg-[#F5F0E6]/60 px-3 py-2 text-sm"
            />
          </div>
          {formError && <p className="text-xs text-[#C76B5D]">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              {editing ? 'Update Product' : 'Save Product'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
