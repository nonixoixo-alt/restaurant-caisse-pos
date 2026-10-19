import React, { useState } from 'react';
import { storage } from '../services/storage';
import { credit } from '../services/credit';
import { Order, DailyReport, PrinterSettings } from '../types/pos';
import { ThermalPrinterService } from '../services/printer';
import { generateDailyReportPDF } from '../services/pdfGenerator';
import { I18nService } from '../services/i18n';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';
import {
  CalendarDays,
  Calendar,
  Download,
  Printer,
  ReceiptText,
  Eye,
  RotateCw,
  Clock,
  Bike,
  ShoppingBag,
  UtensilsCrossed,
  X,
  MapPin,
  Phone,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface Props {
  printerSettings: PrinterSettings;
}

export const HistoriqueView: React.FC<Props> = ({ printerSettings }) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';
  const brandName = storage.getBrandName();

  const dates = storage.getAvailableBusinessDates();
  const [selectedDate, setSelectedDate] = useState<string>(dates[0] || storage.getActiveBusinessDate());
  const [showDatePickerModal, setShowDatePickerModal] = useState<boolean>(false);
  const [previewOrder, setPreviewOrder] = useState<Order | null>(null);
  const [pdfSuccessNotice, setPdfSuccessNotice] = useState<boolean>(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  const selectedOrders: Order[] = selectedDate ? storage.getOrdersByDate(selectedDate) : [];
  const report: DailyReport = selectedDate
    ? credit.getDailyReportWithCredit(selectedDate)
    : {
        businessDate: selectedDate || '',
        livraison: { count: 0, subtotal: 0, deliveryFees: 0, total: 0 },
        aEmporter: { count: 0, total: 0 },
        surPlace: { count: 0, total: 0 },
        totalGeneral: 0,
        paymentBreakdown: { especes: 0, carte: 0, virement: 0 },
        ordersCount: 0,
      };

  // Previous / next day arrows
  const shiftDate = (date: string, delta: number) => {
    const [y, m, d] = date.split('-').map(Number);
    const nd = new Date(y, (m || 1) - 1, (d || 1) + delta);
    return `${nd.getFullYear()}-${String(nd.getMonth() + 1).padStart(2, '0')}-${String(nd.getDate()).padStart(2, '0')}`;
  };
  const todayBusinessDate = storage.getActiveBusinessDate();
  const canGoNextDay = selectedDate < todayBusinessDate;

  const formatDateHuman = (dateStr: string) => {
    try {
      const [year, month, day] = dateStr.split('-');
      const d = new Date(Number(year), Number(month) - 1, Number(day));
      return d.toLocaleDateString(isArabic ? 'ar-MA' : 'fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatDateSlash = (dateStr: string) => {
    try {
      const [year, month, day] = dateStr.split('-');
      return `${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  };

  const handleReprint = async (order: Order) => {
    const isLandscape = order.orderType === 'livraison' && printerSettings.landscapeLivraison;
    await ThermalPrinterService.printOrder(order, { forceLandscape: isLandscape });
    setPreviewOrder(order);
  };

  // 1. Télécharger le rapport (Generate Real Professional PDF)
  const handleDownloadPDFReport = () => {
    try {
      generateDailyReportPDF(report, brandName, selectedOrders, isArabic);
      setPdfSuccessNotice(true);
      setTimeout(() => setPdfSuccessNotice(false), 3500);
    } catch (err) {
      console.error('Erreur génération PDF:', err);
    }
  };

  // 2. Imprimer le rapport (Send directly to Thermal Printer)
  const handlePrintDailyReportDirect = async () => {
    const res = await ThermalPrinterService.printDailyReport(report);
    if (res.success) {
      setPrintNotice(isArabic ? 'تم إرسال التقرير للطابعة بنجاح ✅' : 'Rapport envoyé à l\'imprimante avec succès ✅');
    } else {
      setPrintNotice(res.error || (isArabic ? 'تعذر الاتصال بالطابعة ⚠️' : 'Échec d\'impression ⚠️'));
    }
    setTimeout(() => setPrintNotice(null), 3500);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* Header bar */}
      <div className="p-4 bg-zinc-900/60 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              {t.historiqueTitle}
              <span className="text-xs font-mono bg-zinc-800 text-indigo-400 px-2 py-0.5 rounded-full border border-zinc-700">
                {formatDateSlash(selectedDate)}
              </span>
            </h2>
            <p className="text-xs text-zinc-400">{t.historiqueSubtitle}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Button: Choisir une date */}
          <button
            type="button"
            onClick={() => setShowDatePickerModal(true)}
            className="py-2.5 px-3.5 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-98"
          >
            <Calendar className="w-4 h-4" />
            <span>{t.btnChooseDate}</span>
          </button>

          {/* Quick Date Input Picker */}
          <div className="flex items-center gap-1.5 bg-zinc-900 px-2 py-1.5 rounded-xl border border-zinc-700">
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
              className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
              title={isArabic ? 'اليوم السابق' : 'Jour précédent'}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="bg-transparent text-xs text-white font-mono focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
              disabled={!canGoNextDay}
              className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 disabled:opacity-30"
              title={isArabic ? 'اليوم التالي' : 'Jour suivant'}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Button: Télécharger le rapport (PDF) */}
          <button
            type="button"
            onClick={handleDownloadPDFReport}
            className="py-2.5 px-4 rounded-xl text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all active:scale-98"
            title="Générer et télécharger un fichier PDF professionnel"
          >
            <Download className="w-4 h-4 stroke-[2.5]" />
            <span>{t.btnDownloadReport}</span>
          </button>

          {/* Button: Imprimer le rapport */}
          <button
            type="button"
            onClick={handlePrintDailyReportDirect}
            className="py-2.5 px-3.5 rounded-xl text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 flex items-center gap-1.5 transition-colors"
            title="Envoyer directement à l'imprimante thermique"
          >
            <Printer className="w-4 h-4 text-emerald-400" />
            <span>{t.btnPrintReport}</span>
          </button>
        </div>
      </div>

      {pdfSuccessNotice && (
        <div className="bg-emerald-950/80 border-b border-emerald-800/80 px-4 py-2 flex items-center gap-2 text-xs text-emerald-300 animate-in fade-in shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>
            {isArabic
              ? `تم إنشاء وتنزيل تقرير PDF احترافي ليوم ${formatDateSlash(selectedDate)} باسم Rapport_${brandName}_${selectedDate}.pdf`
              : `Rapport PDF professionnel généré et téléchargé pour le ${formatDateSlash(selectedDate)} !`}
          </span>
        </div>
      )}

      {printNotice && (
        <div className="bg-zinc-900 border-b border-zinc-700 px-4 py-2 flex items-center gap-2 text-xs text-white shrink-0">
          <Printer className="w-4 h-4 text-emerald-400" />
          <span>{printNotice}</span>
        </div>
      )}

      {/* Main Day Dashboard Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Day Summary Card */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-indigo-950/40 border border-indigo-500/30 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest font-mono">
              {brandName.toUpperCase()} • {t.dayRevenue} {formatDateHuman(selectedDate).toUpperCase()}
            </span>
            <div className="text-4xl lg:text-5xl font-black text-white font-display mt-1">
              {report.totalGeneral.toLocaleString()} <span className="text-2xl text-emerald-400 font-bold">DH</span>
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              {report.ordersCount} {t.ordersRegisteredThisDay}
            </div>
          </div>

          <div className="flex gap-2">
            <div className="bg-zinc-950/80 border border-zinc-800 p-3 rounded-2xl text-center min-w-[95px]">
              <div className="text-[10px] text-zinc-400 uppercase font-mono">{t.paymentEspeces}</div>
              <div className="text-base font-bold text-white font-display">
                {report.paymentBreakdown.especes} DH
              </div>
            </div>
            <div className="bg-zinc-950/80 border border-zinc-800 p-3 rounded-2xl text-center min-w-[95px]">
              <div className="text-[10px] text-zinc-400 uppercase font-mono">{t.paymentCarte}</div>
              <div className="text-base font-bold text-white font-display">
                {report.paymentBreakdown.carte} DH
              </div>
            </div>
            <div className="bg-zinc-950/80 border border-zinc-800 p-3 rounded-2xl text-center min-w-[95px]">
              <div className="text-[10px] text-zinc-400 uppercase font-mono">{t.paymentVirement}</div>
              <div className="text-base font-bold text-white font-display">
                {report.paymentBreakdown.virement} DH
              </div>
            </div>
          </div>
        </div>

        {/* 3 Channels Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* LIVRAISON */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800 text-xs font-bold text-amber-400">
              <div className="flex items-center gap-1.5">
                <Bike className="w-4 h-4" />
                <span>{t.orderTypeLivraison.toUpperCase()}</span>
              </div>
              <span className="font-mono">{report.livraison.count} cmd</span>
            </div>
            <div className="text-xs font-mono space-y-1 text-zinc-400">
              <div className="flex justify-between">
                <span>{t.subtotalArticles}</span>
                <span className="text-white">{report.livraison.subtotal} DH</span>
              </div>
              <div className="flex justify-between">
                <span>{t.deliveryFeeLabel}</span>
                <span className="text-amber-400">+{report.livraison.deliveryFees} DH</span>
              </div>
              <div className="flex justify-between font-bold text-white pt-1 border-t border-zinc-800">
                <span>Total :</span>
                <span className="text-amber-400">{report.livraison.total} DH</span>
              </div>
            </div>
          </div>

          {/* À EMPORTER */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800 text-xs font-bold text-blue-400">
              <div className="flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4" />
                <span>{t.orderTypeAEmporter.toUpperCase()}</span>
              </div>
              <span className="font-mono">{report.aEmporter.count} cmd</span>
            </div>
            <div className="text-xs font-mono space-y-1 text-zinc-400">
              <div className="flex justify-between">
                <span>Commandes :</span>
                <span className="text-white">{report.aEmporter.count}</span>
              </div>
              <div className="flex justify-between font-bold text-white pt-1 border-t border-zinc-800">
                <span>Total :</span>
                <span className="text-blue-400">{report.aEmporter.total} DH</span>
              </div>
            </div>
          </div>

          {/* SUR PLACE */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800 text-xs font-bold text-emerald-400">
              <div className="flex items-center gap-1.5">
                <UtensilsCrossed className="w-4 h-4" />
                <span>{t.orderTypeSurPlace.toUpperCase()}</span>
              </div>
              <span className="font-mono">{report.surPlace.count} cmd</span>
            </div>
            <div className="text-xs font-mono space-y-1 text-zinc-400">
              <div className="flex justify-between">
                <span>Commandes :</span>
                <span className="text-white">{report.surPlace.count}</span>
              </div>
              <div className="flex justify-between font-bold text-white pt-1 border-t border-zinc-800">
                <span>Total :</span>
                <span className="text-emerald-400">{report.surPlace.total} DH</span>
              </div>
            </div>
          </div>
        </div>

        {/* Orders list for selected date */}
        <div className="space-y-3">
          <h3 className="font-bold text-white text-sm">
            {t.commandesTitle} ({formatDateSlash(selectedDate)}) — {selectedOrders.length}
          </h3>

          <div className="space-y-2">
            {selectedOrders.map((order) => {
              const { timeStr } = ThermalPrinterService.formatDateTime(order.createdAt);
              const isLivraison = order.orderType === 'livraison';

              return (
                <div
                  key={order.id}
                  className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shadow-xs hover:border-zinc-700 transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display font-black text-white text-base">
                      {order.orderNumber}
                    </span>
                    <span className="text-zinc-400 font-mono flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {timeStr}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded uppercase font-semibold text-[10px] ${
                        order.orderType === 'livraison'
                          ? 'bg-amber-950 text-amber-400 border border-amber-800'
                          : order.orderType === 'a_emporter'
                          ? 'bg-blue-950 text-blue-400 border border-blue-800'
                          : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      }`}
                    >
                      {order.orderType === 'livraison'
                        ? t.orderTypeLivraison
                        : order.orderType === 'a_emporter'
                        ? t.orderTypeAEmporter
                        : order.tableNumber || t.orderTypeSurPlace}
                    </span>

                    {/* Delivery specific: Phone & Chosen Lieu */}
                    {isLivraison && (
                      <div className="flex items-center gap-2 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800 text-zinc-300">
                        {order.customerPhone && (
                          <span className="flex items-center gap-1 text-white font-mono">
                            <Phone className="w-3 h-3 text-emerald-400" />
                            {order.customerPhone}
                          </span>
                        )}
                        {(order.deliveryLocation || order.deliveryAddress) && (
                          <span className="flex items-center gap-1 text-amber-300 font-bold">
                            <MapPin className="w-3 h-3 text-amber-400" />
                            {order.deliveryLocation || order.deliveryAddress}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Items summary */}
                  <div className="text-zinc-400 truncate max-w-sm">
                    {order.items.map((it) => `${it.productName} ×${it.quantity}`).join(', ')}
                  </div>

                  {/* Total & Action buttons */}
                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <div className="text-right font-mono">
                      <span className="font-black text-white text-sm">{order.total} DH</span>
                      <span className="text-[10px] text-zinc-500 block uppercase">
                        {order.paymentMethod}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setPreviewOrder(order)}
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                        title={t.btnView}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleReprint(order)}
                        className="p-1.5 rounded-lg bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-800"
                        title={t.btnReprint}
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {selectedOrders.length === 0 && (
              <div className="h-44 flex flex-col items-center justify-center text-zinc-500 bg-zinc-900/50 rounded-2xl border border-zinc-800">
                <ReceiptText className="w-8 h-8 mb-2 opacity-30 text-indigo-400" />
                <span>{t.noOrdersForSelectedDate}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Date Picker & Days List Modal */}
      {showDatePickerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-zinc-900 border border-zinc-700 rounded-3xl w-full max-w-lg p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">{t.selectDayModalTitle}</h3>
              </div>
              <button
                onClick={() => setShowDatePickerModal(false)}
                className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Direct date picker input */}
            <div className="p-3 bg-zinc-950 rounded-2xl border border-zinc-800 space-y-2">
              <label className="text-xs font-semibold text-zinc-300 block">
                {t.chooseSpecificDate}
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDate(e.target.value);
                      setShowDatePickerModal(false);
                    }
                  }}
                  className="flex-1 bg-zinc-900 border border-zinc-700 text-white rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* List of saved days */}
            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-2">
                {t.savedDaysInMemory}
              </label>
              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {dates.length > 0 ? (
                  dates.map((dateStr) => {
                    const dayRep = storage.getDailyReport(dateStr);
                    const isCurrent = selectedDate === dateStr;

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setShowDatePickerModal(false);
                        }}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-colors ${
                          isCurrent
                            ? 'border-indigo-500 bg-indigo-950/60 text-white font-bold'
                            : 'border-zinc-800 bg-zinc-950 hover:bg-zinc-850 text-zinc-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 text-indigo-400" />
                          <span className="font-mono text-xs font-bold">{formatDateSlash(dateStr)}</span>
                          <span className="text-[11px] text-zinc-400">({formatDateHuman(dateStr)})</span>
                        </div>

                        <div className="text-right text-xs font-mono">
                          <span className="text-emerald-400 font-bold">{dayRep.totalGeneral} DH</span>
                          <span className="text-zinc-500 text-[10px] ml-2">({dayRep.ordersCount} cmd)</span>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="p-4 text-center text-xs text-zinc-500 bg-zinc-950 rounded-xl border border-zinc-800">
                    {t.noArchivedDaysYet}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDatePickerModal(false)}
                className="py-2 px-4 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700"
              >
                {t.btnCancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ticket preview / reprint */}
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
