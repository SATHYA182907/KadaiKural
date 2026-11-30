import {
  Customer,
  CreditTransaction,
  ExpenseCategory,
  Product,
  Reminder,
  ReminderCategory,
  SaleRecord,
  Supplier,
  ParsedTransactionDraft,
  VoiceParseResult,
} from '../types';
import { formatINR, getLocalDateString, uid } from '../utils/formatters';

interface ParserContext {
  customers: Customer[];
  creditTransactions: CreditTransaction[];
  products: Product[];
  sales: SaleRecord[];
  reminders: Reminder[];
  suppliers: Supplier[];
}

const TAMIL_UNICODE_RE = /[\u0B80-\u0BFF]/;

const TANGLISH_HINTS = [
  'innaiku',
  'naalaiku',
  'nethu',
  'evlo',
  'ku ',
  '-ku',
  'kuduthen',
  'vaanginen',
  'panam',
  'kaasu',
  'selavu',
  'kadai',
  'kadan',
  'baaki',
  'sollunga',
  'illai',
  'kammi',
  'irukku',
  'rupees',
  'rs',
  'paal',
  'ennai',
];

function detectLanguage(text: string): 'English' | 'Tanglish' | 'Tamil' {
  if (TAMIL_UNICODE_RE.test(text)) return 'Tamil';
  const lower = text.toLowerCase();
  if (TANGLISH_HINTS.some((hint) => lower.includes(hint))) return 'Tanglish';
  return 'English';
}

function normalizeTamilToTokens(text: string): string {
  return text
    .replace(/இன்னைக்கு/g, 'innaiku')
    .replace(/இன்று/g, 'innaiku')
    .replace(/நேற்று/g, 'yesterday')
    .replace(/நாளைக்கு/g, 'tomorrow')
    .replace(/நாளை/g, 'tomorrow')
    .replace(/ரூபாய்/g, 'rupees')
    .replace(/விற்பனை/g, 'sales')
    .replace(/சேல்ஸ்/g, 'sales')
    .replace(/செலவு/g, 'expense')
    .replace(/கடன்/g, 'credit')
    .replace(/உதார்/g, 'credit')
    .replace(/திருப்பி/g, 'repaid')
    .replace(/கொடுத்தார்/g, 'paid back')
    .replace(/எவ்வளவு/g, 'evlo')
    .replace(/பாக்கி/g, 'balance')
    .replace(/பால்/g, 'milk')
    .replace(/எண்ணெய்/g, 'cooking oil')
    .replace(/அரிசி/g, 'rice')
    .replace(/சர்க்கரை/g, 'sugar')
    .replace(/ரொட்டி/g, 'bread')
    .replace(/முட்டை/g, 'eggs')
    .replace(/பிஸ்கட்/g, 'biscuits')
    .replace(/ரவிக்கு/g, 'Ravi-ku')
    .replace(/ரவி/g, 'Ravi')
    .replace(/குமாருக்கு/g, 'Kumar-ku')
    .replace(/குமார்/g, 'Kumar')
    .replace(/பிரியாவுக்கு/g, 'Priya-ku')
    .replace(/பிரியா/g, 'Priya')
    .replace(/அருணுக்கு/g, 'Arun-ku')
    .replace(/அருண்/g, 'Arun');
}

function parseDateFromClause(clause: string): string {
  const lower = clause.toLowerCase();
  if (lower.includes('yesterday') || lower.includes('nethu')) {
    return getLocalDateString(-1);
  }
  if (lower.includes('tomorrow') || lower.includes('naalaiku')) {
    return getLocalDateString(1);
  }
  const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  for (let i = 0; i < weekdays.length; i++) {
    if (lower.includes(weekdays[i])) {
      const now = new Date();
      const diff = (i - now.getDay() + 7) % 7 || 7;
      return getLocalDateString(diff);
    }
  }
  return getLocalDateString(0);
}

function extractAmount(clause: string): number | undefined {
  // Match currency / numeric amounts like ₹5,000 or 5000 or 300 rupees
  const cleaned = clause.replace(/,/g, '');
  const match = cleaned.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rupees|rs|inr)?/i);
  if (!match) return undefined;
  const val = Number(match[1]);
  return Number.isFinite(val) && val > 0 ? Math.round(val) : undefined;
}

function findMatchingCustomer(clause: string, customers: Customer[]): Customer | undefined {
  const lower = clause.toLowerCase();
  // Try exact full name first, then first-name match
  const sorted = [...customers].sort((a, b) => b.name.length - a.name.length);
  for (const c of sorted) {
    const full = c.name.toLowerCase();
    const first = full.split(' ')[0];
    if (lower.includes(full) || new RegExp(`\\b${first}\\b`, 'i').test(lower) || lower.includes(`${first}-ku`) || lower.includes(`${first}ku`)) {
      return c;
    }
  }
  return undefined;
}

function extractNewCustomerName(clause: string): string | undefined {
  const kuMatch = clause.match(/([A-Za-z]+)(?:-ku|ku)\b/i);
  if (kuMatch && !['innaiku', 'naalaiku', 'nethu'].includes(kuMatch[1].toLowerCase())) {
    return kuMatch[1].charAt(0).toUpperCase() + kuMatch[1].slice(1);
  }
  const tookMatch = clause.match(/^([A-Za-z]+)\s+(?:took|paid|returned|credit|owes|gave)/i);
  if (tookMatch && !['i', 'we', 'today', 'add', 'spent', 'bought'].includes(tookMatch[1].toLowerCase())) {
    return tookMatch[1].charAt(0).toUpperCase() + tookMatch[1].slice(1);
  }
  const toMatch = clause.match(/(?:to|from|for)\s+([A-Z][a-z]+)/);
  if (toMatch) {
    return toMatch[1];
  }
  return undefined;
}

function inferExpenseCategory(clause: string): ExpenseCategory {
  const lower = clause.toLowerCase();
  if (/(electricity|eb|power|current|bill|light)/.test(lower)) return 'Electricity';
  if (/(rent|vaadagai|shop rent)/.test(lower)) return 'Rent';
  if (/(auto|transport|petrol|diesel|delivery|freight|lorry)/.test(lower)) return 'Transport';
  if (/(salary|helper|staff|wage|bonus)/.test(lower)) return 'Salary';
  if (/(stock|supplies|vegetables|milk|oil|rice|goods|wholesale|purchase|bought|biscuit|bread)/.test(lower)) {
    return 'Inventory purchases';
  }
  return 'Miscellaneous';
}

function inferReminderCategory(clause: string): ReminderCategory {
  const lower = clause.toLowerCase();
  if (/(supplier|wholesale|dairy|pay supplier)/.test(lower)) return 'Supplier payment';
  if (/(customer|udhaar|collect|credit)/.test(lower)) return 'Customer payment';
  if (/(order|stock|oil|milk|rice|bread|eggs|biscuit|sugar|tea|coffee)/.test(lower)) return 'Purchase order';
  if (/(inventory|expiry|count|shelf)/.test(lower)) return 'Inventory';
  return 'Personal business task';
}

function findMatchingProduct(clause: string, products: Product[]): Product | undefined {
  const lower = clause.toLowerCase();
  for (const p of products) {
    const pName = p.name.toLowerCase();
    const singular = pName.endsWith('s') ? pName.slice(0, -1) : pName;
    if (lower.includes(pName) || lower.includes(singular)) {
      return p;
    }
  }
  return undefined;
}

function getCustomerBalance(customerId: string, txs: CreditTransaction[]): number {
  return txs
    .filter((t) => t.customerId === customerId)
    .reduce((acc, t) => (t.type === 'credit' ? acc + t.amount : acc - t.amount), 0);
}

export function parseVoiceOrTextInput(rawInput: string, ctx: ParserContext): VoiceParseResult {
  const trimmed = rawInput.trim();
  const detectedLanguage = detectLanguage(trimmed);
  const normalized = normalizeTamilToTokens(trimmed);
  const lower = normalized.toLowerCase();

  if (!trimmed) {
    return {
      rawInput,
      detectedLanguage,
      mode: 'clarification',
      drafts: [],
      clarificationPrompt: 'I did not catch any words. Try saying "Innaiku 5000 rupees sales" or "Ravi-ku 300 credit".',
    };
  }

  // 1. Check for natural language QUERIES first
  const isQuestion =
    lower.includes('?') ||
    /(evlo|how much|what is|which|list|show|check|pending|balance|low|running low|shortage|summary|today sales|total sales)/.test(
      lower,
    );

  // Query: Customer balance ("Ravi-ku evlo balance?", "How much does Ravi owe?")
  if (isQuestion && /(balance|owe|baaki|udhaar|pending|evlo)/.test(lower)) {
    const matchedCustomer = findMatchingCustomer(normalized, ctx.customers);
    if (matchedCustomer) {
      const bal = getCustomerBalance(matchedCustomer.id, ctx.creditTransactions);
      const custTxs = ctx.creditTransactions
        .filter((t) => t.customerId === matchedCustomer.id)
        .slice(-3);
      return {
        rawInput,
        detectedLanguage,
        mode: 'query',
        drafts: [],
        queryResponse: {
          intent: 'customer_balance',
          headline: `${matchedCustomer.name}'s current balance is ${formatINR(bal)}`,
          highlightAmount: bal,
          details:
            bal > 0
              ? [
                  `${matchedCustomer.name} has an outstanding udhaar balance of ${formatINR(bal)}.`,
                  `Last activity recorded on ${matchedCustomer.lastActivityAt.slice(0, 10)}.`,
                ]
              : [`${matchedCustomer.name} has cleared all pending credit. Current balance is ₹0.`],
          spokenReply: `${matchedCustomer.name} owes ${formatINR(bal)} in total.`,
          relatedItems: custTxs.map((t) => ({
            label: `${t.type === 'credit' ? 'Credit added' : 'Repayment'} • ${t.note}`,
            value: `${t.type === 'credit' ? '+' : '-'}${formatINR(t.amount)}`,
            badge: t.date,
          })),
        },
      };
    }

    // General pending credits query
    const pendingList = ctx.customers
      .map((c) => ({ customer: c, balance: getCustomerBalance(c.id, ctx.creditTransactions) }))
      .filter((x) => x.balance > 0)
      .sort((a, b) => b.balance - a.balance);
    const totalPending = pendingList.reduce((sum, x) => sum + x.balance, 0);

    return {
      rawInput,
      detectedLanguage,
      mode: 'query',
      drafts: [],
      queryResponse: {
        intent: 'pending_credits',
        headline: `${pendingList.length} customers owe ${formatINR(totalPending)} total`,
        highlightAmount: totalPending,
        details: [
          `Total pending udhaar across Sri Lakshmi Stores is ${formatINR(totalPending)}.`,
          pendingList[0] ? `Highest balance: ${pendingList[0].customer.name} (${formatINR(pendingList[0].balance)}).` : 'No pending credits.',
        ],
        spokenReply: `You have ${pendingList.length} customers with pending credit totaling ${formatINR(totalPending)}.`,
        relatedItems: pendingList.map((item) => ({
          label: item.customer.name,
          value: formatINR(item.balance),
          badge: item.customer.area || 'Customer',
        })),
      },
    };
  }

  // Query: Low stock products ("Which products are running low?", "Stock check")
  if (isQuestion && /(low|shortage|running low|stock|reorder|kammi|empty|out of stock)/.test(lower)) {
    const lowProducts = ctx.products.filter((p) => p.quantity <= p.minStock);
    return {
      rawInput,
      detectedLanguage,
      mode: 'query',
      drafts: [],
      queryResponse: {
        intent: 'low_stock',
        headline:
          lowProducts.length > 0
            ? `${lowProducts.length} products are running low right now`
            : 'All inventory levels look healthy!',
        details:
          lowProducts.length > 0
            ? lowProducts.map(
                (p) => `${p.name}: only ${p.quantity} ${p.unit} left (minimum recommended: ${p.minStock} ${p.unit}).`,
              )
            : ['Every product in your catalog is above its minimum stock threshold.'],
        spokenReply:
          lowProducts.length > 0
            ? `${lowProducts.length} items are running low: ${lowProducts.map((p) => p.name).join(', ')}.`
            : 'All products are well stocked.',
        relatedItems: lowProducts.map((p) => ({
          label: `${p.name} (${p.supplierName})`,
          value: `${p.quantity} / ${p.minStock} ${p.unit}`,
          badge: p.quantity === 0 ? 'Out of stock' : 'Low stock',
        })),
      },
    };
  }

  // Query: Daily summary ("How were today's sales?")
  if (isQuestion && /(sales|summary|today|innaiku|profit|business)/.test(lower)) {
    const todayStr = getLocalDateString(0);
    const todaySales = ctx.sales.filter((s) => s.date === todayStr).reduce((sum, s) => sum + s.amount, 0);
    return {
      rawInput,
      detectedLanguage,
      mode: 'query',
      drafts: [],
      queryResponse: {
        intent: 'daily_summary',
        headline: `Today's recorded sales total ${formatINR(todaySales)}`,
        highlightAmount: todaySales,
        details: [
          `Recorded across ${ctx.sales.filter((s) => s.date === todayStr).length} entries today.`,
        ],
        spokenReply: `Today's sales are ${formatINR(todaySales)} so far.`,
      },
    };
  }

  // 2. Split multi-clause spoken utterances (e.g. "Innaiku 5000 rupees sales. Ravi-ku 300 rupees credit.")
  const clauses = normalized
    .split(/(?:[.;\n]+|\band also\b|\bthen\b|,\s*(?=[A-Za-z]))/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const drafts: ParsedTransactionDraft[] = [];

  for (const clause of clauses) {
    const cLower = clause.toLowerCase();
    const date = parseDateFromClause(clause);
    const amount = extractAmount(clause);

    // A) Reminder intent
    if (/(remind|reminder|naalaiku.*pay|naalaiku.*order|remember to)/.test(cLower)) {
      const cleanedTitle = clause
        .replace(/^(?:please\s+)?remind\s+me\s+(?:(?:tomorrow|today|on\s+\w+)\s+)?(?:to\s+)?/i, '')
        .trim();
      const matchedSupplier = ctx.suppliers.find((s) => cLower.includes(s.name.toLowerCase()));
      const matchedCustomer = findMatchingCustomer(clause, ctx.customers);
      drafts.push({
        id: uid('draft'),
        kind: 'reminder',
        title: cleanedTitle
          ? cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1)
          : 'Business reminder',
        amount,
        category: inferReminderCategory(clause),
        supplierName: matchedSupplier?.name,
        customerName: matchedCustomer?.name,
        date: date === getLocalDateString(0) && cLower.includes('remind') ? getLocalDateString(1) : date,
        note: clause,
        confidence: 0.92,
      });
      continue;
    }

    // B) Stock low mark ("Milk stock is low")
    if (/(stock is low|running low|finished|out of stock|kammi)/.test(cLower)) {
      const prod = findMatchingProduct(clause, ctx.products);
      drafts.push({
        id: uid('draft'),
        kind: 'stock_low_mark',
        title: prod ? `Flag ${prod.name} for reorder` : 'Flag low-stock product',
        productName: prod?.name || 'Unknown product',
        date,
        note: clause,
        confidence: prod ? 0.91 : 0.65,
        needsClarification: prod ? undefined : 'Which product is running low?',
      });
      continue;
    }

    // C) Stock addition ("Add 20 packets biscuits", "Restock 10 litres oil")
    if (/(add\s+\d+\s+(?:packet|packets|kg|litre|litres|box|boxes|piece|pieces|loaf|loaves|pack|packs)|restock|stock\s+add)/.test(cLower)) {
      const qtyMatch = clause.match(/(\d+)\s*(packets?|kg|litres?|packs?|pieces?|loaves?|boxes?)?/i);
      const qty = qtyMatch ? Number(qtyMatch[1]) : undefined;
      const unit = qtyMatch?.[2] || undefined;
      const prod = findMatchingProduct(clause, ctx.products);
      drafts.push({
        id: uid('draft'),
        kind: 'stock_add',
        title: prod ? `Add ${qty || ''} ${unit || prod.unit} of ${prod.name}` : 'Add inventory stock',
        productName: prod?.name,
        quantity: qty,
        unit: unit || prod?.unit,
        date,
        note: clause,
        confidence: prod && qty ? 0.94 : 0.65,
        needsClarification: !prod ? 'Which product should I add stock to?' : !qty ? 'How many units should I add?' : undefined,
      });
      continue;
    }

    // D) Repayment ("Ravi paid back 100", "Kumar returned 500", "Ravi kuduthaar 200")
    if (/(paid back|returned|repaid|repayment|settled|cleared|gave back|thiruppi)/.test(cLower)) {
      const cust = findMatchingCustomer(clause, ctx.customers);
      const custName = cust?.name || extractNewCustomerName(clause);
      drafts.push({
        id: uid('draft'),
        kind: 'repayment',
        title: custName ? `${custName}'s repayment` : 'Customer repayment',
        customerName: custName,
        amount,
        date,
        note: clause,
        confidence: custName && amount ? 0.95 : 0.6,
        needsClarification: !custName
          ? 'Which customer made this repayment?'
          : !amount
            ? `How much did ${custName} repay?`
            : undefined,
      });
      continue;
    }

    // E) Supplier payment ("Paid Fresh Dairy 500")
    const matchedSup = ctx.suppliers.find((s) => cLower.includes(s.name.toLowerCase()));
    if (matchedSup && amount && /(paid|pay|gave|settled)/.test(cLower)) {
      drafts.push({
        id: uid('draft'),
        kind: 'supplier_payment',
        title: `Payment to ${matchedSup.name}`,
        supplierName: matchedSup.name,
        amount,
        date,
        note: clause,
        confidence: 0.92,
      });
      continue;
    }

    // F) Customer credit ("Ravi-ku 300 rupees credit", "Ravi took 300 on credit", "Add 500 to Kumar credit")
    if (/(credit|udhaar|kadan|on account|-ku\b)/.test(cLower)) {
      const cust = findMatchingCustomer(clause, ctx.customers);
      const custName = cust?.name || extractNewCustomerName(clause);
      drafts.push({
        id: uid('draft'),
        kind: 'credit',
        title: custName ? `${custName}'s credit` : 'Customer credit',
        customerName: custName,
        amount,
        date,
        note: clause,
        confidence: custName && amount ? 0.96 : 0.65,
        needsClarification: !custName
          ? 'Which customer took this credit?'
          : !amount
            ? `What is the credit amount for ${custName}?`
            : undefined,
      });
      continue;
    }

    // G) Expense ("Spent 800 on supplies", "Expense 200", "Bought vegetables for 500", "Selavu 400")
    if (/(spent|expense|selavu|bought|paid for|bill|rent|electricity|transport|salary)/.test(cLower)) {
      const category = inferExpenseCategory(clause);
      drafts.push({
        id: uid('draft'),
        kind: 'expense',
        title: `${category} expense`,
        amount,
        category,
        date,
        note: clause,
        confidence: amount ? 0.93 : 0.6,
        needsClarification: !amount ? 'How much was spent for this expense?' : undefined,
      });
      continue;
    }

    // H) Sales ("Innaiku 5000 rupees sales", "Today sales 6500", "Add 1200 sales")
    if (/(sales|sale|sold|virpanai|collection|counter|income)/.test(cLower)) {
      drafts.push({
        id: uid('draft'),
        kind: 'sale',
        title: date === getLocalDateString(0) ? "Today's sales" : `${date} sales`,
        amount,
        date,
        note: clause,
        confidence: amount ? 0.97 : 0.6,
        needsClarification: !amount ? 'What was the total sales amount?' : undefined,
      });
      continue;
    }
  }

  if (drafts.length === 0) {
    return {
      rawInput,
      detectedLanguage,
      mode: 'clarification',
      drafts: [],
      clarificationPrompt:
        'I heard you, but I want to be sure before recording numbers. Could you mention whether this is a sale, expense, customer credit, repayment, stock update, or reminder — along with the amount?',
    };
  }

  const missingDetails = drafts.find((d) => d.needsClarification);
  if (missingDetails && drafts.every((d) => d.needsClarification)) {
    return {
      rawInput,
      detectedLanguage,
      mode: 'clarification',
      drafts,
      clarificationPrompt: missingDetails.needsClarification,
    };
  }

  return {
    rawInput,
    detectedLanguage,
    mode: 'transactions',
    drafts,
  };
}
