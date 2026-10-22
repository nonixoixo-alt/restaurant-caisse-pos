// أدوات تاريخ يوم العمل (ملف مستقل، لا يعتمد على أي ملف آخر)
//
// يوم العمل لا يتغير تلقائياً مع الساعة. يبقى ثابتاً حتى يضغط صاحب المحل
// على "Clôturer la journée"، فيبدأ اليوم التالي. التاريخ المحفوظ لا يُحذف أبداً،
// وكل يوم مغلق يُحفظ في أرشيف (مع نسخة من تقريره).

/** تاريخ أول تشغيل للبرنامج (يُستعمل مرة واحدة فقط، عندما لا يوجد يوم محفوظ). */
export const INITIAL_BUSINESS_DATE = '2026-10-22';

/** يبقى مصدّراً لأن ملفات أخرى قد تستورده. لم يعد يُستعمل في حساب اليوم. */
export const DAY_CUTOFF_HOUR = 5;

const OPEN_DATE_KEY = 'restaurant_pos_open_business_date_v3';
const CLOSED_DAYS_KEY = 'restaurant_pos_closed_days_v1';

export interface ClosedDay {
  businessDate: string; // YYYY-MM-DD
  closedAt: string; // ISO: الوقت الحقيقي للإغلاق
  ordersCount: number;
  totalGeneral: number;
  /** نسخة كاملة من تقرير ذلك اليوم وقت الإغلاق */
  report?: unknown;
}

function fmt(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** يوم قبل (-1) أو بعد (+1) تاريخ معيّن */
export function shiftBusinessDate(date: string, delta: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return fmt(new Date(y, (m || 1) - 1, (d || 1) + delta));
}

/** 2026-10-22 -> 22/10/2026 */
export function formatDisplayDate(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(date ?? '');
}

/** تاريخ التقويم الحقيقي لجهاز الكاشير (بدون أي إزاحة) */
function realCalendarDate(now: Date = new Date()): string {
  return fmt(now);
}

/** يوم العمل المفتوح حالياً (ثابت حتى الإغلاق). */
export function getBusinessDateString(_now: Date = new Date()): string {
  try {
    if (typeof window === 'undefined') return INITIAL_BUSINESS_DATE;
    const stored = localStorage.getItem(OPEN_DATE_KEY);
    if (isValidDate(stored)) return stored;
    localStorage.setItem(OPEN_DATE_KEY, INITIAL_BUSINESS_DATE);
  } catch {
    // localStorage غير متاح
  }
  return INITIAL_BUSINESS_DATE;
}

/** تغيير يوم العمل المفتوح يدوياً (للاستعمال الاستثنائي فقط). */
export function setOpenBusinessDate(date: string): void {
  if (!isValidDate(date)) return;
  try {
    localStorage.setItem(OPEN_DATE_KEY, date);
  } catch {
    // ignore
  }
}

/** قائمة الأيام المغلقة (الأحدث أولاً). */
export function getClosedDays(): ClosedDay[] {
  try {
    const raw = localStorage.getItem(CLOSED_DAYS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ClosedDay[];
    }
  } catch {
    // fallback
  }
  return [];
}

export function isDayClosed(date: string): boolean {
  return getClosedDays().some((d) => d.businessDate === date);
}

/**
 * يغلق يوم العمل الحالي ويبدأ اليوم التالي.
 * اليوم الجديد = الأكبر بين (اليوم المغلق + 1) وتاريخ الجهاز الحقيقي،
 * فإن نسي صاحب المحل الإغلاق لعدة أيام لا يبدأ اليوم الجديد بتاريخ قديم.
 * لا يحذف أي طلب، فكل الطلبات تبقى محفوظة بتاريخها الأصلي.
 */
export function closeBusinessDay(
  summary: { ordersCount: number; totalGeneral: number; report?: unknown },
  now: Date = new Date()
): { closedDate: string; nextDate: string } {
  const closedDate = getBusinessDateString(now);
  const afterClosed = shiftBusinessDate(closedDate, 1);
  const real = realCalendarDate(now);
  const nextDate = real > afterClosed ? real : afterClosed;

  const record: ClosedDay = {
    businessDate: closedDate,
    closedAt: now.toISOString(),
    ordersCount: summary.ordersCount,
    totalGeneral: summary.totalGeneral,
    report: summary.report,
  };

  try {
    const others = getClosedDays().filter((d) => d.businessDate !== closedDate);
    localStorage.setItem(CLOSED_DAYS_KEY, JSON.stringify([record, ...others]));
    localStorage.setItem(OPEN_DATE_KEY, nextDate);
  } catch (err) {
    console.error('Failed to close business day', err);
    throw err;
  }

  return { closedDate, nextDate };
}
