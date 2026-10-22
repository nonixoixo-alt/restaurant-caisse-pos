import React, { useState, useEffect } from 'react';
import { PrinterSettings } from '../types/pos';
import { credit } from '../services/credit';
import { ThermalPrinterService } from '../services/printer';
import { I18nService } from '../services/i18n';
import {
  BarChart3,
  Printer,
  Bike,
  ShoppingBag,
  UtensilsCrossed,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  X,
  ChevronLeft,
  ChevronRight,
  Coins,
  Package,
} from 'lucide-react';

/** يوم قبل (-1) أو بعد (+1) تاريخ بصيغة YYYY-MM-DD */
function shiftDate(date: string, delta: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const nd = new Date(y, (m || 1) - 1, (d || 1) + delta);

  return `${nd.getFullYear()}-${String(nd.getMonth() + 1).padStart(2, '0')}-${String(nd.getDate()).padStart(2, '0')}`;
}

interface Props {
  printerSettings: PrinterSettings;
  activeBusinessDate: string;
}

export const RapportView: React.FC<Props> = ({
  printerSettings,
  activeBusinessDate,
}) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';

  const [isPrintingReport, setIsPrintingReport] = useState<boolean>(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [printSuccess, setPrintSuccess] = useState<boolean>(false);

  // اليوم المعروض: يبدأ باليوم الحالي، ويمكن الرجوع للأيام السابقة بالأسهم
  const [viewDate, setViewDate] = useState<string>(activeBusinessDate);

  useEffect(() => {
    setViewDate(activeBusinessDate);
  }, [activeBusinessDate]);

  const canGoNext = viewDate < activeBusinessDate;
  const report = credit.getDailyReportWithCredit(viewDate);

  const creditSold = report.paymentBreakdown.credit || 0;
  const creditCollected = report.creditCollected || 0;
  const totalOutstanding = credit.getTotalOutstanding();

  // المبلغ الإضافي منفصل عن الطلبات، ولا نضيفه هنا مرة أخرى للمجموع العام.
  const extraAmount = Math.max(0, Number(report.extraAmount) || 0);

  // لائحة المنتجات المباعة حسب نوع الطلب
  const productQuantities = report.productQuantities || [];

  // Print Daily Report to thermal printer using real printer service
  const handlePrintDailyReport = async () => {
    setIsPrintingReport(true);
    setPrintError(null);

    try {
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
    } catch (error) {
      setPrintError(
        isArabic
          ? 'وقع خطأ أثناء طباعة التقرير.'
          : 'Une erreur est survenue pendant l’impression du rapport.'
      );
    } finally {
      setIsPrintingReport(false);
    }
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
                <button
                  type="button"
                  onClick={() => setViewDate(shiftDate(viewDate, -1))}
                  className="w-6 h-6 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center"
                  aria-label={isArabic ? 'اليوم السابق' : 'Jour précédent'}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <input
                  type="date"
                  value={viewDate}
                  max={activeBusinessDate}
                  onChange={(e) => {
                    const v = e.target.value;

                    if (
                      /^\d{4}-\d{2}-\d{2}$/.test(v) &&
                      v <= activeBusinessDate
                    ) {
                      setViewDate(v);
                    }
                  }}
                  className="text-xs font-mono bg-zinc-800 text-emerald-400 px-2 py-0.5 rounded-lg border border-zinc-700 cursor-pointer"
                  aria-label={isArabic ? 'اختيار تاريخ' : 'Choisir une date'}
                />

                {viewDate !== activeBusinessDate && (
                  <button
                    type="button"
                    onClick={() => setViewDate(activeBusinessDate)}
                    className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                  >
                    {isArabic ? 'اليوم الحالي' : 'Jour en cours'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setViewDate(shiftDate(viewDate, 1))}
                  disabled={!canGoNext}
                  className="w-6 h-6 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-300 flex items-center justify-center"
                  aria-label={isArabic ? 'اليوم التالي' : 'Jour suivant'}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </span>
            </h2>

            <p className="text-xs text-zinc-400">{t.rapportSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {printSuccess && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/80 px-3 py-1.5 rounded-xl border border-emerald-800 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isArabic
                  ? 'تمت طباعة التقرير بنجاح !'
                  : 'Rapport Z imprimé avec succès !'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handlePrintDailyReport}
            disabled={isPrintingReport}
            className="py-2.5 px-4 rounded-xl text-xs font-extrabold bg-emerald-400 hover:bg-emerald-300 text-zinc-950 flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all active:scale-98"
          >
            <Printer className="w-4 h-4 stroke-[2.5]" />
            <span>
              {isPrintingReport
                ? isArabic
                  ? 'جارٍ الطباعة...'
                  : 'Impression en cours...'
                : t.btnPrintReport}
            </span>
          </button>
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
                <h4 className="font-bold text-sm text-white">
                  {isArabic
                    ? '⚠️ تعذر الطباعة'
                    : '⚠️ Impression impossible'}
                </h4>

                <p className="text-xs text-amber-300/90 mt-0.5">
                  {printError}
                </p>

                <p className="text-[11px] text-zinc-400 mt-1">
                  {isArabic
                    ? 'بيانات التقرير محفوظة بأمان تام.'
                    : 'Les données du rapport restent enregistrées.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrintDailyReport}
                disabled={isPrintingReport}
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
                <span className="text-2xl text-emerald-400 font-bold">
                  DH
                </span>
              </div>

              <div className="text-xs text-zinc-400 mt-1">
                {isArabic
                  ? `${report.ordersCount} ${t.registeredOrdersToday} (${report.businessDate})`
                  : `Total de ${report.ordersCount} ${t.registeredOrdersToday} pour la date du ${report.businessDate}`}
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <div className="bg-emerald-500/10 border border-emerald-500/30 p-3 rounded-2xl text-center min-w-[100px]">
                <div className="text-[10px] text-emerald-400 uppercase font-mono">
                  {isArabic ? 'الطلبات' : 'Commandes'}
                </div>
                <div className="text-base font-bold text-white font-display">
                  {report.ordersCount}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* DAILY EXTRA AMOUNT */}
        <div className="p-5 rounded-2xl bg-zinc-900 border border-amber-500/30 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Coins className="w-5 h-5" />
            </div>

            <div>
              <h3 className="font-bold text-white text-sm">
                {isArabic
                  ? 'المبلغ الإضافي ديال النهار'
                  : 'Montant supplémentaire du jour'}
              </h3>

              <p className="text-[11px] text-zinc-500">
                {isArabic
                  ? 'مبلغ مستقل عن الطلبات وطرق الأداء'
                  : 'Montant indépendant des commandes et des paiements'}
              </p>
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-400 font-display">
              {extraAmount.toFixed(2)}
            </span>
            <span className="text-sm font-bold text-amber-300">DH</span>
          </div>
        </div>

        {/* 3 CANAUX DE VENTE */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* LIVRAISON */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 transition-all space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                  <Bike className="w-4 h-4" />
                </div>

                <h3 className="font-bold text-white text-sm uppercase tracking-wide">
                  {t.orderTypeLivraison}
                </h3>
              </div>

              <span className="text-xs font-mono font-bold bg-zinc-800 text-amber-400 px-2 py-0.5 rounded-full">
                {report.livraison.count} {isArabic ? 'طلبات' : 'cmd'}
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-zinc-400">
                <span>
                  {isArabic ? 'عدد الطلبات:' : 'Nombre commandes :'}
                </span>
                <span className="text-white font-bold">
                  {report.livraison.count}
                </span>
              </div>

              <div className="flex justify-between text-zinc-400">
                <span>
                  {isArabic ? 'مجموع المنتجات:' : 'Total produits :'}
                </span>
                <span className="text-white">
                  {report.livraison.subtotal} DH
                </span>
              </div>

              <div className="flex justify-between text-zinc-400">
                <span>
                  {isArabic ? 'رسوم التوصيل:' : 'Frais livraison :'}
                </span>
                <span className="text-amber-400">
                  +{report.livraison.deliveryFees} DH
                </span>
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

                <h3 className="font-bold text-white text-sm uppercase tracking-wide">
                  {t.orderTypeAEmporter}
                </h3>
              </div>

              <span className="text-xs font-mono font-bold bg-zinc-800 text-blue-400 px-2 py-0.5 rounded-full">
                {report.aEmporter.count} {isArabic ? 'طلبات' : 'cmd'}
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-zinc-400">
                <span>
                  {isArabic ? 'عدد الطلبات:' : 'Nombre commandes :'}
                </span>
                <span className="text-white font-bold">
                  {report.aEmporter.count}
                </span>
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

                <h3 className="font-bold text-white text-sm uppercase tracking-wide">
                  {t.orderTypeSurPlace}
                </h3>
              </div>

              <span className="text-xs font-mono font-bold bg-zinc-800 text-emerald-400 px-2 py-0.5 rounded-full">
                {report.surPlace.count} {isArabic ? 'طلبات' : 'cmd'}
              </span>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-zinc-400">
                <span>
                  {isArabic ? 'عدد الطلبات:' : 'Nombre commandes :'}
                </span>
                <span className="text-white font-bold">
                  {report.surPlace.count}
                </span>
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

        {/* SOLD PRODUCTS BY ORDER TYPE */}
        <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>

            <div>
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">
                {isArabic ? 'المنتجات المباعة حسب نوع الطلب' : 'Produits vendus par type de commande'}
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                {isArabic
                  ? 'عدد الوحدات المباعة فكل طريقة'
                  : 'Quantités vendues pour chaque mode de commande'}
              </p>
            </div>
          </div>

          {productQuantities.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500">
              {isArabic
                ? 'ما كايناش منتجات مباعة فهاد النهار.'
                : 'Aucun produit vendu pour cette date.'}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-zinc-950 text-zinc-400">
                  <tr>
                    <th className="px-3 py-3 font-bold">
                      {isArabic ? 'المنتج' : 'Produit'}
                    </th>
                    <th className="px-3 py-3 text-center font-bold whitespace-nowrap text-amber-400">
                      {isArabic ? 'توصيل' : 'Livraison'}
                    </th>
                    <th className="px-3 py-3 text-center font-bold whitespace-nowrap text-blue-400">
                      {isArabic ? 'محمول' : 'À emporter'}
                    </th>
                    <th className="px-3 py-3 text-center font-bold whitespace-nowrap text-emerald-400">
                      {isArabic ? 'داخل المطعم' : 'Sur place'}
                    </th>
                    <th className="px-3 py-3 text-center font-bold text-white whitespace-nowrap">
                      {isArabic ? 'المجموع' : 'Total'}
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {productQuantities.map((product) => {
                    const livraison = Number(product.livraison) || 0;
                    const aEmporter = Number(product.aEmporter) || 0;
                    const surPlace = Number(product.surPlace) || 0;
                    const total = livraison + aEmporter + surPlace;

                    return (
                      <tr
                        key={product.productId || product.productName}
                        className="border-t border-zinc-800/80 hover:bg-zinc-800/40"
                      >
                        <td className="px-3 py-3 text-zinc-200 font-medium min-w-[140px]">
                          {product.productName}
                        </td>

                        <td className="px-3 py-3 text-center font-mono text-amber-300">
                          {livraison}
                        </td>

                        <td className="px-3 py-3 text-center font-mono text-blue-300">
                          {aEmporter}
                        </td>

                        <td className="px-3 py-3 text-center font-mono text-emerald-300">
                          {surPlace}
                        </td>

                        <td className="px-3 py-3 text-center font-mono font-bold text-white">
                          {total}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>

                <tfoot className="bg-zinc-950 border-t border-zinc-700">
                  <tr>
                    <td className="px-3 py-3 font-bold text-white">
                      {isArabic ? 'مجموع الوحدات' : 'Total unités'}
                    </td>

                    <td className="px-3 py-3 text-center font-mono font-bold text-amber-300">
                      {productQuantities.reduce(
                        (sum, product) => sum + (Number(product.livraison) || 0),
                        0
                      )}
                    </td>

                    <td className="px-3 py-3 text-center font-mono font-bold text-blue-300">
                      {productQuantities.reduce(
                        (sum, product) => sum + (Number(product.aEmporter) || 0),
                        0
                      )}
                    </td>

                    <td className="px-3 py-3 text-center font-mono font-bold text-emerald-300">
                      {productQuantities.reduce(
                        (sum, product) => sum + (Number(product.surPlace) || 0),
                        0
                      )}
                    </td>

                    <td className="px-3 py-3 text-center font-mono font-black text-white">
                      {productQuantities.reduce(
                        (sum, product) =>
                          sum +
                          (Number(product.livraison) || 0) +
                          (Number(product.aEmporter) || 0) +
                          (Number(product.surPlace) || 0),
                        0
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* SECTION CRÉDIT */}
        <div className="p-5 rounded-2xl bg-zinc-900 border border-amber-500/20 space-y-4">
          <h3 className="font-bold text-white text-sm uppercase tracking-wider">
            {isArabic ? 'الكريدي' : 'Crédit clients'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-[11px] text-zinc-500">
                {isArabic
                  ? 'كريدي اليوم (لم يُقبض)'
                  : 'Crédit du jour (à recevoir)'}
              </div>
              <div className="text-lg font-black text-amber-400 font-display">
                {creditSold} DH
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-[11px] text-zinc-500">
                {isArabic ? 'ديون قُبضت اليوم' : 'Dettes encaissées ce jour'}
              </div>
              <div className="text-lg font-black text-emerald-400 font-display">
                {creditCollected} DH
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-[11px] text-zinc-500">
                {isArabic
                  ? 'النقد في الصندوق (نقداً + ديون مقبوضة)'
                  : 'Espèces en caisse (ventes + dettes encaissées)'}
              </div>

              <div className="text-lg font-black text-white font-display">
                {Math.round(
                  (report.paymentBreakdown.especes + creditCollected) * 100
                ) / 100}{' '}
                DH
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
              <div className="text-[11px] text-zinc-500">
                {isArabic ? 'مجموع ديون الزبائن' : 'Total dû par les clients'}
              </div>
              <div className="text-lg font-black text-amber-400 font-display">
                {totalOutstanding} DH
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
