import { useState, useEffect } from 'react';
import { Sidebar, ActiveTab, SidebarMode } from './components/Sidebar';
import { CaisseView } from './components/CaisseView';
import { LivraisonView } from './components/LivraisonView';
import { AEmporterView } from './components/AEmporterView';
import { SurPlaceView } from './components/SurPlaceView';
import { CommandesView } from './components/CommandesView';
import { RapportView } from './components/RapportView';
import { HistoriqueView } from './components/HistoriqueView';
import { ProduitsView } from './components/ProduitsView';
import { ParametresView } from './components/ParametresView';
import { storage } from './services/storage';
import { I18nService, AppLanguage } from './services/i18n';
import { Order, PrinterSettings, DailyReport } from './types/pos';
import { Menu } from 'lucide-react';

export default function App() {
  const [currentLang, setCurrentLang] = useState<AppLanguage>(() => I18nService.init());
  const [activeTab, setActiveTab] = useState<ActiveTab>('caisse');
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>(() => {
    const saved = localStorage.getItem('restaurant_pos_sidebar_mode') as SidebarMode;
    if (saved === 'expanded' || saved === 'collapsed' || saved === 'hidden') {
      return saved;
    }
    return 'expanded';
  });
  const [orders, setOrders] = useState<Order[]>([]);
  const [presetTable, setPresetTable] = useState<string | undefined>(undefined);
  const [productsVersion, setProductsVersion] = useState<number>(0);
  const [printerSettings, setPrinterSettings] = useState<PrinterSettings>(
    storage.getPrinterSettings()
  );
  const [activeBusinessDate, setActiveBusinessDate] = useState<string>(
    storage.getActiveBusinessDate()
  );
  const [dailyReport, setDailyReport] = useState<DailyReport>(
    storage.getDailyReport(storage.getActiveBusinessDate())
  );

  // Load and refresh state from local storage
  const refreshOrders = () => {
    const all = storage.getAllOrders();
    setOrders(all);
    const currDate = storage.getActiveBusinessDate();
    setActiveBusinessDate(currDate);
    setDailyReport(storage.getDailyReport(currDate));
  };

  useEffect(() => {
    refreshOrders();
  }, []);

  const handleOrderCreated = (_newOrder: Order) => {
    refreshOrders();
  };

  const handleOpenCaisseForTable = (tableNum: string) => {
    setPresetTable(tableNum);
    setActiveTab('caisse');
  };

  const handleShiftClosed = (newDate: string) => {
    setActiveBusinessDate(newDate);
    refreshOrders();
    setActiveTab('caisse');
  };

  const handleSettingsSaved = (newSettings: PrinterSettings) => {
    setPrinterSettings(newSettings);
  };

  const handleProductsUpdated = () => {
    setProductsVersion((v) => v + 1);
  };

  const handleLanguageChanged = (newLang: AppLanguage) => {
    setCurrentLang(newLang);
    I18nService.setLang(newLang);
  };

  const handleResetOperationalData = () => {
    refreshOrders();
  };

  const handleSidebarModeChange = (newMode: SidebarMode) => {
    setSidebarMode(newMode);
    localStorage.setItem('restaurant_pos_sidebar_mode', newMode);
  };

  // Compute counts for active business date
  const dayOrders = orders.filter((o) => o.businessDate === activeBusinessDate);
  const livraisonCount = dayOrders.filter((o) => o.orderType === 'livraison').length;

  return (
    <div key={currentLang} className="flex h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans">
      {/* Retractable / Collapsible Left Sidebar */}
      <Sidebar
        mode={sidebarMode}
        onModeChange={handleSidebarModeChange}
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab !== 'caisse') setPresetTable(undefined);
          setActiveTab(tab);
        }}
        printerSettings={printerSettings}
        activeBusinessDate={activeBusinessDate}
        livraisonCount={livraisonCount}
        totalOrdersCount={dayOrders.length}
      />

      {/* Main Workspace Area */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Floating Open-Menu Button when Sidebar is fully hidden */}
        {sidebarMode === 'hidden' && (
          <div className="absolute top-2.5 start-2.5 z-40 animate-in fade-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => handleSidebarModeChange('expanded')}
              className="bg-zinc-900/95 hover:bg-zinc-850 text-zinc-200 hover:text-white border border-zinc-700/80 hover:border-emerald-500/80 px-3 py-1.5 rounded-xl shadow-2xl backdrop-blur-md flex items-center gap-2 cursor-pointer transition-all active:scale-95 group ring-1 ring-white/5"
              title={I18nService.t().openSidebar}
            >
              <Menu className="w-4 h-4 text-emerald-400 group-hover:rotate-90 transition-transform duration-200" />
              <span className="text-xs font-bold font-sans">
                {currentLang === 'ar' ? 'القائمة' : 'Menu'}
              </span>
              {livraisonCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>
          </div>
        )}

        {/* Content Container */}
        <div className={`flex-1 flex overflow-hidden ${sidebarMode === 'hidden' && activeTab !== 'caisse' ? 'ps-24' : ''}`}>
          {activeTab === 'caisse' && (
            <CaisseView
              key={`caisse-${productsVersion}-${presetTable || 'none'}`}
              printerSettings={printerSettings}
              activeBusinessDate={activeBusinessDate}
              onOrderCreated={handleOrderCreated}
              selectedTablePreset={presetTable}
              isSidebarHidden={sidebarMode === 'hidden'}
            />
          )}

          {activeTab === 'livraison' && (
            <LivraisonView
              orders={dayOrders}
              printerSettings={printerSettings}
              onRefresh={refreshOrders}
            />
          )}

          {activeTab === 'a_emporter' && (
            <AEmporterView
              orders={dayOrders}
              printerSettings={printerSettings}
              onRefresh={refreshOrders}
            />
          )}

          {activeTab === 'sur_place' && (
            <SurPlaceView
              orders={dayOrders}
              printerSettings={printerSettings}
              onRefresh={refreshOrders}
              onOpenCaisseForTable={handleOpenCaisseForTable}
            />
          )}

          {activeTab === 'commandes' && (
            <CommandesView
              orders={orders}
              printerSettings={printerSettings}
              onRefresh={refreshOrders}
            />
          )}

          {activeTab === 'rapport' && (
            <RapportView
              report={dailyReport}
              printerSettings={printerSettings}
              activeBusinessDate={activeBusinessDate}
              onShiftClosed={handleShiftClosed}
            />
          )}

          {activeTab === 'historique' && (
            <HistoriqueView printerSettings={printerSettings} />
          )}

          {activeTab === 'produits' && <ProduitsView key={`produits-${productsVersion}`} />}

          {activeTab === 'parametres' && (
            <ParametresView
              settings={printerSettings}
              onSettingsSaved={handleSettingsSaved}
              onProductsUpdated={handleProductsUpdated}
              onLanguageChanged={handleLanguageChanged}
              onResetOperationalData={handleResetOperationalData}
            />
          )}
        </div>
      </main>
    </div>
  );
}
