import express, { type Request, type Response } from 'express';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  addons,
  bundles,
  categories,
  orderItems,
  orders,
  payments,
  products,
  profiles,
  promotions,
  reviews,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  DELIVERY_FEE,
  FREE_DELIVERY_THRESHOLD,
  SERVICE_FEE_DINE_IN,
} from './src/lib/constants.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '5mb' }));

// Minimal SSE broadcaster for real-time Customer <-> Admin sync
const sseClients = new Set<Response>();
function broadcastEvent(event: string, payload: Record<string, unknown> = {}) {
  const data = `event: ${event}\ndata: ${JSON.stringify({ ...payload, ts: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  }
}

app.get('/api/events', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Lazy seed middleware — runs only once on first API request
app.use('/api', async (req, res, next) => {
  if (req.path === '/events' || req.path === '/health') {
    next();
    return;
  }
  try {
    await ensureSeeded();
    next();
  } catch (err) {
    console.error('Lazy seed failed:', err);
    res.status(500).json({ error: 'Database belum siap. Silakan coba sesaat lagi.' });
  }
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'tasty-pastry-api' });
});

function isSafeImageUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('/assets/aistudio/')) return true;
  if (/^art:[a-z0-9-]+$/i.test(url)) return true;
  if (/^https?:\/\//i.test(url)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(url) && url.length < 2_800_000) return true;
  return false;
}

function generateCodeSegment(len = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function maskPhone(phone: string): string {
  if (!phone || phone.length < 6) return phone;
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
}

async function attachItemsToOrders(orderRows: Array<typeof orders.$inferSelect>) {
  if (orderRows.length === 0) return [];
  const ids = orderRows.map((o) => o.id);
  const allItems = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, ids))
    .orderBy(asc(orderItems.id));

  const map = new Map<number, typeof allItems>();
  for (const it of allItems) {
    const arr = map.get(it.orderId) ?? [];
    arr.push(it);
    map.set(it.orderId, arr);
  }
  return orderRows.map((o) => ({
    ...o,
    items: map.get(o.id) ?? [],
  }));
}

function calculateDiscount(
  promo: typeof promotions.$inferSelect,
  subtotal: number,
): { valid: boolean; discount: number; reason?: string } {
  if (!promo.isActive) return { valid: false, discount: 0, reason: 'Voucher sudah tidak aktif.' };
  const today = new Date().toISOString().slice(0, 10);
  if (promo.validFrom && today < promo.validFrom) {
    return { valid: false, discount: 0, reason: 'Periode voucher belum dimulai.' };
  }
  if (promo.validUntil && today > promo.validUntil) {
    return { valid: false, discount: 0, reason: 'Masa berlaku voucher telah berakhir.' };
  }
  if (subtotal < promo.minPurchase) {
    return {
      valid: false,
      discount: 0,
      reason: `Minimum belanja Rp ${promo.minPurchase.toLocaleString('id-ID')} untuk voucher ini.`,
    };
  }
  let discount = 0;
  if (promo.discountType === 'percent') {
    discount = Math.round((subtotal * promo.discountValue) / 100);
    if (promo.maxDiscount > 0) discount = Math.min(discount, promo.maxDiscount);
  } else {
    discount = promo.discountValue;
  }
  discount = Math.min(discount, subtotal);
  return { valid: true, discount };
}

// =============================================================================
// PUBLIC CATALOG ENDPOINTS
// =============================================================================

app.get('/api/catalog', async (_req, res) => {
  try {
    const [catRows, prodRows, addonRows, bundleRows, reviewRows, promoRows] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder)),
      db.select().from(products).orderBy(desc(products.isBestSeller), asc(products.name)),
      db.select().from(addons).orderBy(asc(addons.id)),
      db.select().from(bundles).orderBy(asc(bundles.id)),
      db.select().from(reviews).orderBy(desc(reviews.createdAt)).limit(20),
      db
        .select()
        .from(promotions)
        .where(eq(promotions.isActive, true))
        .orderBy(desc(promotions.createdAt)),
    ]);

    const catMap = new Map(catRows.map((c) => [c.id, c]));
    const enrichedProducts = prodRows.map((p) => {
      const cat = catMap.get(p.categoryId);
      return {
        ...p,
        categoryName: cat?.name ?? 'Menu',
        categorySlug: cat?.slug ?? 'all',
      };
    });

    res.json({
      categories: catRows,
      products: enrichedProducts,
      addons: addonRows,
      bundles: bundleRows,
      reviews: reviewRows,
      activePromotions: promoRows,
    });
  } catch (error) {
    console.error('Error loading catalog:', error);
    res.status(500).json({ error: 'Gagal memuat katalog menu.' });
  }
});

app.post('/api/promotions/validate', async (req, res) => {
  try {
    const schema = z.object({
      code: z.string().trim().min(1),
      subtotal: z.number().nonnegative(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Kode voucher tidak valid.' });
      return;
    }
    const upperCode = parsed.data.code.toUpperCase();
    const [promo] = await db
      .select()
      .from(promotions)
      .where(eq(promotions.code, upperCode))
      .limit(1);
    if (!promo) {
      res.status(404).json({ error: `Kode voucher "${upperCode}" tidak ditemukan.` });
      return;
    }
    const calc = calculateDiscount(promo, parsed.data.subtotal);
    if (!calc.valid) {
      res.status(400).json({ error: calc.reason });
      return;
    }
    res.json({
      code: promo.code,
      title: promo.title,
      discountAmount: calc.discount,
      promo,
    });
  } catch (error) {
    console.error('Promo validate error:', error);
    res.status(500).json({ error: 'Gagal memeriksa voucher.' });
  }
});

// =============================================================================
// AUTH & PROFILE ENDPOINTS
// =============================================================================

app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [prof] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, req.user!.uid))
      .limit(1);
    res.json({ profile: prof });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Gagal mengambil profil.' });
  }
});

app.put('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      fullName: z.string().trim().min(1).max(120),
      phone: z.string().trim().max(30).default(''),
      address: z.string().trim().max(400).default(''),
      city: z.string().trim().max(100).default(''),
      postalCode: z.string().trim().max(20).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data profil tidak lengkap atau tidak valid.' });
      return;
    }
    const [updated] = await db
      .update(profiles)
      .set({
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        address: parsed.data.address,
        city: parsed.data.city,
        postalCode: parsed.data.postalCode,
        updatedAt: new Date(),
      })
      .where(eq(profiles.uid, req.user!.uid))
      .returning();
    res.json({ profile: updated });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Gagal menyimpan perubahan profil.' });
  }
});

app.post('/api/reviews', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      productId: z.number().int().positive().nullable().optional(),
      customerName: z.string().trim().min(2).max(80),
      customerRole: z.string().trim().max(80).default('Pelanggan Tasty Pastry'),
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(5).max(500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Mohon isi ulasan dengan lengkap.' });
      return;
    }
    const [inserted] = await db
      .insert(reviews)
      .values({
        productId: parsed.data.productId ?? null,
        userUid: req.user?.uid ?? null,
        customerName: parsed.data.customerName,
        customerRole: parsed.data.customerRole,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .returning();
    res.status(201).json({ review: inserted });
  } catch (error) {
    console.error('Error submitting review:', error);
    res.status(500).json({ error: 'Gagal mengirim ulasan.' });
  }
});

// =============================================================================
// ORDERS & TRACKING (SERVER-SIDE PRICE, STOCK & DISCOUNT VALIDATION)
// =============================================================================

const orderItemInputSchema = z.object({
  productId: z.number().int().positive().nullable().optional(),
  bundleId: z.number().int().positive().nullable().optional(),
  qty: z.number().int().min(1).max(50),
  customizationText: z.string().max(300).default(''),
  addonIds: z.array(z.number().int().positive()).default([]),
  note: z.string().max(250).default(''),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().max(150).default(''),
  customerPhone: z.string().trim().min(6).max(30),
  orderType: z.enum(['dine_in', 'takeaway', 'delivery']),
  tableNumber: z.string().trim().max(30).default(''),
  shippingAddress: z.string().trim().max(400).default(''),
  shippingCity: z.string().trim().max(100).default(''),
  shippingPostalCode: z.string().trim().max(20).default(''),
  shippingNotes: z.string().trim().max(300).default(''),
  paymentMethod: z.enum(['va_bank', 'qris', 'cod_cashier']),
  promoCode: z.string().trim().max(40).default(''),
  items: z.array(orderItemInputSchema).min(1).max(40),
});

app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data pesanan belum lengkap atau tidak valid.' });
      return;
    }

    const input = parsed.data;
    if (input.orderType === 'dine_in' && !input.tableNumber) {
      res.status(400).json({ error: 'Mohon isi nomor meja untuk pesanan Dine-In.' });
      return;
    }
    if (input.orderType === 'delivery' && !input.shippingAddress) {
      res.status(400).json({ error: 'Mohon isi alamat lengkap untuk pesanan Delivery.' });
      return;
    }

    // Recompute all prices authoritatively from database
    const [allCats, allProducts, allBundles, allAddons] = await Promise.all([
      db.select().from(categories),
      db.select().from(products),
      db.select().from(bundles),
      db.select().from(addons),
    ]);
    const catMap = new Map(allCats.map((c) => [c.id, c.name]));
    const prodMap = new Map(allProducts.map((p) => [p.id, p]));
    const bundleMap = new Map(allBundles.map((b) => [b.id, b]));
    const addonMap = new Map(allAddons.map((a) => [a.id, a]));

    const computedItems: Array<{
      productId: number | null;
      bundleId: number | null;
      itemName: string;
      categoryName: string;
      qty: number;
      unitPrice: number;
      addonTotal: number;
      lineTotal: number;
      customizationText: string;
      note: string;
    }> = [];

    let subtotal = 0;

    for (const raw of input.items) {
      let itemName = '';
      let categoryName = 'Menu';
      let unitPrice = 0;
      let productId: number | null = null;
      let bundleId: number | null = null;

      if (raw.productId) {
        const prod = prodMap.get(raw.productId);
        if (!prod) {
          res.status(400).json({ error: 'Salah satu produk tidak ditemukan.' });
          return;
        }
        if (!prod.isAvailable || prod.stockQty < raw.qty) {
          res.status(400).json({
            error: `Stok "${prod.name}" tidak mencukupi (tersisa ${prod.stockQty} porsi).`,
          });
          return;
        }
        productId = prod.id;
        itemName = prod.name;
        categoryName = catMap.get(prod.categoryId) ?? 'Menu';
        unitPrice = prod.price;
      } else if (raw.bundleId) {
        const bun = bundleMap.get(raw.bundleId);
        if (!bun || !bun.isActive) {
          res.status(400).json({ error: 'Paket bundling tidak tersedia.' });
          return;
        }
        bundleId = bun.id;
        itemName = `Paket ${bun.name}`;
        categoryName = 'Bundling';
        unitPrice = bun.bundlePrice;
      } else {
        res.status(400).json({ error: 'Item pesanan harus berupa menu atau paket bundling.' });
        return;
      }

      const selectedAddons = raw.addonIds
        .map((id) => addonMap.get(id))
        .filter((a): a is typeof addons.$inferSelect => Boolean(a && a.isAvailable));

      const addonTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
      const addonLabel =
        selectedAddons.length > 0
          ? selectedAddons.map((a) => `+${a.name}`).join(' · ')
          : '';
      const combinedCustom = [raw.customizationText, addonLabel].filter(Boolean).join(' · ');

      const lineTotal = (unitPrice + addonTotal) * raw.qty;
      subtotal += lineTotal;

      computedItems.push({
        productId,
        bundleId,
        itemName,
        categoryName,
        qty: raw.qty,
        unitPrice,
        addonTotal,
        lineTotal,
        customizationText: combinedCustom,
        note: raw.note,
      });
    }

    // Validate promo voucher server-side
    let discountAmount = 0;
    let appliedPromoCode = '';
    if (input.promoCode) {
      const upper = input.promoCode.toUpperCase();
      const [promo] = await db
        .select()
        .from(promotions)
        .where(eq(promotions.code, upper))
        .limit(1);
      if (promo) {
        const calc = calculateDiscount(promo, subtotal);
        if (!calc.valid) {
          res.status(400).json({ error: calc.reason });
          return;
        }
        discountAmount = calc.discount;
        appliedPromoCode = promo.code;
      } else {
        res.status(400).json({ error: `Kode voucher "${upper}" tidak valid.` });
        return;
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

    // Count existing orders to generate clean sequential codes
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(orders);
    const seq = Number(count ?? 0) + 1;
    const dateKey = formatDateKey(new Date());
    const orderCode = `INV/TP/${dateKey}/${String(seq).padStart(4, '0')}`;
    const trackingNumber = `RESI-TP-${dateKey.slice(2)}-${generateCodeSegment(4)}`;
    const queueNumber = `A-${String(((seq - 1) % 99) + 1).padStart(2, '0')}`;

    const courierName =
      input.orderType === 'delivery'
        ? 'Tasty Express'
        : input.orderType === 'dine_in'
          ? 'Dine-In Service'
          : 'Self Pickup';

    const [createdOrder] = await db.transaction(async (tx) => {
      // Atomic stock decrement
      for (const it of computedItems) {
        if (it.productId) {
          const updatedProd = await tx
            .update(products)
            .set({
              stockQty: sql`GREATEST(0, ${products.stockQty} - ${it.qty})`,
              isAvailable: sql`CASE WHEN ${products.stockQty} - ${it.qty} <= 0 THEN false ELSE ${products.isAvailable} END`,
            })
            .where(and(eq(products.id, it.productId), sql`${products.stockQty} >= ${it.qty}`))
            .returning();
          if (updatedProd.length === 0) {
            throw new Error(`STOCK_EXHAUSTED:${it.itemName}`);
          }
        }
      }

      if (appliedPromoCode) {
        await tx
          .update(promotions)
          .set({ usageCount: sql`${promotions.usageCount} + 1` })
          .where(eq(promotions.code, appliedPromoCode));
      }

      const [newOrder] = await tx
        .insert(orders)
        .values({
          orderCode,
          trackingNumber,
          queueNumber,
          userUid: req.user?.uid ?? null,
          customerName: input.customerName,
          customerEmail: input.customerEmail || req.user?.email || '',
          customerPhone: input.customerPhone,
          orderType: input.orderType,
          tableNumber: input.orderType === 'dine_in' ? input.tableNumber : '',
          shippingAddress: input.orderType === 'delivery' ? input.shippingAddress : '',
          shippingCity: input.orderType === 'delivery' ? input.shippingCity : '',
          shippingPostalCode: input.orderType === 'delivery' ? input.shippingPostalCode : '',
          shippingNotes: input.shippingNotes,
          courierName,
          trackingUrl:
            input.orderType === 'delivery' ? `https://track.tastypastry.id/${trackingNumber}` : '',
          paymentMethod: input.paymentMethod,
          paymentStatus: 'unpaid',
          orderStatus: 'pending_payment',
          subtotal,
          discountAmount,
          deliveryFee,
          serviceFee,
          totalAmount,
          promoCode: appliedPromoCode,
        })
        .returning();

      await tx.insert(orderItems).values(
        computedItems.map((it) => ({
          ...it,
          orderId: newOrder.id,
        })),
      );

      await tx.insert(payments).values({
        orderId: newOrder.id,
        method: input.paymentMethod,
        amount: totalAmount,
        status: 'unpaid',
        referenceCode: `PAY-${trackingNumber}`,
      });

      return [newOrder];
    });

    const [fullOrder] = await attachItemsToOrders([createdOrder]);
    broadcastEvent('order_created', { orderCode: fullOrder.orderCode, id: fullOrder.id });
    broadcastEvent('catalog_updated', {});

    res.status(201).json({ order: fullOrder });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.startsWith('STOCK_EXHAUSTED:')) {
      res.status(409).json({
        error: `Stok "${error.message.replace('STOCK_EXHAUSTED:', '')}" baru saja habis.`,
      });
      return;
    }
    console.error('Order creation failed:', error);
    res.status(500).json({ error: 'Gagal memproses pesanan. Silakan coba lagi.' });
  }
});

app.get('/api/orders/my', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.userUid, req.user!.uid))
      .orderBy(desc(orders.createdAt));
    const enriched = await attachItemsToOrders(rows);
    res.json({ orders: enriched });
  } catch (error) {
    console.error('Error fetching user orders:', error);
    res.status(500).json({ error: 'Gagal mengambil riwayat pesanan.' });
  }
});

app.get('/api/orders/track', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const code = String(req.query['code'] ?? '').trim();
    if (!code) {
      res.status(400).json({ error: 'Masukkan nomor invoice atau nomor resi.' });
      return;
    }
    const [found] = await db
      .select()
      .from(orders)
      .where(or(ilike(orders.orderCode, code), ilike(orders.trackingNumber, code)))
      .limit(1);
    if (!found) {
      res.status(404).json({ error: `Pesanan dengan kode "${code}" tidak ditemukan.` });
      return;
    }
    const [full] = await attachItemsToOrders([found]);
    const isOwnerOrAdmin =
      req.userRole === 'admin' || (req.user?.uid && found.userUid === req.user.uid);
    if (!isOwnerOrAdmin) {
      // Redact direct personal contact slightly for unauthenticated public tracking lookup
      res.json({
        order: {
          ...full,
          customerEmail: '',
          customerPhone: maskPhone(full.customerPhone),
        },
        restrictedContact: true,
      });
      return;
    }
    res.json({ order: full, restrictedContact: false });
  } catch (error) {
    console.error('Track lookup error:', error);
    res.status(500).json({ error: 'Gagal melacak pesanan.' });
  }
});

// =============================================================================
// ADMIN DASHBOARD, KITCHEN, CRUD, CUSTOMERS & ANALYTICS (STRICT ADMIN RBAC)
// =============================================================================

app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const enriched = await attachItemsToOrders(rows);
    res.json({ orders: enriched });
  } catch (error) {
    console.error('Admin orders error:', error);
    res.status(500).json({ error: 'Gagal memuat daftar pesanan.' });
  }
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID pesanan tidak valid.' });
      return;
    }
    const schema = z.object({
      orderStatus: z
        .enum([
          'pending_payment',
          'confirmed',
          'preparing',
          'ready',
          'delivering',
          'completed',
          'cancelled',
        ])
        .optional(),
      paymentStatus: z.enum(['unpaid', 'paid', 'refunded']).optional(),
      courierName: z.string().trim().max(100).optional(),
      trackingUrl: z.string().trim().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Payload pembaruan tidak valid.' });
      return;
    }

    const updateSet: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.orderStatus) updateSet['orderStatus'] = parsed.data.orderStatus;
    if (parsed.data.paymentStatus) updateSet['paymentStatus'] = parsed.data.paymentStatus;
    if (parsed.data.courierName !== undefined) updateSet['courierName'] = parsed.data.courierName;
    if (parsed.data.trackingUrl !== undefined) updateSet['trackingUrl'] = parsed.data.trackingUrl;

    const [updated] = await db
      .update(orders)
      .set(updateSet)
      .where(eq(orders.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    if (parsed.data.paymentStatus) {
      await db
        .update(payments)
        .set({
          status: parsed.data.paymentStatus,
          paidAt: parsed.data.paymentStatus === 'paid' ? new Date() : null,
        })
        .where(eq(payments.orderId, id));
    }

    const [full] = await attachItemsToOrders([updated]);
    broadcastEvent('order_updated', { orderCode: full.orderCode, id: full.id, status: full.orderStatus });
    res.json({ order: full });
  } catch (error) {
    console.error('Admin order update error:', error);
    res.status(500).json({ error: 'Gagal memperbarui status pesanan.' });
  }
});

// Product CRUD
const productBodySchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(3).max(600),
  ingredients: z.string().trim().max(400).default(''),
  price: z.number().int().min(1000).max(5000000),
  imageUrl: z.string().trim().max(3_000_000).default(''),
  imageFocus: z.enum(['left', 'center', 'right']).default('center'),
  stockQty: z.number().int().min(0).max(10000).default(25),
  isAvailable: z.boolean().default(true),
  isBestSeller: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  variantTag: z.string().trim().max(40).default('Sweet'),
  hasTempOption: z.boolean().default(false),
  hasSugarOption: z.boolean().default(false),
  hasIceOption: z.boolean().default(false),
  hasReheatOption: z.boolean().default(false),
  hasSpicyOption: z.boolean().default(false),
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  try {
    const parsed = productBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data menu tidak lengkap atau tidak valid.' });
      return;
    }
    if (!isSafeImageUrl(parsed.data.imageUrl)) {
      res.status(400).json({ error: 'Format URL/gambar tidak didukung.' });
      return;
    }
    const slugBase = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
    const [created] = await db
      .insert(products)
      .values({ ...parsed.data, slug })
      .returning();
    broadcastEvent('catalog_updated', {});
    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Admin create product error:', error);
    res.status(500).json({ error: 'Gagal menambahkan menu baru.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID menu tidak valid.' });
      return;
    }
    const parsed = productBodySchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data perubahan menu tidak valid.' });
      return;
    }
    if (parsed.data.imageUrl && !isSafeImageUrl(parsed.data.imageUrl)) {
      res.status(400).json({ error: 'Format URL/gambar tidak didukung.' });
      return;
    }
    const [updated] = await db
      .update(products)
      .set(parsed.data)
      .where(eq(products.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Menu tidak ditemukan.' });
      return;
    }
    broadcastEvent('catalog_updated', {});
    res.json({ product: updated });
  } catch (error) {
    console.error('Admin update product error:', error);
    res.status(500).json({ error: 'Gagal memperbarui menu.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID menu tidak valid.' });
      return;
    }
    await db.delete(products).where(eq(products.id, id));
    broadcastEvent('catalog_updated', {});
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete product error:', error);
    res.status(500).json({ error: 'Gagal menghapus menu.' });
  }
});

// Addons CRUD
app.post('/api/admin/addons', requireAdmin, async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      categoryScope: z.enum(['all', 'drink', 'pastry', 'savory']).default('all'),
      price: z.number().int().min(0).max(500000),
      isAvailable: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data add-on tidak valid.' });
      return;
    }
    const [created] = await db.insert(addons).values(parsed.data).returning();
    broadcastEvent('catalog_updated', {});
    res.status(201).json({ addon: created });
  } catch (error) {
    console.error('Admin create addon error:', error);
    res.status(500).json({ error: 'Gagal menambah add-on.' });
  }
});

app.put('/api/admin/addons/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const schema = z.object({
      name: z.string().trim().min(2).max(100).optional(),
      categoryScope: z.enum(['all', 'drink', 'pastry', 'savory']).optional(),
      price: z.number().int().min(0).max(500000).optional(),
      isAvailable: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !Number.isInteger(id)) {
      res.status(400).json({ error: 'Data add-on tidak valid.' });
      return;
    }
    const [updated] = await db.update(addons).set(parsed.data).where(eq(addons.id, id)).returning();
    broadcastEvent('catalog_updated', {});
    res.json({ addon: updated });
  } catch (error) {
    console.error('Admin update addon error:', error);
    res.status(500).json({ error: 'Gagal memperbarui add-on.' });
  }
});

app.delete('/api/admin/addons/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(addons).where(eq(addons.id, id));
    broadcastEvent('catalog_updated', {});
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete addon error:', error);
    res.status(500).json({ error: 'Gagal menghapus add-on.' });
  }
});

// Bundles CRUD
app.post('/api/admin/bundles', requireAdmin, async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      description: z.string().trim().min(3).max(400),
      itemsSummary: z.string().trim().min(3).max(400),
      originalPrice: z.number().int().min(1000),
      bundlePrice: z.number().int().min(1000),
      imageUrl: z.string().trim().default(''),
      isActive: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success || !isSafeImageUrl(parsed.data.imageUrl)) {
      res.status(400).json({ error: 'Data paket bundling tidak valid.' });
      return;
    }
    const [created] = await db.insert(bundles).values(parsed.data).returning();
    broadcastEvent('catalog_updated', {});
    res.status(201).json({ bundle: created });
  } catch (error) {
    console.error('Admin create bundle error:', error);
    res.status(500).json({ error: 'Gagal menambah paket bundling.' });
  }
});

app.put('/api/admin/bundles/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const schema = z.object({
      name: z.string().trim().min(2).max(100).optional(),
      description: z.string().trim().min(3).max(400).optional(),
      itemsSummary: z.string().trim().min(3).max(400).optional(),
      originalPrice: z.number().int().min(1000).optional(),
      bundlePrice: z.number().int().min(1000).optional(),
      imageUrl: z.string().trim().optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data paket bundling tidak valid.' });
      return;
    }
    const [updated] = await db.update(bundles).set(parsed.data).where(eq(bundles.id, id)).returning();
    broadcastEvent('catalog_updated', {});
    res.json({ bundle: updated });
  } catch (error) {
    console.error('Admin update bundle error:', error);
    res.status(500).json({ error: 'Gagal memperbarui bundling.' });
  }
});

app.delete('/api/admin/bundles/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(bundles).where(eq(bundles.id, id));
    broadcastEvent('catalog_updated', {});
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete bundle error:', error);
    res.status(500).json({ error: 'Gagal menghapus bundling.' });
  }
});

// Promotions CRUD
app.get('/api/admin/promotions', requireAdmin, async (_req, res) => {
  try {
    const rows = await db.select().from(promotions).orderBy(desc(promotions.createdAt));
    res.json({ promotions: rows });
  } catch (error) {
    console.error('Admin get promos error:', error);
    res.status(500).json({ error: 'Gagal memuat voucher.' });
  }
});

app.post('/api/admin/promotions', requireAdmin, async (req, res) => {
  try {
    const schema = z.object({
      code: z.string().trim().min(3).max(30),
      title: z.string().trim().min(3).max(120),
      discountType: z.enum(['percent', 'fixed']),
      discountValue: z.number().int().min(1),
      minPurchase: z.number().int().min(0).default(0),
      maxDiscount: z.number().int().min(0).default(0),
      validFrom: z.string().default('2026-01-01'),
      validUntil: z.string().default('2027-12-31'),
      isActive: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data promo tidak valid.' });
      return;
    }
    const [created] = await db
      .insert(promotions)
      .values({ ...parsed.data, code: parsed.data.code.toUpperCase() })
      .returning();
    broadcastEvent('catalog_updated', {});
    res.status(201).json({ promotion: created });
  } catch (error) {
    console.error('Admin create promo error:', error);
    res.status(500).json({ error: 'Gagal membuat voucher. Pastikan kode belum dipakai.' });
  }
});

app.put('/api/admin/promotions/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const schema = z.object({
      isActive: z.boolean().optional(),
      title: z.string().trim().optional(),
      discountValue: z.number().int().min(1).optional(),
      minPurchase: z.number().int().min(0).optional(),
      validUntil: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Data pembaruan promo tidak valid.' });
      return;
    }
    const [updated] = await db
      .update(promotions)
      .set(parsed.data)
      .where(eq(promotions.id, id))
      .returning();
    broadcastEvent('catalog_updated', {});
    res.json({ promotion: updated });
  } catch (error) {
    console.error('Admin update promo error:', error);
    res.status(500).json({ error: 'Gagal memperbarui voucher.' });
  }
});

app.delete('/api/admin/promotions/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(promotions).where(eq(promotions.id, id));
    broadcastEvent('catalog_updated', {});
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete promo error:', error);
    res.status(500).json({ error: 'Gagal menghapus voucher.' });
  }
});

// Customers List
app.get('/api/admin/customers', requireAdmin, async (_req, res) => {
  try {
    const [profRows, orderRows] = await Promise.all([
      db.select().from(profiles).orderBy(desc(profiles.createdAt)),
      db.select().from(orders),
    ]);
    const stats = new Map<string, { orders: number; spent: number }>();
    for (const o of orderRows) {
      if (o.orderStatus === 'cancelled') continue;
      const key = (o.userUid || o.customerEmail || o.customerPhone).toLowerCase();
      const prev = stats.get(key) ?? { orders: 0, spent: 0 };
      prev.orders += 1;
      prev.spent += o.totalAmount;
      stats.set(key, prev);
    }

    const enriched = profRows.map((p) => {
      const s = stats.get(p.uid.toLowerCase()) ?? stats.get(p.email.toLowerCase()) ?? { orders: 0, spent: 0 };
      return {
        ...p,
        totalOrders: s.orders,
        totalSpent: s.spent,
      };
    });
    res.json({ customers: enriched });
  } catch (error) {
    console.error('Admin customers error:', error);
    res.status(500).json({ error: 'Gagal memuat data pelanggan.' });
  }
});

// Analytics & Sales Report
app.get('/api/admin/analytics', requireAdmin, async (_req, res) => {
  try {
    const [orderRows, itemRows, prodRows, profRows] = await Promise.all([
      db.select().from(orders).orderBy(asc(orders.createdAt)),
      db.select().from(orderItems),
      db.select().from(products),
      db.select().from(profiles),
    ]);

    const validOrders = orderRows.filter((o) => o.orderStatus !== 'cancelled');
    const validIds = new Set(validOrders.map((o) => o.id));
    const validItems = itemRows.filter((it) => validIds.has(it.orderId));

    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    const monthKey = now.toISOString().slice(0, 7);

    let todayRevenue = 0;
    let monthRevenue = 0;
    const dailyMap = new Map<string, { revenue: number; orders: number }>();
    const monthMap = new Map<string, { revenue: number; orders: number }>();
    const hourMap = new Map<number, number>();
    const customerOrderCount = new Map<string, number>();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      dailyMap.set(label, { revenue: 0, orders: 0 });
    }

    for (const o of validOrders) {
      const d = new Date(o.createdAt);
      const isoDay = d.toISOString().slice(0, 10);
      const isoMonth = d.toISOString().slice(0, 7);
      if (isoDay === todayKey) todayRevenue += o.totalAmount;
      if (isoMonth === monthKey) monthRevenue += o.totalAmount;

      const label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      if (dailyMap.has(label)) {
        const entry = dailyMap.get(label)!;
        entry.revenue += o.totalAmount;
        entry.orders += 1;
      }

      const mLabel = d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
      const mEntry = monthMap.get(mLabel) ?? { revenue: 0, orders: 0 };
      mEntry.revenue += o.totalAmount;
      mEntry.orders += 1;
      monthMap.set(mLabel, mEntry);

      const hr = d.getHours();
      hourMap.set(hr, (hourMap.get(hr) ?? 0) + 1);

      const custKey = o.userUid || o.customerPhone;
      customerOrderCount.set(custKey, (customerOrderCount.get(custKey) ?? 0) + 1);
    }

    const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalItemsSold = validItems.reduce((s, it) => s + it.qty, 0);
    const avgOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    const repeatCustomers = Array.from(customerOrderCount.values()).filter((c) => c >= 2).length;
    const uniqueCustomers = customerOrderCount.size || 1;
    const retentionRate = Math.round((repeatCustomers / uniqueCustomers) * 100);

    const catPerfMap = new Map<string, { revenue: number; qty: number }>();
    const prodPerfMap = new Map<string, { name: string; category: string; qty: number; revenue: number }>();
    for (const it of validItems) {
      const cp = catPerfMap.get(it.categoryName) ?? { revenue: 0, qty: 0 };
      cp.revenue += it.lineTotal;
      cp.qty += it.qty;
      catPerfMap.set(it.categoryName, cp);

      const pp = prodPerfMap.get(it.itemName) ?? {
        name: it.itemName,
        category: it.categoryName,
        qty: 0,
        revenue: 0,
      };
      pp.qty += it.qty;
      pp.revenue += it.lineTotal;
      prodPerfMap.set(it.itemName, pp);
    }

    const peakHours: Array<{ hour: string; orders: number }> = [];
    for (let h = 8; h <= 21; h += 2) {
      peakHours.push({
        hour: `${String(h).padStart(2, '0')}:00`,
        orders: (hourMap.get(h) ?? 0) + (hourMap.get(h + 1) ?? 0),
      });
    }

    res.json({
      todayRevenue,
      monthRevenue,
      totalOrders: validOrders.length,
      activeProducts: prodRows.filter((p) => p.isAvailable).length,
      totalCustomers: profRows.length,
      totalItemsSold,
      avgOrderValue,
      retentionRate,
      dailySales: Array.from(dailyMap.entries()).map(([date, val]) => ({
        date,
        revenue: val.revenue,
        orders: val.orders,
      })),
      monthlySales: Array.from(monthMap.entries()).map(([month, val]) => ({
        month,
        revenue: val.revenue,
        orders: val.orders,
      })),
      categoryPerformance: Array.from(catPerfMap.entries()).map(([category, val]) => ({
        category,
        revenue: val.revenue,
        qty: val.qty,
      })),
      topProducts: Array.from(prodPerfMap.values())
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 8),
      peakHours,
    });
  } catch (error) {
    console.error('Admin analytics error:', error);
    res.status(500).json({ error: 'Gagal memuat laporan penjualan.' });
  }
});

// =============================================================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC FILES
// =============================================================================

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env['PORT'] ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`TASTY PASTRY server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
