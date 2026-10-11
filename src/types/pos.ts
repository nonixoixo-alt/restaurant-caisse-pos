export type OrderType = 'livraison' | 'a_emporter' | 'sur_place';
export type PaymentMethod = 'especes' | 'carte' | 'virement';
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
}

export interface Order {
  id: string;
  orderNumber: string; // e.g. '#001'
  orderNumberSeq: number;
  createdAt: string; // ISO format
  businessDate: string; // YYYY-MM-DD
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
  deliveryAddress?: string; // used for Lieu / Zone
  deliveryLocation?: string; // e.g. 'دراركة'
  tableNumber?: string;
  items: OrderItem[];
  printed: boolean;
  notes?: string;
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
  printerConnected: boolean; // toggle or detected state
}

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
  totalGeneral: number;
  paymentBreakdown: {
    especes: number;
    carte: number;
    virement: number;
  };
  ordersCount: number;
}
