import { Order, PrinterSettings, DailyReport, ProductCustomization } from '../types/pos';
import { PRODUCTS, Product, ProductExtraOption } from '../data/products';
import { I18nService, AppLanguage } from './i18n';
import { getBusinessDateString, closeBusinessDay, getClosedDays, ClosedDay } from './businessDate';

// Use clean v2 keys ensuring 0 seed / fake orders on launch
const STORAGE_ORDERS_KEY = 'restaurant_pos_live_orders_v2';
const STORAGE_PRINTER_KEY = 'restaurant_pos_printer_v2';
const STORAGE_CURRENT_DATE_KEY = 'restaurant_pos_current_date_v2';
const STORAGE_CUSTOM_PRODUCTS_KEY = 'restaurant_pos_custom_products_v2';
const STORAGE_TABLES_KEY = 'restaurant_pos_tables_v2';
const STORAGE_BRAND_KEY = 'restaurant_pos_brand_v2';

/** Kept exported because other files may import it. The day no longer changes with the clock. */
export const BUSINESS_DAY_START_HOUR = 5;

/**
 * The current working day. It stays fixed until the owner presses
 * "Clôturer la journée" (see businessDate.ts).
 */
export function getBusinessDateNow(now: Date = new Date()): string {
  return getBusinessDateString(now);
}

/** "Today" for the whole app = the current working day. */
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

export const DEFAULT_TABLES: string[] = Array.from({ length: 16 }, (_, i) => `Table ${i + 1}`);

class StorageService {
  private memoryOrders: Order[] = [];
  private isLoaded = false;

  constructor() {
    this.init();
  }

  private init() {
    if (typeof window === 'undefined') return;
    try {
      // Clear legacy demo keys if they exist from prior versions
      if (localStorage.getItem('restaurant_pos_orders_v1')) {
        localStorage.removeItem('restaurant_pos_orders_v1');
      }

      // The working day is now automatic: remove the old manually stored date
      if (localStorage.getItem(STORAGE_CURRENT_DATE_KEY)) {
        localStorage.removeItem(STORAGE_CURRENT_DATE_KEY);
      }

      const raw = localStorage.getItem(STORAGE_ORDERS_KEY);
      if (raw) {
        this.memoryOrders = JSON.parse(raw);
      } else {
        // Completely FRESH start: ZERO seed orders, 0 sales, 0 fake history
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
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(this.memoryOrders));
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

  public async updateOrderStatus(id: string, status: Order['status']): Promise<void> {
    if (!this.isLoaded) this.init();
    const target = this.memoryOrders.find((o) => o.id === id);
    if (target) {
      target.status = status;
      this.persist();
    }
  }

  public async markOrderPrinted(id: string, printed = true): Promise<void> {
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

  public getNextOrderSequence(businessDate: string): { orderNumber: string; seq: number } {
    if (!this.isLoaded) this.init();
    const dayOrders = this.memoryOrders.filter((o) => o.businessDate === businessDate);
    const maxSeq = dayOrders.reduce((max, o) => Math.max(max, o.orderNumberSeq || 0), 0);
    const nextSeq = maxSeq + 1;
    const orderNumber = `#${String(nextSeq).padStart(3, '0')}`;
    return { orderNumber, seq: nextSeq };
  }

  public getAvailableBusinessDates(): string[] {
    if (!this.isLoaded) this.init();
    const dates = new Set<string>();
    // Collect all real dates from actual orders
    this.memoryOrders.forEach((o) => {
      if (o.businessDate) dates.add(o.businessDate);
    });
    return Array.from(dates).sort((a, b) => b.localeCompare(a));
  }

  public getDailyReport(businessDate: string): DailyReport {
    const orders = this.getOrdersByDate(businessDate)
  .filter((order) => order.status !== 'annulee');
    const report: DailyReport = {
      businessDate,
      livraison: { count: 0, subtotal: 0, deliveryFees: 0, total: 0 },
      aEmporter: { count: 0, total: 0 },
      surPlace: { count: 0, total: 0 },
      totalGeneral: 0,
      paymentBreakdown: { especes: 0, carte: 0, virement: 0, credit: 0 },
      ordersCount: orders.length,
    };

    orders.forEach((o) => {
      if (o.paymentMethod === 'especes') report.paymentBreakdown.especes += o.total;
      else if (o.paymentMethod === 'carte') report.paymentBreakdown.carte += o.total;
      else if (o.paymentMethod === 'virement') report.paymentBreakdown.virement += o.total;
      else if (o.paymentMethod === 'credit') report.paymentBreakdown.credit = (report.paymentBreakdown.credit || 0) + o.total;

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
    });

    return report;
  }

  // ================= CLOSE DAY (CLÔTURE) =================
  /**
   * Closes the open working day: saves a snapshot of its report in the archive
   * and starts the next day. No order is deleted.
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

  /** Full backup (JSON text) of everything the app stores on this computer. */
  public exportBackupJson(): string {
    const data: Record<string, string | null> = {};
    if (typeof window !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('restaurant_pos_')) data[key] = localStorage.getItem(key);
      }
    }
    return JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2);
  }

  // ================= BRAND / COMMERCE NAME =================
  public getBrandName(): string {
    if (typeof window === 'undefined') return DEFAULT_BRAND_NAME;
    return localStorage.getItem(STORAGE_BRAND_KEY) || DEFAULT_BRAND_NAME;
  }

  public saveBrandName(brandName: string): void {
    if (typeof window === 'undefined') return;
    const clean = brandName.trim() || DEFAULT_BRAND_NAME;
    localStorage.setItem(STORAGE_BRAND_KEY, clean);

    // Sync with printer settings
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
    if (typeof window === 'undefined') return DEFAULT_PRINTER_SETTINGS;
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
      // fallback
    }
    return { ...DEFAULT_PRINTER_SETTINGS, restaurantName: this.getBrandName() };
  }

  public savePrinterSettings(settings: PrinterSettings): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_PRINTER_KEY, JSON.stringify(settings));
    } catch (err) {
      console.error('Failed to save printer settings', err);
    }
  }

  // ================= BUSINESS DATE (AUTOMATIC) =================
  /** Current working day, always computed from the computer clock. */
  public getActiveBusinessDate(): string {
    return getBusinessDateNow();
  }

  /** Kept only so older code still compiles. The working day is automatic now. */
  public setActiveBusinessDate(_date: string): void {
    // intentionally empty
  }

  // ================= TABLES MANAGEMENT =================
  public getTables(): string[] {
    if (typeof window === 'undefined') return DEFAULT_TABLES;
    try {
      const raw = localStorage.getItem(STORAGE_TABLES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return DEFAULT_TABLES;
  }

  public saveTables(tables: string[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_TABLES_KEY, JSON.stringify(tables));
    } catch (err) {
      console.error('Failed to save tables', err);
    }
  }

  public addTable(tableName: string): boolean {
    const trimmed = tableName.trim();
    if (!trimmed) return false;
    const current = this.getTables();
    if (current.includes(trimmed)) return false;
    const updated = [...current, trimmed];
    this.saveTables(updated);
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

  // ================= PRODUCT & FRITES CUSTOMIZATION =================
  public getProductCustomizations(): Record<string, ProductCustomization> {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_PRODUCTS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // fallback
    }
    return {};
  }

  public saveProductCustomization(productId: string, custom: ProductCustomization): void {
    if (typeof window === 'undefined') return;
    try {
      const all = this.getProductCustomizations();
      all[productId] = { ...all[productId], ...custom };
      localStorage.setItem(STORAGE_CUSTOM_PRODUCTS_KEY, JSON.stringify(all));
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

      if (typeof custom.basePrice === 'number' && !isNaN(custom.basePrice)) {
        updated.basePrice = custom.basePrice;
      }

      if (custom.sizes && updated.hasSizes && updated.sizes) {
        updated.sizes = updated.sizes.map((s) => {
          const match = custom.sizes?.find((cs) => cs.id === s.id);
          return match ? { ...s, price: match.price } : s;
        });
      }

      const originallyHadFrites = baseProduct.extras?.some((e) => e.id === 'extra-frites');
      const hasFrites = custom.hasFrites !== undefined ? custom.hasFrites : originallyHadFrites;

      if (hasFrites) {
        const fritesPrice = typeof custom.fritesPrice === 'number' ? custom.fritesPrice : 5;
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
