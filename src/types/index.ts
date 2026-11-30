export type AppView =
  | 'landing'
  | 'auth'
  | 'overview'
  | 'voice'
  | 'sales'
  | 'expenses'
  | 'udhaar'
  | 'inventory'
  | 'suppliers'
  | 'reminders'
  | 'insights'
  | 'settings';

export type LanguageMode = 'en' | 'ta' | 'tanglish';

export type ExpenseCategory =
  | 'Inventory purchases'
  | 'Electricity'
  | 'Rent'
  | 'Transport'
  | 'Salary'
  | 'Miscellaneous';

export type ReminderCategory =
  | 'Supplier payment'
  | 'Customer payment'
  | 'Inventory'
  | 'Personal business task'
  | 'Purchase order';

export type ReminderStatus = 'upcoming' | 'overdue' | 'completed';

export interface SaleRecord {
  id: string;
  amount: number;
  description: string;
  paymentMethod: 'Cash' | 'UPI' | 'Card';
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO
  source: 'voice' | 'manual';
  itemsSummary?: string;
}

export interface ExpenseRecord {
  id: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  source: 'voice' | 'manual';
}

export interface CreditTransaction {
  id: string;
  customerId: string;
  type: 'credit' | 'repayment';
  amount: number;
  note: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  source: 'voice' | 'manual';
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  area?: string;
  createdAt: string;
  lastActivityAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  reason: string;
  date: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  minStock: number;
  supplierName: string;
  unitsSoldThisWeek: number;
  updatedAt: string;
}

export interface SupplierPurchase {
  id: string;
  supplierId: string;
  items: string;
  amount: number;
  paidAmount: number;
  date: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  productsSupplied: string[];
  pendingPayment: number;
  lastPurchaseDate: string;
}

export interface Reminder {
  id: string;
  title: string;
  category: ReminderCategory;
  dueDate: string; // YYYY-MM-DD
  amount?: number;
  relatedName?: string;
  completed: boolean;
  createdAt: string;
  source: 'voice' | 'manual';
}

export interface ShopSettings {
  shopName: string;
  ownerName: string;
  phone: string;
  location: string;
  currencySymbol: string;
  preferredLanguage: LanguageMode;
  demoMode: boolean;
  voiceAutoSpeak: boolean;
}

export interface UserSession {
  isAuthenticated: boolean;
  isDemo: boolean;
  ownerName: string;
  shopName: string;
  phoneOrEmail: string;
  signedInAt: string;
}

export interface ShopState {
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  customers: Customer[];
  creditTransactions: CreditTransaction[];
  products: Product[];
  stockMovements: StockMovement[];
  suppliers: Supplier[];
  supplierPurchases: SupplierPurchase[];
  reminders: Reminder[];
  settings: ShopSettings;
  session: UserSession;
  reorderList: string[]; // product IDs marked for reorder
}

export type VoiceState =
  | 'IDLE'
  | 'LISTENING'
  | 'PROCESSING'
  | 'UNDERSTANDING'
  | 'CONFIRMATION'
  | 'SAVING'
  | 'SUCCESS'
  | 'ERROR';

export type ParsedActionKind =
  | 'sale'
  | 'expense'
  | 'credit'
  | 'repayment'
  | 'stock_add'
  | 'stock_low_mark'
  | 'reminder'
  | 'supplier_payment';

export interface ParsedTransactionDraft {
  id: string;
  kind: ParsedActionKind;
  title: string;
  amount?: number;
  customerName?: string;
  productName?: string;
  quantity?: number;
  unit?: string;
  category?: ExpenseCategory | ReminderCategory;
  supplierName?: string;
  date: string; // YYYY-MM-DD
  note: string;
  confidence: number;
  needsClarification?: string;
}

export interface VoiceQueryResponse {
  intent: 'customer_balance' | 'low_stock' | 'daily_summary' | 'pending_credits' | 'reminders' | 'unknown';
  headline: string;
  details: string[];
  spokenReply: string;
  highlightAmount?: number;
  relatedItems?: Array<{ label: string; value: string; badge?: string }>;
}

export interface VoiceParseResult {
  rawInput: string;
  detectedLanguage: 'English' | 'Tanglish' | 'Tamil';
  mode: 'transactions' | 'query' | 'clarification';
  drafts: ParsedTransactionDraft[];
  queryResponse?: VoiceQueryResponse;
  clarificationPrompt?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
}
