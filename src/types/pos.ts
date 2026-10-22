export type OrderType = 'livraison' | 'a_emporter' | 'sur_place';
export type PaymentMethod = 'especes' | 'carte' | 'virement' | 'credit';
export type OrderStatus = 'validee' | 'en_cours' | 'livree' | 'annulee';

export const DELIVERY_LOCATIONS = [
  'دار بوبكر',
  'تدوارت',
  'تماعيت',
  'تكاديرت',
  'دراركة',
  'تيكيوين',
] as const;

export type DeliveryLocation = (typeof DELIVERY_LOCATIONS)[number];

export interface ProductCustomization {
  basePrice?: number;
  hasFrites?: boolean;
  fritesPrice?: number;
  sizes?: { id: 'S' | 'G'; price: number }[];
}

export interface CartItemOption {
  size?: 'S' | 'G';
  extras: { id: string; name: string; price: number }[];
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  productName: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  options: CartItemOption;
  total: number;
  /** Montant libre ajouté à ce produit (ex: +5 DH). Non multiplié par la quantité. */
  customSupplement?: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  selectedSize?: 'S' | 'G';
  selectedOptions?: string[];
  extras?: string[];
  /** Montant libre ajouté à ce produit (ex: +5 DH). Non multiplié par la quantité. */
  customSupplement?: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  orderNumberSeq: number;
  createdAt: string;
  businessDate: string;
  orderType: OrderType;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  total: number;
  amountReceived?: number;
  changeReturned?: number;
  customerName?: string;
  customerPhone?: string;
  customerId?: string;
  deliveryAddress?: string;
  deliveryLocation?: string;
  tableNumber?: string;
  items: OrderItem[];
  printed: boolean;
  notes?: string;
}

// ---------- Crédit (client pays later) ----------
export interface Customer {
  id: string;
  name: string;
  phone?: string;
  createdAt: string;
}

export interface CreditPayment {
  id: string;
  customerId: string;
  amount: number;
  createdAt: string;
  businessDate: string;
  note?: string;
}

export interface PrinterSettings {
  printerName: string;
  paperSize: '58mm' | '80mm';
  copies: number;
  autoPrint: boolean;
  restaurantName: string;
  restaurantPhone: string;
  restaurantAddress: string;
  ticketFooterMessage: string;
  landscapeLivraison: boolean;
  printerConnected: boolean;
}

/** الكمية المباعة من منتوج واحد حسب نوع الطلب */
export interface DailyProductQuantity {
  productId: string;
  productName: string;
  livraison: number;
  aEmporter: number;
  surPlace: number;
}

/** تقرير اليوم */
export interface DailyReport {
  businessDate: string;
  livraison: {
    count: number;
    subtotal: number;
    deliveryFees: number;
    total: number;
  };
  aEmporter: {
    count: number;
    total: number;
  };
  surPlace: {
    count: number;
    total: number;
  };
  /** المبلغ الإضافي المسجل لهذا اليوم، منفصل عن مبيعات المنتجات */
  extraAmount?: number;
  /** كميات جميع المنتجات المباعة حسب نوع الطلب */
  productQuantities?: DailyProductQuantity[];
  totalGeneral: number;
  paymentBreakdown: {
    especes: number;
    carte: number;
    virement: number;
    credit?: number;
  };
  creditCollected?: number;
  ordersCount: number;
}
