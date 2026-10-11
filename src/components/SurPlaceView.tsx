import React, { useState } from 'react';
import { Order, PrinterSettings } from '../types/pos';
import { ThermalPrinterService } from '../services/printer';
import { storage } from '../services/storage';
import { I18nService } from '../services/i18n';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import { UtensilsCrossed, Printer, Clock, Eye, CheckCircle2 } from 'lucide-react';

interface Props {
  orders: Order[];
  printerSettings: PrinterSettings;
  onRefresh: () => void;
  onOpenCaisseForTable: (tableNum: string) => void;
}

export const SurPlaceView: React.FC<Props> = ({
  orders,
  printerSettings,
  onOpenCaisseForTable,
}) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';
  const configuredTables = storage.getTables();
  // Merge any tables from active orders to ensure no order is ever hidden
  const allTablesSet = new Set<string>(configuredTables);
  orders.forEach((o) => {
    if (o.orderType === 'sur_place' && o.tableNumber) {
      allTablesSet.add(o.tableNumber);
    }
  });
  const TABLES = Array.from(allTablesSet);

  const [selectedTable, setSelectedTable] = useState<string>(TABLES[0] || 'Table 1');
  const [previewOrder, setPreviewOrder] = useState<Order | null>(null);

  // Filter orders for sur_place
  const surPlaceOrders = orders.filter((o) => o.orderType === 'sur_place');

  // Compute table stats map
  const tableStatsMap: Record<string, { count: number; total: number; orders: Order[] }> = {};
  TABLES.forEach((tbl) => {
    tableStatsMap[tbl] = { count: 0, total: 0, orders: [] };
  });

  surPlaceOrders.forEach((o) => {
    const tbl = o.tableNumber || 'Table 1';
    if (!tableStatsMap[tbl]) {
      tableStatsMap[tbl] = { count: 0, total: 0, orders: [] };
    }
    tableStatsMap[tbl].count += 1;
    tableStatsMap[tbl].total += o.total;
    tableStatsMap[tbl].orders.push(o);
  });

  // Selected table orders sorted newest first
  const selectedTableData = tableStatsMap[selectedTable] || { count: 0, total: 0, orders: [] };
  const sortedTableOrders = [...selectedTableData.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="flex-1 flex h-screen overflow-hidden bg-zinc-950">
      {/* LEFT COLUMN: Tables Grid */}
      <div className="w-1/2 xl:w-5/12 flex flex-col border-r border-zinc-800">
        <div className="p-4 bg-zinc-900/60 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">{t.tablesViewTitle}</h2>
              <p className="text-xs text-zinc-400">{t.tablesSubtitle}</p>
            </div>
          </div>
        </div>

        {/* Grid of tables */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 content-start">
          {TABLES.map((tableNum) => {
            const isSelected = selectedTable === tableNum;
            const stats = tableStatsMap[tableNum] || { count: 0, total: 0 };
            const hasActiveOrders = stats.count > 0;

            return (
              <button
                key={tableNum}
                type="button"
                onClick={() => setSelectedTable(tableNum)}
                className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between h-28 transition-all ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-950/40 shadow-lg shadow-emerald-950/40 ring-2 ring-emerald-500/40'
                    : hasActiveOrders
                    ? 'border-zinc-700 bg-zinc-900 hover:border-emerald-500/50'
                    : 'border-zinc-800/80 bg-zinc-950 hover:bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`font-bold text-sm ${isSelected ? 'text-emerald-400' : 'text-white'}`}>
                    {tableNum}
                  </span>
                  {hasActiveOrders && (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] text-zinc-400 font-mono">
                    {stats.count} {isArabic ? 'طلبات' : `commande${stats.count > 1 ? 's' : ''}`}
                  </div>
                  <div className="font-display font-black text-sm text-white">
                    {stats.total} <span className="text-[10px] text-emerald-400">DH</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: Selected Table Details */}
      <div className="flex-1 flex flex-col overflow-hidden bg-zinc-900/30">
        {/* Table summary bar */}
        <div className="p-4 bg-zinc-900/80 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xl font-black text-white font-display">{selectedTable}</h3>
              <span className="text-xs bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-md font-mono font-bold">
                {selectedTableData.count} {isArabic ? 'طلبات' : `commande${selectedTableData.count > 1 ? 's' : ''}`}
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isArabic ? 'تفاصيل استهلاك الطاولة لهذا اليوم' : 'Détail des consommations de la table aujourd\'hui'}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-[11px] text-zinc-400 block">{t.totalTable}</span>
              <span className="text-2xl font-black text-emerald-400 font-display">
                {selectedTableData.total} <span className="text-xs font-bold text-emerald-500">DH</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => onOpenCaisseForTable(selectedTable)}
              className="py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-zinc-950 transition-colors shadow-md shadow-emerald-500/20"
            >
              {isArabic ? `+ طلب جديد (${selectedTable})` : `+ Nouveau Ticket (${selectedTable})`}
            </button>
          </div>
        </div>

        {/* Selected table order cards */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sortedTableOrders.map((order) => {
            const { timeStr } = ThermalPrinterService.formatDateTime(order.createdAt);

            return (
              <div
                key={order.id}
                className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2.5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-display font-black text-emerald-400 text-sm">
                      {order.orderNumber}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-zinc-400 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      {timeStr}
                    </span>
                    <span className="text-[11px] bg-zinc-800 text-zinc-300 px-2 py-0.5 rounded uppercase font-mono">
                      {order.paymentMethod}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black text-white font-display">
                      {order.total} <span className="text-xs text-emerald-400">DH</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        ThermalPrinterService.printOrder(order);
                        setPreviewOrder(order);
                      }}
                      className="p-2 rounded-xl text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 ml-2"
                      title={isArabic ? 'طباعة' : 'Imprimer'}
                    >
                      <Printer className="w-4 h-4 text-emerald-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewOrder(order)}
                      className="p-2 rounded-xl text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700"
                      title={isArabic ? 'معاينة' : 'Aperçu'}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Items */}
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-zinc-800/80">
                  {order.items.map((it, idx) => (
                    <span
                      key={idx}
                      className="bg-zinc-950 border border-zinc-800/80 text-zinc-300 px-2.5 py-1 rounded-lg text-xs"
                    >
                      {it.productName} <strong className="text-emerald-400">×{it.quantity}</strong> ({it.total} DH)
                    </span>
                  ))}
                </div>
              </div>
            );
          })}

          {sortedTableOrders.length === 0 && (
            <div className="h-64 flex flex-col items-center justify-center text-zinc-500 text-sm">
              <CheckCircle2 className="w-10 h-10 stroke-[1.5] mb-2 opacity-30 text-emerald-400" />
              <span>{isArabic ? `لا توجد أي طلبات نشطة لـ ${selectedTable}.` : `Aucune commande active pour ${selectedTable}.`}</span>
              <button
                type="button"
                onClick={() => onOpenCaisseForTable(selectedTable)}
                className="mt-3 text-xs text-emerald-400 hover:underline font-bold"
              >
                {isArabic ? `إنشاء طلب جديد لـ ${selectedTable}` : `Créer une commande pour ${selectedTable}`}
              </button>
            </div>
          )}
        </div>
      </div>

      {previewOrder && (
        <ReceiptPreviewModal
          order={previewOrder}
          settings={printerSettings}
          onClose={() => setPreviewOrder(null)}
          onPrintNow={() => ThermalPrinterService.printOrder(previewOrder)}
        />
      )}
    </div>
  );
};
