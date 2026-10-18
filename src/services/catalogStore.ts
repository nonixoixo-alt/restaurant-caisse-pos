import { CATEGORIES } from '../data/categories';
import type { Product } from '../data/products';
import { storage } from './storage';

// ملف مستقل: لا يغيّر storage.ts. يضيف أصنافاً ومنتجات جديدة وحذف المنتجات الأصلية.

const CATS_KEY = 'restaurant_pos_catalog_categories_v1';
const PRODUCTS_KEY = 'restaurant_pos_catalog_products_v1';
const HIDDEN_KEY = 'restaurant_pos_catalog_hidden_v1';

export interface CatalogCategory {
  id: string;
  name: string;
  icon?: string;
  custom?: boolean;
}

export interface CustomProduct {
  id: string;
  name: string;
  basePrice: number;
  categoryId: string;
  image?: string; // data URL مصغّرة
}

export type CatalogProduct = Product & { image?: string; isCustom?: boolean };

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
    console.error('Catalog save failed', key, err);
    return false;
  }
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** يصغّر الصورة المرفوعة (400px، JPEG) حتى لا يثقل التخزين */
export function resizeImageToDataUrl(file: File, maxSize = 400, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image failed'));
      img.onload = () => {
        const ratio = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('canvas failed'));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const catalog = {
  // ---------- الأصناف ----------
  getCustomCategories(): CatalogCategory[] {
    return read<CatalogCategory[]>(CATS_KEY, []);
  },

  getAllCategories(): CatalogCategory[] {
    const base: CatalogCategory[] = CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      icon: (c as { icon?: string }).icon,
    }));
    return [...base, ...this.getCustomCategories().map((c) => ({ ...c, custom: true }))];
  },

  addCategory(name: string, icon: string): CatalogCategory | null {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const cat: CatalogCategory = { id: newId('cat'), name: trimmed, icon: icon.trim() || '🍽️', custom: true };
    return write(CATS_KEY, [...this.getCustomCategories(), cat]) ? cat : null;
  },

  /** يحذف الصنف الجديد مع منتجاته (الأصناف الأصلية لا تُحذف) */
  deleteCategory(id: string): boolean {
    const cats = this.getCustomCategories();
    if (!cats.some((c) => c.id === id)) return false;
    write(CATS_KEY, cats.filter((c) => c.id !== id));
    write(PRODUCTS_KEY, this.getCustomProducts().filter((p) => p.categoryId !== id));
    return true;
  },

  // ---------- المنتجات الجديدة ----------
  getCustomProducts(): CustomProduct[] {
    return read<CustomProduct[]>(PRODUCTS_KEY, []);
  },

  addProduct(data: Omit<CustomProduct, 'id'>): CustomProduct | null {
    const name = data.name.trim();
    if (!name || isNaN(data.basePrice) || data.basePrice < 0) return null;
    const product: CustomProduct = { ...data, name, id: newId('prod') };
    return write(PRODUCTS_KEY, [...this.getCustomProducts(), product]) ? product : null;
  },

  updateProduct(id: string, patch: Partial<Omit<CustomProduct, 'id'>>): boolean {
    const list = this.getCustomProducts();
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    list[idx] = { ...list[idx], ...patch };
    return write(PRODUCTS_KEY, list);
  },

  deleteProduct(id: string): boolean {
    const list = this.getCustomProducts();
    if (!list.some((p) => p.id === id)) return false;
    return write(PRODUCTS_KEY, list.filter((p) => p.id !== id));
  },

  // ---------- حذف منتج أصلي = إخفاؤه ----------
  getHiddenIds(): string[] {
    return read<string[]>(HIDDEN_KEY, []);
  },

  hideBaseProduct(id: string): boolean {
    const hidden = this.getHiddenIds();
    return hidden.includes(id) ? true : write(HIDDEN_KEY, [...hidden, id]);
  },

  restoreAllHidden(): void {
    write(HIDDEN_KEY, []);
  },

  // ---------- القائمة الكاملة (تستعملها الكاشير والمنتجات) ----------
  getAllProducts(): CatalogProduct[] {
    const hidden = new Set(this.getHiddenIds());
    const base = storage.getMergedProducts().filter((p) => !hidden.has(p.id)) as CatalogProduct[];
    const added = this.getCustomProducts().map(
      (p) =>
        ({
          id: p.id,
          name: p.name,
          categoryId: p.categoryId,
          basePrice: p.basePrice,
          image: p.image,
          isCustom: true,
          hasSizes: false,
          extras: [],
        }) as unknown as CatalogProduct
    );
    return [...base, ...added];
  },
};
