export type AppLanguage = 'fr' | 'ar';

export interface Translations {
  // Navigation
  navCaisse: string;
  navLivraison: string;
  navAEmporter: string;
  navSurPlace: string;
  navCommandes: string;
  navRapport: string;
  navHistorique: string;
  navProduits: string;
  navParametres: string;
  desktopPOS: string;
  activeDate: string;
  offlineReady: string;

  // Caisse Screen
  catalogTitle: string;
  searchProductPlaceholder: string;
  displayingCategory: string;
  availableArticles: string;
  noProductsFound: string;
  cartTitle: string;
  articlesCount: string;
  clearCart: string;
  emptyCartTitle: string;
  emptyCartSubtitle: string;
  orderTypeSurPlace: string;
  orderTypeAEmporter: string;
  orderTypeLivraison: string;
  tableLabel: string;
  phoneLabel: string;
  phonePlaceholder: string;
  deliveryZoneLabel: string;
  deliveryFeeLabel: string;
  paymentMethodTitle: string;
  paymentEspeces: string;
  paymentCarte: string;
  paymentVirement: string;
  amountReceivedLabel: string;
  changeDueLabel: string;
  insufficientAmount: string;
  subtotalArticles: string;
  totalToPay: string;
  btnValidateAndPrint: string;
  btnValidateWithoutPrint: string;
  ticketSentNotification: string;

  // Numeric Keypad
  keypadTitlePhone: string;
  keypadTitleAmount: string;
  keypadClear: string;
  keypadValidate: string;
  keypadClose: string;

  // Delivery view
  livraisonViewTitle: string;
  livraisonSubtitle: string;
  badgeBonLandscape: string;
  statusDelivered: string;
  statusPending: string;
  btnMarkDelivered: string;
  btnResetPending: string;
  btnPrintLandscapeBon: string;
  noDeliveriesYet: string;

  // Takeaway view
  aEmporterTitle: string;
  aEmporterSubtitle: string;
  readyToTake: string;
  btnPrintTicket: string;
  noTakeawayYet: string;

  // Tables view
  tablesViewTitle: string;
  tablesSubtitle: string;
  totalTable: string;
  btnNewTableOrder: string;
  noTableOrdersYet: string;

  // Orders Ledger
  commandesTitle: string;
  commandesSubtitle: string;
  filterAll: string;
  searchOrderPlaceholder: string;
  btnView: string;
  btnReprint: string;
  noOrdersFound: string;

  // Daily Report
  rapportTitle: string;
  rapportSubtitle: string;
  btnPrintReport: string;
  btnCloseShift: string;
  globalRevenue: string;
  registeredOrdersToday: string;
  breakdownPayments: string;
  physicalCash: string;
  tpeCard: string;
  bankTransfer: string;
  modalCloseShiftTitle: string;
  modalCloseShiftDesc: string;
  btnConfirmCloseShift: string;
  btnCancel: string;

  // Historique
  historiqueTitle: string;
  historiqueSubtitle: string;
  btnChooseDate: string;
  btnDownloadReport: string;
  dayRevenue: string;
  ordersRegisteredThisDay: string;
  selectDayModalTitle: string;
  chooseSpecificDate: string;
  savedDaysInMemory: string;
  noArchivedDaysYet: string;
  noOrdersForSelectedDate: string;

  // Settings & Brand
  settingsTitle: string;
  settingsSubtitle: string;
  tabPricesAndFrites: string;
  tabTables: string;
  tabPrinter: string;
  tabCommerce: string;
  languageSelectTitle: string;
  brandCommerceTitle: string;
  brandNameLabel: string;
  brandPhoneLabel: string;
  brandAddressLabel: string;
  ticketFooterLabel: string;
  btnSaveCommerce: string;
  tabMaintenance: string;
  operationalStatusClean: string;
  btnResetOrders: string;
  resetOrdersWarning: string;
  collapseSidebar: string;
  expandSidebar: string;
  hideSidebar: string;
  openSidebar: string;
}

export const TRANSLATIONS_FR: Translations = {
  navCaisse: 'Accueil Caisse',
  navLivraison: 'Livraison',
  navAEmporter: 'À emporter',
  navSurPlace: 'Sur place',
  navCommandes: 'Commandes',
  navRapport: 'Rapport du jour',
  navHistorique: 'Historique',
  navProduits: 'Produits',
  navParametres: 'Paramètres',
  desktopPOS: 'Caisse Desktop',
  activeDate: 'Date active :',
  offlineReady: 'Prêt 100% Offline',

  catalogTitle: 'CATALOGUE',
  searchProductPlaceholder: 'Rechercher un produit...',
  displayingCategory: 'Affichage :',
  availableArticles: 'articles disponibles',
  noProductsFound: 'Aucun produit trouvé dans cette catégorie.',
  cartTitle: 'Votre commande',
  articlesCount: 'articles',
  clearCart: 'Vider',
  emptyCartTitle: 'Votre panier est vide',
  emptyCartSubtitle: 'Touchez un produit pour commencer la commande',
  orderTypeSurPlace: 'Sur place',
  orderTypeAEmporter: 'À emporter',
  orderTypeLivraison: 'Livraison',
  tableLabel: 'Table :',
  phoneLabel: 'Téléphone Client *',
  phonePlaceholder: '06XXXXXXXX (Toucher pour clavier)',
  deliveryZoneLabel: 'Lieu de livraison (Zone) ▼',
  deliveryFeeLabel: 'Frais livraison (DH) :',
  paymentMethodTitle: 'MODE DE PAIEMENT',
  paymentEspeces: 'Espèces',
  paymentCarte: 'Carte',
  paymentVirement: 'Virement',
  amountReceivedLabel: 'Montant reçu :',
  changeDueLabel: 'Monnaie à rendre :',
  insufficientAmount: 'Montant insuffisant',
  subtotalArticles: 'Sous-total articles :',
  totalToPay: 'TOTAL À PAYER :',
  btnValidateAndPrint: 'EXTRAIRE LE TICKET (IMPRIMER)',
  btnValidateWithoutPrint: 'Valider sans imprimer',
  ticketSentNotification: 'Ticket transmis directement à l\'imprimante !',

  keypadTitlePhone: 'Numéro de Téléphone',
  keypadTitleAmount: 'Montant Espèces Reçu',
  keypadClear: 'Effacer',
  keypadValidate: 'Valider',
  keypadClose: 'Fermer',

  livraisonViewTitle: 'Commandes Livraison',
  livraisonSubtitle: 'Suivi des livraisons et impression des bons Paysage (Landscape)',
  badgeBonLandscape: 'Format PAYSAGE',
  statusDelivered: 'Livrée',
  statusPending: 'En cours',
  btnMarkDelivered: 'Marquer Livrée',
  btnResetPending: 'Remettre en cours',
  btnPrintLandscapeBon: 'Bon Paysage',
  noDeliveriesYet: 'Aucune commande de livraison pour cette journée.',

  aEmporterTitle: 'Commandes À Emporter',
  aEmporterSubtitle: 'Commandes à retirer au comptoir par les clients',
  readyToTake: 'Prêt à emporter',
  btnPrintTicket: 'Imprimer Ticket',
  noTakeawayYet: 'Aucune commande à emporter pour le moment.',

  tablesViewTitle: 'Plan de Salle / Tables',
  tablesSubtitle: 'Sélectionnez une table pour voir son historique',
  totalTable: 'Total Table :',
  btnNewTableOrder: '+ Nouveau Ticket',
  noTableOrdersYet: 'Aucune commande active pour cette table.',

  commandesTitle: 'Registre des Commandes',
  commandesSubtitle: 'Historique complet des tickets avec réimpression directe',
  filterAll: 'Tous',
  searchOrderPlaceholder: 'N° #001, Tél, Table...',
  btnView: 'Voir',
  btnReprint: 'Réimprimer',
  noOrdersFound: 'Aucune commande trouvée.',

  rapportTitle: 'Rapport Financier du Jour',
  rapportSubtitle: 'Chiffre d\'affaires détaillé par canal de vente et mode de règlement',
  btnPrintReport: 'Imprimer le rapport',
  btnCloseShift: 'Clôture du Jour',
  globalRevenue: 'CHIFFRE D\'AFFAIRES GLOBAL',
  registeredOrdersToday: 'commandes enregistrées pour aujourd\'hui',
  breakdownPayments: 'RÉPARTITION PAR MODE DE PAIEMENT',
  physicalCash: 'Caisse physique',
  tpeCard: 'Terminal TPE',
  bankTransfer: 'Virement bancaire',
  modalCloseShiftTitle: 'Confirmer la Clôture du Jour',
  modalCloseShiftDesc: 'La clôture fige le rapport Z. La nouvelle journée commencera à zéro et l\'historique reste archivé.',
  btnConfirmCloseShift: 'Clôturer & Nouveau Jour',
  btnCancel: 'Annuler',

  historiqueTitle: 'Historique des Ventes',
  historiqueSubtitle: 'Consultation des archives journalières avec téléchargement PDF',
  btnChooseDate: '📅 Choisir une date',
  btnDownloadReport: 'Télécharger le rapport (PDF)',
  dayRevenue: 'VENTES DU',
  ordersRegisteredThisDay: 'commandes enregistrées ce jour',
  selectDayModalTitle: 'Sélectionner une journée',
  chooseSpecificDate: 'Choisir une date précise (Année / Mois / Jour) :',
  savedDaysInMemory: 'Ou choisir parmi les journées archivées :',
  noArchivedDaysYet: 'Aucune journée archivée pour le moment.',
  noOrdersForSelectedDate: 'Aucune commande enregistrée pour cette date.',

  settingsTitle: 'Paramètres du Système',
  settingsSubtitle: 'Gestion des prix, tables, langues, imprimante thermique et profil de marque',
  tabPricesAndFrites: 'Prix & Frites',
  tabTables: '🪑 Gestion des Tables',
  tabPrinter: 'Imprimante',
  tabCommerce: 'Marque & Commerce',
  languageSelectTitle: 'Langue de l\'application / لغة النظام',
  brandCommerceTitle: 'Informations de la Marque & Commerce',
  brandNameLabel: 'Nom de la Marque / Nom du Commerce *',
  brandPhoneLabel: 'Téléphone de contact',
  brandAddressLabel: 'Adresse postale',
  ticketFooterLabel: 'Message de remerciement sur le ticket',
  btnSaveCommerce: 'Enregistrer les informations',
  tabMaintenance: 'Données & Démarrage',
  operationalStatusClean: 'Système vierge et prêt pour le service (0 commande, 0 DH). Aucune donnée de test n\'est présente.',
  btnResetOrders: 'Remise à zéro des commandes & historique',
  resetOrdersWarning: 'Vider toutes les commandes pour redémarrer à zéro (0). Les produits, prix, suppléments frites, tables, profil et imprimante restent 100% conservés.',
  collapseSidebar: 'Réduire le menu (icônes)',
  expandSidebar: 'Agrandir le menu',
  hideSidebar: 'Masquer le menu',
  openSidebar: 'Afficher le menu',
};

export const TRANSLATIONS_AR: Translations = {
  navCaisse: 'نقطة البيع (Caisse)',
  navLivraison: 'طلبات التوصيل',
  navAEmporter: 'سفري / استلام',
  navSurPlace: 'في المحل (طاولات)',
  navCommandes: 'سجل الطلبات',
  navRapport: 'تقرير اليوم',
  navHistorique: 'الأرشيف والتقارير',
  navProduits: 'كتالوج المنتجات',
  navParametres: 'الإعدادات',
  desktopPOS: 'برنامج Caisse المكتبي',
  activeDate: 'التاريخ التشغيلي:',
  offlineReady: 'يعمل 100% بدون إنترنت',

  catalogTitle: 'قائمة المأكولات',
  searchProductPlaceholder: 'ابحث عن وجبة أو منتج...',
  displayingCategory: 'التصنيف المعروض:',
  availableArticles: 'منتج متاح',
  noProductsFound: 'لا يوجد أي منتج في هذا الصنف.',
  cartTitle: 'الطلب الحالي',
  articlesCount: 'وجبة',
  clearCart: 'تفريغ السلة',
  emptyCartTitle: 'السلة فارغة حاليًا',
  emptyCartSubtitle: 'اضغط على أي وجبة في القائمة للبدء',
  orderTypeSurPlace: 'في المحل',
  orderTypeAEmporter: 'استلام سفري',
  orderTypeLivraison: 'توصيل',
  tableLabel: 'رقم الطاولة:',
  phoneLabel: 'رقم هاتف الزبون *',
  phonePlaceholder: '06XXXXXXXX (اضغط لفتح لوحة الأرقام)',
  deliveryZoneLabel: 'منطقة التوصيل (المكان) ▼',
  deliveryFeeLabel: 'رسوم التوصيل (درهم):',
  paymentMethodTitle: 'طريقة الدفع',
  paymentEspeces: 'نقدًا',
  paymentCarte: 'بطاقة بنكية',
  paymentVirement: 'تحويل بنكي',
  amountReceivedLabel: 'المبلغ المستلم:',
  changeDueLabel: 'الباقي للزبون:',
  insufficientAmount: 'المبلغ المستلم غير كافٍ',
  subtotalArticles: 'مجموع المأكولات:',
  totalToPay: 'المجموع الإجمالي:',
  btnValidateAndPrint: 'طباعة البون وتأكيد الطلب',
  btnValidateWithoutPrint: 'حفظ الطلب بدون طباعة',
  ticketSentNotification: 'تم إرسال البون مباشرة إلى الطابعة الحرارية!',

  keypadTitlePhone: 'إدخال رقم الهاتف',
  keypadTitleAmount: 'المبلغ النقدي المستلم',
  keypadClear: 'مسح الكل',
  keypadValidate: 'تأكيد الرقم',
  keypadClose: 'إغلاق',

  livraisonViewTitle: 'طلبات التوصيل (Livraison)',
  livraisonSubtitle: 'إدارة وتتبع طلبيات التوصيل وطباعة البون العريض (Paysage)',
  badgeBonLandscape: 'تنسيق عريض Paysage',
  statusDelivered: 'تم التوصيل',
  statusPending: 'قيد التوصيل',
  btnMarkDelivered: 'تحديد كتم التوصيل',
  btnResetPending: 'إعادة إلى قيد التوصيل',
  btnPrintLandscapeBon: 'طباعة بون التوصيل',
  noDeliveriesYet: 'لا توجد أي طلبات توصيل لهذا اليوم.',

  aEmporterTitle: 'طلبات الاستلام السريع (À emporter)',
  aEmporterSubtitle: 'الطلبات المخصصة للاستلام من الكاونتر',
  readyToTake: 'جاهز للاستلام',
  btnPrintTicket: 'طباعة التذكرة',
  noTakeawayYet: 'لا توجد أي طلبات استلام سفري حاليًا.',

  tablesViewTitle: 'طاولات المحل (Sur place)',
  tablesSubtitle: 'اختر الطاولة لمعاينة تفاصيل حسابها وطلباتها',
  totalTable: 'مجموع الطاولة:',
  btnNewTableOrder: '+ إضافة طلب لهذه الطاولة',
  noTableOrdersYet: 'لا توجد أي طلبات مسجلة على هذه الطاولة.',

  commandesTitle: 'سجل الطلبات والفواتير',
  commandesSubtitle: 'أرشيف شامل لجميع التذاكر مع ميزة إعادة الطباعة السريعة',
  filterAll: 'الكل',
  searchOrderPlaceholder: 'رقم الطلب، الهاتف، الطاولة...',
  btnView: 'معاينة',
  btnReprint: 'إعادة طباعة',
  noOrdersFound: 'لم يتم العثور على أي طلبات.',

  rapportTitle: 'التقرير المالي لليوم',
  rapportSubtitle: 'تفصيل الإيرادات حسب قنوات البيع وطرق الدفع المقبوضة',
  btnPrintReport: 'طباعة التقرير',
  btnCloseShift: 'إغلاق اليوم (Clôture)',
  globalRevenue: 'إجمالي المبيعات لليوم',
  registeredOrdersToday: 'طلب مسجل لهذا اليوم',
  breakdownPayments: 'تفصيل المداخيل حسب وسيلة الدفع',
  physicalCash: 'الصندوق النقدي',
  tpeCard: 'جهاز TPE البنكي',
  bankTransfer: 'تحويل بنكي مباشر',
  modalCloseShiftTitle: 'تأكيد إغلاق حساب اليوم',
  modalCloseShiftDesc: 'سيتم تثبيت تقرير Z في الأرشيف وتبدأ الـ Caisse من الصفر لليوم الجديد دون فقدان البيانات السابقة.',
  btnConfirmCloseShift: 'إغلاق وبدء يوم جديد',
  btnCancel: 'إلغاء',

  historiqueTitle: 'أرشيف الأيام السابقة',
  historiqueSubtitle: 'مراجعة المبيعات اليومية وتنزيل تقارير PDF احترافية',
  btnChooseDate: '📅 اختيار التاريخ',
  btnDownloadReport: 'تحميل التقرير (PDF)',
  dayRevenue: 'مبيعات يوم',
  ordersRegisteredThisDay: 'طلب مسجل في هذا اليوم',
  selectDayModalTitle: 'اختيار يوم من الأرشيف',
  chooseSpecificDate: 'تحديد تاريخ مخصص (سنة / شهر / يوم):',
  savedDaysInMemory: 'أو اختيار يوم من الأيام المسجلة في الذاكرة:',
  noArchivedDaysYet: 'لا توجد أي أيام سابقة مسجلة بعد.',
  noOrdersForSelectedDate: 'لا توجد أي طلبات مسجلة في هذا التاريخ المحدد.',

  settingsTitle: 'إعدادات النظام والـ POS',
  settingsSubtitle: 'إدارة الأسعار، الفريت، الطاولات، اللغات، الطابعة الحرارية وعلامة المحل',
  tabPricesAndFrites: 'الأسعار والفريت',
  tabTables: '🪑 إدارة الطاولات',
  tabPrinter: 'الطابعة الحرارية',
  tabCommerce: 'العلامة التجارية والمحل',
  languageSelectTitle: 'لغة البرنامج / Langue de l\'application',
  brandCommerceTitle: 'معلومات المحل والعلامة التجارية',
  brandNameLabel: 'اسم المحل / العلامة التجارية *',
  brandPhoneLabel: 'رقم هاتف المحل',
  brandAddressLabel: 'عنوان المحل',
  ticketFooterLabel: 'رسالة الشكر أسفل التذكرة',
  btnSaveCommerce: 'حفظ وتحديث معلومات المحل',
  tabMaintenance: 'البيانات وبدء التشغيل',
  operationalStatusClean: 'النظام نظيف تمامًا وجاهز لبدء العمل الحقيقي (0 طلبات، 0 درهم). لا توجد أي بيانات وهمية أو تجريبية.',
  btnResetOrders: 'تصفير ومسح جميع الطلبات للبدء من جديد (0)',
  resetOrdersWarning: 'مسح جميع الطلبات والمبيعات للبدء من الصفر (0). ستبقى المنتجات والأسعار وإعدادات الفريت والطاولات ومعلومات المحل والطابعة محفوظة بالكامل.',
  collapseSidebar: 'تصغير الشريط (أيقونات فقط)',
  expandSidebar: 'إخراج وتوسيع القائمة',
  hideSidebar: 'إدخال القائمة في الجانب',
  openSidebar: 'إخراج القائمة الجانبية',
};

const STORAGE_LANG_KEY = 'restaurant_pos_language_v1';

export class I18nService {
  private static currentLang: AppLanguage = 'fr';

  public static init(): AppLanguage {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_LANG_KEY) as AppLanguage;
      if (saved === 'ar' || saved === 'fr') {
        this.currentLang = saved;
      }
    }
    this.applyDir();
    return this.currentLang;
  }

  public static getLang(): AppLanguage {
    return this.currentLang;
  }

  public static setLang(lang: AppLanguage) {
    this.currentLang = lang;
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    }
    this.applyDir();
  }

  public static applyDir() {
    if (typeof document !== 'undefined') {
      const isArabic = this.currentLang === 'ar';
      document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
      document.documentElement.lang = isArabic ? 'ar' : 'fr';
    }
  }

  public static t(): Translations {
    return this.currentLang === 'ar' ? TRANSLATIONS_AR : TRANSLATIONS_FR;
  }
}
