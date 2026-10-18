// Delivery fee choices shown as buttons in the Caisse (and managed from Settings).
// Saved on the computer (localStorage), so they survive restarts.

const STORAGE_KEY = 'pos_delivery_fees';

/** Fees available the first time (before the owner changes anything). */
export const DEFAULT_DELIVERY_FEES: number[] = [5, 7, 8, 10, 15];

const clean = (list: unknown): number[] => {
  if (!Array.isArray(list)) return [];
  const numbers = list.map((v) => Number(v)).filter((v) => Number.isFinite(v) && v >= 0);
  return Array.from(new Set(numbers)).sort((a, b) => a - b);
};

export const DeliveryFees = {
  /** Current list of fees (always at least one). */
  get(): number[] {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const saved = clean(JSON.parse(raw));
        if (saved.length > 0) return saved;
      }
    } catch {
      /* fall back to defaults */
    }
    return [...DEFAULT_DELIVERY_FEES];
  },

  save(list: number[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean(list)));
    } catch {
      /* ignore storage errors */
    }
  },

  /** Adds a fee. Returns false if it already exists or is invalid. */
  add(value: number): boolean {
    if (!Number.isFinite(value) || value < 0) return false;
    const list = this.get();
    if (list.includes(value)) return false;
    this.save([...list, value]);
    return true;
  },

  /** Removes a fee. Returns false if it is the last one (at least one must remain). */
  remove(value: number): boolean {
    const list = this.get();
    if (list.length <= 1) return false;
    this.save(list.filter((v) => v !== value));
    return true;
  },
};
