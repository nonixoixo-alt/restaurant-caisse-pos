import React, { useState } from 'react';
import { DailyReport, PrinterSettings } from '../types/pos';
import { getBusinessDateNow } from '../services/storage';
import { ThermalPrinterService } from '../services/printer';
import { I18nService } from '../services/i18n';
import {
  BarChart3,
  Printer,
  Bike,
  ShoppingBag,
  UtensilsCrossed,
  Banknote,
  CreditCard,
  Building2,
  Lock,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

/** يوم قبل (-1) أو بعد (+1) تاريخ بصيغة YYYY-MM-DD */
function shiftBusinessDate(date: string, delta: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const nd = new Date(y, (m || 1) - 1, (d || 1) + delta);
  return `${nd.getFullYear()}-${String(nd.getMonth() + 1).padStart(2, '0')}-${String(nd.getDate()).padStart(2, '0')}`;
}

interface Props {
  report: DailyReport;
  printerSettings: PrinterSettings;
  activeBusinessDate: string;
  onShiftClosed: (newDate: string) => void;
  /** اختياري: يفعّل سهمي اليوم السابق/التالي (يمرّره App.tsx) */
  onChangeDate?: (date: string) => void;
}

export const RapportView: React.FC<Props> = ({
  report,
  printerSettings,
  activeBusinessDate,
  onShiftClosed,
  onChangeDate,
}) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';

  const [showConfirmClose, setShowConfirmClose] = useState<boolean>(false);
  const [isPrintingReport, setIsPrintingReport] = useState<boolean>(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [printSuccess, setPrintSuccess] = useState<boolean>(false);

  const currentBusinessDate = getBusinessDateNow();
  const isPastDay = activeBusinessDate < currentBusinessDate;
  const canGoNext = activeBusinessDate < currentBusinessDate;

  const goToDate = (date: string) => {
    onChangeDate?.(date);
  };

  // Print Daily Report to thermal printer using real printer service
  const handlePrintDailyReport = async () => {
    setIsPrintingReport(true);
    setPrintError(null);

    const result = await ThermalPrinterService.printDailyReport(report);

    if (result.success) {
      setPrintSuccess(true);
      setTimeout(() => setPrintSuccess(false), 3500);
    } else {
      setPrintError(
        result.error ||
          (isArabic
            ? 'تعذر الطباعة: الطابعة الحرارية غير متصلة أو متوقفة.'
            : "Impression impossible : L'imprimante thermique Windows ne répond pas ou est hors tension.")
      );
    }
    setIsPrintingReport(false);
  };

  const handleConfirmCloseShift = () => {
    // اليوم يتغير تلقائياً حسب ساعة الجهاز، فالإغلاق يرجع بنا إلى يوم العمل الحالي
    setShowConfirmClose(false);
    onShiftClosed(currentBusinessDate);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* Header */}
      <div className="p-4 bg-zinc-900/60 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              {t.rapportTitle}
              <span className="flex items-center gap-1">
                {onChangeDate && (
                  <button
                    type="button"
                    onClick={() => goToDate(shiftBusinessDate(activeBusinessDate, -1))}
                    className="w-6 h-6 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center"
                    aria-label={isArabic ? 'اليوم السابق' : 'Jour précédent'}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
                <span className="text-xs font-mono bg-zinc-800 text-emerald-400 px-2 py-0.5 rounded-full border border-zinc-700">
                  {activeBusinessDate}
                </span>
                {onChangeDate && (
                  <button
                    type="button"
                    onClick={() => goToDate(shiftBusinessDate(activeBusinessDate, 1))}
                    disabled={!canGoNext}
                    className="w-6 h-6 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-300 flex items-center justify-center"
                    aria-label={isArabic ? 'اليوم التالي' : 'Jour suivant'}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              {t.rapportSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {printSuccess && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/80 px-3 py-1.5 rounded-xl border border-emerald-800 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" />
              <span>{isArabic ? 'تمت طباعة التقرير بنجاح !' : 'Rapport Z imprimé avec succès !'}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrintDailyReport}
            disabled={isPrintingReport}
            className="py-2.5 px-4 rounded-xl text-xs font-extrabold bg-emerald-400 hover:bg-emerald-300 text-zinc-950 flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all active:scale-98"
          >
            <Printer className="w-4 h-4 stroke-[2.5]" />
            <span>{isPrintingReport ? (isArabic ? 'جارٍ الطباعة...' : 'Impression en cours...') : t.btnPrintReport}</span>
          </button>

          {!isPastDay && (
            <button
              type="button"
              onClick={() => setShowConfirmClose(true)}
              className="py-2.5 px-3.5 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1.5 transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>{t.btnCloseShift}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Error Banner if Print Failed */}
        {printError && (
          <div className="p-4 rounded-2xl bg-amber-950/80 border border-amber-600/60 text-amber-200 flex items-start justify-between gap-4 animate-in fade-in">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-white">{isArabic ? '⚠️ تعذر الطباعة' : '⚠️ Impression impossible'}</h4>
                <p className="text-xs text-amber-300/90 mt-0.5">{printError}</p>
                <p className="text-[11px] text-zinc-400 mt-1">
                  {isArabic ? 'بيانات التقرير محفوظة بأمان تام في الذاكرة.' : 'Les données du rapport restent parfaitement intactes et enregistrées.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrintDailyReport}
                className="py-1.5 px-3 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-black flex items-center gap-1.5"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{isArabic ? 'إعادة المحاولة' : 'Réessayer'}</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintError(null)}
                className="p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* TOTAL GÉNÉRAL HERO BANNER */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-emerald-950/40 border border-emerald-500/30 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest font-mono">
                {t.globalRevenue}
              </span>
              <div className="text-4xl lg:text-5xl font-black text-white font-display mt-1">
                {report.totalGeneral}{' '}
                <span className="text-2xl text-emerald-400 font-bold">DH</span>
              </div>
              <div className="text-xs text-zinc-400 mt-1">
                {isArabic
                  ? `${report.ordersCount} ${t.registeredOrdersToday} (${report.businessDate})`
                  : `Total de ${report.ordersCount} ${t.registeredOrdersToday} pour la date du ${report.businessDate}`}
              </div>
            </div>

            {/* Quick status badges */}
            <div className="flex gap-2 flex-wrap">
              <div className="bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-2xl text-center min-w-[100px]">
                <div className="text-[10px] text-emerald-400 uppercase font-mono">
                  {isArabic ? 'الطلبات' : 'Commandes'}
                </div>
                <div className="text-base font-bold text-white font-display">{report.ordersCount}</div>
              </div>
              <div className="bg-zinc-950/80 border border-zinc-800 p-3 rounded-2xl text-center min-w-[100px]">
                <div className="text-[10px] text-zinc-400 uppercase font-mono">{t.paymentEspeces}</div>
                <div className="text-base font-bold text-white font-display">
                  {report.paymentBreakdown.especes} DH
                </div>
              </div>
              <div className="bg-zinc-950/80 border border-zinc-800 p-3 rounded-2xl text-center min-w-[100px]">
                <div className="text-[10px] text-zinc-400 uppercase font-mono">{t.paymentCarte}</div>
                <div className="text-base font-bold text-white font-display">
                  {report.paymentBreakdown.carte} DH
                </div>
              </div>
              <div className="bg-zinc-950/80 border border-zinc-800 p-3 rounded-2xl text-center min-w-[100px]">
                <div className="text-[10px] text-zinc-400 uppercase font-mono">{t.paymentVirement}</div>
                <div className="text-base font-bold text-white font-display">
                  {report.paymentBreakdown.virement} DH
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3 CANAUX DE VENTE (LIVRAISON, À EMPORTER, SUR PLACE) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* LIVRAISON */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 transition-all space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                  <Bike className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-white text-sm uppercase tracking-wide">{t.orderTypeLivraison}</h3>
              </div>
              <span className="text-xs font-mono font-bold bg-zinc-800 text-amber-400 px-2 py-0.5 rounded-full">
                {report.livraison.count} {isArabic ? 'طلبات' : 'cmd'}
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-zinc-400">
                <span>{isArabic ? 'عدد الطلبات:' : 'Nombre commandes :'}</span>
                <span className="text-white font-bold">{report.livraison.count}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>{isArabic ? 'مجموع المنتجات:' : 'Total produits :'}</span>
                <span className="text-white">{report.livraison.subtotal} DH</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>{isArabic ? 'رسوم التوصيل:' : 'Frais livraison :'}</span>
                <span className="text-amber-400">+{report.livraison.deliveryFees} DH</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-zinc-800 text-white font-bold text-sm">
                <span>{isArabic ? 'المجموع:' : 'TOTAL :'}</span>
                <span className="text-lg text-amber-400 font-display">
                  {report.livraison.total} DH
                </span>
              </div>
            </div>
          </div>

          {/* À EMPORTER */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-blue-500/40 transition-all space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-white text-sm uppercase tracking-wide">{t.orderTypeAEmporter}</h3>
              </div>
              <span className="text-xs font-mono font-bold bg-zinc-800 text-blue-400 px-2 py-0.5 rounded-full">
                {report.aEmporter.count} {isArabic ? 'طلبات' : 'cmd'}
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-zinc-400">
                <span>{isArabic ? 'عدد الطلبات:' : 'Nombre commandes :'}</span>
                <span className="text-white font-bold">{report.aEmporter.count}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-zinc-800 text-white font-bold text-sm">
                <span>{isArabic ? 'المجموع:' : 'TOTAL :'}</span>
                <span className="text-lg text-blue-400 font-display">
                  {report.aEmporter.total} DH
                </span>
              </div>
            </div>
          </div>

          {/* SUR PLACE */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 transition-all space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                  <UtensilsCrossed className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-white text-sm uppercase tracking-wide">{t.orderTypeSurPlace}</h3>
              </div>
              <span className="text-xs font-mono font-bold bg-zinc-800 text-emerald-400 px-2 py-0.5 rounded-full">
                {report.surPlace.count} {isArabic ? 'طلبات' : 'cmd'}
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-zinc-400">
                <span>{isArabic ? 'عدد الطلبات:' : 'Nombre commandes :'}</span>
                <span className="text-white font-bold">{report.surPlace.count}</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-zinc-800 text-white font-bold text-sm">
                <span>{isArabic ? 'المجموع:' : 'TOTAL :'}</span>
                <span className="text-lg text-emerald-400 font-display">
                  {report.surPlace.total} DH
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION PAIEMENTS */}
        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <h3 className="font-bold text-white text-sm uppercase tracking-wider">
            {t.breakdownPayments}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{t.paymentEspeces}</div>
                  <div className="text-[11px] text-zinc-500">{t.physicalCash}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-emerald-400 font-display">
                  {report.paymentBreakdown.especes} DH
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{t.paymentCarte}</div>
                  <div className="text-[11px] text-zinc-500">{t.tpeCard}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-blue-400 font-display">
                  {report.paymentBreakdown.carte} DH
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">{t.paymentVirement}</div>
                  <div className="text-[11px] text-zinc-500">{t.bankTransfer}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-purple-400 font-display">
                  {report.paymentBreakdown.virement} DH
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal Clôture du Jour */}
      {showConfirmClose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-in fade-in">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-bold text-white">{t.modalCloseShiftTitle}</h3>
              <p className="text-xs text-zinc-400 mt-1">
                {t.modalCloseShiftDesc}
              </p>
            </div>

            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-800 text-xs font-mono space-y-1">
              <div className="flex justify-between">
                <span className="text-zinc-400">{isArabic ? 'المبلغ المراد إغلاقه:' : 'Total à clôturer :'}</span>
                <span className="text-emerald-400 font-bold">{report.totalGeneral} DH</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{isArabic ? 'عدد الطلبات:' : 'Commandes :'}</span>
                <span className="text-white">{report.ordersCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">{isArabic ? 'التاريخ المؤرشف:' : 'Date archivée :'}</span>
                <span className="text-white">{report.businessDate}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmClose(false)}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700"
              >
                {t.btnCancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmCloseShift}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-600/20"
              >
                {t.btnConfirmCloseShift}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
