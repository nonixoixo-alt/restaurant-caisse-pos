import React, { useState, useEffect } from 'react';
import { Product } from '../data/products';
import { getProductImage } from '../data/productImages';
import {
  CartItem,
  OrderType,
  PaymentMethod,
  Order,
  PrinterSettings,
  CartItemOption,
} from '../types/pos';
import { ProductOptionsModal } from './ProductOptionsModal';
import { PrintFailureModal } from './PrintFailureModal';
import { NumericKeypad } from './NumericKeypad';
import { ThermalPrinterService } from '../services/printer';
import { storage } from '../services/storage';
import { catalog } from '../services/catalogStore';
import { credit } from '../services/credit';
import { CreditView } from './CreditView';
import { UserPlus, BookUser } from 'lucide-react';
import { I18nService } from '../services/i18n';
import { DeliveryFees } from '../services/deliveryFees';
import {
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle,
  Search,
  Bike,
  ShoppingBag,
  UtensilsCrossed,
  Hash,
  Coins,
} from 'lucide-react';

interface Props {
  printerSettings: PrinterSettings;
  activeBusinessDate: string;
  onOrderCreated: (order: Order) => void;
  selectedTablePreset?: string;
  isSidebarHidden?: boolean;
}

export const CaisseView: React.FC<Props> = ({
  printerSettings,
  activeBusinessDate,
  onOrderCreated,
  selectedTablePreset,
  isSidebarHidden = false,
}) => {
  const t = I18nService.t();
  const isArabic = I18nService.getLang() === 'ar';

  // Load products dynamically with custom prices
  const [productsList, setProductsList] = useState<Product[]>([]);
  const categoriesList = catalog.getAllCategories();
  const [tablesList, setTablesList] = useState<string[]>([]);

  // Category filter state
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Cart state
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>(
    selectedTablePreset ? 'sur_place' : 'sur_place'
  );
  const [payByCredit, setPayByCredit] = useState<boolean>(false);
  const [creditCustomers, setCreditCustomers] = useState(() => credit.getCustomers());
  const [creditCustomerId, setCreditCustomerId] = useState<string>('');
  const [showCreditScreen, setShowCreditScreen] = useState<boolean>(false);
  const [showNewCustomer, setShowNewCustomer] = useState<boolean>(false);
  const [newCustName, setNewCustName] = useState<string>('');
  const [newCustPhone, setNewCustPhone] = useState<string>('');
  const paymentMethod: PaymentMethod = payByCredit ? 'credit' : 'especes';

  // Order Details
  const [tableNumber, setTableNumber] = useState<string>(selectedTablePreset || 'Table 1');
  const deliveryFeeOptions = DeliveryFees.get();
  const [deliveryFee, setDeliveryFee] = useState<number>(() => {
    const fees = DeliveryFees.get();
    return fees.includes(15) ? 15 : fees[0];
  });
  const [cashTendered, setCashTendered] = useState<string>('');

  // Daily extra amount: independent of orders and payment calculations
  const [extraAmountInput, setExtraAmountInput] = useState<string>('0');
  const [extraAmountMessage, setExtraAmountMessage] = useState<string>('');
  const [extraAmountSaved, setExtraAmountSaved] = useState<boolean>(true);

  // Keypad modal state
  const [activeKeypad, setActiveKeypad] = useState<
  'cash' | 'dailyExtra' | null
>(null);
  const [supplementTarget, setSupplementTarget] = useState<string | null>(null);
  const [supplementValue, setSupplementValue] = useState<string>('');

  // Modal & Print states
  const [productForOptions, setProductForOptions] = useState<Product | null>(null);
  const [printFailureOrder, setPrintFailureOrder] = useState<Order | null>(null);
  const [printErrorMessage, setPrintErrorMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);

  // Load products and tables on mount
  useEffect(() => {
    const prods = catalog.getAllProducts();
    setProductsList(prods);

    const tbls = storage.getTables();
    setTablesList(tbls);

    if (selectedTablePreset && tbls.includes(selectedTablePreset)) {
      setTableNumber(selectedTablePreset);
    } else if (tbls.length > 0 && !tbls.includes(tableNumber)) {
      setTableNumber(tbls[0]);
    }
  }, [selectedTablePreset]);

  // Load the saved extra amount whenever the active business date changes
  useEffect(() => {
    const amount = storage.getDailyExtraAmount(activeBusinessDate);
    setExtraAmountInput(String(amount));
    setExtraAmountMessage('');
    setExtraAmountSaved(true);
  }, [activeBusinessDate]);

  // Save the extra amount for the active business date
  const handleSaveExtraAmount = () => {
    const trimmed = extraAmountInput.trim();
    const amount = Number(trimmed);

    if (
      trimmed === '' ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setExtraAmountMessage(
        isArabic ? 'دخل مبلغ صحيح (صفر أو أكثر)' : 'Saisissez un montant valide (zéro ou plus)'
      );
      setExtraAmountSaved(false);
      return;
    }

    const roundedAmount = Math.round(amount * 100) / 100;
    const success = storage.saveDailyExtraAmount(
      activeBusinessDate,
      roundedAmount
    );

    if (success) {
      setExtraAmountInput(String(roundedAmount));
      setExtraAmountMessage(
        isArabic ? 'تحفظ المبلغ بنجاح' : 'Montant enregistré'
      );
      setExtraAmountSaved(true);
    } else {
      setExtraAmountMessage(
        isArabic ? 'فشل حفظ المبلغ' : 'Échec de l’enregistrement'
      );
      setExtraAmountSaved(false);
    }
  };

  // Validate and save from the keypad, then close on success
  const handleValidateDailyExtraAmount = () => {
    const trimmed = extraAmountInput.trim();
    const amount = Number(trimmed);

    if (
      trimmed === '' ||
      !Number.isFinite(amount) ||
      amount < 0
    ) {
      setExtraAmountMessage(
        isArabic ? 'دخل مبلغ صحيح (صفر أو أكثر)' : 'Saisissez un montant valide (zéro ou plus)'
      );
      setExtraAmountSaved(false);
      return;
    }

    const roundedAmount = Math.round(amount * 100) / 100;
    const success = storage.saveDailyExtraAmount(
      activeBusinessDate,
      roundedAmount
    );

    if (success) {
      setExtraAmountInput(String(roundedAmount));
      setExtraAmountMessage(
        isArabic ? 'تحفظ المبلغ بنجاح' : 'Montant enregistré'
      );
      setExtraAmountSaved(true);
      setActiveKeypad(null);
    } else {
      setExtraAmountMessage(
        isArabic ? 'فشل حفظ المبلغ' : 'Échec de l’enregistrement'
      );
      setExtraAmountSaved(false);
    }
  };

  // Filter products
  const currentCategoryProducts = productsList.filter((p) => {
    if (searchQuery.trim()) {
      return (
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.categoryId.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return p.categoryId === selectedCategoryId;
  });

  /** Recalculate a line total: (unit price x quantity) + custom supplement once. */
  const recalcItemTotal = (
    unitPrice: number,
    quantity: number,
    customSupplement?: number
  ): number => {
    const base = unitPrice * quantity;
    const supp = Number.isFinite(customSupplement) ? Number(customSupplement) : 0;
    return Math.round((base + supp) * 100) / 100;
  };

  // Calculate cart financials. The daily extra amount is deliberately excluded.
  const subtotal = cartItems.reduce((acc, item) => acc + item.total, 0);
  const finalTotal =
    subtotal + (orderType === 'livraison' ? Number(deliveryFee || 0) : 0);
  const numericTendered = parseFloat(cashTendered) || 0;
  const changeDue =
    numericTendered > finalTotal ? numericTendered - finalTotal : 0;
  const isCashInsufficient =
    paymentMethod === 'especes' &&
    cashTendered !== '' &&
    numericTendered < finalTotal;
  const isCreditMissing = payByCredit && !creditCustomerId;
  const selectedCreditCustomer = creditCustomers.find(
    (c) => c.id === creditCustomerId
  );
  const creditBalanceBefore = creditCustomerId
    ? credit.getBalance(creditCustomerId)
    : 0;

  // Add product to cart
  const handleProductClick = (product: Product) => {
    if (product.hasSizes || (product.extras && product.extras.length > 0)) {
      setProductForOptions(product);
      return;
    }
    addProductDirect(product, { extras: [] }, product.basePrice);
  };

  const addProductDirect = (
    product: Product,
    options: CartItemOption,
    unitPrice: number
  ) => {
    const extrasKey = (options.extras || []).map((e) => e.id).sort().join('_');
    const itemKey = `${product.id}_${options.size || 'std'}_${extrasKey}`;

    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.cartItemId === itemKey
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        const current = updated[existingIndex];
        const newQty = current.quantity + 1;

        updated[existingIndex] = {
          ...current,
          quantity: newQty,
          total: recalcItemTotal(
            current.unitPrice,
            newQty,
            current.customSupplement
          ),
        };

        return updated;
      }

      return [
        ...prev,
        {
          cartItemId: itemKey,
          productId: product.id,
          productName: product.name,
          basePrice: product.basePrice,
          unitPrice,
          quantity: 1,
          options,
          total: recalcItemTotal(unitPrice, 1, 0),
          customSupplement: 0,
        },
      ];
    });
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.cartItemId === cartItemId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;

            return {
              ...item,
              quantity: newQty,
              total: recalcItemTotal(
                item.unitPrice,
                newQty,
                item.customSupplement
              ),
            };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeCartItem = (cartItemId: string) => {
    setCartItems((prev) =>
      prev.filter((item) => item.cartItemId !== cartItemId)
    );
  };

  // Free supplement keypad
  const openSupplementKeypad = (cartItemId: string) => {
    const item = cartItems.find((c) => c.cartItemId === cartItemId);
    const current = Number(item?.customSupplement ?? 0);
    setSupplementTarget(cartItemId);
    setSupplementValue(current > 0 ? String(current) : '');
  };

  const closeSupplementKeypad = () => {
    setSupplementTarget(null);
    setSupplementValue('');
  };

  const validateSupplement = () => {
    if (!supplementTarget) return;

    const value = parseFloat(supplementValue) || 0;
    const safe =
      Number.isFinite(value) && value > 0
        ? Math.round(value * 100) / 100
        : 0;

    setCartItems((prev) =>
      prev.map((item) => {
        if (item.cartItemId !== supplementTarget) return item;

        return {
          ...item,
          customSupplement: safe,
          total: recalcItemTotal(item.unitPrice, item.quantity, safe),
        };
      })
    );

    closeSupplementKeypad();
  };

  const clearCart = () => {
    setCartItems([]);
    setCashTendered('');
    setPayByCredit(false);
    setCreditCustomerId('');
    setShowNewCustomer(false);
    setSupplementTarget(null);
    setSupplementValue('');
  };

  const handleAddCreditCustomer = () => {
    const c = credit.addCustomer(newCustName, newCustPhone);

    if (!c) {
      alert(
        isArabic
          ? 'الاسم مطلوب أو الزبون موجود مسبقاً'
          : 'Nom requis ou client déjà existant'
      );
      return;
    }

    setCreditCustomers(credit.getCustomers());
    setCreditCustomerId(c.id);
    setNewCustName('');
    setNewCustPhone('');
    setShowNewCustomer(false);
  };

  // Validate and print order
  const handleValidateAndPrint = async (shouldPrint = true) => {
    if (cartItems.length === 0 || isCashInsufficient || isCreditMissing) return;

    setIsSubmitting(true);

    try {
      const { orderNumber, seq } =
        storage.getNextOrderSequence(activeBusinessDate);

      const newOrder: Order = {
        id: `ord-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        orderNumber,
        orderNumberSeq: seq,
        createdAt: new Date().toISOString(),
        businessDate: activeBusinessDate,
        orderType,
        paymentMethod,
        status: 'validee',
        subtotal,
        deliveryFee:
          orderType === 'livraison' ? Number(deliveryFee || 0) : 0,
        total: finalTotal,
        amountReceived:
          !payByCredit && numericTendered > 0 ? numericTendered : undefined,
        changeReturned:
          !payByCredit && changeDue > 0 ? changeDue : undefined,
        ...(payByCredit
          ? {
              customerId: creditCustomerId,
              customerName: selectedCreditCustomer?.name,
            }
          : {}),
        tableNumber: orderType === 'sur_place' ? tableNumber : undefined,
        printed: false,
        items: cartItems.map((ci, idx) => ({
          id: `item-${Date.now()}-${idx}`,
          orderId: '',
          productId: ci.productId,
          productName: ci.productName,
          quantity: ci.quantity,
          unitPrice: ci.unitPrice,
          total: ci.total,
          selectedSize: ci.options.size,
          extras: ci.options.extras.map((e) => e.name),
          customSupplement:
            ci.customSupplement && ci.customSupplement > 0
              ? ci.customSupplement
              : undefined,
        })),
      };

      // 1. Save order
      await storage.saveOrder(newOrder);
      onOrderCreated(newOrder);

      // 2. Print order if requested
      if (shouldPrint) {
        const printResult = await ThermalPrinterService.printOrder(newOrder);

        if (!printResult.success) {
          setPrintFailureOrder(newOrder);
          setPrintErrorMessage(
            printResult.error ||
              'Imprimante non connectée ou hors tension.'
          );
          clearCart();
          setIsSubmitting(false);
          return;
        } else {
          setNotificationMsg(
            `${t.ticketSentNotification} (#${newOrder.orderNumber})`
          );
          setTimeout(() => setNotificationMsg(null), 2500);
        }
      }

      // 3. Clear cart for the next order
      clearCart();
    } catch (err) {
      console.error('Erreur validation commande:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryPrint = async () => {
    if (!printFailureOrder) return;

    const res = await ThermalPrinterService.printOrder(printFailureOrder);

    if (res.success) {
      setPrintFailureOrder(null);
      setNotificationMsg(
        `${t.ticketSentNotification} (#${printFailureOrder.orderNumber})`
      );
      setTimeout(() => setNotificationMsg(null), 2500);
    } else {
      setPrintErrorMessage(
        res.error || 'Nouvel échec de connexion à la tête thermique.'
      );
    }
  };

  return (
    <div className="flex-1 flex h-full w-full overflow-hidden bg-zinc-950">
      {/* Toast Notification */}
      {notificationMsg && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-zinc-950 font-black text-xs px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4">
          <CheckCircle className="w-4 h-4 stroke-[3]" />
          <span>{notificationMsg}</span>
        </div>
      )}

      {/* LEFT / CENTER: Categories & Product Selection */}
      <div className="flex-1 flex flex-col min-w-0 h-full border-r border-zinc-800/80 overflow-hidden">
        {/* Top bar */}
        <div className="px-3.5 py-2.5 bg-zinc-900/40 border-b border-zinc-800/80 flex items-center justify-between gap-3 shrink-0">
          <div
            className={`flex items-center gap-2 text-sm font-bold text-white min-w-0 transition-all ${
              isSidebarHidden ? 'ps-24' : ''
            }`}
          >
            <span className="text-emerald-400 font-display truncate">
              {t.catalogTitle}
            </span>
            <span className="text-zinc-500 font-normal text-xs shrink-0 hidden sm:inline">
              ({productsList.length} {t.availableArticles} • {categoriesList.length}{' '}
              {isArabic ? 'أصناف' : 'catégories'})
            </span>
          </div>

          <div className="relative w-64 lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchProductPlaceholder}
              className="w-full bg-zinc-900 border border-zinc-700/80 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Category tiles */}
        {!selectedCategoryId && !searchQuery.trim() ? (
          <div className="flex-1 overflow-y-auto p-3.5 grid grid-cols-3 lg:grid-cols-5 gap-2.5 content-start">
            {categoriesList.map((cat) => {
              const count = productsList.filter(
                (p) => p.categoryId === cat.id
              ).length;

              const emojiMap: Record<string, string> = {
                tacos: '🌮',
                plats: '🍽️',
                chika: '🍗',
                panini: '🥪',
                pasticcio: '🍝',
                gratine: '🧀',
                hamburger: '🍔',
                salade: '🥗',
                boissons: '🥤',
                menus: '✨',
                'extra-box': '📦',
                sandwich: '🥖',
                pizza: '🍕',
              };

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(cat.id);
                    setSearchQuery('');
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 min-h-[7.5rem] bg-zinc-900 hover:bg-zinc-800 active:scale-95 border border-zinc-800 hover:border-emerald-500/60 rounded-2xl p-3 transition-all duration-150 shadow-md cursor-pointer"
                >
                  <span className="text-4xl leading-none">
                    {emojiMap[cat.id] || cat.icon || '🍴'}
                  </span>
                  <span className="font-display font-black text-sm md:text-base text-white uppercase tracking-wide text-center">
                    {cat.name}
                  </span>
                  <span className="text-[11px] text-zinc-400 font-mono">
                    {count} {t.availableArticles}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="px-3.5 py-1.5 bg-zinc-900/30 flex items-center justify-between border-b border-zinc-800/40 text-xs shrink-0">
              <div className="text-zinc-400 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(null);
                    setSearchQuery('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-bold text-xs cursor-pointer hover:bg-emerald-400 transition-colors"
                >
                  ← {isArabic ? 'رجوع' : 'Retour'}
                </button>
                <span>
                  {t.displayingCategory}{' '}
                  <strong className="text-white">
                    {searchQuery
                      ? `"${searchQuery}"`
                      : categoriesList.find(
                          (c) => c.id === selectedCategoryId
                        )?.name}
                  </strong>
                </span>
              </div>
              <div className="text-zinc-400 font-mono text-[11px]">
                {currentCategoryProducts.length} {t.availableArticles}
              </div>
            </div>

            {/* Products grid */}
            <div className="flex-1 overflow-y-auto p-3.5 grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 content-start">
              {currentCategoryProducts.map((product) => {
                const image =
                  (product as { image?: string }).image ||
                  getProductImage(product.categoryId, product.name);
                const fritesOption = product.extras?.find(
                  (e) => e.id === 'extra-frites'
                );

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleProductClick(product)}
                    className="group flex flex-col bg-zinc-900 hover:bg-zinc-850 active:scale-95 border border-zinc-800 hover:border-emerald-500/60 rounded-2xl text-left transition-all duration-150 shadow-md overflow-hidden cursor-pointer"
                  >
                    <div className="relative w-full h-28 md:h-32 bg-zinc-800 overflow-hidden">
                      <img
                        src={image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      {product.hasSizes && (
                        <span className="absolute top-2 right-2 text-[10px] bg-white/90 text-zinc-100 px-1.5 py-0.5 rounded font-mono font-bold shadow">
                          S / G
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col flex-1 p-2.5 gap-1">
                      <div className="font-bold text-xs md:text-sm text-zinc-100 group-hover:text-emerald-300 transition-colors line-clamp-2 leading-snug">
                        {product.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 min-h-[1rem]">
                        {fritesOption
                          ? `+ ${isArabic ? 'فريت' : 'Frites'} (${fritesOption.price} DH)`
                          : ''}
                      </div>

                      <div className="flex items-end justify-between pt-1.5 border-t border-zinc-800/60 mt-auto w-full">
                        <div className="flex items-baseline gap-1">
                          <span className="text-lg md:text-xl font-black text-emerald-400 font-display">
                            {product.basePrice}
                          </span>
                          <span className="text-xs font-bold text-emerald-500">
                            DH
                          </span>
                        </div>
                        <div className="w-7 h-7 md:w-8 md:h-8 rounded-xl bg-zinc-800 group-hover:bg-emerald-500 group-hover:text-zinc-950 text-zinc-300 flex items-center justify-center transition-all shadow-xs">
                          <Plus className="w-4 h-4 stroke-[3]" />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}

              {currentCategoryProducts.length === 0 && (
                <div className="col-span-full py-16 text-center text-zinc-500">
                  {t.noProductsFound}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* RIGHT SIDE: ORDER CART */}
      <div className="w-[330px] md:w-[350px] lg:w-[380px] xl:w-[410px] max-w-[38%] min-w-[310px] bg-zinc-900 border-l border-zinc-800 flex flex-col h-full shrink-0 select-none shadow-2xl overflow-hidden">
        <div className="px-3 py-2 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <h2 className="font-bold text-white text-sm lg:text-base">
              {t.cartTitle}
            </h2>
            <span className="text-[11px] font-mono bg-emerald-950/90 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-800/50 font-bold">
              {cartItems.reduce((acc, i) => acc + i.quantity, 0)}{' '}
              {t.articlesCount}
            </span>
          </div>

          {cartItems.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 hover:bg-rose-500/10 px-2 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.clearCart}</span>
            </button>
          )}
        </div>

        {/* Order type selector */}
        <div className="p-2.5 bg-zinc-950/70 border-b border-zinc-800 shrink-0 space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setOrderType('sur_place')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                orderType === 'sur_place'
                  ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800/80 hover:bg-zinc-850'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.orderTypeSurPlace}</span>
            </button>

            <button
              type="button"
              onClick={() => setOrderType('a_emporter')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                orderType === 'a_emporter'
                  ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800/80 hover:bg-zinc-850'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.orderTypeAEmporter}</span>
            </button>

            <button
              type="button"
              onClick={() => setOrderType('livraison')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                orderType === 'livraison'
                  ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800/80 hover:bg-zinc-850'
              }`}
            >
              <Bike className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.orderTypeLivraison}</span>
            </button>
          </div>

          {orderType === 'sur_place' && (
            <div className="flex items-center justify-between gap-2 bg-zinc-900/90 px-2.5 py-1.5 rounded-xl border border-zinc-800/90 text-xs">
              <div className="flex items-center gap-1.5 text-zinc-400 font-medium">
                <UtensilsCrossed className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t.tableLabel}</span>
              </div>
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="bg-zinc-950 text-emerald-400 font-bold text-xs rounded-lg px-2.5 py-1 border border-zinc-700/80 focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {tablesList.map((tbl) => (
                  <option key={tbl} value={tbl}>
                    {tbl}
                  </option>
                ))}
              </select>
            </div>
          )}

          {orderType === 'livraison' && (
            <div className="bg-zinc-900/90 p-2 rounded-xl border border-zinc-800/90 text-xs space-y-1.5">
              <div className="text-[11px] text-zinc-400 px-0.5">
                {t.deliveryFeeLabel}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {deliveryFeeOptions.map((fee) => (
                  <button
                    key={fee}
                    type="button"
                    onClick={() => setDeliveryFee(fee)}
                    className={`py-2 rounded-lg text-sm font-black font-mono transition-all cursor-pointer ${
                      deliveryFee === fee
                        ? 'bg-emerald-500 text-zinc-950 shadow-md shadow-emerald-500/20'
                        : 'bg-zinc-950 text-zinc-300 border border-zinc-700/80 hover:text-white hover:bg-zinc-850'
                    }`}
                  >
                    {fee} DH
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto min-h-0 p-2 space-y-1.5 custom-scrollbar">
          {cartItems.map((item) => {
            const supp = Number(item.customSupplement ?? 0);

            return (
              <div
                key={item.cartItemId}
                className="bg-zinc-950/70 hover:bg-zinc-950 border border-zinc-800/80 rounded-xl p-2 flex items-start justify-between gap-2 shadow-xs transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-xs text-white truncate leading-tight">
                    {item.productName}
                    {item.options?.size && (
                      <span className="text-[10px] text-zinc-400 font-normal ml-1">
                        ({item.options.size})
                      </span>
                    )}
                    {item.options?.extras && item.options.extras.length > 0 && (
                      <span className="text-[10px] text-zinc-400 font-normal ml-1">
                        (+{item.options.extras.map((e) => e.name).join(', ')})
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                    {item.unitPrice} DH / u
                  </div>

                  <div className="flex items-center gap-1 mt-1">
                    <button
                      type="button"
                      onClick={() => openSupplementKeypad(item.cartItemId)}
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border cursor-pointer transition-colors ${
                        supp > 0
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 hover:bg-amber-500/30'
                          : 'bg-zinc-900 text-zinc-400 border-zinc-700/80 hover:text-amber-300 hover:border-amber-500/40'
                      }`}
                      title={
                        isArabic ? 'إضافة مبلغ حر' : 'Ajouter un supplément libre'
                      }
                    >
                      <Coins className="w-2.5 h-2.5 inline mr-0.5" />
                      {supp > 0
                        ? `+ Supplément ${supp.toFixed(2)} DH`
                        : isArabic
                          ? '+ إضافة'
                          : '+ Supplément'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <div className="flex items-center gap-1 bg-zinc-900 p-0.5 rounded-lg border border-zinc-800">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartItemId, -1)}
                      className="w-5 h-5 rounded flex items-center justify-center bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 active:scale-95 cursor-pointer"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                    <span className="w-5 text-center font-bold text-xs text-white font-mono">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartItemId, 1)}
                      className="w-5 h-5 rounded flex items-center justify-center bg-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-700 active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[55px]">
                    <div className="font-bold text-xs text-emerald-400 font-display">
                      {item.total.toFixed(2)} DH
                    </div>
                    <button
                      onClick={() => removeCartItem(item.cartItemId)}
                      className="text-[10px] text-zinc-500 hover:text-rose-400 cursor-pointer"
                    >
                      {isArabic ? 'حذف' : 'Suppr.'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {cartItems.length === 0 && (
            <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-zinc-500 text-xs p-4 text-center">
              <ShoppingBag className="w-7 h-7 stroke-[1.5] mb-1.5 opacity-40 text-emerald-400" />
              <span className="font-medium">{t.emptyCartTitle}</span>
              <span className="text-[10px] text-zinc-600 mt-0.5">
                {t.emptyCartSubtitle}
              </span>
            </div>
          )}
        </div>

        {/* Payment methods and totals */}
        <div className="shrink-0 bg-zinc-950 border-t border-zinc-800/90 p-2.5 space-y-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setPayByCredit(false)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                !payByCredit
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              {isArabic ? 'نقداً' : 'Espèces'}
            </button>

            <button
              type="button"
              onClick={() => setPayByCredit(true)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                payByCredit
                  ? 'bg-amber-500 text-zinc-950 border-amber-400'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              {isArabic ? 'كريدي' : 'Crédit'}
            </button>

            <button
              type="button"
              onClick={() => setShowCreditScreen(true)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-zinc-900 text-zinc-300 border border-zinc-800 hover:text-amber-400 cursor-pointer"
              title={isArabic ? 'ديون الزبائن' : 'Crédits clients'}
            >
              <BookUser className="w-4 h-4" />
            </button>
          </div>

          {/* Credit customer selector */}
          {payByCredit && (
            <div className="p-2 bg-amber-950/30 rounded-xl border border-amber-800/50 text-xs space-y-1.5">
              <div className="flex gap-1.5">
                <select
                  value={creditCustomerId}
                  onChange={(e) => setCreditCustomerId(e.target.value)}
                  className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-white"
                >
                  <option value="">
                    {isArabic ? 'اختر الزبون' : 'Choisir le client'}
                  </option>
                  {creditCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.phone ? ` - ${c.phone}` : ''}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowNewCustomer((v) => !v)}
                  className="px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400 cursor-pointer"
                  title={isArabic ? 'زبون جديد' : 'Nouveau client'}
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              </div>

              {showNewCustomer && (
                <div className="flex gap-1.5">
                  <input
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    placeholder={isArabic ? 'الاسم' : 'Nom'}
                    className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-500"
                  />
                  <input
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder={isArabic ? 'الهاتف' : 'Tél.'}
                    inputMode="tel"
                    className="w-24 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-xs text-white placeholder-zinc-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddCreditCustomer}
                    className="px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              )}

              {selectedCreditCustomer ? (
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300 pt-0.5">
                  <span>
                    {isArabic ? 'دينه الحالي:' : 'Dette actuelle :'}{' '}
                    {creditBalanceBefore} DH
                  </span>
                  <span className="text-amber-400 font-bold">
                    →{' '}
                    {Math.round((creditBalanceBefore + finalTotal) * 100) /
                      100}{' '}
                    DH
                  </span>
                </div>
              ) : (
                <div className="text-[10px] text-amber-300/80 text-center">
                  {isArabic
                    ? 'يجب اختيار الزبون لتسجيل الكريدي'
                    : 'Choisissez un client pour enregistrer le crédit'}
                </div>
              )}
            </div>
          )}

          {/* Cash calculator */}
          {cartItems.length > 0 && !payByCredit && (
            <div className="p-2 bg-zinc-900/90 rounded-xl border border-zinc-800/90 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] text-zinc-400 truncate">
                  {t.amountReceivedLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveKeypad('cash')}
                  className="bg-zinc-950 hover:bg-zinc-850 text-white font-mono font-black text-xs px-2.5 py-1 rounded-lg border border-zinc-700/80 flex items-center gap-1.5 cursor-pointer"
                >
                  <Hash className="w-3 h-3 text-emerald-400" />
                  <span>
                    {cashTendered
                      ? `${cashTendered} DH`
                      : isArabic
                        ? 'إدخال المبلغ'
                        : 'Saisir'}
                  </span>
                </button>
              </div>

              <div className="flex gap-1 justify-end">
                {[50, 100, 200].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashTendered(String(amt))}
                    className="text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-1.5 py-0.5 rounded font-mono font-bold cursor-pointer"
                  >
                    +{amt}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCashTendered(String(finalTotal))}
                  className="text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800/70 px-1.5 py-0.5 rounded font-bold cursor-pointer hover:bg-emerald-900/60"
                >
                  {isArabic ? 'بالضبط' : 'Exact'}
                </button>
              </div>

              {numericTendered >= finalTotal && numericTendered > 0 && (
                <div className="flex items-center justify-between pt-1 border-t border-zinc-800/80 text-emerald-400 font-bold text-xs">
                  <span className="text-[11px]">{t.changeDueLabel}</span>
                  <span className="font-mono text-sm font-black">
                    {changeDue.toFixed(2)} DH
                  </span>
                </div>
              )}

              {isCashInsufficient && (
                <div className="text-rose-400 text-[10px] font-bold text-center pt-0.5">
                  ⚠️ {t.insufficientAmount} ({finalTotal} DH)
                </div>
              )}
            </div>
          )}

          {/* DAILY EXTRA AMOUNT - separate from the order */}
          <div className="p-2 bg-zinc-900/90 rounded-xl border border-amber-800/50 space-y-1.5">
            <label
              htmlFor="daily-extra-amount"
              className="block text-xs font-bold text-amber-300"
            >
              {isArabic
                ? 'المبلغ الإضافي ديال النهار'
                : 'Montant supplémentaire du jour'}
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveKeypad('dailyExtra')}
                className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white font-mono text-left"
              >
                {extraAmountInput || '0'} DH
              </button>

              <button
                type="button"
                onClick={handleSaveExtraAmount}
                className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold whitespace-nowrap"
              >
                {isArabic ? 'حفظ' : 'Enregistrer'}
              </button>
            </div>

            {extraAmountMessage && (
              <p
                className={`text-[11px] ${
                  extraAmountSaved ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {extraAmountMessage}
              </p>
            )}

            <p className="text-[10px] text-zinc-500">
              {isArabic
                ? 'هاد المبلغ كيتسجل فالتقرير اليومي وما كيتزادش لثمن الطلبية.'
                : 'Ce montant est séparé des commandes et sera ajouté au rapport journalier.'}
            </p>
          </div>

          {/* Order totals - extra amount is not included here */}
          <div className="pt-1.5 border-t border-zinc-800/80 text-xs space-y-0.5">
            {orderType === 'livraison' && (
              <div className="flex justify-between text-zinc-400 text-[11px] font-mono">
                <span>
                  {t.subtotalArticles}: {subtotal.toFixed(2)} DH
                </span>
                <span>
                  {t.deliveryFeeLabel}: {deliveryFee} DH
                </span>
              </div>
            )}

            <div className="flex justify-between items-baseline text-white font-bold">
              <span className="text-xs uppercase tracking-wider font-semibold text-zinc-300">
                {t.totalToPay}
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-emerald-400 font-display">
                  {finalTotal.toFixed(2)}
                </span>
                <span className="text-xs font-bold text-emerald-500">DH</span>
              </div>
            </div>
          </div>

          {/* Order action buttons */}
          <div className="space-y-1.5 pt-0.5">
            <button
              type="button"
              disabled={
                cartItems.length === 0 ||
                isSubmitting ||
                isCashInsufficient ||
                isCreditMissing
              }
              onClick={() => handleValidateAndPrint(true)}
              className="w-full py-3 px-3 rounded-xl font-extrabold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-30 disabled:pointer-events-none transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-98 text-sm uppercase tracking-wide cursor-pointer"
            >
              <Printer className="w-4 h-4 stroke-[2.5]" />
              <span>{t.btnValidateAndPrint}</span>
            </button>

            <button
              type="button"
              disabled={
                cartItems.length === 0 ||
                isSubmitting ||
                isCashInsufficient ||
                isCreditMissing
              }
              onClick={() => handleValidateAndPrint(false)}
              className="w-full py-1.5 px-2 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-850 disabled:opacity-30 disabled:pointer-events-none border border-zinc-800/80 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              <span>{t.btnValidateWithoutPrint}</span>
            </button>
          </div>
        </div>
      </div>

      {showCreditScreen && (
        <CreditView
          onClose={() => {
            setShowCreditScreen(false);
            setCreditCustomers(credit.getCustomers());
          }}
          onChanged={() => setCreditCustomers(credit.getCustomers())}
        />
      )}

      {/* Cash keypad - restored */}
      {activeKeypad === 'cash' && (
        <NumericKeypad
          title={t.amountReceivedLabel || (isArabic ? 'المبلغ المستلم' : 'Montant reçu')}
          unit="DH"
          value={cashTendered}
          onValueChange={(val) => setCashTendered(val)}
          onValidate={() => {
            setActiveKeypad(null);
          }}
          onClose={() => setActiveKeypad(null)}
          isArabic={isArabic}
        />
      )}

      {/* Daily extra amount keypad */}
      {activeKeypad === 'dailyExtra' && (
        <NumericKeypad
          title={
            isArabic
              ? 'المبلغ الإضافي ديال النهار'
              : 'Montant supplémentaire du jour'
          }
          unit="DH"
          value={extraAmountInput}
          allowDecimals
          onValueChange={(val) => {
            setExtraAmountInput(val);
            setExtraAmountMessage('');
            setExtraAmountSaved(false);
          }}
          onValidate={handleValidateDailyExtraAmount}
          onClose={() => setActiveKeypad(null)}
          isArabic={isArabic}
        />
      )}

      {/* Free supplement keypad */}
      {supplementTarget && (
        <NumericKeypad
          title={isArabic ? 'إضافة مبلغ حر' : 'Supplément libre'}
          unit="DH"
          value={supplementValue}
          onValueChange={(val) => setSupplementValue(val)}
          onValidate={validateSupplement}
          onClose={closeSupplementKeypad}
          isArabic={isArabic}
        />
      )}

      {/* Product options modal */}
      {productForOptions && (
        <ProductOptionsModal
          product={productForOptions}
          onClose={() => setProductForOptions(null)}
          onConfirm={(options, unitPrice) => {
            addProductDirect(productForOptions, options, unitPrice);
            setProductForOptions(null);
          }}
        />
      )}

      {/* Print failure modal */}
      {printFailureOrder && (
        <PrintFailureModal
          order={printFailureOrder}
          errorMessage={printErrorMessage}
          onRetry={handleRetryPrint}
          onPrintLater={() => setPrintFailureOrder(null)}
        />
      )}
    </div>
  );
};
