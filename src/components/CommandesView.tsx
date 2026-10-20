import React, { useState } from 'react';
import { Order, OrderType, PrinterSettings } from '../types/pos';
import { ThermalPrinterService } from '../services/printer';
import { I18nService } from '../services/i18n';
import { storage } from '../services/storage';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import {
  ReceiptText,
  Search,
  Eye,
  Clock,
  RotateCw,
  Bike,
  ShoppingBag,
  UtensilsCrossed,
  Ban,
} from 'lucide-react';

interface Props {
  orders: Order[];
  printerSettings: PrinterSettings;
  onRefresh: () => void;
}

export const CommandesView: React.FC<Props> = ({
  orders,
  printerSettings,
  onRefresh,
}) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filteredOrders = orders
    .filter((order) => {
      if (filterType !== 'all' && order.orderType !== filterType) {
        return false;
      }

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();

      return (
        order.orderNumber.toLowerCase().includes(q) ||
        (order.customerName &&
          order.customerName.toLowerCase().includes(q)) ||
        (order.customerPhone &&
          order.customerPhone.toLowerCase().includes(q)) ||
        (order.tableNumber &&
          order.tableNumber.toLowerCase().includes(q))
      );
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    );

  const handleReprint = async (order: Order) => {
    const isLandscape =
      order.orderType === 'livraison' &&
      printerSettings.landscapeLivraison;

    await ThermalPrinterService.printOrder(order, {
      forceLandscape: isLandscape,
    });

    setSelectedOrder(order);
  };

 هconst handleCancelOrder = async (order: Order) => {
  if (order.status === 'annulee') return;

  const confirmed = window.confirm(
    isArabic
      ? `واش متأكد بغيتي تلغي الطلب ${order.orderNumber}؟`
      : `Confirmer l'annulation de la commande ${order.orderNumber} ?`
  );

  if (!confirmed) return;

  try {
    await storage.updateOrderStatus(order.id, 'annulee');

    const cancelledOrder: Order = {
      ...order,
      status: 'annulee',
    };

    onRefresh();
    setSelectedOrder(cancelledOrder);

    const isLandscape =
      cancelledOrder.orderType === 'livraison' &&
      printerSettings.landscapeLivraison;

    try {
      await ThermalPrinterService.printOrder(cancelledOrder, {
        forceLandscape: isLandscape,
      });
    } catch (printError) {
      console.error('Erreur impression annulation :', printError);
    }
  } catch (error) {
    console.error("Erreur lors de l'annulation :", error);

    window.alert(
      isArabic
        ? 'وقع خطأ أثناء إلغاء الطلب. تحقق من الحالة ديالو.'
        : "Une erreur est survenue lors de l'annulation de la commande."
    );
  }
};
  
  const getOrderTypeBadge = (
    type: OrderType,
    tableNum?: string
  ) => {
    switch (type) {
      case 'livraison':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-950/80 text-amber-400 border border-amber-800/50">
            <Bike className="w-3 h-3" />
            {t.orderTypeLivraison}
          </span>
        );

      case 'a_emporter':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-950/80 text-blue-400 border border-blue-800/50">
            <ShoppingBag className="w-3 h-3" />
            {t.orderTypeAEmporter}
          </span>
        );

      case 'sur_place':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/50">
            <UtensilsCrossed className="w-3 h-3" />
            {tableNum || t.orderTypeSurPlace}
          </span>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* Top Header */}
      <div className="p-4 bg-zinc-900/60 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
            <ReceiptText className="w-5 h-5" />
          </div>

          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              {t.commandesTitle}
              <span className="text-xs font-mono bg-zinc-800 text-purple-300 px-2 py-0.5 rounded-full border border-zinc-700">
                {filteredOrders.length}
              </span>
            </h2>

            <p className="text-xs text-zinc-400">
              {t.commandesSubtitle}
            </p>
          </div>
        </div>

        {/* Filter & Search */}
        <div className="flex items-center gap-3">
          <div className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                filterType === 'all'
                  ? 'bg-zinc-800 text-white font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.filterAll}
            </button>

            <button
              onClick={() => setFilterType('sur_place')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                filterType === 'sur_place'
                  ? 'bg-zinc-800 text-emerald-400 font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.orderTypeSurPlace}
            </button>

            <button
              onClick={() => setFilterType('a_emporter')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                filterType === 'a_emporter'
                  ? 'bg-zinc-800 text-blue-400 font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.orderTypeAEmporter}
            </button>

            <button
              onClick={() => setFilterType('livraison')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                filterType === 'livraison'
                  ? 'bg-zinc-800 text-amber-400 font-bold'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.orderTypeLivraison}
            </button>
          </div>

          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />

            <input
              type="text"
              placeholder={t.searchOrderPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>
      </div>

      {/* Orders List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {filteredOrders.map((order) => {
          const { dateStr, timeStr } =
            ThermalPrinterService.formatDateTime(order.createdAt);

          const isCancelled = order.status === 'annulee';

          return (
            <div
              key={order.id}
              className={`p-3.5 rounded-2xl bg-zinc-900 border flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs ${
                isCancelled
                  ? 'border-red-900/70 opacity-80'
                  : 'border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-display font-black text-lg text-white">
                  {order.orderNumber}
                </span>

                {getOrderTypeBadge(order.orderType, order.tableNumber)}

                {isCancelled && (
                  <span className="text-[11px] font-bold px-2 py-1 rounded-lg bg-red-950 text-red-300 border border-red-800/50">
                    ANNULÉ
                  </span>
                )}

                <div className="flex items-center gap-1 text-xs text-zinc-400 font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{timeStr}</span>
                  <span className="text-zinc-600">({dateStr})</span>
                </div>

                {order.customerPhone && (
                  <span className="text-xs text-zinc-300 font-mono">
                    • Tél:{' '}
                    <strong className="text-white">
                      {order.customerPhone}
                    </strong>
                  </span>
                )}

                {(order.deliveryLocation ||
                  (order.orderType === 'livraison' &&
                    order.deliveryAddress)) && (
                  <span className="text-xs text-amber-300 font-bold bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/40">
                    📍 {order.deliveryLocation || order.deliveryAddress}
                  </span>
                )}
              </div>

              {/* Items summary */}
              <div className="text-xs text-zinc-400 truncate max-w-md">
                {order.items
                  .map(
                    (it) =>
                      `${it.productName} ×${it.quantity}`
                  )
                  .join(', ')}
              </div>

              {/* Price & Actions */}
              <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                <div className="text-right font-mono">
                  <div
                    className={`text-base font-black font-display ${
                      isCancelled
                        ? 'text-red-400 line-through'
                        : 'text-emerald-400'
                    }`}
                  >
                    {order.total} DH
                  </div>

                  <div className="text-[10px] text-zinc-500 uppercase">
                    {order.paymentMethod}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="py-1.5 px-3 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{t.btnView}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleReprint(order)}
                    className="py-1.5 px-3.5 rounded-xl text-xs font-bold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
                    title={
                      isArabic
                        ? 'إعادة طباعة البون أو الفاتورة'
                        : 'Réimprimer le ticket de caisse ou bon de livraison'
                    }
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{t.btnReprint}</span>
                  </button>

                  {!isCancelled && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(order)}
                      className="py-1.5 px-3 rounded-xl text-xs font-bold text-red-300 bg-red-950/60 hover:bg-red-900 border border-red-800/50 flex items-center gap-1.5"
                      title={
                        isArabic
                          ? 'إلغاء الطلب'
                          : 'Annuler la commande'
                      }
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{isArabic ? 'إلغاء' : 'Annuler'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="h-64 flex flex-col items-center justify-center text-zinc-500 text-sm">
            <ReceiptText className="w-10 h-10 stroke-[1.5] mb-2 opacity-30 text-purple-400" />
            <span>{t.noOrdersFound}</span>
          </div>
        )}
      </div>

      {selectedOrder && (
        <ReceiptPreviewModal
          order={selectedOrder}
          settings={printerSettings}
          onClose={() => setSelectedOrder(null)}
          onPrintNow={() => {
            ThermalPrinterService.printOrder(selectedOrder);
          }}
        />
      )}
    </div>
  );
};
