export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
}

export interface Product {
  id: number;
  categoryId: number;
  categoryName?: string;
  categorySlug?: string;
  slug: string;
  name: string;
  description: string;
  ingredients: string;
  price: number;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  imageFocus: string;
  stockQty: number;
  isAvailable: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  variantTag: string;
  hasTempOption: boolean;
  hasSugarOption: boolean;
  hasIceOption: boolean;
  hasReheatOption: boolean;
  hasSpicyOption: boolean;
  pairingSlug: string;
}

export interface Addon {
  id: number;
  name: string;
  categoryScope: string;
  price: number;
  isAvailable: boolean;
}

export interface Bundle {
  id: number;
  name: string;
  description: string;
  itemsSummary: string;
  originalPrice: number;
  bundlePrice: number;
  imageUrl: string;
  isActive: boolean;
}

export interface Promotion {
  id: number;
  code: string;
  title: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minPurchase: number;
  maxDiscount: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  usageCount: number;
}

export interface Review {
  id: number;
  productId: number | null;
  customerName: string;
  customerRole: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  role: 'admin' | 'customer';
  totalOrders?: number;
  totalSpent?: number;
  createdAt?: string;
}

export interface CustomizationSelection {
  temperature?: 'Hot' | 'Iced';
  sugarLevel?: '100%' | '70%' | '50%' | 'No Sugar';
  iceLevel?: 'Normal Ice' | 'Less Ice' | 'No Ice';
  serving?: 'Warm / Reheat' | 'Room Temp';
  spicyLevel?: 'Original' | 'Sedang' | 'Pedas';
}

export interface SelectedAddon {
  id: number;
  name: string;
  price: number;
}

export interface CartItem {
  key: string;
  productId?: number | null;
  bundleId?: number | null;
  itemName: string;
  categoryName: string;
  unitPrice: number;
  qty: number;
  imageUrl: string;
  imageFocus?: string;
  customization: CustomizationSelection;
  addons: SelectedAddon[];
  note: string;
}

export interface OrderItem {
  id?: number;
  productId?: number | null;
  bundleId?: number | null;
  itemName: string;
  categoryName: string;
  qty: number;
  unitPrice: number;
  addonTotal: number;
  lineTotal: number;
  customizationText: string;
  note: string;
}

export type OrderType = 'dine_in' | 'takeaway' | 'delivery';
export type PaymentMethod = 'va_bank' | 'qris' | 'cod_cashier';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';
export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export interface Order {
  id: number;
  orderCode: string;
  trackingNumber: string;
  queueNumber: string;
  userUid: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: OrderType;
  tableNumber: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingNotes: string;
  courierName: string;
  trackingUrl: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  serviceFee: number;
  totalAmount: number;
  promoCode: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface AnalyticsSummary {
  todayRevenue: number;
  monthRevenue: number;
  totalOrders: number;
  activeProducts: number;
  totalCustomers: number;
  totalItemsSold: number;
  avgOrderValue: number;
  retentionRate: number;
  dailySales: Array<{ date: string; revenue: number; orders: number }>;
  monthlySales: Array<{ month: string; revenue: number; orders: number }>;
  categoryPerformance: Array<{ category: string; revenue: number; qty: number }>;
  topProducts: Array<{ name: string; category: string; qty: number; revenue: number }>;
  peakHours: Array<{ hour: string; orders: number }>;
}
