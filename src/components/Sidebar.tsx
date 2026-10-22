import React, { useState } from 'react';
import {
  Store,
  Bike,
  ShoppingBag,
  UtensilsCrossed,
  ReceiptText,
  BarChart3,
  CalendarDays,
  FolderOpen,
  Settings,
  Printer,
  Circle,
  MonitorCheck,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronLeft,
  ChevronRight,
  Minimize2,
  Maximize2,
  Lock,
  Download,
} from 'lucide-react';
import { PrinterSettings } from '../types/pos';
import { I18nService } from '../services/i18n';
import { storage } from '../services/storage';
import { credit } from '../services/credit';
import { ThermalPrinterService } from '../services/printer';
import { formatDisplayDate } from '../services/businessDate';

export type ActiveTab =
  | 'caisse'
  | 'livraison'
  | 'a_emporter'
  | 'sur_place'
  | 'commandes'
  | 'rapport'
  | 'historique'
  | 'produits'
  | 'parametres';

export type SidebarMode = 'expanded' | 'collapsed' | 'hidden';

interface Props {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  printerSettings: PrinterSettings;
  activeBusinessDate: string;
  livraisonCount: number;
  totalOrdersCount: number;
  mode: SidebarMode;
  onModeChange: (mode: SidebarMode) => void;
}

export const Sidebar: React.FC<Props> = ({
  activeTab,
  onTabChange,
  printerSettings,
  activeBusinessDate,
  livraisonCount,
  totalOrdersCount,
  mode,
  onModeChange,
}) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';
  const brandName = storage.getBrandName();

  // ---------- Clôture de la journée ----------
  const [showClose, setShowClose] = useState(false);
  const [printZ, setPrintZ] = useState(true);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const openClose = () => {
    setCloseError(null);
    setPrintZ(true);
    setShowClose(true);
  };

  const handleBackup = () => {
    const blob = new Blob([storage.exportBackupJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `caisse-sauvegarde-${activeBusinessDate}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleConfirmClose = async () => {
    setClosing(true);
    setCloseError(null);
    try {
      if (printZ) {
        const report = credit.getDailyReportWithCredit(activeBusinessDate);
        const res = await ThermalPrinterService.printDailyReport(report);
        if (!res.success) {
          setCloseError(
            (res.error || (isArabic ? 'تعذرت الطباعة.' : "Impression impossible."))
          );
          setPrintZ(false); // الضغط مرة أخرى يغلق اليوم بدون طباعة
          setClosing(false);
          return;
        }
      }
      storage.closeDay();
      window.location.reload(); // يعيد تحميل البرنامج ليبدأ باليوم الجديد
    } catch (err) {
      setCloseError((err as Error).message || 'Erreur');
      setClosing(false);
    }
  };

  const closeModal = showClose
    ? (() => {
        const rep = credit.getDailyReportWithCredit(activeBusinessDate);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-md rounded-2xl bg-zinc-900 border border-zinc-700 p-5 space-y-4 shadow-2xl">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400" />
                {isArabic ? 'إغلاق اليوم' : 'Clôturer la journée'}
              </h3>

              <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>{isArabic ? 'التاريخ' : 'Date'}</span>
                  <span className="font-mono font-bold text-emerald-400">{formatDisplayDate(activeBusinessDate)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>{isArabic ? 'عدد الطلبات' : 'Commandes'}</span>
                  <span className="font-mono font-bold text-white">{rep.ordersCount}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>{isArabic ? 'المجموع العام' : 'Total général'}</span>
                  <span className="font-mono font-bold text-white">{rep.totalGeneral} DH</span>
                </div>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                {isArabic
                  ? 'سيتم حفظ كل طلبات هذا اليوم وتقريره في الأرشيف، ثم يبدأ يوم جديد. لا يُحذف أي شيء.'
                  : "Toutes les commandes et le rapport de ce jour sont conservés dans l'historique, puis un nouveau jour commence. Rien n'est supprimé."}
              </p>

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input type="checkbox" checked={printZ} onChange={(e) => setPrintZ(e.target.checked)} />
                {isArabic ? 'طباعة تقرير Z قبل الإغلاق' : 'Imprimer le rapport Z avant la clôture'}
              </label>

              {closeError && (
                <div className="rounded-lg bg-amber-950/80 border border-amber-600/60 p-2.5 text-xs text-amber-200">
                  {closeError}
                  <div className="text-[11px] text-zinc-400 mt-1">
                    {isArabic
                      ? 'يمكنك الضغط مرة أخرى لإغلاق اليوم بدون طباعة.'
                      : 'Vous pouvez appuyer à nouveau pour clôturer sans imprimer.'}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleBackup}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700"
              >
                <Download className="w-4 h-4" />
                {isArabic ? 'تنزيل نسخة احتياطية (.json)' : 'Télécharger une sauvegarde (.json)'}
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowClose(false)}
                  disabled={closing}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                >
                  {isArabic ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClose}
                  disabled={closing}
                  className="flex-1 py-2.5 rounded-xl text-sm font-extrabold bg-amber-400 hover:bg-amber-300 text-zinc-950 disabled:opacity-60"
                >
                  {closing ? '...' : isArabic ? 'إغلاق اليوم' : 'Clôturer'}
                </button>
              </div>
            </div>
          </div>
        );
      })()
    : null;

  if (mode === 'hidden') {
    return null;
  }

  const menuItems = [
    { id: 'caisse' as ActiveTab, label: t.navCaisse, icon: Store, badge: null },
    { id: 'livraison' as ActiveTab, label: t.navLivraison, icon: Bike, badge: livraisonCount > 0 ? livraisonCount : null },
    { id: 'a_emporter' as ActiveTab, label: t.navAEmporter, icon: ShoppingBag, badge: null },
    { id: 'sur_place' as ActiveTab, label: t.navSurPlace, icon: UtensilsCrossed, badge: null },
    { id: 'commandes' as ActiveTab, label: t.navCommandes, icon: ReceiptText, badge: totalOrdersCount > 0 ? totalOrdersCount : null },
    { id: 'rapport' as ActiveTab, label: t.navRapport, icon: BarChart3, badge: null },
    { id: 'historique' as ActiveTab, label: t.navHistorique, icon: CalendarDays, badge: null },
    { id: 'produits' as ActiveTab, label: t.navProduits, icon: FolderOpen, badge: null },
    { id: 'parametres' as ActiveTab, label: t.navParametres, icon: Settings, badge: null },
  ];

  // MINI COLLAPSED RAIL (Icons only, ~60px width)
  if (mode === 'collapsed') {
    return (
      <>
      <aside className="w-16 bg-zinc-950 border-e border-zinc-800/80 flex flex-col justify-between shrink-0 select-none h-screen transition-all duration-200 z-30">
        <div>
          {/* Header with expand / hide actions */}
          <div className="p-2 border-b border-zinc-800/80 flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => onModeChange('expanded')}
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-zinc-950 font-black shadow-lg shadow-emerald-500/20 font-display text-sm cursor-pointer hover:scale-105 transition-transform"
              title={t.expandSidebar}
            >
              POS
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onModeChange('expanded')}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors cursor-pointer"
                title={t.expandSidebar}
              >
                {isArabic ? (
                  <ChevronLeft className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-emerald-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onModeChange('hidden')}
                className="p-1 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-zinc-850 transition-colors cursor-pointer"
                title={t.hideSidebar}
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation icons list */}
          <nav className="p-1.5 space-y-1.5 overflow-y-auto max-h-[calc(100vh-170px)] custom-scrollbar">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  title={item.label}
                  className={`w-full flex items-center justify-center p-2.5 rounded-xl font-medium text-xs transition-all relative group cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500 text-zinc-950 font-bold shadow-md shadow-emerald-500/25 scale-102 ring-2 ring-emerald-400/40'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/90'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-zinc-950 stroke-[2.5]' : 'text-zinc-400 group-hover:text-emerald-400'
                    }`}
                  />
                  {item.badge !== null && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 text-[9px] font-bold px-1 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-xs">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Printer Status Minimal Footer */}
        <div className="p-2 border-t border-zinc-800/80 bg-zinc-900/40 flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={openClose}
            title={isArabic ? 'إغلاق اليوم' : 'Clôturer la journée'}
            className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 hover:bg-amber-500/20 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
          </button>
          <div
            className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center relative cursor-help"
            title={`${printerSettings.printerName} (${printerSettings.printerConnected ? 'Connectée' : 'Hors ligne'})`}
          >
            <Printer className="w-4 h-4 text-zinc-400" />
            <Circle
              className={`w-2 h-2 fill-current absolute top-1 right-1 ${
                printerSettings.printerConnected
                  ? 'text-emerald-500 fill-emerald-500'
                  : 'text-rose-500 fill-rose-500'
              }`}
            />
          </div>
        </div>
      </aside>
      {closeModal}
      </>
    );
  }

  // FULL EXPANDED SIDEBAR (256px width)
  return (
    <>
    <aside className="w-64 bg-zinc-950 border-e border-zinc-800/80 flex flex-col justify-between shrink-0 select-none h-screen transition-all duration-200 z-30">
      {/* Brand Header */}
      <div>
        <div className="p-3.5 border-b border-zinc-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-zinc-950 font-black shadow-lg shadow-emerald-500/20 font-display text-base shrink-0">
              POS
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-white text-sm tracking-wide leading-tight truncate">
                {brandName || printerSettings.restaurantName || 'ILAMSA FOOD'}
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                <MonitorCheck className="w-3 h-3 shrink-0" />
                <span className="truncate">{t.desktopPOS}</span>
              </div>
            </div>
          </div>

          {/* Quick Collapse & Hide Actions */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Collapse to mini-rail */}
            <button
              type="button"
              onClick={() => onModeChange('collapsed')}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 border border-transparent hover:border-zinc-700/80 transition-colors cursor-pointer"
              title={t.collapseSidebar}
            >
              <Minimize2 className="w-4 h-4" />
            </button>

            {/* Completely hide into side */}
            <button
              type="button"
              onClick={() => onModeChange('hidden')}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-zinc-850 border border-transparent hover:border-zinc-700/80 transition-colors cursor-pointer"
              title={t.hideSidebar}
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Date / Shift Banner */}
        <div className="px-3.5 py-2 bg-zinc-900/60 border-b border-zinc-800/60 flex items-center justify-between text-xs text-zinc-400">
          <span className="font-mono text-[11px]">{t.activeDate}</span>
          <span className="font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/50">
            {formatDisplayDate(activeBusinessDate)}
          </span>
        </div>

        {/* Clôture de la journée */}
        <div className="px-3.5 py-2 border-b border-zinc-800/60">
          <button
            type="button"
            onClick={openClose}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-extrabold bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            {isArabic ? 'إغلاق اليوم' : 'Clôturer la journée'}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-215px)] custom-scrollbar">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-medium text-xs transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-zinc-950 font-bold shadow-md shadow-emerald-500/25 scale-101 ring-2 ring-emerald-400/30'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-zinc-950 stroke-[2.5]' : 'text-zinc-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge !== null && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      isActive
                        ? 'bg-zinc-950 text-emerald-400'
                        : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Printer Status Footer */}
      <div className="p-3 border-t border-zinc-800/80 bg-zinc-900/40">
        <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800/80 space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <Printer className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="text-[11px] font-medium text-zinc-300 truncate max-w-[120px]">
                {printerSettings.printerName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0" title={printerSettings.printerConnected ? 'Connectée' : 'Hors ligne'}>
              <Circle
                className={`w-2.5 h-2.5 fill-current ${
                  printerSettings.printerConnected ? 'text-emerald-500 fill-emerald-500' : 'text-rose-500 fill-rose-500'
                }`}
              />
              <span className="text-[10px] font-mono text-zinc-400 uppercase">
                {printerSettings.paperSize}
              </span>
            </div>
          </div>
          <div className="flex justify-between items-center text-[10px] text-zinc-500 border-t border-zinc-800/60 pt-1 font-mono">
            <span>Windows POS</span>
            <span className="text-emerald-400 font-semibold">{t.offlineReady}</span>
          </div>
        </div>
      </div>
    </aside>
    {closeModal}
    </>
  );
};

