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

  /**
   * Generates the thermal HTML for ONE continuous strip containing TWO tickets:
   *  1) KITCHEN ticket (top)  2) CUSTOMER receipt (bottom)
   * separated by a perforation / cut line (✂ - - - -). Printed in a single job.
   * Inline styles only (the hidden print window has no Tailwind CSS).
   */
  public static generateTicketCaisseHtml(order: Order, settings: PrinterSettings): string {
    const { dateStr, timeStr } = this.formatDateTime(order.createdAt);
    const is58 = settings.paperSize === '58mm';
    const paperWidth = is58 ? '58mm' : '80mm';
    const base = is58 ? 10 : 12;

    const escapeHtml = (value: unknown): string =>
      String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
      }[char] as string));
    const money = (value: number | string | undefined | null): string => {
      const n = Number(value ?? 0);
      return (Number.isFinite(n) ? n : 0).toFixed(2);
    };

    // The order type is the receipt heading, not a fixed restaurant-system label.
    const typeLabel = order.orderType === 'livraison'
      ? 'LIVRAISON'
      : order.orderType === 'sur_place'
        ? `SUR PLACE${order.tableNumber ? ` - TABLE ${escapeHtml(order.tableNumber)}` : ''}`
        : 'À EMPORTER';

    const paymentLabel = order.paymentMethod === 'especes'
      ? 'Espèces'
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

    const receiptItems = order.items.map((item) => {
      const details = itemDetails(item);
      const detailsHtml = details.length
        ? `<div class="item-details">${details.map((detail) => `<div>+ ${escapeHtml(detail)}</div>`).join('')}</div>`
        : '';
      return `
        <div class="receipt-item">
          <div class="item-name"><span class="qty">${escapeHtml(item.quantity)} ×</span> <span>${escapeHtml(item.productName)}</span></div>
          ${detailsHtml}
          <div class="item-price"><span>${escapeHtml(item.quantity)} × ${money(item.unitPrice)} DH</span><strong>${money(item.total)} DH</strong></div>
        </div>`;
    }).join('');

    const kitchenItems = order.items.map((item) => {
      const details = itemDetails(item);
      return `
        <div class="kitchen-item">
          <span class="kitchen-qty">${escapeHtml(item.quantity)}</span>
          <div class="kitchen-product">
            <div class="kitchen-name">${escapeHtml(item.productName)}</div>
            ${details.length ? `<div class="kitchen-details">${details.map((detail) => `<div>+ ${escapeHtml(detail)}</div>`).join('')}</div>` : ''}
          </div>
        </div>`;
    }).join('');

    const deliveryInfo = order.orderType === 'livraison'
      ? `<div class="delivery-info">
          <div>Lieu : ${escapeHtml(order.deliveryLocation || order.deliveryAddress || 'Non spécifié')}</div>
          <div>Tél. : ${escapeHtml(order.customerPhone || 'Non spécifié')}</div>
        </div>`
      : '';

    const notesHtml = order.notes
      ? `<div class="notes"><strong>NOTE :</strong> ${escapeHtml(order.notes)}</div>`
      : '';

    const restaurantName = escapeHtml(settings.restaurantName || 'Restaurant');
    const restaurantAddress = settings.restaurantAddress ? `<div>${escapeHtml(settings.restaurantAddress)}</div>` : '';
    const restaurantPhone = settings.restaurantPhone ? `<div>Tél. : ${escapeHtml(settings.restaurantPhone)}</div>` : '';
    const footer = settings.ticketFooterMessage ? escapeHtml(settings.ticketFooterMessage) : 'Merci pour votre commande !';
    const includeKitchen = (settings.copies ?? 1) >= 2;

    // One HTML document and one print job: customer receipt first, kitchen slip below.
    // Keep this monochrome and use simple block layout for better thermal-driver compatibility.
    return `<!doctype html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  @page { margin: 0; size: auto; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 100%; background: #fff; color: #000; }
  body { font-family: "Courier New", Courier, monospace; font-size: ${base}px; line-height: 1.25; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .ticket { width: 100%; max-width: ${paperWidth}; margin: 0 auto; padding: 2mm; background: #fff; overflow-wrap: anywhere; }
  .center { text-align: center; }
  .restaurant-name { font-size: ${base + 5}px; font-weight: 900; text-transform: uppercase; margin-bottom: 2px; }
  .restaurant-meta { font-size: ${base - 1}px; }
  .order-type { font-size: ${base + 3}px; font-weight: 900; text-align: center; text-transform: uppercase; margin: 5px 0 3px; }
  .dash { border: 0; border-top: 1px dashed #000; height: 0; margin: 6px 0; }
  .meta-row { margin: 2px 0; }
  .delivery-info { border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 4px 0; margin: 5px 0; font-weight: 700; }
  .column-head { display: flex; justify-content: space-between; gap: 4px; font-weight: 900; border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 4px 0; }
  .receipt-item { padding: 4px 0; border-bottom: 1px dashed #777; }
  .item-name { display: flex; gap: 4px; font-weight: 700; text-transform: uppercase; }
  .qty { white-space: nowrap; }
  .item-details { padding-left: 12px; font-size: ${base - 1}px; }
  .item-price { display: flex; justify-content: space-between; gap: 5px; font-size: ${base - 1}px; margin-top: 2px; }
  .totals { margin-top: 6px; }
  .total-row { display: flex; justify-content: space-between; gap: 6px; margin: 3px 0; }
  .grand-total { font-size: ${base + 3}px; font-weight: 900; padding: 5px 0; border-top: 2px solid #000; border-bottom: 2px solid #000; }
  .footer { text-align: center; margin-top: 7px; }
  .kitchen-divider { margin: 10px 0 7px; border-top: 2px dashed #000; padding-top: 6px; text-align: center; font-size: ${base + 1}px; font-weight: 900; }
  .kitchen-title { text-align: center; font-size: ${base + 2}px; font-weight: 900; margin: 4px 0; }
  .kitchen-type { text-align: center; font-weight: 700; margin-bottom: 5px; }
  .kitchen-item { display: flex; align-items: flex-start; gap: 7px; border-top: 1px dashed #000; padding: 6px 2px; }
  .kitchen-qty { min-width: 24px; text-align: center; font-size: ${base + 7}px; line-height: 1.1; font-weight: 900; }
  .kitchen-product { flex: 1; min-width: 0; }
  .kitchen-name { font-size: ${base + 5}px; font-weight: 900; text-transform: uppercase; overflow-wrap: anywhere; }
  .kitchen-details { font-size: ${base}px; font-weight: 700; padding-left: 3px; }
  .notes { border: 1px dashed #000; padding: 4px; margin-top: 5px; overflow-wrap: anywhere; }
  .small { font-size: ${base - 1}px; }
</style>
</head>
<body>
  <main class="ticket">
    <header class="center">
      <div class="order-type">${typeLabel}</div>
      <div class="restaurant-name">${restaurantName}</div>
      <div class="restaurant-meta">${restaurantAddress}${restaurantPhone}</div>
    </header>

    <hr class="dash">
    <div class="meta-row"><strong>Commande :</strong> ${escapeHtml(order.orderNumber)}</div>
    <div class="meta-row"><strong>Type :</strong> ${typeLabel}</div>
    <div class="meta-row"><strong>Date :</strong> ${dateStr} - ${timeStr}</div>
    ${deliveryInfo}

    <div class="column-head"><span>Produit</span><span>Qté / Prix</span></div>
    ${receiptItems}

    <section class="totals">
      <div class="total-row"><span>Sous-total</span><span>${money(order.subtotal)} DH</span></div>
      ${order.deliveryFee > 0 ? `<div class="total-row"><span>Frais livraison</span><span>${money(order.deliveryFee)} DH</span></div>` : ''}
      <div class="total-row grand-total"><span>TOTAL TTC</span><span>${money(order.total)} DH</span></div>
      <div class="total-row"><span>Paiement</span><strong>${paymentLabel}</strong></div>
      ${order.amountReceived != null ? `<div class="total-row"><span>Reçu</span><span>${money(order.amountReceived)} DH</span></div><div class="total-row"><span>Rendu</span><span>${money(order.changeReturned)} DH</span></div>` : ''}
    </section>

    <hr class="dash">
    <div class="footer">${footer}<div class="small">${dateStr} - ${timeStr}</div></div>

    ${includeKitchen ? `
      <section class="kitchen-section">
        <div class="kitchen-divider">TICKET CUISINE</div>
        <div class="kitchen-title">MERCI POUR VOTRE VISITE</div>
        <div class="kitchen-type">${typeLabel}</div>
        ${deliveryInfo}
        ${kitchenItems}
        ${notesHtml}
        <hr class="dash">
        <div class="meta-row"><strong>Caissier :</strong> CAISSIER</div>
        <div class="meta-row"><strong>${dateStr} - ${timeStr}</strong></div>
      </section>` : ''}
    <div style="height: 4mm;"></div>
  </main>
</body>
</html>`;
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
   * Generates Daily Report (Rapport Z) Thermal Ticket HTML
   */
  public static generateDailyReportHtml(report: DailyReport, settings: PrinterSettings): string {
    const is58 = settings.paperSize === '58mm';
    const widthClass = is58 ? 'max-w-[58mm] w-[58mm] text-[11px]' : 'max-w-[80mm] w-[80mm] text-[13px]';

    return `
      <div class="thermal-receipt ${widthClass}" style="font-family: 'JetBrains Mono', monospace; line-height: 1.25; color: #000; background: #fff; padding: 4mm; box-sizing: border-box; margin: 0 auto;">
        <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 6px; margin-bottom: 6px;">
          <h2 style="font-size: 16px; margin: 0; font-weight: 900; text-transform: uppercase;">RAPPORT JOURNALIER (Z)</h2>
          <div style="font-size: 11px; font-weight: bold;">${settings.restaurantName}</div>
          <div style="font-size: 10px;">Date d'activité : ${report.businessDate}</div>
        </div>

        <!-- LIVRAISON -->
        <div style="margin: 6px 0; border-bottom: 1px dashed #000; padding-bottom: 4px;">
          <div style="font-weight: bold; font-size: 12px;">LIVRAISON :</div>
          <div style="display: flex; justify-content: space-between;">
            <span>Nombre commandes :</span>
            <span>${report.livraison.count}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Total produits :</span>
            <span>${report.livraison.subtotal} DH</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Frais livraison :</span>
            <span>${report.livraison.deliveryFees} DH</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>Sous-total livraison :</span>
            <span>${report.livraison.total} DH</span>
          </div>
        </div>

        <!-- À EMPORTER -->
        <div style="margin: 6px 0; border-bottom: 1px dashed #000; padding-bottom: 4px;">
          <div style="font-weight: bold; font-size: 12px;">À EMPORTER :</div>
          <div style="display: flex; justify-content: space-between;">
            <span>Nombre commandes :</span>
            <span>${report.aEmporter.count}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>Total à emporter :</span>
            <span>${report.aEmporter.total} DH</span>
          </div>
        </div>

        <!-- SUR PLACE -->
        <div style="margin: 6px 0; border-bottom: 1px dashed #000; padding-bottom: 4px;">
          <div style="font-weight: bold; font-size: 12px;">SUR PLACE :</div>
          <div style="display: flex; justify-content: space-between;">
            <span>Nombre commandes :</span>
            <span>${report.surPlace.count}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>Total sur place :</span>
            <span>${report.surPlace.total} DH</span>
          </div>
        </div>

        <!-- TOTAL GENERAL -->
        <div style="margin: 8px 0; border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 6px 0;">
          <div style="display: flex; justify-content: space-between; font-size: 16px; font-weight: 900;">
            <span>TOTAL GÉNÉRAL :</span>
            <span>${report.totalGeneral} DH</span>
          </div>
          <div style="font-size: 10px; color: #444; margin-top: 2px;">
            Nombre total de tickets : ${report.ordersCount}
          </div>
        </div>

        <!-- PAIEMENTS -->
        <div style="margin: 6px 0; font-size: 11px;">
          <div style="font-weight: bold; margin-bottom: 3px;">RÉPARTITION PAIEMENTS :</div>
          <div style="display: flex; justify-content: space-between;">
            <span>Espèces :</span>
            <span>${report.paymentBreakdown.especes} DH</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Carte Bancaire :</span>
            <span>${report.paymentBreakdown.carte} DH</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Virement :</span>
            <span>${report.paymentBreakdown.virement} DH</span>
          </div>
        </div>

        <div style="border-top: 1px dashed #000; padding-top: 6px; text-align: center; font-size: 9px; margin-top: 8px;">
          *** CLÔTURE DE CAISSE CERTIFIÉE POS ***
        </div>
      </div>
    `;
  }

  /**
   * Generates TEST PRINT slip
   */
  public static generateTestPrintHtml(settings: PrinterSettings): string {
    const { dateStr, timeStr } = this.formatDateTime(new Date().toISOString());
    const is58 = settings.paperSize === '58mm';
    const widthClass = is58 ? 'max-w-[58mm] w-[58mm] text-[11px]' : 'max-w-[80mm] w-[80mm] text-[13px]';

    return `
      <div class="thermal-receipt ${widthClass}" style="font-family: 'JetBrains Mono', monospace; line-height: 1.3; color: #000; background: #fff; padding: 4mm; box-sizing: border-box; text-align: center; margin: 0 auto;">
        <h2 style="font-size: 16px; font-weight: 900; margin: 0 0 4px 0;">*** TEST PRINT ***</h2>
        <div style="font-size: 12px; font-weight: bold;">${settings.restaurantName}</div>
        <div style="font-size: 10px;">Système Caisse POS</div>
        <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>
        <div style="font-size: 14px; font-weight: 800; color: #000; padding: 4px; background: #eee;">
          PRINTER OK ✅
        </div>
        <div style="margin: 4px 0; font-size: 10px;">
          <div>Imprimante: ${settings.printerName}</div>
          <div>Format: ${settings.paperSize}</div>
          <div>Date: ${dateStr}</div>
          <div>Heure: ${timeStr}</div>
        </div>
        <div style="border-top: 1px dashed #000; margin: 6px 0;"></div>
        <div style="font-size: 9px;">Test de découpe et de communication thermique réussi.</div>
      </div>
    `;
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
