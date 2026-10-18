// أدوات تاريخ يوم العمل (ملف مستقل، لا يعتمد على أي ملف آخر)
// أي طلب قبل هذه الساعة صباحاً يُحسب ضمن اليوم السابق
export const DAY_CUTOFF_HOUR = 5;

function fmt(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** يوم العمل الحالي حسب ساعة الجهاز */
export function getBusinessDateString(now: Date = new Date()): string {
  return fmt(new Date(now.getTime() - DAY_CUTOFF_HOUR * 60 * 60 * 1000));
}

/** يوم قبل (-1) أو بعد (+1) تاريخ معيّن */
export function shiftBusinessDate(date: string, delta: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return fmt(new Date(y, (m || 1) - 1, (d || 1) + delta));
}
