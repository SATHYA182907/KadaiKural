import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createDemoState } from '../data/demoData';
import {
  AppView,
  CreditTransaction,
  Customer,
  ExpenseRecord,
  ParsedTransactionDraft,
  Product,
  Reminder,
  ReminderStatus,
  SaleRecord,
  ShopSettings,
  ShopState,
  Supplier,
  ToastMessage,
} from '../types';
import { formatINR, getLocalDateString, uid } from '../utils/formatters';

const STORAGE_KEY = 'kadaikural_shop_state_v1';

interface ShopContextValue {
  state: ShopState;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Auth / Demo actions
  signInDemo: () => void;
  signInWithProfile: (ownerName: string, shopName: string, phoneOrEmail: string) => void;
  signOut: () => void;

  // Sales
  addSale: (sale: Omit<SaleRecord, 'id' | 'createdAt'>) => void;
  deleteSale: (id: string) => void;

  // Expenses
  addExpense: (expense: Omit<ExpenseRecord, 'id' | 'createdAt'>) => void;
  updateExpense: (id: string, patch: Partial<ExpenseRecord>) => void;
  deleteExpense: (id: string) => void;

  // Customers & Udhaar
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt' | 'lastActivityAt'>) => Customer;
  addCreditTransaction: (tx: Omit<CreditTransaction, 'id' | 'createdAt'>) => void;
  getCustomerBalance: (customerId: string) => number;

  // Inventory
  addProduct: (product: Omit<Product, 'id' | 'updatedAt' | 'unitsSoldThisWeek'>) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (productId: string, delta: number, reason: string) => void;
  toggleReorderItem: (productId: string) => void;

  // Suppliers
  addSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  updateSupplier: (id: string, patch: Partial<Supplier>) => void;
  recordSupplierPurchase: (supplierId: string, items: string, amount: number, paidAmount: number) => void;
  paySupplier: (supplierId: string, amount: number) => void;

  // Reminders
  addReminder: (reminder: Omit<Reminder, 'id' | 'createdAt' | 'completed'>) => void;
  toggleReminder: (id: string) => void;
  deleteReminder: (id: string) => void;
  getReminderStatus: (reminder: Reminder) => ReminderStatus;

  // Voice commit
  commitVoiceDrafts: (drafts: ParsedTransactionDraft[]) => number;

  // Settings & Data management
  updateSettings: (patch: Partial<ShopSettings>) => void;
  resetDemoData: () => void;
  exportShopData: () => string;

  // Derived metrics
  metrics: {
    todaySales: number;
    yesterdaySales: number;
    todayExpenses: number;
    yesterdayExpenses: number;
    totalPendingCredit: number;
    customersWithCreditCount: number;
    estimatedProfit: number;
    lowStockProducts: Product[];
    outOfStockProducts: Product[];
    inventoryValue: number;
    pendingSupplierPayments: number;
    upcomingRemindersCount: number;
    overdueRemindersCount: number;
    weeklyChart: Array<{
      date: string;
      label: string;
      sales: number;
      expenses: number;
    }>;
  };
}

const ShopContext = createContext<ShopContextValue | null>(null);

function loadInitialState(): ShopState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShopState;
      if (parsed && Array.isArray(parsed.sales) && Array.isArray(parsed.products) && parsed.settings) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh demo data if localStorage is unavailable or corrupted
  }
  return createDemoState();
}

export const ShopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ShopState>(loadInitialState);
  const [activeView, setActiveView] = useState<AppView>(() =>
    loadInitialState().session?.isAuthenticated ? 'overview' : 'landing',
  );
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  const signInDemo = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, demoMode: true },
      session: {
        isAuthenticated: true,
        isDemo: true,
        ownerName: prev.settings.ownerName || 'Shop Owner',
        shopName: prev.settings.shopName || 'Sri Lakshmi Stores',
        phoneOrEmail: 'demo@kadaikural.in',
        signedInAt: new Date().toISOString(),
      },
    }));
    setActiveView('overview');
    addToast({
      type: 'success',
      title: 'Welcome to Sri Lakshmi Stores',
      description: 'Demo mode active with sample Indian kirana shop records.',
    });
  }, [addToast]);

  const signInWithProfile = useCallback(
    (ownerName: string, shopName: string, phoneOrEmail: string) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ownerName: ownerName.trim() || prev.settings.ownerName,
          shopName: shopName.trim() || prev.settings.shopName,
          phone: phoneOrEmail.trim() || prev.settings.phone,
          demoMode: true,
        },
        session: {
          isAuthenticated: true,
          isDemo: true,
          ownerName: ownerName.trim() || 'Shop Owner',
          shopName: shopName.trim() || 'Sri Lakshmi Stores',
          phoneOrEmail: phoneOrEmail.trim() || 'owner@kadaikural.in',
          signedInAt: new Date().toISOString(),
        },
      }));
      setActiveView('overview');
      addToast({
        type: 'success',
        title: `Signed in to ${shopName.trim() || 'your shop'}`,
        description: 'Your local-first shop workspace is ready.',
      });
    },
    [addToast],
  );

  const signOut = useCallback(() => {
    setState((prev) => ({
      ...prev,
      session: { ...prev.session, isAuthenticated: false },
    }));
    setActiveView('landing');
    addToast({ type: 'info', title: 'Signed out', description: 'Your shop data stays saved locally.' });
  }, [addToast]);

  const addSale = useCallback((sale: Omit<SaleRecord, 'id' | 'createdAt'>) => {
    const newSale: SaleRecord = {
      ...sale,
      id: uid('sale'),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, sales: [newSale, ...prev.sales] }));
  }, []);

  const deleteSale = useCallback((id: string) => {
    setState((prev) => ({ ...prev, sales: prev.sales.filter((s) => s.id !== id) }));
  }, []);

  const addExpense = useCallback((expense: Omit<ExpenseRecord, 'id' | 'createdAt'>) => {
    const newExp: ExpenseRecord = {
      ...expense,
      id: uid('exp'),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, expenses: [newExp, ...prev.expenses] }));
  }, []);

  const updateExpense = useCallback((id: string, patch: Partial<ExpenseRecord>) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
  }, []);

  const addCustomer = useCallback((customer: Omit<Customer, 'id' | 'createdAt' | 'lastActivityAt'>): Customer => {
    const now = new Date().toISOString();
    const created: Customer = {
      ...customer,
      id: uid('cust'),
      createdAt: now,
      lastActivityAt: now,
    };
    setState((prev) => ({ ...prev, customers: [...prev.customers, created] }));
    return created;
  }, []);

  const addCreditTransaction = useCallback((tx: Omit<CreditTransaction, 'id' | 'createdAt'>) => {
    const now = new Date().toISOString();
    const created: CreditTransaction = {
      ...tx,
      id: uid('ct'),
      createdAt: now,
    };
    setState((prev) => ({
      ...prev,
      creditTransactions: [...prev.creditTransactions, created],
      customers: prev.customers.map((c) => (c.id === tx.customerId ? { ...c, lastActivityAt: now } : c)),
    }));
  }, []);

  const getCustomerBalance = useCallback(
    (customerId: string): number => {
      return state.creditTransactions
        .filter((t) => t.customerId === customerId)
        .reduce((sum, t) => (t.type === 'credit' ? sum + t.amount : sum - t.amount), 0);
    },
    [state.creditTransactions],
  );

  const addProduct = useCallback((product: Omit<Product, 'id' | 'updatedAt' | 'unitsSoldThisWeek'>) => {
    const created: Product = {
      ...product,
      id: uid('prod'),
      unitsSoldThisWeek: 0,
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, products: [created, ...prev.products] }));
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p,
      ),
    }));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
      reorderList: prev.reorderList.filter((r) => r !== id),
    }));
  }, []);

  const adjustStock = useCallback((productId: string, delta: number, reason: string) => {
    const now = new Date().toISOString();
    const today = getLocalDateString(0);
    setState((prev) => {
      const target = prev.products.find((p) => p.id === productId);
      if (!target) return prev;
      const nextQty = Math.max(0, target.quantity + delta);
      return {
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, quantity: nextQty, updatedAt: now } : p,
        ),
        stockMovements: [
          {
            id: uid('sm'),
            productId,
            productName: target.name,
            delta,
            reason,
            date: today,
            createdAt: now,
          },
          ...prev.stockMovements,
        ],
      };
    });
  }, []);

  const toggleReorderItem = useCallback((productId: string) => {
    setState((prev) => ({
      ...prev,
      reorderList: prev.reorderList.includes(productId)
        ? prev.reorderList.filter((id) => id !== productId)
        : [...prev.reorderList, productId],
    }));
  }, []);

  const addSupplier = useCallback((supplier: Omit<Supplier, 'id'>) => {
    setState((prev) => ({
      ...prev,
      suppliers: [{ ...supplier, id: uid('sup') }, ...prev.suppliers],
    }));
  }, []);

  const updateSupplier = useCallback((id: string, patch: Partial<Supplier>) => {
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const recordSupplierPurchase = useCallback(
    (supplierId: string, items: string, amount: number, paidAmount: number) => {
      const today = getLocalDateString(0);
      const pendingDelta = Math.max(0, amount - paidAmount);
      setState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) =>
          s.id === supplierId
            ? { ...s, pendingPayment: s.pendingPayment + pendingDelta, lastPurchaseDate: today }
            : s,
        ),
        supplierPurchases: [
          {
            id: uid('sp'),
            supplierId,
            items,
            amount,
            paidAmount,
            date: today,
            createdAt: new Date().toISOString(),
          },
          ...prev.supplierPurchases,
        ],
      }));
    },
    [],
  );

  const paySupplier = useCallback((supplierId: string, amount: number) => {
    const today = getLocalDateString(0);
    setState((prev) => {
      const sup = prev.suppliers.find((s) => s.id === supplierId);
      if (!sup) return prev;
      const actualPay = Math.min(sup.pendingPayment, amount);
      return {
        ...prev,
        suppliers: prev.suppliers.map((s) =>
          s.id === supplierId ? { ...s, pendingPayment: Math.max(0, s.pendingPayment - actualPay) } : s,
        ),
        expenses: [
          {
            id: uid('exp'),
            amount: actualPay,
            category: 'Inventory purchases',
            description: `Supplier payment to ${sup.name}`,
            date: today,
            createdAt: new Date().toISOString(),
            source: 'manual',
          },
          ...prev.expenses,
        ],
      };
    });
  }, []);

  const addReminder = useCallback((reminder: Omit<Reminder, 'id' | 'createdAt' | 'completed'>) => {
    setState((prev) => ({
      ...prev,
      reminders: [
        {
          ...reminder,
          id: uid('rem'),
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...prev.reminders,
      ],
    }));
  }, []);

  const toggleReminder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
    }));
  }, []);

  const deleteReminder = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== id),
    }));
  }, []);

  const getReminderStatus = useCallback((reminder: Reminder): ReminderStatus => {
    if (reminder.completed) return 'completed';
    const today = getLocalDateString(0);
    return reminder.dueDate < today ? 'overdue' : 'upcoming';
  }, []);

  const commitVoiceDrafts = useCallback((drafts: ParsedTransactionDraft[]): number => {
    const now = new Date().toISOString();
    let committed = 0;

    setState((prev) => {
      let nextSales = [...prev.sales];
      let nextExpenses = [...prev.expenses];
      let nextCustomers = [...prev.customers];
      let nextCreditTxs = [...prev.creditTransactions];
      let nextProducts = [...prev.products];
      let nextStockMovements = [...prev.stockMovements];
      let nextSuppliers = [...prev.suppliers];
      let nextReminders = [...prev.reminders];
      let nextReorder = [...prev.reorderList];

      for (const draft of drafts) {
        if (draft.kind === 'sale' && draft.amount && draft.amount > 0) {
          nextSales = [
            {
              id: uid('sale'),
              amount: draft.amount,
              description: draft.title || 'Voice recorded counter sales',
              paymentMethod: 'Cash',
              date: draft.date,
              createdAt: now,
              source: 'voice',
            },
            ...nextSales,
          ];
          committed++;
        } else if (draft.kind === 'expense' && draft.amount && draft.amount > 0) {
          nextExpenses = [
            {
              id: uid('exp'),
              amount: draft.amount,
              category: (draft.category as ExpenseRecord['category']) || 'Miscellaneous',
              description: draft.note || draft.title,
              date: draft.date,
              createdAt: now,
              source: 'voice',
            },
            ...nextExpenses,
          ];
          committed++;
        } else if ((draft.kind === 'credit' || draft.kind === 'repayment') && draft.amount && draft.amount > 0) {
          const nameQuery = (draft.customerName || 'Walk-in Customer').trim();
          let existing = nextCustomers.find(
            (c) =>
              c.name.toLowerCase() === nameQuery.toLowerCase() ||
              c.name.toLowerCase().split(' ')[0] === nameQuery.toLowerCase().split(' ')[0],
          );
          if (!existing) {
            existing = {
              id: uid('cust'),
              name: nameQuery,
              phone: '+91 98400 00000',
              area: 'Local Neighbourhood',
              createdAt: now,
              lastActivityAt: now,
            };
            nextCustomers = [...nextCustomers, existing];
          } else {
            nextCustomers = nextCustomers.map((c) =>
              c.id === existing!.id ? { ...c, lastActivityAt: now } : c,
            );
          }

          nextCreditTxs = [
            ...nextCreditTxs,
            {
              id: uid('ct'),
              customerId: existing.id,
              type: draft.kind === 'credit' ? 'credit' : 'repayment',
              amount: draft.amount,
              note: draft.note || (draft.kind === 'credit' ? 'Voice udhaar entry' : 'Voice repayment'),
              date: draft.date,
              createdAt: now,
              source: 'voice',
            },
          ];
          committed++;
        } else if (draft.kind === 'stock_add' && draft.productName && draft.quantity) {
          const prod = nextProducts.find((p) => p.name.toLowerCase() === draft.productName!.toLowerCase());
          if (prod) {
            nextProducts = nextProducts.map((p) =>
              p.id === prod.id ? { ...p, quantity: p.quantity + draft.quantity!, updatedAt: now } : p,
            );
            nextStockMovements = [
              {
                id: uid('sm'),
                productId: prod.id,
                productName: prod.name,
                delta: draft.quantity,
                reason: 'Voice stock addition',
                date: draft.date,
                createdAt: now,
              },
              ...nextStockMovements,
            ];
            committed++;
          }
        } else if (draft.kind === 'stock_low_mark' && draft.productName) {
          const prod = nextProducts.find((p) => p.name.toLowerCase() === draft.productName!.toLowerCase());
          if (prod && !nextReorder.includes(prod.id)) {
            nextReorder = [...nextReorder, prod.id];
            committed++;
          }
        } else if (draft.kind === 'supplier_payment' && draft.supplierName && draft.amount) {
          const sup = nextSuppliers.find((s) => s.name.toLowerCase() === draft.supplierName!.toLowerCase());
          if (sup) {
            nextSuppliers = nextSuppliers.map((s) =>
              s.id === sup.id ? { ...s, pendingPayment: Math.max(0, s.pendingPayment - draft.amount!) } : s,
            );
            nextExpenses = [
              {
                id: uid('exp'),
                amount: draft.amount,
                category: 'Inventory purchases',
                description: `Supplier payment to ${sup.name}`,
                date: draft.date,
                createdAt: now,
                source: 'voice',
              },
              ...nextExpenses,
            ];
            committed++;
          }
        } else if (draft.kind === 'reminder') {
          nextReminders = [
            {
              id: uid('rem'),
              title: draft.title,
              category: (draft.category as Reminder['category']) || 'Personal business task',
              dueDate: draft.date,
              amount: draft.amount,
              relatedName: draft.supplierName || draft.customerName,
              completed: false,
              createdAt: now,
              source: 'voice',
            },
            ...nextReminders,
          ];
          committed++;
        }
      }

      return {
        ...prev,
        sales: nextSales,
        expenses: nextExpenses,
        customers: nextCustomers,
        creditTransactions: nextCreditTxs,
        products: nextProducts,
        stockMovements: nextStockMovements,
        suppliers: nextSuppliers,
        reminders: nextReminders,
        reorderList: nextReorder,
      };
    });

    return committed;
  }, []);

  const updateSettings = useCallback((patch: Partial<ShopSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      session: {
        ...prev.session,
        shopName: patch.shopName ?? prev.session.shopName,
        ownerName: patch.ownerName ?? prev.session.ownerName,
      },
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createDemoState();
    setState((prev) => ({
      ...fresh,
      session: { ...prev.session, isAuthenticated: true, isDemo: true },
    }));
    addToast({
      type: 'success',
      title: 'Demo data restored',
      description: `Sri Lakshmi Stores reset to fresh sample records (${formatINR(6500)} today's sales).`,
    });
  }, [addToast]);

  const exportShopData = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const metrics = useMemo(() => {
    const today = getLocalDateString(0);
    const yesterday = getLocalDateString(-1);

    const todaySales = state.sales
      .filter((s) => s.date === today)
      .reduce((sum, s) => sum + s.amount, 0);
    const yesterdaySales = state.sales
      .filter((s) => s.date === yesterday)
      .reduce((sum, s) => sum + s.amount, 0);

    const todayExpenses = state.expenses
      .filter((e) => e.date === today)
      .reduce((sum, e) => sum + e.amount, 0);
    const yesterdayExpenses = state.expenses
      .filter((e) => e.date === yesterday)
      .reduce((sum, e) => sum + e.amount, 0);

    let totalPendingCredit = 0;
    let customersWithCreditCount = 0;
    for (const c of state.customers) {
      const bal = state.creditTransactions
        .filter((t) => t.customerId === c.id)
        .reduce((acc, t) => (t.type === 'credit' ? acc + t.amount : acc - t.amount), 0);
      if (bal > 0) {
        totalPendingCredit += bal;
        customersWithCreditCount++;
      }
    }

    // Transparent profit estimation: sales less estimated wholesale COGS (~43.08%) and today's expenses
    const estimatedProfit = Math.max(0, Math.round(todaySales * 0.56923) - todayExpenses);

    const lowStockProducts = state.products.filter((p) => p.quantity > 0 && p.quantity <= p.minStock);
    const outOfStockProducts = state.products.filter((p) => p.quantity === 0);
    const inventoryValue = state.products.reduce((sum, p) => sum + p.quantity * p.purchasePrice, 0);
    const pendingSupplierPayments = state.suppliers.reduce((sum, s) => sum + s.pendingPayment, 0);

    const upcomingRemindersCount = state.reminders.filter(
      (r) => !r.completed && r.dueDate >= today,
    ).length;
    const overdueRemindersCount = state.reminders.filter(
      (r) => !r.completed && r.dueDate < today,
    ).length;

    const weeklyChart = Array.from({ length: 7 }, (_, idx) => {
      const offset = idx - 6;
      const dateStr = getLocalDateString(offset);
      const d = new Date(`${dateStr}T00:00:00`);
      const label =
        offset === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' });
      const sales = state.sales
        .filter((s) => s.date === dateStr)
        .reduce((sum, s) => sum + s.amount, 0);
      const expenses = state.expenses
        .filter((e) => e.date === dateStr)
        .reduce((sum, e) => sum + e.amount, 0);
      return { date: dateStr, label, sales, expenses };
    });

    return {
      todaySales,
      yesterdaySales,
      todayExpenses,
      yesterdayExpenses,
      totalPendingCredit,
      customersWithCreditCount,
      estimatedProfit,
      lowStockProducts,
      outOfStockProducts,
      inventoryValue,
      pendingSupplierPayments,
      upcomingRemindersCount,
      overdueRemindersCount,
      weeklyChart,
    };
  }, [state]);

  const value: ShopContextValue = {
    state,
    activeView,
    setActiveView,
    globalSearch,
    setGlobalSearch,
    toasts,
    addToast,
    dismissToast,
    signInDemo,
    signInWithProfile,
    signOut,
    addSale,
    deleteSale,
    addExpense,
    updateExpense,
    deleteExpense,
    addCustomer,
    addCreditTransaction,
    getCustomerBalance,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustStock,
    toggleReorderItem,
    addSupplier,
    updateSupplier,
    recordSupplierPurchase,
    paySupplier,
    addReminder,
    toggleReminder,
    deleteReminder,
    getReminderStatus,
    commitVoiceDrafts,
    updateSettings,
    resetDemoData,
    exportShopData,
    metrics,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
};

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside ShopProvider');
  return ctx;
}
