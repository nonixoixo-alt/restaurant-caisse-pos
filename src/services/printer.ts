import { Order, PrinterSettings, DailyReport } from '../types/pos';
import { storage } from './storage';

export interface PrintResult {
  success: boolean;
  error?: string;
  orderId?: string;
  simulated?: boolean;
}

// Window Electron API interface declaration
declare global {
  interface Window {
    electronAPI?: {
      isElectron: boolean;
      getPrinters: () => Promise<{ name: string; isDefault: boolean }[]>;
      printTicket: (htmlContent: string, options: { silent: boolean; deviceName?: string; landscape?: boolean; paperWidthMm?: number }) => Promise<{ success: boolean; error?: string }>;
    };
  }
}

// Direct ESC/POS printing (big/bold text + cut between slips). Set to false to use HTML printing only.
const USE_ESC_POS = true;

// Size of the highlighted lines (titles, total, cashier) - ESC/POS "GS ! n" value:
//   0x10 = double WIDTH only (bold, wide, same height as normal text  -> shortest paper)  [current]
//   0x11 = double width + double height (tallest, longest paper)
//   0x01 = double height only
//   0x00 = normal size (bold only)
const BIG_TEXT_SIZE = 0x10;

// Text size of the KITCHEN ticket lines (products, cashier, date).
// "GS ! n" values: 0x01 = double height (tall letters, like the reference ticket) | 0x00 normal | 0x10 wide | 0x11 both
const KITCHEN_TEXT_SIZE = 0x01;

// Extra blank lines fed before the cut. 0 = none (the printer already feeds the paper to the cutter by itself).
const FEED_LINES_BEFORE_CUT = 0;

type TextRow = string | { big: string; size?: number };

export class ThermalPrinterService {
  /**
   * Format date & time nicely for thermal slip
   */
  public static formatDateTime(isoString: string): { dateStr: string; timeStr: string } {
    const d = new Date(isoString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');

    return {
      dateStr: `${day}/${month}/${year}`,
      timeStr: `${hours}:${minutes}`,
    };
  }

  // ---------------------------------------------------------------------------
  // TEXT-ONLY RECEIPT ENGINE
  // Everything is plain monospace text: fixed number of characters per line,
  // separators made of dashes, no borders, no black blocks, no flex layout.
  // ---------------------------------------------------------------------------

  /** Characters per line. Lower these numbers if lines wrap on your printer. */
  private static getCols(settings: PrinterSettings): number {
    return settings.paperSize === '58mm' ? 32 : 42;
  }

  /** Characters available on a highlighted line (halved when the width is doubled). */
  private static sizeCols(size: number, cols: number): number {
    return size & 0x10 ? Math.floor(cols / 2) : cols;
  }

  private static bigCols(cols: number): number {
    return this.sizeCols(BIG_TEXT_SIZE, cols);
  }

  /** Removes accents and special symbols so nothing prints as garbage. */
  private static ascii(value: unknown): string {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/×/g, 'x')
      .replace(/[’‘]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[œŒ]/g, 'oe')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private static esc(value: string): string {
    return value.replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char] as string));
  }

  private static money(value: unknown): string {
    const n = Number(value ?? 0);
    return (Number.isFinite(n) ? n : 0).toFixed(2);
  }

  /** Wraps text on word boundaries to a fixed width. */
  private static wrap(text: string, width: number, indent = ''): string[] {
    const room = Math.max(width - indent.length, 1);
    const words = this.ascii(text).split(' ').filter(Boolean);
    const out: string[] = [];
    let cur = '';
    const flush = () => { if (cur) out.push(cur); cur = ''; };

    for (let w of words) {
      while (w.length > room) {
        flush();
        out.push(indent + w.slice(0, room));
        w = w.slice(room);
      }
      if (!cur) cur = indent + w;
      else if ((cur + ' ' + w).length <= width) cur += ' ' + w;
      else { flush(); cur = indent + w; }
    }
    flush();
    return out.length ? out : [''];
  }

  private static center(text: string, width: number): string {
    const t = this.ascii(text).slice(0, width);
    return ' '.repeat(Math.floor((width - t.length) / 2)) + t;
  }

  /** Left text + right text on the same line (name ........ price). */
  private static lr(left: string, right: string, width: number): string {
    const r = this.ascii(right);
    let l = (left.match(/^ */) as RegExpMatchArray)[0] + this.ascii(left);
    const room = width - r.length - 1;
    if (l.length > room) l = l.slice(0, Math.max(room, 0));
    return l + ' '.repeat(Math.max(width - l.length - r.length, 1)) + r;
  }

  /** Double-size line with left/right text; falls back to two lines if too long. */
  private static bigPair(
    left: string,
    right: string,
    bigWidth: number,
    size: number = BIG_TEXT_SIZE
  ): { big: string; size: number }[] {
    const l = this.ascii(left);
    const r = this.ascii(right);
    return l.length + 1 + r.length <= bigWidth
      ? [{ big: this.lr(l, r, bigWidth), size }]
      : [{ big: this.center(l, bigWidth), size }, { big: this.center(r, bigWidth), size }];
  }

  /** Turns the list of text rows into a printable HTML page (monospace only). */
  private static renderDoc(rows: TextRow[], settings: PrinterSettings): string {
    const is58 = settings.paperSize === '58mm';
    const cols = this.getCols(settings);
    const fontSize = is58 ? 9 : 10.5;

    const body = rows
      .map((row) =>
        typeof row === 'string'
          ? `<div class="l">${this.esc(row) || ' '}</div>`
          : `<div class="l big" style="font-size:${fontSize * ((row.size ?? BIG_TEXT_SIZE) & 0x10 ? 2 : 1)}px">${this.esc(row.big) || ' '}</div>`
      )
      .join('');

    return `<!doctype html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<style>
  @page { margin: 0; size: auto; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body { font-family: "Courier New", Courier, monospace; font-weight: 700; font-size: ${fontSize}px; line-height: 1.2; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .ticket { width: ${cols}ch; margin: 0 auto; padding: 2mm 0 6mm; }
  .l { white-space: pre; }
  .big { font-size: ${fontSize * (BIG_TEXT_SIZE & 0x10 ? 2 : 1)}px; line-height: 1.1; }
</style>
</head>
<body>
  <main class="ticket">${body}</main>
</body>
</html>`;
  }

  /** Joins several slips into one list (only used for browser preview / web fallback). */
  private static combineSlips(slips: TextRow[][], settings: PrinterSettings): TextRow[] {
    const sep = '-'.repeat(this.getCols(settings));
    return slips.flatMap((slip, index) => (index === 0 ? slip : ['', sep, '', ...slip]));
  }

  /**
   * Builds the slips of an order as text rows:
   *  [0] customer receipt   [1] kitchen ticket (only if copies >= 2)
   * Each slip is printed as its own piece, so the printer cuts between them.
   */
  public static buildOrderSlips(order: Order, settings: PrinterSettings): TextRow[][] {
    const { dateStr: realDateStr, timeStr } = this.formatDateTime(order.createdAt);
    // Business day date (kept fixed until the cashier closes the day). Falls back to the real date.
    const rawBusinessDate = (order as unknown as { businessDate?: string }).businessDate;
    const dateStr = (() => {
      if (!rawBusinessDate) return realDateStr;
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawBusinessDate);
      return m ? `${m[3]}/${m[2]}/${m[1]}` : String(rawBusinessDate);
    })();
    const c = this.getCols(settings);
    const sep = '-'.repeat(c);
    const isCancelled = order.status === 'annulee';

    const centered = (value: string): string[] => this.wrap(value, c).map((l) => this.center(l, c));
    // "Table 1" -> "1"  (so the title shows "TABLE 1" and never "TABLE Table 1")
    const tableNo = String(order.tableNumber ?? '').replace(/^table\s*/i, '').trim();

    const typeLabel = order.orderType === 'livraison'
      ? 'LIVRAISON'
      : order.orderType === 'sur_place'
        ? `SUR PLACE${tableNo ? ` - TABLE ${tableNo}` : ''}`
        : 'A EMPORTER';

    // Comparison key: no accents, no case, no spaces/punctuation
    const key = (value: unknown): string =>
      this.ascii(value).toLowerCase().replace(/[-\s+.,:;'"()]/g, '');

    // "Supplément Frites" -> "Frites"  /  "+ Supplément Frites" inside a name -> "+ Frites"
    const cleanDetail = (value: string): string =>
      this.ascii(value).replace(/^supplements?\s+(de\s+|d')?/i, '');
    const nameOf = (item: Order['items'][number]): string =>
      this.ascii(item.productName).replace(/\+\s*supplements?\s+(de\s+|d')?/gi, '+ ').toUpperCase();

    // Each detail is printed once: duplicates (e.g. "Frites" stored twice) and details
    // already written inside the product name are removed.
    const itemDetails = (item: Order['items'][number]): string[] => {
      const all: string[] = [];
      if (item.selectedSize) all.push(`Taille ${item.selectedSize}`);
      if (item.selectedOptions?.length) all.push(...item.selectedOptions);
      if (item.extras?.length) all.push(...item.extras);

      const nameKey = key(nameOf(item));
      const seen = new Set<string>();
      return all.map(cleanDetail).filter((detail) => {
        const k = key(detail);
        if (!k || seen.has(k) || nameKey.includes(k)) return false;
        seen.add(k);
        return true;
      });
    };

    const footer = settings.ticketFooterMessage || 'Merci pour votre commande !';

    // ============================ CUSTOMER RECEIPT ============================
    // No date, no "Type" line, no column titles, total shown only once.
    const receipt: TextRow[] = [];
    receipt.push(...centered(typeLabel));
    receipt.push(...centered((settings.restaurantName || 'Restaurant').toUpperCase()));
    if (settings.restaurantAddress) receipt.push(...centered(settings.restaurantAddress));
    if (settings.restaurantPhone) receipt.push(...centered(`Tel. : ${settings.restaurantPhone}`));

    // Added only for cancelled orders; normal receipt layout remains unchanged.
    if (isCancelled) {
      receipt.push(sep);
      receipt.push(...centered('*** ANNULE ***'));
    }

    receipt.push(sep);
    receipt.push(this.lr('Commande :', String(order.orderNumber), c));
    receipt.push(sep);

    order.items.forEach((item, index) => {
      receipt.push(...this.wrap(nameOf(item), c));
      itemDetails(item).forEach((detail) => receipt.push(...this.wrap(`+ ${detail}`, c, '  ')));
      receipt.push(
        this.lr(`  ${item.quantity} x ${this.money(item.unitPrice)}`, `${this.money(item.total)} DH`, c)
      );
      if (index < order.items.length - 1) receipt.push('');
    });

    receipt.push(sep);
    if (order.deliveryFee > 0) {
      receipt.push(this.lr('Frais livraison', `${this.money(order.deliveryFee)} DH`, c));
    }
    receipt.push(this.lr('TOTAL TTC', `${this.money(order.total)} DH`, c));
    if (order.amountReceived != null) {
      receipt.push(this.lr('Recu', `${this.money(order.amountReceived)} DH`, c));
      receipt.push(this.lr('Rendu', `${this.money(order.changeReturned)} DH`, c));
    }

    receipt.push(sep);
    receipt.push(...centered(footer));

    const slips: TextRow[][] = [receipt];

    // Cancelled orders print only the customer cancellation receipt, never a kitchen ticket.
    if (!isCancelled && (settings.copies ?? 1) >= 2) {
      const tall = (value: string, indent = ''): { big: string; size: number }[] =>
        this.wrap(value, c, indent).map((l) => ({ big: l, size: KITCHEN_TEXT_SIZE }));

      const kitchen: TextRow[] = [];
      kitchen.push(sep);
      kitchen.push(this.center('Ticket Cuisine', c));
      kitchen.push(sep);
      // Order number: normal small text
      kitchen.push(this.center(`Commande ${order.orderNumber}`, c));
      kitchen.push(sep);

      order.items.forEach((item) => {
        kitchen.push(...tall(`${item.quantity} ${nameOf(item)}`));
        itemDetails(item).forEach((detail) => kitchen.push(...tall(`+ ${String(detail).toUpperCase()}`, '  ')));
      });

      kitchen.push(sep);
      kitchen.push('');
      kitchen.push(...tall('1-CAISSIER'));
      kitchen.push(...tall(`${dateStr} - ${timeStr}`));
      kitchen.push(sep);
      slips.push(kitchen);
    }

    return slips;
  }

  /** HTML of the whole order (customer + kitchen) - kept for previews. */
  public static generateTicketCaisseHtml(order: Order, settings: PrinterSettings): string {
    return this.renderDoc(this.combineSlips(this.buildOrderSlips(order, settings), settings), settings);
  }

  /**
   * Builds the product-quantity block for one order type.
   * Returns a clean table-like listing:
   *   PRODUIT                QTE
   *   Tacos                   25
   *   Pizza                   12
   *   ...
   *   Total articles          37
   * Products with zero quantity are skipped. When the list is empty, prints "(aucun produit)".
   */
  private static productQuantityBlock(
    products: DailyReport['productQuantities'],
    type: 'livraison' | 'aEmporter' | 'surPlace',
    cols: number
  ): string[] {
    if (!products || products.length === 0) {
      return ['  (aucun produit)'];
    }

    const rows: { name: string; qty: number }[] = products
      .map((p) => ({
        name: String(p.productName ?? '').trim(),
        qty: Number(p[type] ?? 0),
      }))
      .filter((r) => r.name.length > 0 && Number.isFinite(r.qty) && r.qty > 0);

    if (rows.length === 0) {
      return ['  (aucun produit)'];
    }

    // Sort by quantity desc, then name asc, so the most sold products appear first.
    rows.sort((a, b) => {
      if (b.qty !== a.qty) return b.qty - a.qty;
      return a.name.localeCompare(b.name, 'fr');
    });

    const lines: string[] = [];
    // Column header
    lines.push(this.lr('  PRODUIT', 'QTE', cols));

    let totalQty = 0;
    rows.forEach((row) => {
      totalQty += row.qty;
      // Wrap long product names, indenting continuation lines.
      const wrapped = this.wrap(row.name, cols - 6, '  ');
      wrapped.forEach((line, idx) => {
        if (idx === wrapped.length - 1) {
          lines.push(this.lr(line, String(row.qty), cols));
        } else {
          lines.push(line);
        }
      });
    });

    lines.push(this.lr('  Total articles', String(totalQty), cols));

    return lines;
  }

  /** Daily report (Rapport Z) as text rows. */
  public static buildDailyReportRows(
    report: DailyReport,
    settings: PrinterSettings
  ): TextRow[] {
    const c = this.getCols(settings);
    const bc = this.bigCols(c);
    const sep = '-'.repeat(c);
    const m = (value: unknown): string => `${this.money(value)} DH`;

    const centered = (value: string): string[] =>
      this.wrap(value, c).map((line) => this.center(line, c));

    const big = (value: string): { big: string }[] =>
      this.wrap(value, bc).map((line) => ({
        big: this.center(line, bc),
      }));

    // Use a safe copy so a missing field never crashes the print.
    const products = Array.isArray(report.productQuantities)
      ? report.productQuantities
      : [];

    const extraAmount = Number(report.extraAmount ?? 0);

    return [
      ...big('RAPPORT JOURNALIER (Z)'),
      ...centered(settings.restaurantName || 'Restaurant'),
      ...centered(`Date d'activite : ${report.businessDate}`),
      sep,

      // ---------------- SUR PLACE ----------------
      'SUR PLACE',
      this.lr('Nombre de commandes', String(report.surPlace.count), c),
      sep,
      ...this.productQuantityBlock(products, 'surPlace', c),
      sep,
      this.lr('TOTAL SUR PLACE', m(report.surPlace.total), c),
      sep,

      // ---------------- A EMPORTER ----------------
      'A EMPORTER',
      this.lr('Nombre de commandes', String(report.aEmporter.count), c),
      sep,
      ...this.productQuantityBlock(products, 'aEmporter', c),
      sep,
      this.lr('TOTAL A EMPORTER', m(report.aEmporter.total), c),
      sep,

      // ---------------- LIVRAISON ----------------
      'LIVRAISON',
      this.lr('Nombre de commandes', String(report.livraison.count), c),
      sep,
      ...this.productQuantityBlock(products, 'livraison', c),
      sep,
      this.lr('Total produits', m(report.livraison.subtotal), c),
      this.lr('Frais livraison', m(report.livraison.deliveryFees), c),
      this.lr('TOTAL LIVRAISON', m(report.livraison.total), c),
      sep,

      // ---------------- EXTRA AMOUNT ----------------
      'MONTANT SUPPLEMENTAIRE',
      this.lr('Montant ajoute', m(extraAmount), c),
      sep,

      // ---------------- GRAND TOTAL ----------------
      ...this.bigPair('TOTAL GENERAL', m(report.totalGeneral), bc),
      this.lr('Nombre de tickets', String(report.ordersCount), c),
      sep,

      ...centered('*** CLOTURE DE CAISSE ***'),
    ];
  }

  public static generateDailyReportHtml(report: DailyReport, settings: PrinterSettings): string {
    return this.renderDoc(this.buildDailyReportRows(report, settings), settings);
  }

  /** Test slip as text rows. */
  public static buildTestRows(settings: PrinterSettings, mode?: string, rawError?: string): TextRow[] {
    const { dateStr, timeStr } = this.formatDateTime(new Date().toISOString());
    const c = this.getCols(settings);
    const bc = this.bigCols(c);
    const sep = '-'.repeat(c);
    const centered = (value: string): string[] => this.wrap(value, c).map((l) => this.center(l, c));
    const big = (value: string): { big: string }[] =>
      this.wrap(value, bc).map((l) => ({ big: this.center(l, bc) }));

    return [
      ...big('*** TEST PRINT ***'),
      ...centered(settings.restaurantName || 'Restaurant'),
      ...centered('Systeme Caisse POS'),
      sep,
      ...big('PRINTER OK'),
      ...this.wrap(`Imprimante : ${settings.printerName}`, c),
      `Format : ${settings.paperSize}`,
      `Date : ${dateStr}`,
      `Heure : ${timeStr}`,
      ...(mode ? [`Mode : ${mode}`] : []),
      ...(rawError ? this.wrap(`ESC/POS : ${rawError.slice(0, 150)}`, c) : []),
      sep,
      ...centered('Test de decoupe et de communication thermique reussi.'),
    ];
  }

  public static generateTestPrintHtml(settings: PrinterSettings): string {
    return this.renderDoc(this.buildTestRows(settings), settings);
  }

  /**
   * Generates LANDSCAPE / PAYSAGE Bon de Livraison
   * Optimized for delivery drivers with clear wide boxes:
   * Displays TEL and LIEU clearly (Customer Name removed completely).
   */
  public static generateBonLivraisonLandscapeHtml(order: Order, settings: PrinterSettings): string {
    const { dateStr, timeStr } = this.formatDateTime(order.createdAt);
    const paymentLabel =
      order.paymentMethod === 'especes' ? 'Espèces' : order.paymentMethod === 'carte' ? 'Carte Bancaire' : 'Virement';

    const itemsSummary = order.items
      .map(
        (it) => `
        <div style="display: flex; justify-content: space-between; border-bottom: 1px dotted #ccc; padding: 2px 0;">
          <span style="font-weight: 600;">${it.productName} × ${it.quantity}</span>
          <span>${it.total} DH</span>
        </div>
      `
      )
      .join('');

    const targetLocation = order.deliveryLocation || order.deliveryAddress || 'Non spécifié';

    return `
      <div class="bon-livraison-landscape" style="width: 100%; max-width: 150mm; font-family: 'JetBrains Mono', monospace; line-height: 1.2; color: #000; background: #fff; padding: 4mm; box-sizing: border-box; border: 2px solid #000; margin: 0 auto;">
        <!-- Header row -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #000; padding-bottom: 4px; margin-bottom: 6px;">
          <div>
            <span style="background: #000; color: #fff; padding: 2px 6px; font-weight: 900; font-size: 14px; text-transform: uppercase;">
              BON DE LIVRAISON (PAYSAGE)
            </span>
            <div style="font-size: 10px; margin-top: 2px;">${settings.restaurantName} - Tél: ${settings.restaurantPhone}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 16px; font-weight: 900;">COMMANDE ${order.orderNumber}</div>
            <div style="font-size: 10px;">Date: ${dateStr} &nbsp; Heure: ${timeStr}</div>
          </div>
        </div>

        <!-- 2 Column Layout (Left: Client & Address, Right: Items & Totals) -->
        <div style="display: flex; gap: 8mm;">
          <!-- Left Column: Delivery destination info (Phone & Chosen Location) -->
          <div style="flex: 1.2; border: 1px solid #000; padding: 3mm; background: #fdfdfd;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: bold; border-bottom: 1px solid #000; margin-bottom: 6px; padding-bottom: 2px;">
              DESTINATION LIVRAISON
            </div>

            <div style="font-size: 12px; margin-bottom: 6px;">
              <strong>TÉLÉPHONE:</strong> 
              <div style="font-size: 15px; font-weight: 900; background: #eee; padding: 2px 6px; margin-top: 2px; border: 1px solid #ccc; font-family: monospace;">
                ${order.customerPhone || 'Non spécifié'}
              </div>
            </div>

            <div style="font-size: 12px; line-height: 1.3;">
              <strong>LIEU / ZONE :</strong>
              <div style="font-size: 16px; font-weight: 900; padding: 4px 6px; border: 2px solid #000; margin-top: 2px; background: #fff; color: #000;">
                📍 ${targetLocation}
              </div>
            </div>
            ${order.notes ? `<div style="font-size: 10px; margin-top: 4px; font-style: italic;">Note: ${order.notes}</div>` : ''}
          </div>

          <!-- Right Column: Articles & Financials -->
          <div style="flex: 1; display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <div style="font-size: 11px; font-weight: bold; border-bottom: 1px solid #000; margin-bottom: 3px; padding-bottom: 2px;">
                PRODUITS COMMANDÉS
              </div>
              <div style="font-size: 11px; max-height: 80px; overflow: hidden;">
                ${itemsSummary}
              </div>
            </div>

            <!-- Financial recap -->
            <div style="border-top: 1px solid #000; padding-top: 3px; margin-top: 4px;">
              <div style="display: flex; justify-content: space-between; font-size: 10px;">
                <span>Produits:</span>
                <span>${order.subtotal} DH</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 10px;">
                <span>Frais livraison:</span>
                <span>${order.deliveryFee} DH</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
                <span>Mode Paiement:</span>
                <span style="font-weight: bold;">${paymentLabel}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: 900; background: #000; color: #fff; padding: 2px 4px; margin-top: 2px;">
                <span>TOTAL:</span>
                <span>${order.total} DH</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------------------------
  // PRINTING
  // ---------------------------------------------------------------------------

  /**
   * Converts the slips to raw ESC/POS bytes (base64, prefixed with "ESCPOS:").
   * - normal rows: plain text
   * - big rows: highlighted size (BIG_TEXT_SIZE) + bold
   * - after EACH slip: partial cut (the printer feeds to the cutter itself)  => customer receipt and kitchen
   *   ticket come out as two separate pieces, and the paper never runs long.
   */
  private static escPosPayload(slips: TextRow[][]): string {
    const bytes: number[] = [0x1b, 0x40, 0x1b, 0x32, 0x1b, 0x61, 0x00]; // init, default spacing, left align
    const push = (text: string) => {
      for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);
        bytes.push(code >= 32 && code < 127 ? code : 0x3f);
      }
    };

    for (const slip of slips) {
      for (const row of slip) {
        if (typeof row === 'string') {
          push(row);
          bytes.push(0x0a);
        } else {
          bytes.push(0x1b, 0x45, 0x01, 0x1d, 0x21, row.size ?? BIG_TEXT_SIZE); // bold on + line size
          push(row.big);
          bytes.push(0x0a, 0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00); // back to normal
        }
      }
      if (FEED_LINES_BEFORE_CUT > 0) bytes.push(0x1b, 0x64, FEED_LINES_BEFORE_CUT); // optional extra feed
      bytes.push(0x1d, 0x56, 0x42, 0x00); // feed to cutter position, then partial cut
    }

    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return `ESCPOS:${btoa(binary)}`;
  }

  /**
   * Sends the slips through Electron. Returns null when not running inside Electron.
   * 1) ESC/POS direct (big text, bold, cut between slips)
   * 2) fallback: one HTML print job per slip
   */
  private static async printSlips(
    build: (mode: 'ESC/POS' | 'HTML', rawError?: string) => TextRow[][],
    settings: PrinterSettings
  ): Promise<PrintResult | null> {
    const api = typeof window !== 'undefined' ? window.electronAPI : undefined;
    if (!api?.printTicket) return null;

    let rawError: string | undefined;
    if (USE_ESC_POS) {
      try {
        const raw = await api.printTicket(this.escPosPayload(build('ESC/POS')), {
          silent: true,
          deviceName: settings.printerName,
        });
        if (raw.success) return { success: true };
        rawError = raw.error || 'echec inconnu';
      } catch (err) {
        rawError = (err as Error).message || 'echec inconnu';
      }
      console.warn('ESC/POS printing failed, falling back to HTML:', rawError);
    }

    const slips = build('HTML', rawError);

    const paperWidthMm = settings.paperSize === '58mm' ? 58 : 80;
    try {
      for (const slip of slips) {
        const res = await api.printTicket(this.renderDoc(slip, settings), {
          silent: true,
          deviceName: settings.printerName,
          paperWidthMm,
        });
        if (!res.success) {
          return { success: false, error: res.error || 'Erreur inconnue de la file de spool Windows.' };
        }
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message || 'Échec de transmission vers le pilote Windows.' };
    }
  }

  /**
   * Core print method: customer receipt and kitchen ticket are printed as two
   * separate slips (the printer cuts between them).
   */
  public static async printOrder(order: Order, _options?: { forceLandscape?: boolean }): Promise<PrintResult> {
    const settings = storage.getPrinterSettings();

    if (!settings.printerConnected) {
      return {
        success: false,
        error: "L'imprimante thermique n'est pas connectée ou le câble USB/Réseau est débranché.",
        orderId: order.id,
      };
    }

    const slips = this.buildOrderSlips(order, settings);
    const result = await this.printSlips(() => slips, settings);

    if (result) {
      if (result.success) {
        await storage.markOrderPrinted(order.id, true);
        return { success: true, orderId: order.id };
      }
      return { success: false, error: result.error, orderId: order.id };
    }

    // Web / AI Studio container print bridge (no Electron)
    try {
      this.injectHtmlIntoPrintArea(this.renderDoc(this.combineSlips(slips, settings), settings), false);
      await storage.markOrderPrinted(order.id, true);
      return { success: true, orderId: order.id, simulated: true };
    } catch (err) {
      return { success: false, error: (err as Error).message, orderId: order.id };
    }
  }

  /**
   * Prints the Daily Report (Rapport Z)
   */
  public static async printDailyReport(report: DailyReport): Promise<PrintResult> {
    const settings = storage.getPrinterSettings();

    if (!settings.printerConnected) {
      return {
        success: false,
        error: "Impression impossible : L'imprimante thermique n'est pas connectée ou est éteinte.",
      };
    }

    const slips = [this.buildDailyReportRows(report, settings)];
    const result = await this.printSlips(() => slips, settings);
    if (result) return result;

    try {
      this.injectHtmlIntoPrintArea(this.renderDoc(slips[0], settings), false);
      if (typeof window !== 'undefined') {
        window.print();
      }
      return { success: true, simulated: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  /**
   * Performs the test print
   */
  public static async testPrint(): Promise<PrintResult> {
    const settings = storage.getPrinterSettings();

    if (!settings.printerConnected) {
      return {
        success: false,
        error: 'Imprimante hors ligne : Vérifiez que la bobine papier est insérée et le voyant allumé.',
      };
    }

    const result = await this.printSlips((mode, rawError) => [this.buildTestRows(settings, mode, rawError)], settings);
    if (result) return result;

    try {
      this.injectHtmlIntoPrintArea(this.renderDoc(this.buildTestRows(settings, 'HTML'), settings), false);
      if (typeof window !== 'undefined') {
        window.print();
      }
      return { success: true, simulated: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  private static injectHtmlIntoPrintArea(html: string, isLandscape: boolean) {
    let printArea = document.getElementById('thermal-print-area');
    if (!printArea) {
      printArea = document.createElement('div');
      printArea.id = 'thermal-print-area';
      document.body.appendChild(printArea);
    }
    printArea.innerHTML = html;
    if (isLandscape) {
      printArea.classList.add('page-landscape');
    } else {
      printArea.classList.remove('page-landscape');
    }
  }
}
