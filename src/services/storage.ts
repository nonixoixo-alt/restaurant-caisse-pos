import {
  Order,
  PrinterSettings,
  DailyReport,
  ProductCustomization,
  DailyProductQuantity,
} from '../types/pos';
import { PRODUCTS, Product, ProductExtraOption } from '../data/products';
import { I18nService, AppLanguage } from './i18n';
import {
  getBusinessDateString,
  closeBusinessDay,
  getClosedDays,
  ClosedDay,
} from './businessDate';

// Storage keys
const STORAGE_ORDERS_KEY = 'restaurant_pos_live_orders_v2';
const STORAGE_PRINTER_KEY = 'restaurant_pos_printer_v2';
const STORAGE_CURRENT_DATE_KEY = 'restaurant_pos_current_date_v2';
const STORAGE_CUSTOM_PRODUCTS_KEY = 'restaurant_pos_custom_products_v2';
const STORAGE_TABLES_KEY = 'restaurant_pos_tables_v2';
const STORAGE_BRAND_KEY = 'restaurant_pos_brand_v2';
const STORAGE_DAILY_EXTRA_AMOUNTS_KEY =
  'restaurant_pos_daily_extra_amounts_v1';

/** The working day does not change with the clock. */
export const BUSINESS_DAY_START_HOUR = 5;

export function getBusinessDateNow(now: Date = new Date()): string {
  return getBusinessDateString(now);
}

export function getTodayDateString(): string {
  return getBusinessDateNow();
}

export const DEFAULT_BRAND_NAME = 'ILAMSA FOOD';

export const DEFAULT_PRINTER_SETTINGS: PrinterSettings = {
  printerName: 'POS-80 Thermal Printer (Windows Default)',
  paperSize: '80mm',
  copies: 2,
  autoPrint: true,
  restaurantName: DEFAULT_BRAND_NAME,
  restaurantPhone: '05 28 00 00 00',
  restaurantAddress: 'Centre Ville, Agadir',
  ticketFooterMessage: 'Merci pour votre visite / شكراً على زيارتكم !',
  landscapeLivraison: false,
  printerConnected: true,
};

export const DEFAULT_TABLES: string[] = Array.from(
  { length: 16 },
  (_, i) => `Table ${i + 1}`
);

// ================= PRODUCT FAMILY GROUPING =================
//
// The daily report needs to group variants under a single family name:
//   "Tacos Dinde" + "Tacos Mixte" -> "Tacos"
//   "Hamburger" + "Burger Boeuf" + "Cheese Burger" -> "Burger"
//
// Rules:
//   1. If a category has a fixed family label below, use it.
//   2. Otherwise, use the FIRST WORD of the product name.
//
// When the product is not found in the catalog (legacy / custom product),
// we fall back to the first word of the saved productName.

const CATEGORY_FAMILY_LABELS: Record<string, string> = {
  hamburger: 'Burger',   // names start with Hamburger/Burger/Cheese/Double/Chicken
  boissons: 'Boisson',   // Jus + Eau + Canette -> all drinks
  menus: 'Menu',
};

/** First word of a name, keeping the original accents/case. */
function firstWord(name: string): string {
  const clean = String(name ?? '').trim();
  if (!clean) return '';
  const match = clean.match(/^[^\s]+/);
  return match ? match[0] : clean;
}

/**
 * Resolves the grouping key/label for an order item.
 * - Prefers the catalog product (by id) to get categoryId and canonical name.
 * - Falls back to the saved productName for legacy items.
 */
function resolveProductFamily(
  productId: string,
  savedName: string
): { key: string; label: string } {
  const catalogProduct = productId
    ? PRODUCTS.find((p) => p.id === productId)
    : undefined;

  const canonicalName = catalogProduct?.name ?? savedName ?? '';
  const categoryId = catalogProduct?.categoryId ?? '';

  const fixedLabel = CATEGORY_FAMILY_LABELS[categoryId];
  if (fixedLabel) {
    return { key: `cat:${categoryId}`, label: fixedLabel };
  }

  const label = firstWord(canonicalName);
  const key = `word:${label.toLowerCase()}`;
  return { key: label ? key : `name:${canonicalName.toLowerCase()}`, label: label || canonicalName };
}

class StorageService {
  private memoryOrders: Order[] = [];
  private isLoaded = false;

  constructor() {
    this.init();
  }

  private init() {
    if (typeof window === 'undefined') return;

    try {
      // Clear legacy demo keys if they exist.
      if (localStorage.getItem('restaurant_pos_orders_v1')) {
        localStorage.removeItem('restaurant_pos_orders_v1');
      }

      // Remove the old manually stored business date.
      if (localStorage.getItem(STORAGE_CURRENT_DATE_KEY)) {
        localStorage.removeItem(STORAGE_CURRENT_DATE_KEY);
      }

      const raw = localStorage.getItem(STORAGE_ORDERS_KEY);

      if (raw) {
        this.memoryOrders = JSON.parse(raw);
      } else {
        this.memoryOrders = [];
        this.persist();
      }
    } catch {
      this.memoryOrders = [];
    }

    this.isLoaded = true;
  }

  private persist() {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(
        STORAGE_ORDERS_KEY,
        JSON.stringify(this.memoryOrders)
      );
    } catch (err) {
      console.error('Failed to persist orders to localStorage', err);
    }
  }

  public getAllOrders(): Order[] {
    if (!this.isLoaded) this.init();
    return [...this.memoryOrders];
  }

  public getOrdersByDate(date: string): Order[] {
    if (!this.isLoaded) this.init();
    return this.memoryOrders.filter((o) => o.businessDate === date);
  }

  public getOrderById(id: string): Order | undefined {
    if (!this.isLoaded) this.init();
    return this.memoryOrders.find((o) => o.id === id);
  }

  public async saveOrder(order: Order): Promise<void> {
    if (!this.isLoaded) this.init();

    const index = this.memoryOrders.findIndex((o) => o.id === order.id);

    if (index >= 0) {
      this.memoryOrders[index] = order;
    } else {
      this.memoryOrders.unshift(order);
    }

    this.persist();
  }

  public async updateOrderStatus(
    id: string,
    status: Order['status']
  ): Promise<void> {
    if (!this.isLoaded) this.init();

    const target = this.memoryOrders.find((o) => o.id === id);

    if (target) {
      target.status = status;
      this.persist();
    }
  }

  public async markOrderPrinted(
    id: string,
    printed = true
  ): Promise<void> {
    if (!this.isLoaded) this.init();

    const target = this.memoryOrders.find((o) => o.id === id);

    if (target) {
      target.printed = printed;
      this.persist();
    }
  }

  public clearAllOrders(): void {
    if (!this.isLoaded) this.init();

    this.memoryOrders = [];
    this.persist();
  }

  public getNextOrderSequence(
    businessDate: string
  ): { orderNumber: string; seq: number } {
    if (!this.isLoaded) this.init();

    const dayOrders = this.memoryOrders.filter(
      (o) => o.businessDate === businessDate
    );

    const maxSeq = dayOrders.reduce(
      (max, o) => Math.max(max, o.orderNumberSeq || 0),
      0
    );

    const nextSeq = maxSeq + 1;
    const orderNumber = `#${String(nextSeq).padStart(3, '0')}`;

    return { orderNumber, seq: nextSeq };
  }

  public getAvailableBusinessDates(): string[] {
    if (!this.isLoaded) this.init();

    const dates = new Set<string>();

    this.memoryOrders.forEach((o) => {
      if (o.businessDate) dates.add(o.businessDate);
    });

    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }

  // ================= DAILY EXTRA AMOUNT =================

  /**
   * Returns the extra amount saved for a particular business date.
   * This amount is independent of orders and payment methods.
   */
  public getDailyExtraAmount(businessDate: string): number {
    if (typeof window === 'undefined') return 0;

    try {
      const raw = localStorage.getItem(
        STORAGE_DAILY_EXTRA_AMOUNTS_KEY
      );

      if (!raw) return 0;

      const amounts = JSON.parse(raw);
      const amount = Number(amounts?.[businessDate] ?? 0);

      return Number.isFinite(amount) && amount >= 0 ? amount : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Saves an extra amount for one business date without affecting orders.
   */
  public saveDailyExtraAmount(
    businessDate: string,
    amount: number
  ): boolean {
    if (typeof window === 'undefined') return false;
    if (!businessDate || !Number.isFinite(amount) || amount < 0) {
      return false;
    }

    try {
      const raw = localStorage.getItem(
        STORAGE_DAILY_EXTRA_AMOUNTS_KEY
      );

      let amounts: Record<string, number> = {};

      if (raw) {
        const parsed: unknown = JSON.parse(raw);

        if (
          parsed !== null &&
          typeof parsed === 'object' &&
          !Array.isArray(parsed)
        ) {
          amounts = parsed as Record<string, number>;
        }
      }

      amounts[businessDate] = Math.round(amount * 100) / 100;

      localStorage.setItem(
        STORAGE_DAILY_EXTRA_AMOUNTS_KEY,
        JSON.stringify(amounts)
      );

      return true;
    } catch (err) {
      console.error('Failed to save daily extra amount', err);
      return false;
    }
  }

  // ================= DAILY REPORT =================

  public getDailyReport(businessDate: string): DailyReport {
    const orders = this.getOrdersByDate(businessDate).filter(
      (order) => order.status !== 'annulee'
    );

    const productMap = new Map<string, DailyProductQuantity>();

    const report: DailyReport = {
      businessDate,
      livraison: {
        count: 0,
        subtotal: 0,
        deliveryFees: 0,
        total: 0,
      },
      aEmporter: {
        count: 0,
        total: 0,
      },
      surPlace: {
        count: 0,
        total: 0,
      },
      totalGeneral: 0,
      paymentBreakdown: {
        especes: 0,
        carte: 0,
        virement: 0,
        credit: 0,
      },
      ordersCount: orders.length,
      extraAmount: this.getDailyExtraAmount(businessDate),
      productQuantities: [],
    };

    orders.forEach((o) => {
      // Payment breakdown contains order sales only.
      if (o.paymentMethod === 'especes') {
        report.paymentBreakdown.especes += o.total;
      } else if (o.paymentMethod === 'carte') {
        report.paymentBreakdown.carte += o.total;
      } else if (o.paymentMethod === 'virement') {
        report.paymentBreakdown.virement += o.total;
      } else if (o.paymentMethod === 'credit') {
        report.paymentBreakdown.credit =
          (report.paymentBreakdown.credit || 0) + o.total;
      }

      // Order sales total, before adding the separate extra amount.
      report.totalGeneral += o.total;

      if (o.orderType === 'livraison') {
        report.livraison.count += 1;
        report.livraison.subtotal += o.subtotal;
        report.livraison.deliveryFees += o.deliveryFee || 0;
        report.livraison.total += o.total;
      } else if (o.orderType === 'a_emporter') {
        report.aEmporter.count += 1;
        report.aEmporter.total += o.total;
      } else if (o.orderType === 'sur_place') {
        report.surPlace.count += 1;
        report.surPlace.total += o.total;
      }

      // Aggregate quantities by PRODUCT FAMILY and order type.
      // Variants (Tacos Dinde, Tacos Mixte, ...) are grouped under "Tacos".
      (o.items || []).forEach((item) => {
        const productId = item.productId || '';
        const savedName = item.productName || '';
        const quantity = Number(item.quantity) || 0;

        if (quantity <= 0) return;

        const family = resolveProductFamily(productId, savedName);
        if (!family.label) return;

        let bucket = productMap.get(family.key);

        if (!bucket) {
          bucket = {
            productId: family.key,
            productName: family.label,
            livraison: 0,
            aEmporter: 0,
            surPlace: 0,
          };
          productMap.set(family.key, bucket);
        }

        if (o.orderType === 'livraison') {
          bucket.livraison += quantity;
        } else if (o.orderType === 'a_emporter') {
          bucket.aEmporter += quantity;
        } else if (o.orderType === 'sur_place') {
          bucket.surPlace += quantity;
        }
      });
    });

    // Keep the extra amount separate from order/payment statistics.
    report.totalGeneral += report.extraAmount || 0;

    report.productQuantities = Array.from(productMap.values()).sort(
      (a, b) => a.productName.localeCompare(b.productName, 'fr')
    );

    return report;
  }

  // ================= CLOSE DAY =================

  /**
   * Closes the current working day and archives its report.
   * Orders are not deleted.
   */
  public closeDay(): { closedDate: string; nextDate: string } {
    if (!this.isLoaded) this.init();

    const openDate = getBusinessDateNow();
    const report = this.getDailyReport(openDate);

    return closeBusinessDay({
      ordersCount: report.ordersCount,
      totalGeneral: report.totalGeneral,
      report,
    });
  }

  public getClosedDays(): ClosedDay[] {
    return getClosedDays();
  }

  /** Full JSON backup of everything stored by the app on this computer. */
  public exportBackupJson(): string {
    const data: Record<string, string | null> = {};

    if (typeof window !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key && key.startsWith('restaurant_pos_')) {
          data[key] = localStorage.getItem(key);
        }
      }
    }

    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        data,
      },
      null,
      2
    );
  }

  // ================= BRAND / COMMERCE NAME =================

  public getBrandName(): string {
    if (typeof window === 'undefined') return DEFAULT_BRAND_NAME;

    return (
      localStorage.getItem(STORAGE_BRAND_KEY) || DEFAULT_BRAND_NAME
    );
  }

  public saveBrandName(brandName: string): void {
    if (typeof window === 'undefined') return;

    const clean = brandName.trim() || DEFAULT_BRAND_NAME;

    localStorage.setItem(STORAGE_BRAND_KEY, clean);

    const settings = this.getPrinterSettings();
    settings.restaurantName = clean;
    this.savePrinterSettings(settings);
  }

  // ================= LANGUAGE =================

  public getLanguage(): AppLanguage {
    return I18nService.getLang();
  }

  public setLanguage(lang: AppLanguage): void {
    I18nService.setLang(lang);
  }

  // ================= PRINTER SETTINGS =================

  public getPrinterSettings(): PrinterSettings {
    if (typeof window === 'undefined') {
      return DEFAULT_PRINTER_SETTINGS;
    }

    try {
      const raw = localStorage.getItem(STORAGE_PRINTER_KEY);

      if (raw) {
        const parsed = JSON.parse(raw);

        return {
          ...DEFAULT_PRINTER_SETTINGS,
          ...parsed,
          restaurantName: this.getBrandName(),
        };
      }
    } catch {
      // Use default settings.
    }

    return {
      ...DEFAULT_PRINTER_SETTINGS,
      restaurantName: this.getBrandName(),
    };
  }

  public savePrinterSettings(settings: PrinterSettings): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(
        STORAGE_PRINTER_KEY,
        JSON.stringify(settings)
      );
    } catch (err) {
      console.error('Failed to save printer settings', err);
    }
  }

  // ================= BUSINESS DATE =================

  public getActiveBusinessDate(): string {
    return getBusinessDateNow();
  }

  /** Kept for compatibility with older code. */
  public setActiveBusinessDate(_date: string): void {
    // Intentionally empty.
  }

  // ================= TABLES MANAGEMENT =================

  public getTables(): string[] {
    if (typeof window === 'undefined') return DEFAULT_TABLES;

    try {
      const raw = localStorage.getItem(STORAGE_TABLES_KEY);

      if (raw) {
        const parsed = JSON.parse(raw);

        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Use defaults.
    }

    return DEFAULT_TABLES;
  }

  public saveTables(tables: string[]): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(
        STORAGE_TABLES_KEY,
        JSON.stringify(tables)
      );
    } catch (err) {
      console.error('Failed to save tables', err);
    }
  }

  public addTable(tableName: string): boolean {
    const trimmed = tableName.trim();

    if (!trimmed) return false;

    const current = this.getTables();

    if (current.includes(trimmed)) return false;

    this.saveTables([...current, trimmed]);

    return true;
  }

  public updateTable(oldName: string, newName: string): boolean {
    const trimmed = newName.trim();

    if (!trimmed) return false;

    const current = this.getTables();
    const index = current.indexOf(oldName);

    if (index === -1) return false;

    current[index] = trimmed;
    this.saveTables([...current]);

    return true;
  }

  public deleteTable(tableName: string): boolean {
    const current = this.getTables();
    const updated = current.filter((t) => t !== tableName);

    if (updated.length === 0) return false;

    this.saveTables(updated);

    return true;
  }

  // ================= PRODUCT CUSTOMIZATION =================

  public getProductCustomizations(): Record<
    string,
    ProductCustomization
  > {
    if (typeof window === 'undefined') return {};

    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_PRODUCTS_KEY);

      if (raw) return JSON.parse(raw);
    } catch {
      // Use defaults.
    }

    return {};
  }

  public saveProductCustomization(
    productId: string,
    custom: ProductCustomization
  ): void {
    if (typeof window === 'undefined') return;

    try {
      const all = this.getProductCustomizations();

      all[productId] = {
        ...all[productId],
        ...custom,
      };

      localStorage.setItem(
        STORAGE_CUSTOM_PRODUCTS_KEY,
        JSON.stringify(all)
      );
    } catch (err) {
      console.error('Failed to save product customization', err);
    }
  }

  public getMergedProducts(): Product[] {
    const customizations = this.getProductCustomizations();

    return PRODUCTS.map((baseProduct) => {
      const custom = customizations[baseProduct.id];

      if (!custom) return baseProduct;

      const updated = { ...baseProduct };

      if (
        typeof custom.basePrice === 'number' &&
        !isNaN(custom.basePrice)
      ) {
        updated.basePrice = custom.basePrice;
      }

      if (custom.sizes && updated.hasSizes && updated.sizes) {
        updated.sizes = updated.sizes.map((s) => {
          const match = custom.sizes?.find((cs) => cs.id === s.id);
          return match ? { ...s, price: match.price } : s;
        });
      }

      const originallyHadFrites = baseProduct.extras?.some(
        (e) => e.id === 'extra-frites'
      );

      const hasFrites =
        custom.hasFrites !== undefined
          ? custom.hasFrites
          : originallyHadFrites;

      if (hasFrites) {
        const fritesPrice =
          typeof custom.fritesPrice === 'number'
            ? custom.fritesPrice
            : 5;

        const newExtras: ProductExtraOption[] = [
          {
            id: 'extra-frites',
            name: 'Supplément Frites',
            price: fritesPrice,
            defaultSelected: false,
          },
        ];

        updated.extras = newExtras;
      } else {
        updated.extras = [];
      }

      return updated;
    });
  }
}

export const storage = new StorageService();
