import React, { useState, useEffect } from 'react';
import { PrinterSettings, ProductCustomization } from '../types/pos';
import { storage } from '../services/storage';
import { ThermalPrinterService } from '../services/printer';
import { DeliveryFees } from '../services/deliveryFees';
import { I18nService, AppLanguage } from '../services/i18n';
import { CATEGORIES } from '../data/categories';
import { Product } from '../data/products';
import {
  Printer,
  Save,
  CheckCircle2,
  AlertCircle,
  Laptop,
  Check,
  ShieldCheck,
  DollarSign,
  Plus,
  Trash2,
  Edit2,
  Search,
  Store,
  Languages,
  RotateCcw,
  Database,
  Sparkles,
  Bike,
} from 'lucide-react';

interface Props {
  settings: PrinterSettings;
  onSettingsSaved: (newSettings: PrinterSettings) => void;
  onProductsUpdated?: () => void;
  onLanguageChanged?: (lang: AppLanguage) => void;
  onResetOperationalData?: () => void;
}

export const ParametresView: React.FC<Props> = ({
  settings,
  onSettingsSaved,
  onProductsUpdated,
  onLanguageChanged,
  onResetOperationalData,
}) => {
  const t = I18nService.t();
  const currentLang = I18nService.getLang();
  const isArabic = currentLang === 'ar';

  const [activeSubTab, setActiveSubTab] = useState<'prices' | 'tables' | 'delivery' | 'printer' | 'commerce' | 'maintenance'>('commerce');
  const [showResetConfirmModal, setShowResetConfirmModal] = useState<boolean>(false);

  // ================= LANGUAGE & COMMERCE STATE =================
  const [selectedLang, setSelectedLang] = useState<AppLanguage>(currentLang);
  const [brandName, setBrandName] = useState<string>(storage.getBrandName());
  const [brandPhone, setBrandPhone] = useState<string>(settings.restaurantPhone || '');
  const [brandAddress, setBrandAddress] = useState<string>(settings.restaurantAddress || '');
  const [ticketFooter, setTicketFooter] = useState<string>(settings.ticketFooterMessage || '');

  // ================= PRINTER FORM =================
  const [formData, setFormData] = useState<PrinterSettings>({ ...settings });
  const [testResult, setTestResult] = useState<{ success?: boolean; message?: string } | null>(null);
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [isSavedNotice, setIsSavedNotice] = useState<string | null>(null);
  const [detectedPrinters, setDetectedPrinters] = useState<string[]>([]);

  const DEFAULT_WINDOWS_PRINTER_OPTIONS = [
    'POS-80 Thermal Printer (Windows Default)',
    'POS-58 Series Thermal Spooler',
    'EPSON TM-T20III Receipt',
    'Xprinter XP-N160II',
    'Generic / Text Only',
  ];

  // Query installed Windows printers via Electron if running on desktop
  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.getPrinters) {
      window.electronAPI.getPrinters().then((printers) => {
        if (printers && printers.length > 0) {
          const names = printers.map((p) => p.name);
          setDetectedPrinters(names);
          // If default printer is detected and current setting is empty or generic, select it
          const def = printers.find((p) => p.isDefault);
          if (def && (!formData.printerName || formData.printerName === 'POS-80 Thermal Printer (Windows Default)')) {
            setFormData((prev) => ({ ...prev, printerName: def.name }));
          }
        }
      }).catch((err) => {
        console.warn('Could not query Windows printers:', err);
      });
    }
  }, []);

  const activePrinterList = detectedPrinters.length > 0 ? detectedPrinters : DEFAULT_WINDOWS_PRINTER_OPTIONS;

  // ================= PRODUCTS & FRITES MANAGEMENT =================
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState<string>('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  // Edit draft state for single product
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editHasFrites, setEditHasFrites] = useState<boolean>(false);
  const [editFritesPrice, setEditFritesPrice] = useState<number>(5);
  const [editPizzaSizeS, setEditPizzaSizeS] = useState<number>(20);
  const [editPizzaSizeG, setEditPizzaSizeG] = useState<number>(25);

  // ================= TABLES MANAGEMENT =================
  const [tablesList, setTablesList] = useState<string[]>([]);
  const [newTableInput, setNewTableInput] = useState<string>('');
  const [editingTableOldName, setEditingTableOldName] = useState<string | null>(null);
  const [editingTableNewName, setEditingTableNewName] = useState<string>('');

  // ================= DELIVERY FEES MANAGEMENT =================
  const [deliveryFees, setDeliveryFees] = useState<number[]>(DeliveryFees.get());
  const [newFeeInput, setNewFeeInput] = useState<string>('');

  const loadData = () => {
    setProducts(storage.getMergedProducts());
    setTablesList(storage.getTables());
  };

  useEffect(() => {
    loadData();
  }, []);

  const triggerSavedNotice = (msg: string) => {
    setIsSavedNotice(msg);
    setTimeout(() => setIsSavedNotice(null), 3000);
  };

  // Switch Language
  const handleLanguageChange = (lang: AppLanguage) => {
    setSelectedLang(lang);
    storage.setLanguage(lang);
    if (onLanguageChanged) onLanguageChanged(lang);
    triggerSavedNotice(lang === 'ar' ? 'تم ضبط اللغة: العربية 🇲🇦' : 'Langue définie : Français 🇫🇷');
  };

  // Save Brand / Commerce details
  const handleSaveCommerceInfo = (e: React.FormEvent) => {
    e.preventDefault();
    storage.saveBrandName(brandName);

    const updatedSettings: PrinterSettings = {
      ...formData,
      restaurantName: brandName.trim(),
      restaurantPhone: brandPhone.trim(),
      restaurantAddress: brandAddress.trim(),
      ticketFooterMessage: ticketFooter.trim(),
    };

    setFormData(updatedSettings);
    storage.savePrinterSettings(updatedSettings);
    onSettingsSaved(updatedSettings);
    triggerSavedNotice(isArabic ? 'تم حفظ وتحديث بيانات العلامة التجارية بنجاح !' : 'Informations de marque enregistrées !');
  };

  // Save Printer settings
  const handleSavePrinterSettings = (e: React.FormEvent) => {
    e.preventDefault();
    storage.savePrinterSettings(formData);
    onSettingsSaved(formData);
    triggerSavedNotice(isArabic ? 'تم حفظ إعدادات الطابعة !' : 'Paramètres d\'imprimante enregistrés !');
  };

  const handleTestPrint = async () => {
    setIsTesting(true);
    setTestResult(null);
    storage.savePrinterSettings(formData);

    const result = await ThermalPrinterService.testPrint();
    if (result.success) {
      setTestResult({
        success: true,
        message: 'Printer OK ✅ — Ticket de test imprimé avec succès.',
      });
    } else {
      setTestResult({
        success: false,
        message: result.error || "Impression impossible : L'imprimante ne répond pas.",
      });
    }
    setIsTesting(false);
  };

  // Product edit actions
  const startEditingProduct = (p: Product) => {
    setEditingProductId(p.id);
    setEditPrice(p.basePrice);

    const fritesOpt = p.extras?.find((e) => e.id === 'extra-frites');
    setEditHasFrites(!!fritesOpt);
    setEditFritesPrice(fritesOpt ? fritesOpt.price : 5);

    if (p.hasSizes && p.sizes) {
      const s = p.sizes.find((sz) => sz.id === 'S');
      const g = p.sizes.find((sz) => sz.id === 'G');
      if (s) setEditPizzaSizeS(s.price);
      if (g) setEditPizzaSizeG(g.price);
    }
  };

  const saveProductChanges = (product: Product) => {
    const custom: ProductCustomization = {
      basePrice: Number(editPrice),
      hasFrites: editHasFrites,
      fritesPrice: Number(editFritesPrice),
    };

    if (product.hasSizes) {
      custom.sizes = [
        { id: 'S', price: Number(editPizzaSizeS) },
        { id: 'G', price: Number(editPizzaSizeG) },
      ];
    }

    storage.saveProductCustomization(product.id, custom);
    loadData();
    setEditingProductId(null);
    triggerSavedNotice(`Prix enregistrés pour ${product.name} !`);
    if (onProductsUpdated) onProductsUpdated();
  };

  // Tables actions
  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableInput.trim()) return;
    const added = storage.addTable(newTableInput);
    if (added) {
      setNewTableInput('');
      setTablesList(storage.getTables());
      triggerSavedNotice(isArabic ? 'تمت إضافة الطاولة بنجاح !' : 'Nouvelle table ajoutée avec succès !');
    } else {
      alert(isArabic ? 'هذه الطاولة موجودة بالفعل' : 'Cette table existe déjà ou le nom est invalide.');
    }
  };

  const handleStartEditTable = (tbl: string) => {
    setEditingTableOldName(tbl);
    setEditingTableNewName(tbl);
  };

  const handleSaveEditTable = (oldName: string) => {
    if (!editingTableNewName.trim()) return;
    storage.updateTable(oldName, editingTableNewName);
    setEditingTableOldName(null);
    setTablesList(storage.getTables());
    triggerSavedNotice(isArabic ? 'تم تعديل اسم الطاولة !' : 'Nom de table modifié avec succès !');
  };

  const handleDeleteTable = (tbl: string) => {
    if (confirm(isArabic ? `هل تريد بالتأكيد إزالة "${tbl}"؟ (الطلبات السابقة محفوظة بأمان).` : `Supprimer "${tbl}" ? (Les commandes historiques restent conservées).`)) {
      storage.deleteTable(tbl);
      setTablesList(storage.getTables());
      triggerSavedNotice(isArabic ? 'تم حذف الطاولة.' : 'Table retirée.');
    }
  };

  // Delivery fee actions
  const handleAddDeliveryFee = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(newFeeInput);
    if (!newFeeInput.trim() || !Number.isFinite(value) || value < 0) return;
    if (DeliveryFees.add(value)) {
      setNewFeeInput('');
      setDeliveryFees(DeliveryFees.get());
      triggerSavedNotice(isArabic ? 'تمت إضافة سعر التوصيل !' : 'Tarif de livraison ajouté !');
    } else {
      alert(isArabic ? 'هذا السعر موجود بالفعل' : 'Ce tarif existe déjà.');
    }
  };

  const handleRemoveDeliveryFee = (fee: number) => {
    if (DeliveryFees.remove(fee)) {
      setDeliveryFees(DeliveryFees.get());
      triggerSavedNotice(isArabic ? 'تم حذف سعر التوصيل.' : 'Tarif de livraison supprimé.');
    } else {
      alert(isArabic ? 'يجب أن يبقى سعر واحد على الأقل.' : 'Il faut garder au moins un tarif.');
    }
  };

  // Filter products for price management
  const filteredProducts = products.filter((p) => {
    if (selectedCategoryFilter !== 'all' && p.categoryId !== selectedCategoryFilter) return false;
    if (productSearch.trim()) {
      return (
        p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
        p.categoryId.toLowerCase().includes(productSearch.toLowerCase())
      );
    }
    return true;
  });

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-zinc-950">
      {/* Header with Sub-tabs navigation */}
      <div className="p-4 bg-zinc-900/70 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            {t.settingsTitle}
          </h2>
          <p className="text-xs text-zinc-400">{t.settingsSubtitle}</p>
        </div>

        {/* Tab switch buttons */}
        <div className="flex bg-zinc-950 p-1 rounded-2xl border border-zinc-800 text-xs font-bold flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('commerce')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'commerce'
                ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>{t.tabCommerce}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('prices')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'prices'
                ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>{t.tabPricesAndFrites}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('tables')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'tables'
                ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <span>{t.tabTables}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('delivery')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'delivery'
                ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Bike className="w-4 h-4" />
            <span>{isArabic ? 'أسعار التوصيل' : 'Livraison'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('printer')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'printer'
                ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>{t.tabPrinter}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('maintenance')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 ${
              activeSubTab === 'maintenance'
                ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>{t.tabMaintenance}</span>
          </button>
        </div>
      </div>

      {isSavedNotice && (
        <div className="bg-emerald-950/80 border-b border-emerald-800 px-4 py-2 flex items-center gap-2 text-xs text-emerald-300 animate-in fade-in shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{isSavedNotice}</span>
        </div>
      )}

      {/* Main Tab Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* ========================================================================= */}
        {/* TAB: COMMERCE & MARQUE & LANGUE                                           */}
        {/* ========================================================================= */}
        {activeSubTab === 'commerce' && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Language Selection Card */}
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
                <Languages className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-sm uppercase tracking-wide">
                  {t.languageSelectTitle}
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3 max-w-md">
                <button
                  type="button"
                  onClick={() => handleLanguageChange('fr')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    selectedLang === 'fr'
                      ? 'border-emerald-500 bg-emerald-950/50 text-emerald-400 ring-2 ring-emerald-500/30'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="text-base">🇫🇷</span>
                  <span>Français (LTR)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLanguageChange('ar')}
                  className={`py-3 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                    selectedLang === 'ar'
                      ? 'border-emerald-500 bg-emerald-950/50 text-emerald-400 ring-2 ring-emerald-500/30'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white'
                  }`}
                >
                  <span className="text-base">🇲🇦</span>
                  <span>العربية (RTL)</span>
                </button>
              </div>
            </div>

            {/* Brand / Commerce Info Form */}
            <form onSubmit={handleSaveCommerceInfo} className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
                <Store className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-white text-sm uppercase tracking-wide">
                  {t.brandCommerceTitle}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    {t.brandNameLabel}
                  </label>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Ex: ILAMSA FOOD"
                    className="w-full bg-zinc-950 text-emerald-400 font-extrabold text-sm border border-zinc-700 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 font-display"
                    required
                  />
                  <span className="text-[10px] text-zinc-500 mt-1 block">
                    {isArabic
                      ? 'هذا الاسم يظهر في أعلى تقارير PDF المحملة، وعلى تذاكر الكاشير، وفي شريط البرنامج.'
                      : 'Ce nom s\'affiche en en-tête des rapports PDF, sur les tickets de caisse et dans la barre latérale.'}
                  </span>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    {t.brandPhoneLabel}
                  </label>
                  <input
                    type="text"
                    value={brandPhone}
                    onChange={(e) => setBrandPhone(e.target.value)}
                    className="w-full bg-zinc-950 text-white border border-zinc-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    {t.brandAddressLabel}
                  </label>
                  <input
                    type="text"
                    value={brandAddress}
                    onChange={(e) => setBrandAddress(e.target.value)}
                    className="w-full bg-zinc-950 text-white border border-zinc-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-zinc-300 block mb-1">
                    {t.ticketFooterLabel}
                  </label>
                  <input
                    type="text"
                    value={ticketFooter}
                    onChange={(e) => setTicketFooter(e.target.value)}
                    className="w-full bg-zinc-950 text-white border border-zinc-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="py-2.5 px-6 rounded-xl text-xs font-bold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
                >
                  <Save className="w-4 h-4" />
                  <span>{t.btnSaveCommerce}</span>
                </button>
              </div>
            </form>

            {/* Desktop installer recap */}
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <Laptop className="w-4 h-4" />
                <span>Compilation Windows Desktop (.exe Installer)</span>
              </div>
              <p className="text-zinc-400">
                Commande de build de l'installateur : <code className="bg-zinc-950 px-2 py-0.5 rounded text-emerald-300">npm run electron:build</code>
              </p>
              <div className="flex items-center gap-1.5 text-zinc-500 text-[11px] pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isArabic ? 'حفظ البيانات محليًا 100% بدون إنترنت.' : 'Sauvegarde locale 100% hors-ligne sécurisée.'}</span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: PRODUCT & FRITES PRICE MANAGEMENT                                    */}
        {/* ========================================================================= */}
        {activeSubTab === 'prices' && (
          <div className="space-y-5 max-w-5xl mx-auto">
            <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-white text-base">
                  {isArabic ? 'إدارة الأسعار وسعر الفريت المستقل' : 'Gestion des Prix et du Supplément Frites'}
                </h3>
                <p className="text-xs text-zinc-400">
                  {isArabic
                    ? 'عدّل سعر أي منتج وسعر الفريت المخصص له أو عطّل الفريت للمنتج.'
                    : 'Modifiez le tarif de vente et le prix du supplément frites indépendamment pour chaque produit.'}
                </p>
              </div>

              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={isArabic ? 'بحث عن منتج...' : 'Filtrer un produit...'}
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  selectedCategoryFilter === 'all'
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                {isArabic ? 'جميع الفئات' : 'Toutes les catégories'}
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    selectedCategoryFilter === cat.id
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Products Price List Cards */}
            <div className="space-y-3">
              {filteredProducts.map((p) => {
                const isEditing = editingProductId === p.id;
                const fritesOption = p.extras?.find((e) => e.id === 'extra-frites');

                return (
                  <div
                    key={p.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isEditing
                        ? 'bg-zinc-900 border-emerald-500 ring-2 ring-emerald-500/30 shadow-xl'
                        : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {!isEditing ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded uppercase font-mono">
                              {p.categoryId}
                            </span>
                            <h4 className="font-bold text-white text-sm">{p.name}</h4>
                          </div>

                          <div className="flex items-center gap-4 text-xs text-zinc-400">
                            {p.hasSizes && p.sizes ? (
                              <span className="font-mono text-emerald-400">
                                {isArabic ? 'الأحجام:' : 'Tailles :'} {p.sizes.map((s) => `${s.id}: ${s.price} DH`).join(' | ')}
                              </span>
                            ) : (
                              <span>
                                {isArabic ? 'السعر:' : 'Prix :'} {' '}
                                <strong className="text-emerald-400 font-mono text-sm">
                                  {p.basePrice} DH
                                </strong>
                              </span>
                            )}

                            <span>
                              {isArabic ? 'خيار الفريت:' : 'Option Frites :'} {' '}
                              {fritesOption ? (
                                <strong className="text-amber-400 font-mono">
                                  {isArabic ? 'مفعل' : 'Activée'} (+{fritesOption.price} DH)
                                </strong>
                              ) : (
                                <span className="text-zinc-500">{isArabic ? 'معطل' : 'Désactivée'}</span>
                              )}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startEditingProduct(p)}
                          className="py-2 px-4 rounded-xl text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 flex items-center gap-1.5 self-start sm:self-center"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{isArabic ? 'تعديل السعر' : 'Modifier Tarifs'}</span>
                        </button>
                      </div>
                    ) : (
                      /* EDITING MODE */
                      <div className="space-y-4 animate-in fade-in">
                        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                          <h4 className="font-bold text-emerald-400 text-sm">
                            {isArabic ? 'تعديل أسعار:' : 'Édition des tarifs :'} {p.name}
                          </h4>
                          <span className="text-xs text-zinc-400 font-mono">ID: {p.id}</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                          {p.hasSizes ? (
                            <div className="space-y-2">
                              <label className="font-semibold text-zinc-300 block">
                                {isArabic ? 'أسعار البيتزا (S / G):' : 'Tarifs Pizza (S / G)'}
                              </label>
                              <div className="flex gap-2">
                                <div className="flex-1">
                                  <span className="text-[10px] text-zinc-400">S (DH) :</span>
                                  <input
                                    type="number"
                                    min="0"
                                    value={editPizzaSizeS}
                                    onChange={(e) => setEditPizzaSizeS(Number(e.target.value))}
                                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold focus:outline-none"
                                  />
                                </div>
                                <div className="flex-1">
                                  <span className="text-[10px] text-zinc-400">G (DH) :</span>
                                  <input
                                    type="number"
                                    min="0"
                                    value={editPizzaSizeG}
                                    onChange={(e) => setEditPizzaSizeG(Number(e.target.value))}
                                    className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold focus:outline-none"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <label className="font-semibold text-zinc-300 block mb-1">
                                {isArabic ? 'سعر المنتج (درهم):' : 'Prix de base du produit (DH) :'}
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={editPrice}
                                onChange={(e) => setEditPrice(Number(e.target.value))}
                                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-emerald-400 font-mono font-bold text-sm focus:outline-none"
                              />
                            </div>
                          )}

                          {/* Frites Enable / Disable */}
                          <div className="space-y-1">
                            <label className="font-semibold text-zinc-300 block mb-1">
                              {isArabic ? 'خيار الفريت لهذا المنتج:' : 'Option Supplément Frites :'}
                            </label>
                            <div className="flex items-center gap-2 bg-zinc-950 p-2 rounded-lg border border-zinc-800">
                              <input
                                type="checkbox"
                                id={`frites-toggle-${p.id}`}
                                checked={editHasFrites}
                                onChange={(e) => setEditHasFrites(e.target.checked)}
                                className="w-4 h-4 accent-emerald-500"
                              />
                              <label htmlFor={`frites-toggle-${p.id}`} className="text-zinc-200 cursor-pointer">
                                {editHasFrites
                                  ? isArabic ? 'تفعيل الفريت' : 'Frites autorisées'
                                  : isArabic ? 'لا يحتاج فريت' : 'Pas de frites'}
                              </label>
                            </div>
                          </div>

                          {/* Frites Independent Price */}
                          {editHasFrites && (
                            <div>
                              <label className="font-semibold text-zinc-300 block mb-1">
                                {isArabic ? 'سعر الفريت المستقل (درهم):' : 'Prix du supplément frites (DH) :'}
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={editFritesPrice}
                                onChange={(e) => setEditFritesPrice(Number(e.target.value))}
                                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-amber-400 font-mono font-bold text-sm focus:outline-none"
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                          <button
                            type="button"
                            onClick={() => setEditingProductId(null)}
                            className="py-1.5 px-3 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-800"
                          >
                            {isArabic ? 'إلغاء' : 'Annuler'}
                          </button>
                          <button
                            type="button"
                            onClick={() => saveProductChanges(p)}
                            className="py-1.5 px-4 rounded-lg text-xs font-bold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 shadow-md shadow-emerald-500/20"
                          >
                            {isArabic ? 'حفظ السعر الجديد' : 'Enregistrer le nouveau prix'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: GESTION DES TABLES (SUR PLACE)                                       */}
        {/* ========================================================================= */}
        {activeSubTab === 'tables' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <div>
                <h3 className="font-bold text-white text-base">
                  {isArabic ? 'إدارة طاولات المحل (Sur place)' : 'Gestion des Tables (Sur place)'}
                </h3>
                <p className="text-xs text-zinc-400">
                  {isArabic
                    ? 'أضف أو عدل أو احذف الطاولات حسب عدد طاولات محلك.'
                    : 'Ajoutez, renommez ou supprimez des tables. Le nombre de tables s\'adapte à votre salle.'}
                </p>
                <p className="text-[11px] text-emerald-400 mt-1">
                  🛡️ {isArabic ? 'الطلبات السابقة المسجلة على أي طاولة تبقى محفوظة بالكامل في الأرشيف.' : 'Les commandes antérieures restent toujours conservées dans l\'historique.'}
                </p>
              </div>

              {/* Add Table Form */}
              <form onSubmit={handleAddTable} className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder={isArabic ? 'مثال: Table 17 أو VIP 1...' : 'Ex: Table 17, Terrasse 1...'}
                  value={newTableInput}
                  onChange={(e) => setNewTableInput(e.target.value)}
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl text-xs font-bold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 flex items-center gap-1.5 shrink-0 shadow-md shadow-emerald-500/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isArabic ? 'إضافة طاولة' : 'Ajouter la table'}</span>
                </button>
              </form>
            </div>

            {/* Current Tables Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {tablesList.map((tbl) => {
                const isEditing = editingTableOldName === tbl;

                return (
                  <div
                    key={tbl}
                    className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between h-28 space-y-2 hover:border-zinc-700 transition-colors shadow-xs"
                  >
                    {!isEditing ? (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white text-sm">{tbl}</span>
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        </div>

                        <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-zinc-800/80">
                          <button
                            type="button"
                            onClick={() => handleStartEditTable(tbl)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-zinc-950 hover:bg-zinc-800"
                            title="Renommer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTable(tbl)}
                            className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 bg-zinc-950 hover:bg-rose-950"
                            title="Supprimer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editingTableNewName}
                          onChange={(e) => setEditingTableNewName(e.target.value)}
                          className="w-full bg-zinc-950 text-white border border-emerald-500 rounded-lg px-2 py-1 text-xs font-bold"
                          autoFocus
                        />
                        <div className="flex gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => setEditingTableOldName(null)}
                            className="text-[10px] bg-zinc-800 text-zinc-300 px-2 py-1 rounded"
                          >
                            {isArabic ? 'إلغاء' : 'Annuler'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditTable(tbl)}
                            className="text-[10px] bg-emerald-400 text-zinc-950 font-bold px-2.5 py-1 rounded"
                          >
                            OK
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: FRAIS DE LIVRAISON                                                   */}
        {/* ========================================================================= */}
        {activeSubTab === 'delivery' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
              <div>
                <h3 className="font-bold text-white text-base">
                  {isArabic ? 'أسعار التوصيل' : 'Frais de livraison'}
                </h3>
                <p className="text-xs text-zinc-400">
                  {isArabic
                    ? 'هذه الأسعار تظهر كأزرار في شاشة الصندوق عند اختيار التوصيل. أضف سعراً جديداً أو احذف سعراً لا تحتاجه.'
                    : 'Ces tarifs s\'affichent sous forme de boutons dans la caisse pour une livraison. Ajoutez ou supprimez un tarif.'}
                </p>
              </div>

              <form onSubmit={handleAddDeliveryFee} className="flex gap-2 pt-2">
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder={isArabic ? 'مثال: 12' : 'Ex: 12'}
                  value={newFeeInput}
                  onChange={(e) => setNewFeeInput(e.target.value)}
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="py-2 px-5 rounded-xl text-xs font-bold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 flex items-center gap-1.5 shrink-0 shadow-md shadow-emerald-500/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isArabic ? 'إضافة سعر' : 'Ajouter le tarif'}</span>
                </button>
              </form>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {deliveryFees.map((fee) => (
                <div
                  key={fee}
                  className="p-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-between hover:border-zinc-700 transition-colors shadow-xs"
                >
                  <span className="font-black text-emerald-400 font-mono text-lg">{fee} DH</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDeliveryFee(fee)}
                    className="p-1.5 rounded-lg text-rose-400 hover:text-rose-300 bg-zinc-950 hover:bg-rose-950"
                    title={isArabic ? 'حذف' : 'Supprimer'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: IMPRIMANTE THERMIQUE                                                 */}
        {/* ========================================================================= */}
        {activeSubTab === 'printer' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <form onSubmit={handleSavePrinterSettings} className="space-y-6">
              <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-5 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                  <div className="flex items-center gap-2.5">
                    <Printer className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-bold text-white text-sm uppercase tracking-wide">
                      {isArabic ? 'إعدادات الطابعة الحرارية' : 'Configuration de l\'Imprimante Thermique'}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800">
                    <span className="text-[11px] text-zinc-400">{isArabic ? 'الحالة:' : 'État :'}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, printerConnected: !prev.printerConnected }))
                      }
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-md transition-colors ${
                        formData.printerConnected
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {formData.printerConnected
                        ? isArabic ? 'متصلة (جاهزة)' : 'Connectée (OK)'
                        : isArabic ? 'غير متصلة (تجربة عطل)' : 'Déconnectée (Hors ligne)'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                      {isArabic ? 'طابعة Windows المحددة' : 'Imprimante Windows Sélectionnée'}
                    </label>
                    <select
                      value={formData.printerName}
                      onChange={(e) => setFormData({ ...formData, printerName: e.target.value })}
                      className="w-full bg-zinc-950 text-white border border-zinc-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
                    >
                      {activePrinterList.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                      {isArabic ? 'عرض الورق الحراري' : 'Format de Papier Thermique'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['80mm', '58mm'] as const).map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setFormData({ ...formData, paperSize: size })}
                          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                            formData.paperSize === size
                              ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                              : 'bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-white'
                          }`}
                        >
                          {formData.paperSize === size && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          <span>{size}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                      {isArabic ? 'عدد النسخ المطبوعة' : 'Nombre d\'exemplaires (Copies)'}
                    </label>
                    <select
                      value={formData.copies}
                      onChange={(e) => setFormData({ ...formData, copies: Number(e.target.value) })}
                      className="w-full bg-zinc-950 text-white border border-zinc-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
                    >
                      <option value={1}>{isArabic ? '1 تذكرة (الزبون فقط)' : '1 ticket (Client seulement)'}</option>
                      <option value={2}>{isArabic ? '2 تذكرتان منفصلتان (الزبون + المطبخ)' : '2 tickets séparés (Client + Cuisine)'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                      {isArabic ? 'الطباعة المباشرة' : 'Impression Automatique'}
                    </label>
                    <div className="flex items-center gap-3 bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
                      <input
                        type="checkbox"
                        id="autoPrintCheckbox"
                        checked={formData.autoPrint}
                        onChange={(e) => setFormData({ ...formData, autoPrint: e.target.checked })}
                        className="w-4 h-4 accent-emerald-500"
                      />
                      <label htmlFor="autoPrintCheckbox" className="text-xs text-zinc-300 cursor-pointer">
                        {isArabic ? 'طباعة مباشرة وفورية عند الضغط' : 'Imprimer directement sans étapes intermédiaires'}
                      </label>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex-1">
                    {testResult && (
                      <div
                        className={`flex items-center gap-2 text-xs p-2.5 rounded-xl border ${
                          testResult.success
                            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60'
                            : 'bg-rose-950/80 text-rose-300 border-rose-800/60'
                        }`}
                      >
                        {testResult.success ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                        ) : (
                          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                        )}
                        <span>{testResult.message}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleTestPrint}
                    disabled={isTesting}
                    className="py-2.5 px-5 rounded-xl text-xs font-extrabold text-black bg-amber-400 hover:bg-amber-300 transition-colors flex items-center gap-2 shrink-0 shadow-lg shadow-amber-400/20 active:scale-98"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{isTesting ? 'Test...' : 'TEST PRINT'}</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="py-3 px-6 rounded-xl text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 transition-colors flex items-center gap-2 shadow-lg shadow-emerald-500/25"
                >
                  <Save className="w-4 h-4" />
                  <span>{isArabic ? 'حفظ إعدادات الطابعة' : 'Enregistrer les paramètres d\'impression'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB: MAINTENANCE & DONNÉES OPÉRATIONNELLES                                */}
        {/* ========================================================================= */}
        {activeSubTab === 'maintenance' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="p-6 rounded-3xl bg-zinc-900 border border-zinc-800 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">
                      {isArabic ? 'حالة البيانات التشغيلية وسجل المبيعات' : 'État des Données Opérationnelles & Ventes'}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {isArabic
                        ? 'مراقبة عدد الطلبات والمبيعات وإمكانية التصفير للبدء بحالة نظيفة 0'
                        : 'Vérification du volume de commandes et remise à zéro pour un démarrage propre'}
                    </p>
                  </div>
                </div>

                <span className="font-mono text-xs px-3 py-1 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300">
                  {isArabic ? 'الذاكرة المحلية الآمنة' : 'Stockage Local Sécurisé'}
                </span>
              </div>

              {(() => {
                const allOrders = storage.getAllOrders();
                const totalOrdersCount = allOrders.length;
                const totalRevenue = allOrders.reduce((sum, o) => sum + o.total, 0);
                const livraisonCount = allOrders.filter((o) => o.orderType === 'livraison').length;
                const aEmporterCount = allOrders.filter((o) => o.orderType === 'a_emporter').length;
                const surPlaceCount = allOrders.filter((o) => o.orderType === 'sur_place').length;
                const datesCount = storage.getAvailableBusinessDates().length;
                const isPristine = totalOrdersCount === 0;

                return (
                  <div className="space-y-5">
                    {/* Clean / Pristine Badge */}
                    {isPristine ? (
                      <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-start gap-3 text-emerald-300">
                        <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-sm text-white">
                            {isArabic ? '✅ النظام في حالة تشغيلية نظيفة تمامًا' : '✅ Système 100% Vierge & Prêt pour le Service'}
                          </div>
                          <div className="text-xs text-emerald-300/90 mt-0.5">
                            {t.operationalStatusClean}
                          </div>
                          <div className="text-[11px] text-zinc-400 mt-1">
                            {isArabic
                              ? '0 طلبات • 0 توصيل • 0 سفري • 0 طاولات • 0 DH إجمالي • 0 سجلات سابقة.'
                              : '0 commandes • 0 livraison • 0 à emporter • 0 sur place • 0 DH CA total • 0 historique.'}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/30 flex items-start gap-3 text-amber-300">
                        <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-sm text-white">
                            {isArabic ? 'يوجد طلبات مسجلة في الذاكرة' : 'Commandes enregistrées en mémoire'}
                          </div>
                          <div className="text-xs text-amber-200/90 mt-0.5">
                            {isArabic
                              ? `تم العثور على ${totalOrdersCount} طلب مسجل بإجمالي ${totalRevenue} DH. يمكنك مسحها لبدء تشغيل حقيقي ونظيف.`
                              : `${totalOrdersCount} commandes enregistrées pour un total de ${totalRevenue} DH. Vous pouvez les réinitialiser avant l'ouverture officielle.`}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Numeric breakdown cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-center">
                        <div className="text-[11px] text-zinc-400 uppercase font-mono">
                          {isArabic ? 'إجمالي الطلبات' : 'Total Commandes'}
                        </div>
                        <div className="text-2xl font-black text-white font-display mt-1">
                          {totalOrdersCount}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-center">
                        <div className="text-[11px] text-zinc-400 uppercase font-mono">
                          {isArabic ? 'إجمالي المبيعات' : 'Chiffre d\'Affaires'}
                        </div>
                        <div className="text-2xl font-black text-emerald-400 font-display mt-1">
                          {totalRevenue} <span className="text-xs">DH</span>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-center">
                        <div className="text-[11px] text-zinc-400 uppercase font-mono">
                          {isArabic ? 'توصيل / سفري / طاولات' : 'Canaux'}
                        </div>
                        <div className="text-xs font-bold text-zinc-300 font-mono mt-1">
                          {livraisonCount} / {aEmporterCount} / {surPlaceCount}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-center">
                        <div className="text-[11px] text-zinc-400 uppercase font-mono">
                          {isArabic ? 'الأيام المؤرشفة' : 'Jours Archivés'}
                        </div>
                        <div className="text-2xl font-black text-purple-400 font-display mt-1">
                          {datesCount}
                        </div>
                      </div>
                    </div>

                    {/* Protection Reassurance Box */}
                    <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 text-xs text-zinc-400 space-y-1.5">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span>{isArabic ? 'حماية بيانات القائمة والإعدادات' : 'Protection des données du menu et paramètres'}</span>
                      </div>
                      <p>
                        {t.resetOrdersWarning}
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowResetConfirmModal(true)}
                        className="py-3 px-5 rounded-xl text-xs font-bold text-white bg-rose-600/90 hover:bg-rose-600 transition-colors flex items-center gap-2 shadow-lg shadow-rose-600/20 active:scale-98"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>{t.btnResetOrders}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

      {/* Modal confirmation reset */}
      {showResetConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-zinc-900 border border-zinc-700 rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-bold text-white">
                {isArabic ? 'تأكيد تصفير البيانات والبدء من الصفر' : 'Confirmer la remise à zéro des commandes'}
              </h3>
              <p className="text-xs text-zinc-400 mt-2">
                {isArabic
                  ? 'سيتم مسح سجل الطلبات والمبيعات في الذاكرة لتنظيف النظام تمامًا. جميع المنتجات (117) والأسعار والفريت والطاولات والطابعة ومعلومات المحل ستبقى محفوظة بنسبة 100% دون أي مساس.'
                  : 'Toutes les commandes en mémoire seront effacées pour redémarrer à zéro. Les 117 produits, vos prix, frites personnalisées, tables, informations du commerce et imprimante restent strictement intacts.'}
              </p>
            </div>

            <div className="flex gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowResetConfirmModal(false)}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800 hover:bg-zinc-700"
              >
                {isArabic ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="button"
                onClick={() => {
                  storage.clearAllOrders();
                  if (onResetOperationalData) onResetOperationalData();
                  setShowResetConfirmModal(false);
                  triggerSavedNotice(
                    isArabic
                      ? 'تم تصفير جميع الطلبات بنجاح ! النظام نظيف تمامًا (0 طلبات)'
                      : 'Toutes les commandes ont été effacées ! Système vierge.'
                  );
                }}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-md shadow-rose-600/20"
              >
                {isArabic ? 'نعم، تصفير والبدء من 0' : 'Confirmer la remise à zéro'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
