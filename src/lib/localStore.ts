import type {
  Addon,
  AnalyticsSummary,
  Bundle,
  Category,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  Product,
  Promotion,
  Review,
  UserProfile,
} from '../types.ts';
import {
  createSeedOrders,
  createSeedReviews,
  SEED_ADDONS,
  SEED_BUNDLES,
  SEED_CATEGORIES,
  SEED_CUSTOMERS,
  SEED_PRODUCTS,
  SEED_PROMOTIONS,
} from '../data/localSeed.ts';
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD, SERVICE_FEE_DINE_IN } from './constants.ts';

export const LOCAL_STORE_KEY = 'tasty_pastry_store_v2';
export const LOCAL_STORE_EVENT = 'tasty_pastry_store_updated';
const ADMIN_EMAILS = new Set(['sitinazua464@gmail.com']);

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}

interface LocalStoreState {
  categories: Category[];
  products: Product[];
  addons: Addon[];
  bundles: Bundle[];
  promotions: Promotion[];
  reviews: Review[];
  profiles: UserProfile[];
  orders: Order[];
}

export interface LocalCatalogPayload {
  categories: Category[];
  products: Product[];
  addons: Addon[];
  bundles: Bundle[];
  reviews: Review[];
  activePromotions: Promotion[];
}

let memoryState: LocalStoreState | null = null;

function createInitialState(): LocalStoreState {
  return {
    categories: SEED_CATEGORIES.map((c) => ({ ...c })),
    products: SEED_PRODUCTS.map((p) => ({ ...p })),
    addons: SEED_ADDONS.map((a) => ({ ...a })),
    bundles: SEED_BUNDLES.map((b) => ({ ...b })),
    promotions: SEED_PROMOTIONS.map((pr) => ({ ...pr })),
    reviews: createSeedReviews(),
    profiles: SEED_CUSTOMERS.map((u) => ({ ...u })),
    orders: createSeedOrders(),
  };
}

function readState(): LocalStoreState {
  if (memoryState) return memoryState;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalStoreState>;
      const initial = createInitialState();
      memoryState = {
        categories:
          Array.isArray(parsed.categories) && parsed.categories.length > 0
            ? parsed.categories
            : initial.categories,
        products:
          Array.isArray(parsed.products) && parsed.products.length > 0
            ? parsed.products
            : initial.products,
        addons: Array.isArray(parsed.addons) ? parsed.addons : initial.addons,
        bundles: Array.isArray(parsed.bundles) ? parsed.bundles : initial.bundles,
        promotions: Array.isArray(parsed.promotions) ? parsed.promotions : initial.promotions,
        reviews:
          Array.isArray(parsed.reviews) && parsed.reviews.length > 0
            ? parsed.reviews
            : initial.reviews,
        profiles: Array.isArray(parsed.profiles) ? parsed.profiles : initial.profiles,
        orders: Array.isArray(parsed.orders) ? parsed.orders : initial.orders,
      };
      return memoryState;
    }
  } catch {
    // localStorage may be unavailable in private browsing or restricted contexts
  }
  memoryState = createInitialState();
  writeState(memoryState, false);
  return memoryState;
}

function writeState(state: LocalStoreState, notify = true): void {
  memoryState = state;
  try {
    window.localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors; in-memory state stays intact
  }
  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(LOCAL_STORE_EVENT));
  }
}

export function refreshStateFromStorage(): void {
  memoryState = null;
  readState();
}

function nextId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `menu-${Date.now()}`
  );
}

function formatDateYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function formatDateShort(date: Date): string {
  const y = String(date.getFullYear()).slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function randomCode(len = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function enrichProducts(products: Product[], categories: Category[]): Product[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  return products.map((p) => {
    const cat = catMap.get(p.categoryId);
    return {
      ...p,
      categoryName: cat?.name || p.categoryName || 'Menu',
      categorySlug: cat?.slug || p.categorySlug || 'all',
    };
  });
}

export function getLocalCatalog(): LocalCatalogPayload {
  const state = readState();
  const sortedCats = [...state.categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const enrichedProducts = enrichProducts(state.products, sortedCats);
  const todayStr = new Date().toISOString().slice(0, 10);
  const activePromotions = state.promotions.filter(
    (pr) => pr.isActive && pr.validFrom <= todayStr && pr.validUntil >= todayStr,
  );
  return {
    categories: sortedCats,
    products: enrichedProducts,
    addons: [...state.addons],
    bundles: [...state.bundles],
    reviews: [...state.reviews],
    activePromotions,
  };
}

export function validateLocalPromotion(
  codeRaw: string,
  subtotal: number,
):
  | {
      ok: true;
      code: string;
      title: string;
      discountAmount: number;
    }
  | {
      ok: false;
      error: string;
    } {
  const state = readState();
  const code = codeRaw.trim().toUpperCase();
  if (!code) {
    return { ok: false, error: 'Masukkan kode voucher terlebih dahulu.' };
  }
  const promo = state.promotions.find((p) => p.code.toUpperCase() === code);
  if (!promo || !promo.isActive) {
    return { ok: false, error: 'Kode voucher tidak ditemukan atau sudah tidak aktif.' };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (promo.validFrom > todayStr || promo.validUntil < todayStr) {
    return { ok: false, error: 'Masa berlaku voucher sudah berakhir.' };
  }
  if (subtotal < promo.minPurchase) {
    return {
      ok: false,
      error: `Minimal belanja Rp ${promo.minPurchase.toLocaleString('id-ID')} untuk kode ${promo.code}.`,
    };
  }
  let discountAmount = 0;
  if (promo.discountType === 'percent') {
    discountAmount = Math.round((subtotal * promo.discountValue) / 100);
    if (promo.maxDiscount > 0) {
      discountAmount = Math.min(discountAmount, promo.maxDiscount);
    }
  } else {
    discountAmount = promo.discountValue;
  }
  discountAmount = Math.min(discountAmount, subtotal);
  return {
    ok: true,
    code: promo.code,
    title: promo.title,
    discountAmount,
  };
}

export interface CreateLocalOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: OrderType;
  tableNumber: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingNotes: string;
  paymentMethod: PaymentMethod;
  promoCode: string;
  userUid: string | null;
  items: Array<{
    productId?: number | null;
    bundleId?: number | null;
    qty: number;
    customizationText: string;
    addonIds: number[];
    note: string;
  }>;
}

export function createLocalOrder(
  input: CreateLocalOrderInput,
): { ok: true; order: Order } | { ok: false; error: string } {
  const state = readState();
  if (!input.items.length) {
    return { ok: false, error: 'Keranjang masih kosong.' };
  }

  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const productMap = new Map(state.products.map((p) => [p.id, p]));
  const bundleMap = new Map(state.bundles.map((b) => [b.id, b]));
  const addonMap = new Map(state.addons.map((a) => [a.id, a]));

  const stockAdjust = new Map<number, number>();
  const resolvedItems: OrderItem[] = [];
  let subtotal = 0;

  for (let i = 0; i < input.items.length; i++) {
    const req = input.items[i];
    const qty = Math.max(1, Math.floor(req.qty || 1));

    if (req.bundleId) {
      const bundle = bundleMap.get(req.bundleId);
      if (!bundle || !bundle.isActive) {
        return { ok: false, error: 'Salah satu paket bundling sudah tidak tersedia.' };
      }
      const lineTotal = bundle.bundlePrice * qty;
      subtotal += lineTotal;
      resolvedItems.push({
        id: i + 1,
        bundleId: bundle.id,
        itemName: `Paket ${bundle.name}`,
        categoryName: 'Bundling',
        qty,
        unitPrice: bundle.bundlePrice,
        addonTotal: 0,
        lineTotal,
        customizationText: req.customizationText || bundle.itemsSummary,
        note: req.note || '',
      });
      continue;
    }

    if (req.productId) {
      const product = productMap.get(req.productId);
      if (!product || !product.isAvailable) {
        return { ok: false, error: 'Salah satu menu yang dipilih sedang habis.' };
      }
      const usedQty = (stockAdjust.get(product.id) ?? 0) + qty;
      if (product.stockQty < usedQty) {
        return {
          ok: false,
          error: `Stok ${product.name} tersisa ${product.stockQty} porsi.`,
        };
      }
      stockAdjust.set(product.id, usedQty);

      const selectedAddons = (req.addonIds || [])
        .map((id) => addonMap.get(id))
        .filter((a): a is Addon => Boolean(a && a.isAvailable));
      const addonTotal = selectedAddons.reduce((s, a) => s + a.price, 0);
      const lineTotal = (product.price + addonTotal) * qty;
      subtotal += lineTotal;
      const cat = catMap.get(product.categoryId);

      resolvedItems.push({
        id: i + 1,
        productId: product.id,
        itemName: product.name,
        categoryName: cat?.name || 'Menu',
        qty,
        unitPrice: product.price,
        addonTotal,
        lineTotal,
        customizationText: req.customizationText || '',
        note: req.note || '',
      });
    }
  }

  if (resolvedItems.length === 0) {
    return { ok: false, error: 'Tidak ada item valid di keranjang.' };
  }

  let discountAmount = 0;
  let appliedPromoCode = '';
  if (input.promoCode.trim()) {
    const promoRes = validateLocalPromotion(input.promoCode, subtotal);
    if (promoRes.ok) {
      discountAmount = promoRes.discountAmount;
      appliedPromoCode = promoRes.code;
    }
  }

  const deliveryFee =
    input.orderType === 'delivery'
      ? subtotal >= FREE_DELIVERY_THRESHOLD
        ? 0
        : DELIVERY_FEE
      : 0;
  const serviceFee = input.orderType === 'dine_in' ? SERVICE_FEE_DINE_IN : 0;
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee + serviceFee);

  const now = new Date();
  const nextOrderId = nextId(state.orders);
  const seq = String(nextOrderId).padStart(4, '0');
  const queueNum = `A-${String((state.orders.length % 99) + 1).padStart(2, '0')}`;
  const orderCode = `INV/TP/${formatDateYMD(now)}/${seq}`;
  const trackingNumber = `RESI-TP-${formatDateShort(now)}-${randomCode(4)}`;

  const courierName =
    input.orderType === 'delivery'
      ? 'Tasty Express'
      : input.orderType === 'dine_in'
        ? 'Dine-In Service'
        : 'Self Pickup';

  const newOrder: Order = {
    id: nextOrderId,
    orderCode,
    trackingNumber,
    queueNumber: queueNum,
    userUid: input.userUid,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim(),
    customerPhone: input.customerPhone.trim(),
    orderType: input.orderType,
    tableNumber: input.orderType === 'dine_in' ? input.tableNumber.trim() : '',
    shippingAddress: input.orderType === 'delivery' ? input.shippingAddress.trim() : '',
    shippingCity: input.orderType === 'delivery' ? input.shippingCity.trim() : '',
    shippingPostalCode: input.orderType === 'delivery' ? input.shippingPostalCode.trim() : '',
    shippingNotes: input.shippingNotes.trim(),
    courierName,
    trackingUrl:
      input.orderType === 'delivery' ? `https://track.tastypastry.id/${trackingNumber}` : '',
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentMethod === 'cod_cashier' ? 'unpaid' : 'paid',
    orderStatus: input.paymentMethod === 'cod_cashier' ? 'confirmed' : 'preparing',
    subtotal,
    discountAmount,
    deliveryFee,
    serviceFee,
    totalAmount,
    promoCode: appliedPromoCode,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    items: resolvedItems,
  };

  // Update stock and promo usage
  const updatedProducts = state.products.map((p) => {
    const deduct = stockAdjust.get(p.id);
    if (!deduct) return p;
    const stockQty = Math.max(0, p.stockQty - deduct);
    return {
      ...p,
      stockQty,
      isAvailable: stockQty > 0 ? p.isAvailable : false,
    };
  });

  const updatedPromotions = appliedPromoCode
    ? state.promotions.map((pr) =>
        pr.code === appliedPromoCode ? { ...pr, usageCount: pr.usageCount + 1 } : pr,
      )
    : state.promotions;

  writeState({
    ...state,
    products: updatedProducts,
    promotions: updatedPromotions,
    orders: [newOrder, ...state.orders],
  });

  return { ok: true, order: newOrder };
}

export function getLocalMyOrders(uid: string, email?: string | null): Order[] {
  const state = readState();
  const normEmail = (email || '').trim().toLowerCase();
  return [...state.orders]
    .filter(
      (o) =>
        o.userUid === uid ||
        (Boolean(normEmail) && o.customerEmail.trim().toLowerCase() === normEmail),
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function trackLocalOrder(codeRaw: string): Order | null {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return null;
  const state = readState();
  return (
    state.orders.find(
      (o) =>
        o.orderCode.toUpperCase() === code ||
        o.trackingNumber.toUpperCase() === code ||
        o.queueNumber.toUpperCase() === code,
    ) || null
  );
}

/**
 * Auto-provision a profile for every authenticated user.
 * Defaults strictly to role = 'customer' unless email is registered as admin.
 */
export function getOrCreateLocalProfile(user: {
  uid: string;
  email?: string | null;
  displayName?: string | null;
}): UserProfile {
  const state = readState();
  const email = (user.email || '').trim();
  const emailLower = email.toLowerCase();
  const isAdmin = isAdminEmail(emailLower);

  const existing = state.profiles.find(
    (p) => p.uid === user.uid || (Boolean(emailLower) && p.email.toLowerCase() === emailLower),
  );

  if (existing) {
    const resolvedRole: 'admin' | 'customer' = isAdmin ? 'admin' : 'customer';
    const nextName = existing.fullName || user.displayName?.trim() || email.split('@')[0] || 'Pelanggan';
    if (existing.uid !== user.uid || existing.role !== resolvedRole || existing.fullName !== nextName) {
      const updated: UserProfile = {
        ...existing,
        uid: user.uid,
        email: email || existing.email,
        fullName: nextName,
        role: resolvedRole,
      };
      writeState({
        ...state,
        profiles: state.profiles.map((p) => (p.id === existing.id ? updated : p)),
      });
      return updated;
    }
    return existing;
  }

  const newProfile: UserProfile = {
    id: nextId(state.profiles),
    uid: user.uid,
    email,
    fullName: user.displayName?.trim() || email.split('@')[0] || 'Pelanggan',
    phone: '',
    address: '',
    city: 'Jakarta Selatan',
    postalCode: '',
    role: isAdmin ? 'admin' : 'customer',
    createdAt: new Date().toISOString(),
  };
  writeState({ ...state, profiles: [...state.profiles, newProfile] });
  return newProfile;
}

export function updateLocalProfile(
  uid: string,
  patch: Pick<UserProfile, 'fullName' | 'phone' | 'address' | 'city' | 'postalCode'>,
): UserProfile | null {
  const state = readState();
  const idx = state.profiles.findIndex((p) => p.uid === uid);
  if (idx < 0) return null;
  const updated: UserProfile = {
    ...state.profiles[idx],
    fullName: patch.fullName.trim() || state.profiles[idx].fullName,
    phone: patch.phone.trim(),
    address: patch.address.trim(),
    city: patch.city.trim(),
    postalCode: patch.postalCode.trim(),
  };
  const nextProfiles = [...state.profiles];
  nextProfiles[idx] = updated;
  writeState({ ...state, profiles: nextProfiles });
  return updated;
}

// === ADMIN OPERATIONS ===

export function getAdminOrders(): Order[] {
  const state = readState();
  return [...state.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function updateAdminOrder(
  orderId: number,
  patch: {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
    courierName?: string;
    trackingUrl?: string;
  },
): Order | null {
  const state = readState();
  const idx = state.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;
  const updated: Order = {
    ...state.orders[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  const nextOrders = [...state.orders];
  nextOrders[idx] = updated;
  writeState({ ...state, orders: nextOrders });
  return updated;
}

export function getAdminCustomers(): UserProfile[] {
  const state = readState();
  return state.profiles.map((p) => {
    const userOrders = state.orders.filter(
      (o) =>
        o.orderStatus !== 'cancelled' &&
        (o.userUid === p.uid ||
          (p.email && o.customerEmail.toLowerCase() === p.email.toLowerCase())),
    );
    const totalSpent = userOrders.reduce((s, o) => s + o.totalAmount, 0);
    return {
      ...p,
      totalOrders: userOrders.length,
      totalSpent,
    };
  });
}

export function getAdminPromotions(): Promotion[] {
  const state = readState();
  return [...state.promotions].sort((a, b) => b.id - a.id);
}

export function saveAdminProduct(
  id: number | undefined,
  payload: Omit<Product, 'id' | 'slug' | 'rating' | 'reviewCount' | 'pairingSlug'>,
): Product {
  const state = readState();
  if (id) {
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx >= 0) {
      const updated: Product = {
        ...state.products[idx],
        ...payload,
      };
      const nextProducts = [...state.products];
      nextProducts[idx] = updated;
      writeState({ ...state, products: nextProducts });
      return updated;
    }
  }
  const newProduct: Product = {
    ...payload,
    id: nextId(state.products),
    slug: slugify(payload.name),
    rating: 5.0,
    reviewCount: 0,
    pairingSlug: 'salt-bread-original',
  };
  writeState({ ...state, products: [newProduct, ...state.products] });
  return newProduct;
}

export function toggleAdminProductAvailability(id: number): Product | null {
  const state = readState();
  const idx = state.products.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  const current = state.products[idx];
  const updated: Product = { ...current, isAvailable: !current.isAvailable };
  const nextProducts = [...state.products];
  nextProducts[idx] = updated;
  writeState({ ...state, products: nextProducts });
  return updated;
}

export function deleteAdminProduct(id: number): void {
  const state = readState();
  writeState({ ...state, products: state.products.filter((p) => p.id !== id) });
}

export function addAdminAddon(payload: Omit<Addon, 'id'>): Addon {
  const state = readState();
  const created: Addon = { ...payload, id: nextId(state.addons) };
  writeState({ ...state, addons: [...state.addons, created] });
  return created;
}

export function deleteAdminAddon(id: number): void {
  const state = readState();
  writeState({ ...state, addons: state.addons.filter((a) => a.id !== id) });
}

export function addAdminBundle(payload: Omit<Bundle, 'id'>): Bundle {
  const state = readState();
  const created: Bundle = { ...payload, id: nextId(state.bundles) };
  writeState({ ...state, bundles: [...state.bundles, created] });
  return created;
}

export function deleteAdminBundle(id: number): void {
  const state = readState();
  writeState({ ...state, bundles: state.bundles.filter((b) => b.id !== id) });
}

export function addAdminPromotion(
  payload: Omit<Promotion, 'id' | 'usageCount'>,
): { ok: true; promotion: Promotion } | { ok: false; error: string } {
  const state = readState();
  const code = payload.code.trim().toUpperCase();
  if (state.promotions.some((p) => p.code.toUpperCase() === code)) {
    return { ok: false, error: `Kode voucher ${code} sudah digunakan.` };
  }
  const created: Promotion = {
    ...payload,
    id: nextId(state.promotions),
    code,
    usageCount: 0,
  };
  writeState({ ...state, promotions: [created, ...state.promotions] });
  return { ok: true, promotion: created };
}

export function toggleAdminPromotion(id: number): Promotion | null {
  const state = readState();
  const idx = state.promotions.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  const updated: Promotion = { ...state.promotions[idx], isActive: !state.promotions[idx].isActive };
  const nextPromotions = [...state.promotions];
  nextPromotions[idx] = updated;
  writeState({ ...state, promotions: nextPromotions });
  return updated;
}

export function deleteAdminPromotion(id: number): void {
  const state = readState();
  writeState({ ...state, promotions: state.promotions.filter((p) => p.id !== id) });
}

export function computeLocalAnalytics(): AnalyticsSummary {
  const state = readState();
  const validOrders = state.orders.filter((o) => o.orderStatus !== 'cancelled');
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthKey = todayKey.slice(0, 7);

  let todayRevenue = 0;
  let monthRevenue = 0;
  let totalItemsSold = 0;
  const dayBuckets = new Map<string, { revenue: number; orders: number }>();
  const monthBuckets = new Map<string, { revenue: number; orders: number }>();
  const categoryMap = new Map<string, { revenue: number; qty: number }>();
  const productMap = new Map<string, { name: string; category: string; qty: number; revenue: number }>();
  const hourBuckets = new Map<string, number>();

  // Prepare last 7 days
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    dayBuckets.set(key, { revenue: 0, orders: 0 });
  }

  for (const order of validOrders) {
    const dt = new Date(order.createdAt);
    const dKey = dt.toISOString().slice(0, 10);
    const mKey = dKey.slice(0, 7);
    const hKey = `${String(dt.getHours()).padStart(2, '0')}:00`;

    if (dKey === todayKey) todayRevenue += order.totalAmount;
    if (mKey === monthKey) monthRevenue += order.totalAmount;

    if (dayBuckets.has(dKey)) {
      const b = dayBuckets.get(dKey)!;
      b.revenue += order.totalAmount;
      b.orders += 1;
    }

    const mb = monthBuckets.get(mKey) ?? { revenue: 0, orders: 0 };
    mb.revenue += order.totalAmount;
    mb.orders += 1;
    monthBuckets.set(mKey, mb);

    hourBuckets.set(hKey, (hourBuckets.get(hKey) ?? 0) + 1);

    for (const it of order.items) {
      totalItemsSold += it.qty;
      const cat = it.categoryName || 'Menu';
      const cb = categoryMap.get(cat) ?? { revenue: 0, qty: 0 };
      cb.revenue += it.lineTotal;
      cb.qty += it.qty;
      categoryMap.set(cat, cb);

      const pb = productMap.get(it.itemName) ?? {
        name: it.itemName,
        category: cat,
        qty: 0,
        revenue: 0,
      };
      pb.qty += it.qty;
      pb.revenue += it.lineTotal;
      productMap.set(it.itemName, pb);
    }
  }

  const totalOrders = validOrders.length;
  const totalRevenueAll = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenueAll / totalOrders) : 0;

  const customerOrderCount = new Map<string, number>();
  for (const o of validOrders) {
    const key = o.userUid || o.customerEmail || o.customerPhone || o.customerName;
    customerOrderCount.set(key, (customerOrderCount.get(key) ?? 0) + 1);
  }
  const uniqueCustomers = customerOrderCount.size;
  const repeatCustomers = Array.from(customerOrderCount.values()).filter((c) => c > 1).length;
  const retentionRate =
    uniqueCustomers > 0 ? Math.round((repeatCustomers / uniqueCustomers) * 100) : 0;

  const dailySales = Array.from(dayBuckets.entries()).map(([date, val]) => ({
    date: date.slice(5),
    revenue: val.revenue,
    orders: val.orders,
  }));

  const monthlySales = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, val]) => ({
      month,
      revenue: val.revenue,
      orders: val.orders,
    }));

  const categoryPerformance = Array.from(categoryMap.entries())
    .map(([category, val]) => ({ category, revenue: val.revenue, qty: val.qty }))
    .sort((a, b) => b.revenue - a.revenue);

  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 6);

  const peakHours = Array.from(hourBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, orders]) => ({ hour, orders }));

  return {
    todayRevenue,
    monthRevenue,
    totalOrders,
    activeProducts: state.products.filter((p) => p.isAvailable).length,
    totalCustomers: state.profiles.length,
    totalItemsSold,
    avgOrderValue,
    retentionRate,
    dailySales,
    monthlySales,
    categoryPerformance,
    topProducts,
    peakHours,
  };
}
