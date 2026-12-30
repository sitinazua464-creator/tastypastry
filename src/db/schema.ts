import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull().default('Pelanggan Tasty'),
  phone: text('phone').notNull().default(''),
  address: text('address').notNull().default(''),
  city: text('city').notNull().default('Jakarta Selatan'),
  postalCode: text('postal_code').notNull().default(''),
  role: text('role').notNull().default('customer'), // 'admin' | 'customer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id')
    .references(() => categories.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  ingredients: text('ingredients').notNull().default(''),
  price: integer('price').notNull(),
  rating: doublePrecision('rating').notNull().default(4.8),
  reviewCount: integer('review_count').notNull().default(24),
  imageUrl: text('image_url').notNull().default(''),
  imageFocus: text('image_focus').notNull().default('center'),
  stockQty: integer('stock_qty').notNull().default(30),
  isAvailable: boolean('is_available').notNull().default(true),
  isBestSeller: boolean('is_best_seller').notNull().default(false),
  isNewArrival: boolean('is_new_arrival').notNull().default(false),
  variantTag: text('variant_tag').notNull().default('Sweet'), // 'Sweet' | 'Savory' | 'Beverage'
  hasTempOption: boolean('has_temp_option').notNull().default(false),
  hasSugarOption: boolean('has_sugar_option').notNull().default(false),
  hasIceOption: boolean('has_ice_option').notNull().default(false),
  hasReheatOption: boolean('has_reheat_option').notNull().default(false),
  hasSpicyOption: boolean('has_spicy_option').notNull().default(false),
  pairingSlug: text('pairing_slug').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productVariants = pgTable('product_variants', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  groupName: text('group_name').notNull(), // 'temperature' | 'sugar' | 'ice' | 'serving' | 'spicy'
  label: text('label').notNull(),
  priceDelta: integer('price_delta').notNull().default(0),
  isDefault: boolean('is_default').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const addons = pgTable('addons', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  categoryScope: text('category_scope').notNull().default('all'), // 'all' | 'drink' | 'pastry' | 'savory'
  price: integer('price').notNull(),
  isAvailable: boolean('is_available').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const bundles = pgTable('bundles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull(),
  itemsSummary: text('items_summary').notNull(),
  originalPrice: integer('original_price').notNull(),
  bundlePrice: integer('bundle_price').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cartItems = pgTable('cart_items', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull(),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  bundleId: integer('bundle_id').references(() => bundles.id, { onDelete: 'set null' }),
  itemName: text('item_name').notNull(),
  unitPrice: integer('unit_price').notNull(),
  qty: integer('qty').notNull().default(1),
  customizationJson: text('customization_json').notNull().default('{}'),
  addonsJson: text('addons_json').notNull().default('[]'),
  note: text('note').notNull().default(''),
  imageUrl: text('image_url').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const promotions = pgTable('promotions', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  discountType: text('discount_type').notNull().default('fixed'), // 'percent' | 'fixed'
  discountValue: integer('discount_value').notNull(),
  minPurchase: integer('min_purchase').notNull().default(0),
  maxDiscount: integer('max_discount').notNull().default(0),
  validFrom: text('valid_from').notNull().default('2026-01-01'),
  validUntil: text('valid_until').notNull().default('2027-12-31'),
  isActive: boolean('is_active').notNull().default(true),
  usageCount: integer('usage_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderCode: text('order_code').notNull().unique(),
  trackingNumber: text('tracking_number').notNull().unique(), // Nomor Resi Pengiriman
  queueNumber: text('queue_number').notNull(),
  userUid: text('user_uid'),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull().default(''),
  customerPhone: text('customer_phone').notNull(),
  orderType: text('order_type').notNull().default('takeaway'), // 'dine_in' | 'takeaway' | 'delivery'
  tableNumber: text('table_number').notNull().default(''),
  shippingAddress: text('shipping_address').notNull().default(''),
  shippingCity: text('shipping_city').notNull().default(''),
  shippingPostalCode: text('shipping_postal_code').notNull().default(''),
  shippingNotes: text('shipping_notes').notNull().default(''),
  courierName: text('courier_name').notNull().default('Tasty Express'),
  trackingUrl: text('tracking_url').notNull().default(''),
  paymentMethod: text('payment_method').notNull().default('qris'), // 'va_bank' | 'qris' | 'cod_cashier'
  paymentStatus: text('payment_status').notNull().default('unpaid'), // 'unpaid' | 'paid' | 'refunded'
  orderStatus: text('order_status').notNull().default('pending_payment'),
  // 'pending_payment' | 'confirmed' | 'preparing' | 'ready' | 'delivering' | 'completed' | 'cancelled'
  subtotal: integer('subtotal').notNull(),
  discountAmount: integer('discount_amount').notNull().default(0),
  deliveryFee: integer('delivery_fee').notNull().default(0),
  serviceFee: integer('service_fee').notNull().default(0),
  totalAmount: integer('total_amount').notNull(),
  promoCode: text('promo_code').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  bundleId: integer('bundle_id').references(() => bundles.id, { onDelete: 'set null' }),
  itemName: text('item_name').notNull(),
  categoryName: text('category_name').notNull().default('Menu'),
  qty: integer('qty').notNull(),
  unitPrice: integer('unit_price').notNull(),
  addonTotal: integer('addon_total').notNull().default(0),
  lineTotal: integer('line_total').notNull(),
  customizationText: text('customization_text').notNull().default(''),
  note: text('note').notNull().default(''),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  method: text('method').notNull(),
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('unpaid'), // 'unpaid' | 'paid' | 'refunded'
  referenceCode: text('reference_code').notNull(),
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id, { onDelete: 'cascade' }),
  userUid: text('user_uid'),
  customerName: text('customer_name').notNull(),
  customerRole: text('customer_role').notNull().default('Pelanggan Setia'),
  rating: integer('rating').notNull().default(5),
  comment: text('comment').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
