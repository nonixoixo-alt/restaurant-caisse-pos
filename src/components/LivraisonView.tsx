import React, { useState } from 'react';
import { Order, PrinterSettings } from '../types/pos';
import { ThermalPrinterService } from '../services/printer';
import { storage } from '../services/storage';
import { I18nService } from '../services/i18n';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import {
  Bike,
  Printer,
  Clock,
  Phone,
  MapPin,
  User,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';

interface Props {
  orders: Order[];
  printerSettings: PrinterSettings;
  onRefresh: () => void;
}

export const LivraisonView: React.FC<Props> = ({ orders, printerSettings, onRefresh }) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';
  const [selectedOrderForPreview, setSelectedOrderForPreview] = useState<Order | null>(null);

  // Filter only Livraison orders, sorted newest first
  const livraisonOrders = orders
    .filter((o) => o.orderType === 'livraison')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handlePrintLandscape = async (order: Order) => {
    await ThermalPrinterService.printOrder(order, { forceLandscape: true });
    setSelectedOrderForPreview(order);
  };

  const handleToggleStatus = async (order: Order) => {
    const nextStatus = order.status === 'livree' ? 'en_cours' : 'livree';
    await storage.updateOrderStatus(order.id, nextStatus);
    onRefresh();
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* View Header */}
      <div className="p-4 bg-zinc-900/60 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <Bike className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              {t.livraisonViewTitle}
              <span className="text-xs font-mono bg-zinc-800 text-amber-400 px-2 py-0.5 rounded-full border border-zinc-700">
                {livraisonOrders.length} {isArabic ? 'طلبات' : `commande${livraisonOrders.length > 1 ? 's' : ''}`}
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              {t.livraisonSubtitle}
            </p>
          </div>
        </div>

        <div className="text-xs text-zinc-400 font-mono bg-zinc-900 px-3 py-1.5 rounded-xl border border-zinc-800">
          Format Bon : <strong className="text-emerald-400">{t.badgeBonLandscape}</strong>
        </div>
      </div>

      {/* Orders List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {livraisonOrders.map((order) => {
          const { timeStr } = ThermalPrinterService.formatDateTime(order.createdAt);
          const isDone = order.status === 'livree';

          return (
            <div
              key={order.id}
              className={`p-4 rounded-2xl border transition-all ${
                isDone
                  ? 'bg-zinc-900/40 border-zinc-800/80 opacity-80'
                  : 'bg-zinc-900 border-zinc-800 hover:border-amber-500/50 shadow-md'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left side: Order number, time, and client details */}
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-base font-black text-amber-400 font-display">
                      {order.orderNumber}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-zinc-400 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      {timeStr}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 ${
                        isDone
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/50'
                          : 'bg-amber-950/80 text-amber-400 border border-amber-800/50'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> {t.statusDelivered}
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3" /> {t.statusPending}
                        </>
                      )}
                    </span>
                  </div>

                  {/* Customer details: Phone and Lieu only */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs bg-zinc-950/60 p-2.5 rounded-xl border border-zinc-800/70">
                    <div className="flex items-center gap-2 text-zinc-300 font-mono">
                      <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-sm font-bold text-white">{order.customerPhone || (isArabic ? 'غير محدد' : 'Non renseigné')}</span>
                    </div>

                    <div className="flex items-center gap-2 text-zinc-300">
                      <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-sm font-black text-amber-300 bg-amber-950/50 px-2.5 py-0.5 rounded border border-amber-800/40">
                        📍 {order.deliveryLocation || order.deliveryAddress || (isArabic ? 'غير محدد' : 'Non spécifié')}
                      </span>
                    </div>
                  </div>

                  {/* Products summary badge pills */}
                  <div className="text-xs text-zinc-400 flex flex-wrap gap-1.5 pt-1">
                    {order.items.map((it, idx) => (
                      <span
                        key={idx}
                        className="bg-zinc-800 text-zinc-200 px-2 py-0.5 rounded-md text-[11px] font-medium"
                      >
                        {it.productName} <strong className="text-emerald-400">×{it.quantity}</strong>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Right side: Prices & Quick Action Buttons */}
                <div className="flex items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-zinc-800">
                  <div className="text-right font-mono">
                    <div className="text-[11px] text-zinc-400">
                      {isArabic ? 'المنتجات:' : 'Produits:'} {order.subtotal} DH + {isArabic ? 'التوصيل:' : 'Frais:'} {order.deliveryFee} DH
                    </div>
                    <div className="text-xl font-black text-white font-display">
                      {order.total} <span className="text-xs text-emerald-400">DH</span>
                    </div>
                    <div className="text-[10px] text-zinc-500 uppercase">
                      {isArabic ? 'طريقة الدفع:' : 'Paiement :'} {order.paymentMethod}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(order)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                        isDone
                          ? 'bg-zinc-800 text-zinc-400 hover:text-white'
                          : 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400 shadow-md shadow-emerald-500/20'
                      }`}
                    >
                      {isDone ? t.btnResetPending : t.btnMarkDelivered}
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePrintLandscape(order)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 flex items-center gap-1.5 shadow-xs"
                      title={t.btnPrintLandscapeBon}
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-400" />
                      <span>{t.btnPrintLandscapeBon}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOrderForPreview(order)}
                      className="p-2 rounded-xl text-zinc-400 hover:text-white bg-zinc-800/80 hover:bg-zinc-700"
                      title={isArabic ? 'معاينة البون' : 'Aperçu Bon'}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {livraisonOrders.length === 0 && (
          <div className="h-64 flex flex-col items-center justify-center text-zinc-500 text-sm">
            <Bike className="w-10 h-10 stroke-[1.5] mb-2 opacity-30 text-amber-400" />
            <span>{t.noDeliveriesYet}</span>
          </div>
        )}
      </div>

      {/* Modal for landscape preview */}
      {selectedOrderForPreview && (
        <ReceiptPreviewModal
          order={selectedOrderForPreview}
          settings={printerSettings}
          forceLandscape={true}
          onClose={() => setSelectedOrderForPreview(null)}
          onPrintNow={() => {
            ThermalPrinterService.printOrder(selectedOrderForPreview, { forceLandscape: true });
          }}
        />
      )}
    </div>
  );
};
