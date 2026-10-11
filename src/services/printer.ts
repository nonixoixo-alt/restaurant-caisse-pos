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
   * Generates continuous thermal ticket slip:
   * - If settings.copies >= 2 : Outputs Kitchen Ticket + Cut Line (✂ DÉCHIRER ICI) + Customer Receipt on one continuous strip.
   * - If settings.copies <= 1 : Outputs Customer Receipt only.
   */
  public static generateTicketCaisseHtml(order: Order, settings: PrinterSettings): string {
    const { dateStr, timeStr } = this.formatDateTime(order.createdAt);
    const is58 = settings.paperSize === '58mm';
    const maxWidth = is58 ? '58mm' : '80mm';
    const baseFontSize = is58 ? '11px' : '13px';
    const kitchenTitleSize = is58 ? '20px' : '24px';
    const customerHeaderSize = is58 ? '15px' : '18px';
    const customerTotalSize = is58 ? '17px' : '21px';

    const copies = settings.copies ?? 1;
    const includeKitchenTicket = copies >= 2;

    const kitchenOrderTypeLabel =
      order.orderType === 'livraison'
        ? 'LIVRAISON'
        : order.orderType === 'sur_place'
        ? `SUR PLACE - ${order.tableNumber || 'TABLE'}`
        : 'À EMPORTER';

    const customerOrderTypeLabel =
      order.orderType === 'livraison'
        ? 'LIVRAISON'
        : order.orderType === 'sur_place'
        ? `SUR PLACE (${order.tableNumber || 'TABLE'})`
        : 'À EMPORTER';

    const paymentLabel =
      order.paymentMethod === 'especes'
        ? 'Espèces'
        : order.paymentMethod === 'carte'
        ? 'Carte Bancaire'
        : 'Virement';

    // 1) Kitchen Items (for cooks / kitchen team)
    const kitchenItemsHtml = order.items
      .map((item) => {
        const details: string[] = [];
        if (item.selectedSize) {
          details.push(`+ Taille: ${item.selectedSize}`);
        }
        if (item.selectedOptions && item.selectedOptions.length > 0) {
          details.push(`+ ${item.selectedOptions.join(', ')}`);
        }
        if (item.extras && item.extras.length > 0) {
          item.extras.forEach((ex) => details.push(`+ ${ex}`));
        }
        const detailsHtml =
          details.length > 0
            ? `<div style="font-size:${is58 ? '10px' : '11px'}; font-weight:bold; margin-top:2px; padding-left:${is58 ? '26px' : '30px'}; text-transform:uppercase;">${details.join('<br/>')}</div>`
            : '';

        return `
          <div style="margin-bottom:6px; border-bottom:1px dotted #000; padding-bottom:4px;">
            <div style="display:flex; align-items:center;">
              <span style="display:inline-block; border:2px solid #000; font-size:${is58 ? '14px' : '16px'}; font-weight:900; width:${is58 ? '22px' : '26px'}; height:${is58 ? '22px' : '26px'}; line-height:${is58 ? '20px' : '24px'}; text-align:center; margin-right:6px; flex-shrink:0;">
                ${item.quantity}
              </span>
              <span style="font-size:${is58 ? '13px' : '15px'}; font-weight:900; text-transform:uppercase; word-break:break-word;">
                ${item.productName}
              </span>
            </div>
            ${detailsHtml}
          </div>
        `;
      })
      .join('');

    // 2) Customer Items (for client bill / receipt)
    const customerItemsHtml = order.items
      .map((item) => {
        const details: string[] = [];
        if (item.selectedSize) {
          details.push(`+ Taille: ${item.selectedSize}`);
        }
        if (item.selectedOptions && item.selectedOptions.length > 0) {
          details.push(`+ ${item.selectedOptions.join(', ')}`);
        }
        if (item.extras && item.extras.length > 0) {
          item.extras.forEach((ex) => details.push(`+ ${ex}`));
        }
        const detailsHtml =
          details.length > 0
            ? `<div style="font-size:${is58 ? '9px' : '10px'}; font-weight:bold; margin-top:1px; text-transform:uppercase;">${details.join('<br/>')}</div>`
            : '';
        const multHtml =
          item.quantity > 1
            ? `<div style="font-size:${is58 ? '9px' : '10px'}; font-weight:bold; margin-top:1px;">${item.quantity} x ${item.unitPrice} DH</div>`
            : '';

        return `
          <div style="border-bottom:1px dotted #000; padding:3px 0;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <span style="width:12%; font-size:${is58 ? '11px' : '12px'}; font-weight:900;">${item.quantity}</span>
              <div style="width:58%; word-break:break-word;">
                <div style="font-size:${is58 ? '11px' : '12px'}; font-weight:900; text-transform:uppercase;">${item.productName}</div>
                ${detailsHtml}
                ${multHtml}
              </div>
              <span style="width:30%; text-align:right; font-size:${is58 ? '11px' : '12px'}; font-weight:900;">${item.total} DH</span>
            </div>
          </div>
        `;
      })
      .join('');

    // Kitchen section block
    const kitchenSection = includeKitchenTicket
      ? `
        <!-- ============================================== -->
        <!-- 1) KITCHEN TICKET (TOP)                         -->
        <!-- ============================================== -->
        <div style="border:2px solid #000; padding:6px; box-sizing:border-box;">
          <!-- Inverted header: CUISINE + Order number -->
          <div style="background:#000; color:#fff; text-align:center; padding:4px 6px; margin-bottom:6px;">
            <div style="font-size:10px; font-weight:bold; letter-spacing:3px; text-transform:uppercase;">CUISINE</div>
            <div style="font-size:${kitchenTitleSize}; font-weight:900; line-height:1.1; margin-top:2px;">${order.orderNumber}</div>
          </div>

          <!-- Order type in large bold -->
          <div style="font-size:${is58 ? '13px' : '15px'}; font-weight:900; text-transform:uppercase; text-align:center; padding:3px; border:2px solid #000; margin-bottom:6px;">
            ${kitchenOrderTypeLabel}
          </div>

          <!-- Delivery location & phone for cooks / preparers -->
          ${
            order.orderType === 'livraison'
              ? `
            <div style="border:1px solid #000; padding:4px 6px; margin-bottom:6px; font-size:${is58 ? '10px' : '11px'}; font-weight:bold;">
              <div>LIEU : <strong>${order.deliveryLocation || order.deliveryAddress || 'Non spécifié'}</strong></div>
              <div>TÉL  : <strong>${order.customerPhone || 'Non spécifié'}</strong></div>
            </div>
          `
              : ''
          }

          <!-- Items list -->
          <div style="margin:6px 0;">
            ${kitchenItemsHtml}
          </div>

          <!-- Optional order notes -->
          ${
            order.notes
              ? `
            <div style="border:1px solid #000; padding:4px 6px; margin-top:6px; font-size:${is58 ? '10px' : '11px'}; font-weight:bold;">
              NOTE : ${order.notes}
            </div>
          `
              : ''
          }

          <!-- Date & time -->
          <div style="font-size:${is58 ? '9px' : '10px'}; font-weight:bold; text-align:center; margin-top:6px; border-top:1px dashed #000; padding-top:4px;">
            Date: ${dateStr} - Heure: ${timeStr}
          </div>
        </div>

        <!-- ============================================== -->
        <!-- 2) PERFORATION / CUT LINE                      -->
        <!-- ============================================== -->
        <div style="margin:12px 0; text-align:center;">
          <div style="display:flex; align-items:center; justify-content:center; gap:4px;">
            <span style="font-size:14px; font-weight:bold; line-height:1;">✂</span>
            <div style="flex:1; border-top:2px dashed #000; height:0;"></div>
          </div>
          <div style="font-size:9px; font-weight:bold; letter-spacing:3px; text-transform:uppercase; margin-top:3px; text-align:center;">
            DÉCHIRER ICI
          </div>
        </div>
      `
      : '';

    // Customer section block
    const customerSection = `
      <!-- ============================================== -->
      <!-- 3) CUSTOMER RECEIPT                            -->
      <!-- ============================================== -->
      <div style="box-sizing:border-box;">
        <!-- Restaurant branding -->
        <div style="text-align:center; margin-bottom:6px;">
          <div style="font-size:${customerHeaderSize}; font-weight:900; text-transform:uppercase; margin:0;">${settings.restaurantName}</div>
          <div style="font-size:${is58 ? '10px' : '11px'}; font-weight:bold; margin-top:2px;">${settings.restaurantAddress}</div>
          <div style="font-size:${is58 ? '10px' : '11px'}; font-weight:bold;">Tél: ${settings.restaurantPhone}</div>
        </div>

        <!-- Double line separator -->
        <div style="border-top:4px double #000; margin:6px 0;"></div>

        <!-- Order number & type label -->
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
          <span style="font-size:${is58 ? '14px' : '16px'}; font-weight:900;">N° ${order.orderNumber}</span>
          <span style="font-size:${is58 ? '10px' : '11px'}; font-weight:900; border:1px solid #000; padding:2px 6px; text-transform:uppercase;">${customerOrderTypeLabel}</span>
        </div>
        <div style="font-size:${is58 ? '10px' : '11px'}; font-weight:bold; margin-bottom:6px;">Date: ${dateStr} &nbsp; Heure: ${timeStr}</div>

        <!-- Delivery info for customer -->
        ${
          order.orderType === 'livraison'
            ? `
          <div style="border:1px solid #000; padding:4px 6px; margin-bottom:6px; font-size:${is58 ? '10px' : '11px'}; font-weight:bold;">
            <div>LIEU : <strong>${order.deliveryLocation || order.deliveryAddress || 'Non spécifié'}</strong></div>
            <div>TÉL  : <strong>${order.customerPhone || 'Non spécifié'}</strong></div>
          </div>
        `
            : ''
        }

        <!-- Items Table Header -->
        <div style="display:flex; justify-content:space-between; font-size:${is58 ? '10px' : '11px'}; font-weight:900; border-top:1px solid #000; border-bottom:1px solid #000; padding:3px 0; margin-bottom:4px;">
          <span style="width:12%;">QTÉ</span>
          <span style="width:58%;">ARTICLE</span>
          <span style="width:30%; text-align:right;">MONTANT</span>
        </div>

        <!-- Items list -->
        <div style="margin-bottom:6px;">
          ${customerItemsHtml}
        </div>

        <!-- Financial Subtotals -->
        <div style="border-top:1px solid #000; margin-top:4px; padding-top:4px; font-size:${is58 ? '11px' : '12px'}; font-weight:bold;">
          <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
            <span>Sous-total:</span>
            <span>${order.subtotal} DH</span>
          </div>
          ${
            order.deliveryFee > 0
              ? `
            <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
              <span>Frais livraison:</span>
              <span>${order.deliveryFee} DH</span>
            </div>
          `
              : ''
          }
        </div>

        <!-- Inverted TOTAL box -->
        <div style="background:#000; color:#fff; display:flex; justify-content:space-between; align-items:center; padding:5px 8px; margin:6px 0;">
          <span style="font-size:${is58 ? '12px' : '14px'}; font-weight:900; letter-spacing:1px;">TOTAL TTC</span>
          <span style="font-size:${customerTotalSize}; font-weight:900;">${order.total} DH</span>
        </div>

        <!-- Payment Details -->
        <div style="font-size:${is58 ? '10px' : '11px'}; font-weight:bold; margin-bottom:4px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
            <span>Mode Paiement:</span>
            <span>${paymentLabel}</span>
          </div>
          ${
            order.amountReceived
              ? `
            <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
              <span>Montant Reçu:</span>
              <span>${order.amountReceived} DH</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
              <span>Monnaie Rendue:</span>
              <span>${(order.changeReturned || 0).toFixed(2)} DH</span>
            </div>
          `
              : ''
          }
        </div>

        <!-- Double line separator before footer -->
        <div style="border-top:4px double #000; margin:6px 0;"></div>

        <!-- Footer messages -->
        <div style="text-align:center; font-size:${is58 ? '10px' : '11px'}; font-weight:bold;">
          ${settings.ticketFooterMessage ? `<div>${settings.ticketFooterMessage}</div>` : ''}
          <div style="margin-top:3px; letter-spacing:2px;">* * * MERCI * * *</div>
        </div>

        <!-- Blank spacer for thermal paper cutter -->
        <div style="height:8mm;"></div>
      </div>
    `;

    return `
      <div class="thermal-receipt" style="width:100%; max-width:${maxWidth}; font-family:'JetBrains Mono','Courier New',monospace; font-size:${baseFontSize}; line-height:1.25; color:#000; background:#fff; padding:3mm; box-sizing:border-box; margin:0 auto; page-break-inside:avoid;">
        ${kitchenSection}
        ${customerSection}
      </div>
    `;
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
   * Generates TEST PRINT slip:
   * Uses a full real sample order with generateTicketCaisseHtml so the owner
   * can verify the exact print design (Kitchen + Customer tickets) on their thermal printer.
   */
  public static generateTestPrintHtml(settings: PrinterSettings): string {
    const sampleOrder: Order = {
      id: 'test-sample-order',
      orderNumber: '#001',
      orderNumberSeq: 1,
      createdAt: new Date().toISOString(),
      businessDate: new Date().toISOString().split('T')[0],
      orderType: 'sur_place',
      tableNumber: 'Table 3',
      paymentMethod: 'especes',
      status: 'validee',
      subtotal: 75,
      deliveryFee: 0,
      total: 75,
      amountReceived: 100,
      changeReturned: 25,
      notes: 'Sans oignons, sauce algérienne bien pimentée',
      printed: false,
      items: [
        {
          id: 'item-1',
          orderId: 'test-sample-order',
          productId: 'p-tacos-mixte',
          productName: 'Tacos Mixte (L)',
          quantity: 2,
          unitPrice: 32,
          total: 64,
          selectedSize: 'G',
          extras: ['Fromage Raclette', 'Frites'],
        },
        {
          id: 'item-2',
          orderId: 'test-sample-order',
          productId: 'p-coca',
          productName: 'Coca-Cola Canette',
          quantity: 1,
          unitPrice: 11,
          total: 11,
        },
      ],
    };

    return this.generateTicketCaisseHtml(sampleOrder, settings);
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
