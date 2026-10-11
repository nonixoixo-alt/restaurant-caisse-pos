import React, { useState } from 'react';
import { Order, PrinterSettings } from '../types/pos';
import { ThermalPrinterService } from '../services/printer';
import { I18nService } from '../services/i18n';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import { ShoppingBag, Printer, Clock, Eye, CheckCircle2 } from 'lucide-react';

interface Props {
  orders: Order[];
  printerSettings: PrinterSettings;
  onRefresh: () => void;
}

export const AEmporterView: React.FC<Props> = ({ orders, printerSettings }) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';
  const [previewOrder, setPreviewOrder] = useState<Order | null>(null);

  const takeAwayOrders = orders
    .filter((o) => o.orderType === 'a_emporter')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handlePrint = async (order: Order) => {
    await ThermalPrinterService.printOrder(order);
    setPreviewOrder(order);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* Header */}
      <div className="p-4 bg-zinc-900/60 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              {t.aEmporterTitle}
              <span className="text-xs font-mono bg-zinc-800 text-blue-400 px-2 py-0.5 rounded-full border border-zinc-700">
                {takeAwayOrders.length}
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              {t.aEmporterSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Orders List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {takeAwayOrders.map((order) => {
          const { timeStr } = ThermalPrinterService.formatDateTime(order.createdAt);

          return (
            <div
              key={order.id}
              className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-blue-500/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
            >
              {/* Info Column */}
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-3">
                  <span className="text-base font-black text-blue-400 font-display">
                    {order.orderNumber}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-zinc-400 font-mono">
                    <Clock className="w-3.5 h-3.5" />
                    {timeStr}
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-950/80 text-blue-300 border border-blue-800/40 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {t.readyToTake}
                  </span>
                </div>

                {/* Items summary */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {order.items.map((it, idx) => (
                    <span
                      key={idx}
                      className="bg-zinc-950 border border-zinc-800 text-zinc-300 px-2.5 py-1 rounded-lg text-xs"
                    >
                      {it.productName} <strong className="text-emerald-400">×{it.quantity}</strong> ({it.total} DH)
                    </span>
                  ))}
                </div>
              </div>

              {/* Total & Action */}
              <div className="flex items-center justify-between md:justify-end gap-5 pt-3 md:pt-0 border-t md:border-t-0 border-zinc-800">
                <div className="text-right font-mono">
                  <div className="text-xl font-black text-white font-display">
                    {order.total} <span className="text-xs text-emerald-400">DH</span>
                  </div>
                  <div className="text-[11px] text-zinc-400 uppercase">
                    {isArabic ? 'طريقة الدفع:' : 'Paiement :'} {order.paymentMethod}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePrint(order)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center gap-1.5"
                    title={t.btnPrintTicket}
                  >
                    <Printer className="w-3.5 h-3.5 text-blue-400" />
                    <span>{t.btnPrintTicket}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewOrder(order)}
                    className="p-2 rounded-xl text-zinc-400 hover:text-white bg-zinc-800/80 hover:bg-zinc-700"
                    title={isArabic ? 'معاينة' : 'Aperçu'}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {takeAwayOrders.length === 0 && (
          <div className="h-64 flex flex-col items-center justify-center text-zinc-500 text-sm">
            <ShoppingBag className="w-10 h-10 stroke-[1.5] mb-2 opacity-30 text-blue-400" />
            <span>{t.noTakeawayYet}</span>
          </div>
        )}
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
