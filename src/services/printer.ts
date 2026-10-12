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
      printTicket: (htmlContent: string, options: { silent: boolean; deviceName?: string; landscape?: boolean }) => Promise<{ success: boolean; error?: string }>;
    };
  }
}

type TextRow = string | { big: string };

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

  /** Dashed line with a title in the middle:  ------ TITLE ------ */
  private static titled(text: string, width: number): string {
    const t = ` ${this.ascii(text)} `;
    const total = Math.max(width - t.length, 2);
    const left = Math.floor(total / 2);
    return '-'.repeat(left) + t + '-'.repeat(total - left);
  }

  /** Double-size line with left/right text; falls back to two lines if too long. */
  private static bigPair(left: string, right: string, bigWidth: number): { big: string }[] {
    const l = this.ascii(left);
    const r = this.ascii(right);
    return l.length + 1 + r.length <= bigWidth
      ? [{ big: this.lr(l, r, bigWidth) }]
      : [{ big: this.center(l, bigWidth) }, { big: this.center(r, bigWidth) }];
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
          : `<div class="l big">${this.esc(row.big) || ' '}</div>`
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
  .big { font-size: ${fontSize * 2}px; line-height: 1.1; }
</style>
</head>
<body>
  <main class="ticket">${body}</main>
</body>
</html>`;
  }

  /**
   * ONE continuous strip, TEXT ONLY:
   *  1) CUSTOMER receipt (top)   2) KITCHEN ticket (bottom, if copies >= 2)
   */
  public static generateTicketCaisseHtml(order: Order, settings: PrinterSettings): string {
    const { dateStr, timeStr } = this.formatDateTime(order.createdAt);
    const c = this.getCols(settings);
    const bc = Math.floor(c / 2); // characters available on a double-size line
    const sep = '-'.repeat(c);
    const rows: TextRow[] = [];

    const centered = (value: string): string[] => this.wrap(value, c).map((l) => this.center(l, c));
    const big = (value: string): { big: string }[] =>
      this.wrap(value, bc).map((l) => ({ big: this.center(l, bc) }));

    const typeLabel = order.orderType === 'livraison'
      ? 'LIVRAISON'
      : order.orderType === 'sur_place'
        ? `SUR PLACE${order.tableNumber ? ` - TABLE ${order.tableNumber}` : ''}`
        : 'A EMPORTER';

    const paymentLabel = order.paymentMethod === 'especes'
      ? 'Especes'
      : order.paymentMethod === 'carte'
        ? 'Carte bancaire'
        : 'Virement';

    const itemDetails = (item: Order['items'][number]): string[] => {
      const details: string[] = [];
      if (item.selectedSize) details.push(`Taille ${item.selectedSize}`);
      if (item.selectedOptions?.length) details.push(...item.selectedOptions);
      if (item.extras?.length) details.push(...item.extras);
      return details;
    };

    const deliveryRows = (): string[] =>
      order.orderType === 'livraison'
        ? [
            ...this.wrap(`Lieu : ${order.deliveryLocation || order.deliveryAddress || 'Non specifie'}`, c),
            ...this.wrap(`Tel. : ${order.customerPhone || 'Non specifie'}`, c),
          ]
        : [];

    const footer = settings.ticketFooterMessage || 'Merci pour votre commande !';
    const includeKitchen = (settings.copies ?? 1) >= 2;

    // ============================ CUSTOMER RECEIPT ============================
    rows.push(...big(typeLabel));
    rows.push(...big((settings.restaurantName || 'Restaurant').toUpperCase()));
    if (settings.restaurantAddress) rows.push(...centered(settings.restaurantAddress));
    if (settings.restaurantPhone) rows.push(...centered(`Tel. : ${settings.restaurantPhone}`));

    rows.push(sep);
    rows.push(this.lr('Commande :', String(order.orderNumber), c));
    rows.push(...this.wrap(`Type : ${typeLabel}`, c));
    rows.push(`Date : ${dateStr} - ${timeStr}`);

    const delivery = deliveryRows();
    if (delivery.length) {
      rows.push(sep);
      rows.push(...delivery);
    }

    rows.push(sep);
    rows.push(this.lr('Produit', 'Qte / Prix', c));
    rows.push(sep);

    order.items.forEach((item, index) => {
      rows.push(...this.wrap(String(item.productName).toUpperCase(), c));
      itemDetails(item).forEach((detail) => rows.push(...this.wrap(`+ ${detail}`, c, '  ')));
      rows.push(
        this.lr(`  ${item.quantity} x ${this.money(item.unitPrice)}`, `${this.money(item.total)} DH`, c)
      );
      if (index < order.items.length - 1) rows.push('');
    });

    rows.push(sep);
    rows.push(this.lr('Sous-total', `${this.money(order.subtotal)} DH`, c));
    if (order.deliveryFee > 0) {
      rows.push(this.lr('Frais livraison', `${this.money(order.deliveryFee)} DH`, c));
    }

    rows.push(sep);
    rows.push(...this.bigPair('TOTAL TTC', `${this.money(order.total)} DH`, bc));
    rows.push(sep);

    rows.push(this.lr('Paiement', paymentLabel, c));
    if (order.amountReceived != null) {
      rows.push(this.lr('Recu', `${this.money(order.amountReceived)} DH`, c));
      rows.push(this.lr('Rendu', `${this.money(order.changeReturned)} DH`, c));
    }

    rows.push(sep);
    rows.push(...centered(footer));
    rows.push(this.center(`${dateStr} - ${timeStr}`, c));

    // ============================= KITCHEN TICKET =============================
    if (includeKitchen) {
      rows.push('');
      rows.push(this.titled('TICKET CUISINE', c));
      rows.push('');
      rows.push(...big(typeLabel));
      rows.push(this.center(`Commande : ${order.orderNumber}`, c));
      if (delivery.length) {
        rows.push(sep);
        rows.push(...delivery);
      }

      rows.push(sep);
      rows.push(this.lr('Qte', 'Produit / Details', c));
      rows.push(sep);

      order.items.forEach((item, index) => {
        rows.push(...this.wrap(`${item.quantity} x ${String(item.productName).toUpperCase()}`, bc, '')
          .map((l) => ({ big: l })));
        itemDetails(item).forEach((detail) => rows.push(...this.wrap(`+ ${detail}`, c, '    ')));
        if (index < order.items.length - 1) rows.push('');
      });

      if (order.notes) {
        rows.push(sep);
        rows.push(...this.wrap(`NOTE : ${order.notes}`, c));
      }

      rows.push(sep);
      rows.push('Caissier : CAISSIER');
      rows.push(`${dateStr} - ${timeStr}`);
    }

    return this.renderDoc(rows, settings);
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

  /**
   * Daily Report (Rapport Z) - TEXT ONLY
   */
  public static generateDailyReportHtml(report: DailyReport, settings: PrinterSettings): string {
    const c = this.getCols(settings);
    const bc = Math.floor(c / 2);
    const sep = '-'.repeat(c);
    const m = (value: unknown): string => `${this.money(value)} DH`;
    const centered = (value: string): string[] => this.wrap(value, c).map((l) => this.center(l, c));
    const big = (value: string): { big: string }[] =>
      this.wrap(value, bc).map((l) => ({ big: this.center(l, bc) }));

    const rows: TextRow[] = [
      ...big('RAPPORT JOURNALIER (Z)'),
      ...centered(settings.restaurantName || 'Restaurant'),
      ...centered(`Date d'activite : ${report.businessDate}`),
      sep,

      'LIVRAISON',
      this.lr('Commandes', String(report.livraison.count), c),
      this.lr('Produits', m(report.livraison.subtotal), c),
      this.lr('Frais livraison', m(report.livraison.deliveryFees), c),
      this.lr('Sous-total', m(report.livraison.total), c),
      sep,

      'A EMPORTER',
      this.lr('Commandes', String(report.aEmporter.count), c),
      this.lr('Total', m(report.aEmporter.total), c),
      sep,

      'SUR PLACE',
      this.lr('Commandes', String(report.surPlace.count), c),
      this.lr('Total', m(report.surPlace.total), c),
      sep,

      ...this.bigPair('TOTAL GENERAL', m(report.totalGeneral), bc),
      this.lr('Nombre de tickets', String(report.ordersCount), c),
      sep,

      'REPARTITION PAIEMENTS',
      this.lr('Especes', m(report.paymentBreakdown.especes), c),
      this.lr('Carte bancaire', m(report.paymentBreakdown.carte), c),
      this.lr('Virement', m(report.paymentBreakdown.virement), c),
      sep,

      ...centered('*** CLOTURE DE CAISSE ***'),
    ];

    return this.renderDoc(rows, settings);
  }

  /**
   * TEST PRINT slip - TEXT ONLY
   */
  public static generateTestPrintHtml(settings: PrinterSettings): string {
    const { dateStr, timeStr } = this.formatDateTime(new Date().toISOString());
    const c = this.getCols(settings);
    const bc = Math.floor(c / 2);
    const sep = '-'.repeat(c);
    const centered = (value: string): string[] => this.wrap(value, c).map((l) => this.center(l, c));
    const big = (value: string): { big: string }[] =>
      this.wrap(value, bc).map((l) => ({ big: this.center(l, bc) }));

    const rows: TextRow[] = [
      ...big('*** TEST PRINT ***'),
      ...centered(settings.restaurantName || 'Restaurant'),
      ...centered('Systeme Caisse POS'),
      sep,
      ...big('PRINTER OK'),
      ...this.wrap(`Imprimante : ${settings.printerName}`, c),
      `Format : ${settings.paperSize}`,
      `Date : ${dateStr}`,
      `Heure : ${timeStr}`,
      sep,
      ...centered('Test de decoupe et de communication thermique reussi.'),
    ];

    return this.renderDoc(rows, settings);
  }

  /**
   * Core print method: handles Windows Electron direct printing,
   * hardware disconnection detection, and browser print fallback.
   */
  public static async printOrder(order: Order, options?: { forceLandscape?: boolean }): Promise<PrintResult> {
    const settings = storage.getPrinterSettings();

    // Check if printer is simulated as disconnected or offline
    if (!settings.printerConnected) {
      return {
        success: false,
        error: "L'imprimante thermique n'est pas connectée ou le câble USB/Réseau est débranché.",
        orderId: order.id,
      };
    }

    const isLandscape = options?.forceLandscape ?? (order.orderType === 'livraison' && settings.landscapeLivraison);
    const html = isLandscape
      ? this.generateBonLivraisonLandscapeHtml(order, settings)
      : this.generateTicketCaisseHtml(order, settings);

    // If running in Desktop Electron with native Windows printer API
    if (typeof window !== 'undefined' && window.electronAPI?.printTicket) {
      try {
        const electronResult = await window.electronAPI.printTicket(html, {
          silent: true,
          deviceName: settings.printerName,
          landscape: isLandscape,
        });

        if (electronResult.success) {
          await storage.markOrderPrinted(order.id, true);
          return { success: true, orderId: order.id };
        } else {
          return {
            success: false,
            error: electronResult.error || 'Erreur inconnue de la file de spool Windows.',
            orderId: order.id,
          };
        }
      } catch (err) {
        return {
          success: false,
          error: (err as Error).message || 'Échec de transmission vers le pilote Windows.',
          orderId: order.id,
        };
      }
    }

    // Web / AI Studio Container Print Bridge:
    // Directly process silent print spooling without triggering browser print preview dialog
    try {
      this.injectHtmlIntoPrintArea(html, isLandscape);
      await storage.markOrderPrinted(order.id, true);

      return {
        success: true,
        orderId: order.id,
        simulated: true,
      };
    } catch (err) {
      return {
        success: false,
        error: (err as Error).message,
        orderId: order.id,
      };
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

    const html = this.generateDailyReportHtml(report, settings);

    if (typeof window !== 'undefined' && window.electronAPI?.printTicket) {
      try {
        const electronResult = await window.electronAPI.printTicket(html, {
          silent: true,
          deviceName: settings.printerName,
          landscape: false,
        });

        if (electronResult.success) {
          return { success: true };
        } else {
          return {
            success: false,
            error: electronResult.error || 'Erreur inconnue lors de la transmission du rapport.',
          };
        }
      } catch (err) {
        return {
          success: false,
          error: (err as Error).message || "Échec d'impression du rapport.",
        };
      }
    }

    try {
      this.injectHtmlIntoPrintArea(html, false);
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

    const html = this.generateTestPrintHtml(settings);

    if (typeof window !== 'undefined' && window.electronAPI?.printTicket) {
      return await window.electronAPI.printTicket(html, {
        silent: true,
        deviceName: settings.printerName,
        landscape: false,
      });
    }

    try {
      this.injectHtmlIntoPrintArea(html, false);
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
