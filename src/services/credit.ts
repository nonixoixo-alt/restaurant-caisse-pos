import { storage, getBusinessDateNow } from './storage';
import type { Customer, CreditPayment, DailyReport, Order } from '../types/pos';

// نظام الكريدي: الزبائن + الدفعات. الدين = مجموع طلبات الكريدي - مجموع ما دفعه الزبون.
const CUSTOMERS_KEY = 'restaurant_pos_credit_customers_v1';
const PAYMENTS_KEY = 'restaurant_pos_credit_payments_v1';

const round2 = (n: number) => Math.round(n * 100) / 100;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // fallback
  }
  return fallback;
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error('Credit save failed', key, err);
    return false;
  }
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export interface CustomerSummary {
  customer: Customer;
  balance: number; // ما بقي عليه
  totalCredit: number; // مجموع ما أخذه
  totalPaid: number; // مجموع ما دفعه
  lastActivity: string; // ISO
}

export interface HistoryEntry {
  type: 'order' | 'payment';
  id: string;
  date: string; // ISO
  label: string;
  amount: number;
  items?: { name: string; quantity: number; total: number }[]; // ماذا أخذ الزبون وبكم
  deliveryFee?: number;
}

export type PayResult = { ok: true } | { ok: false; error: 'invalid' | 'too_much' | 'save' };

export const credit = {
  // ---------- العملاء ----------
  getCustomers(): Customer[] {
    return read<Customer[]>(CUSTOMERS_KEY, []).sort((a, b) => a.name.localeCompare(b.name));
  },

  addCustomer(name: string, phone?: string): Customer | null {
    const n = name.trim();
    const p = (phone || '').trim();
    if (!n) return null;
    const list = read<Customer[]>(CUSTOMERS_KEY, []);
    if (list.some((c) => c.name.toLowerCase() === n.toLowerCase() && (c.phone || '') === p)) return null;
    const customer: Customer = { id: newId('cust'), name: n, phone: p || undefined, createdAt: new Date().toISOString() };
    return write(CUSTOMERS_KEY, [...list, customer]) ? customer : null;
  },

  /** يحذف الزبون فقط إذا لم يسجَّل عليه أي كريدي أو دفعة */
  deleteCustomer(id: string): boolean {
    if (this.getHistory(id).length > 0) return false;
    return write(CUSTOMERS_KEY, read<Customer[]>(CUSTOMERS_KEY, []).filter((c) => c.id !== id));
  },

  // ---------- الطلبات والدفعات ----------
  getCustomerOrders(customerId: string): Order[] {
    return storage
      .getAllOrders()
      .filter((o) => o.paymentMethod === 'credit' && o.customerId === customerId && o.status !== 'annulee');
  },

  getCustomerPayments(customerId: string): CreditPayment[] {
    return read<CreditPayment[]>(PAYMENTS_KEY, []).filter((p) => p.customerId === customerId);
  },

  getBalance(customerId: string): number {
    const owed = this.getCustomerOrders(customerId).reduce((s, o) => s + o.total, 0);
    const paid = this.getCustomerPayments(customerId).reduce((s, p) => s + p.amount, 0);
    return round2(owed - paid);
  },

  getSummaries(): CustomerSummary[] {
    const allOrders = storage.getAllOrders().filter((o) => o.paymentMethod === 'credit' && o.status !== 'annulee');
    const allPayments = read<CreditPayment[]>(PAYMENTS_KEY, []);
    return this.getCustomers().map((customer) => {
      const orders = allOrders.filter((o) => o.customerId === customer.id);
      const payments = allPayments.filter((p) => p.customerId === customer.id);
      const totalCredit = round2(orders.reduce((s, o) => s + o.total, 0));
      const totalPaid = round2(payments.reduce((s, p) => s + p.amount, 0));
      const dates = [...orders.map((o) => o.createdAt), ...payments.map((p) => p.createdAt)].sort();
      return {
        customer,
        balance: round2(totalCredit - totalPaid),
        totalCredit,
        totalPaid,
        lastActivity: dates[dates.length - 1] || customer.createdAt,
      };
    });
  },

  getTotalOutstanding(): number {
    return round2(this.getSummaries().reduce((s, x) => s + Math.max(x.balance, 0), 0));
  },

  getHistory(customerId: string): HistoryEntry[] {
    const orders: HistoryEntry[] = this.getCustomerOrders(customerId).map((o) => ({
      type: 'order',
      id: o.id,
      date: o.createdAt,
      label: o.orderNumber,
      amount: o.total,
      items: o.items.map((it) => ({
        name: [it.productName, it.selectedSize ? `(${it.selectedSize})` : '', it.extras?.length ? `+ ${it.extras.join(', ')}` : '']
          .filter(Boolean)
          .join(' '),
        quantity: it.quantity,
        total: it.total,
      })),
      deliveryFee: o.deliveryFee || 0,
    }));
    const payments: HistoryEntry[] = this.getCustomerPayments(customerId).map((p) => ({
      type: 'payment',
      id: p.id,
      date: p.createdAt,
      label: p.note || '',
      amount: p.amount,
    }));
    return [...orders, ...payments].sort((a, b) => b.date.localeCompare(a.date));
  },

  /** تسجيل دفعة (كاملة أو جزئية). لا يُسمح بدفع أكثر من الدين. */
  addPayment(customerId: string, amount: number, note?: string): PayResult {
    const value = round2(amount);
    if (!isFinite(value) || value <= 0) return { ok: false, error: 'invalid' };
    if (value > this.getBalance(customerId)) return { ok: false, error: 'too_much' };
    const payment: CreditPayment = {
      id: newId('pay'),
      customerId,
      amount: value,
      createdAt: new Date().toISOString(),
      businessDate: getBusinessDateNow(),
      note: note?.trim() || undefined,
    };
    return write(PAYMENTS_KEY, [...read<CreditPayment[]>(PAYMENTS_KEY, []), payment])
      ? { ok: true }
      : { ok: false, error: 'save' };
  },

  deletePayment(paymentId: string): boolean {
    return write(PAYMENTS_KEY, read<CreditPayment[]>(PAYMENTS_KEY, []).filter((p) => p.id !== paymentId));
  },

  // ---------- التقارير ----------
  /** ما قُبض من ديون الكريدي في يوم عمل معيّن */
  getCollectedByDate(businessDate: string): number {
    return round2(
      read<CreditPayment[]>(PAYMENTS_KEY, [])
        .filter((p) => p.businessDate === businessDate)
        .reduce((s, p) => s + p.amount, 0)
    );
  },

  /** تقرير اليوم + الكريدي المقبوض */
  getDailyReportWithCredit(businessDate: string): DailyReport {
    return { ...storage.getDailyReport(businessDate), creditCollected: this.getCollectedByDate(businessDate) };
  },
};
