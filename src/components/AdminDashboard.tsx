import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from 'recharts';
import {
  ArrowLeft,
  BarChart3,
  Check,
  ChefHat,
  Coffee,
  Edit3,
  FileText,
  Layers,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  Addon,
  AnalyticsSummary,
  Bundle,
  Category,
  Order,
  OrderStatus,
  Product,
  Promotion,
  UserProfile,
} from '../types.ts';
import {
  formatDateTime,
  formatIDR,
  IMAGE_PRESETS,
  IMAGES,
  ORDER_STATUS_META,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from '../lib/constants.ts';
import { authFetch } from '../lib/firebase.ts';
import { ProductImage } from './ProductImage.tsx';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'menu'
  | 'addons'
  | 'customers'
  | 'promos'
  | 'reports';

interface AdminDashboardProps {
  profile: UserProfile | null;
  categories: Category[];
  products: Product[];
  addons: Addon[];
  bundles: Bundle[];
  onRefreshCatalog: () => Promise<void>;
  onOpenInvoice: (order: Order) => void;
  onExitAdmin: () => void;
  onSignIn: () => Promise<void>;
  refreshSignal: number;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  profile,
  categories,
  products,
  addons,
  bundles,
  onRefreshCatalog,
  onOpenInvoice,
  onExitAdmin,
  onSignIn,
  refreshSignal,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');

  // Orders filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('all');
  const [editingCourierOrder, setEditingCourierOrder] = useState<Order | null>(null);
  const [courierDraft, setCourierDraft] = useState({ courierName: '', trackingUrl: '' });

  // Product modal
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [menuSearch, setMenuSearch] = useState('');

  // Addon & Bundle forms
  const [newAddon, setNewAddon] = useState({
    name: '',
    categoryScope: 'all',
    price: '5000',
  });
  const [newBundle, setNewBundle] = useState({
    name: '',
    description: '',
    itemsSummary: '',
    originalPrice: '60000',
    bundlePrice: '49000',
    imageUrl: IMAGE_PRESETS[0].url,
  });

  // Promo form
  const [newPromo, setNewPromo] = useState({
    code: '',
    title: '',
    discountType: 'fixed' as 'fixed' | 'percent',
    discountValue: '10000',
    minPurchase: '50000',
    maxDiscount: '0',
    validUntil: '2027-12-31',
  });

  // Customer search
  const [custSearch, setCustSearch] = useState('');
  // Report period
  const [reportView, setReportView] = useState<'daily' | 'monthly'>('daily');

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadAdminData = useCallback(async () => {
    if (profile?.role !== 'admin') return;
    setLoading(true);
    try {
      const [ordRes, custRes, promoRes, anaRes] = await Promise.all([
        authFetch('/api/admin/orders'),
        authFetch('/api/admin/customers'),
        authFetch('/api/admin/promotions'),
        authFetch('/api/admin/analytics'),
      ]);
      if (ordRes.ok) {
        const d = await ordRes.json();
        setOrders(d.orders || []);
      }
      if (custRes.ok) {
        const d = await custRes.json();
        setCustomers(d.customers || []);
      }
      if (promoRes.ok) {
        const d = await promoRes.json();
        setPromotions(d.promotions || []);
      }
      if (anaRes.ok) {
        const d = await anaRes.json();
        setAnalytics(d);
      }
    } catch (err) {
      console.error('Failed loading admin data:', err);
    } finally {
      setLoading(false);
    }
  }, [profile?.role]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, refreshSignal]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter) return false;
      if (orderTypeFilter !== 'all' && o.orderType !== orderTypeFilter) return false;
      return true;
    });
  }, [orders, orderStatusFilter, orderTypeFilter]);

  const filteredProducts = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q),
    );
  }, [products, menuSearch]);

  const filteredCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q),
    );
  }, [customers, custSearch]);

  // Access guard
  if (!profile || profile.role !== 'admin') {
    return (
      <section className="max-w-xl mx-auto px-4 py-20">
        <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-8 text-center soft-warm-shadow space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#4A3525]">
            Akses Khusus Admin Tasty Pastry
          </h1>
          <p className="text-sm text-[#785D47] leading-relaxed">
            {profile
              ? `Akun ${profile.email} terdaftar sebagai Pelanggan. Silakan masuk dengan akun Admin untuk mengelola menu, dapur, dan laporan penjualan.`
              : 'Silakan masuk menggunakan akun Google Admin untuk mengakses Dashboard Manajemen Toko, Dapur/Barista, dan Laporan.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {!profile && (
              <button
                onClick={onSignIn}
                className="px-5 py-2.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] cursor-pointer"
              >
                Masuk sebagai Admin
              </button>
            )}
            <button
              onClick={onExitAdmin}
              className="px-5 py-2.5 rounded-xl border border-[#E4D5C7] text-[#4A3525] text-xs font-medium hover:bg-[#EDE0D4] cursor-pointer"
            >
              Kembali ke Toko
            </button>
          </div>
        </div>
      </section>
    );
  }

  const updateOrder = async (
    orderId: number,
    patch: {
      orderStatus?: OrderStatus;
      paymentStatus?: 'unpaid' | 'paid' | 'refunded';
      courierName?: string;
      trackingUrl?: string;
    },
  ) => {
    const res = await authFetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showNotice('Status pesanan berhasil diperbarui.');
      await loadAdminData();
    } else {
      const d = await res.json();
      showNotice(d.error || 'Gagal memperbarui pesanan.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const payload = {
      categoryId: Number(editingProduct.categoryId || categories[0]?.id || 1),
      name: String(editingProduct.name || '').trim(),
      description: String(editingProduct.description || '').trim(),
      ingredients: String(editingProduct.ingredients || '').trim(),
      price: Number(editingProduct.price || 25000),
      imageUrl: String(editingProduct.imageUrl || IMAGE_PRESETS[0].url),
      imageFocus: (editingProduct.imageFocus as 'left' | 'center' | 'right') || 'center',
      stockQty: Number(editingProduct.stockQty ?? 25),
      isAvailable: Boolean(editingProduct.isAvailable ?? true),
      isBestSeller: Boolean(editingProduct.isBestSeller ?? false),
      isNewArrival: Boolean(editingProduct.isNewArrival ?? false),
      variantTag: String(editingProduct.variantTag || 'Sweet'),
      hasTempOption: Boolean(editingProduct.hasTempOption),
      hasSugarOption: Boolean(editingProduct.hasSugarOption),
      hasIceOption: Boolean(editingProduct.hasIceOption),
      hasReheatOption: Boolean(editingProduct.hasReheatOption),
      hasSpicyOption: Boolean(editingProduct.hasSpicyOption),
    };

    const isEdit = Boolean(editingProduct.id);
    const res = await authFetch(
      isEdit ? `/api/admin/products/${editingProduct.id}` : '/api/admin/products',
      {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      },
    );
    if (res.ok) {
      setEditingProduct(null);
      await onRefreshCatalog();
      await loadAdminData();
      showNotice(isEdit ? 'Menu berhasil diperbarui.' : 'Menu baru berhasil ditambahkan.');
    } else {
      const d = await res.json();
      showNotice(d.error || 'Gagal menyimpan menu.');
    }
  };

  const handleDeleteProduct = async (id: number, name: string) => {
    const res = await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await onRefreshCatalog();
      await loadAdminData();
      showNotice(`Menu "${name}" dihapus.`);
    }
  };

  const handleToggleProductAvailability = async (p: Product) => {
    const res = await authFetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isAvailable: !p.isAvailable }),
    });
    if (res.ok) {
      await onRefreshCatalog();
      showNotice(`${p.name}: ${!p.isAvailable ? 'Tersedia' : 'Sold Out'}.`);
    }
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    if (file.size > 1_800_000) {
      showNotice('Ukuran foto maksimal 1.8 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingProduct((prev) => (prev ? { ...prev, imageUrl: reader.result as string } : null));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddon.name.trim()) return;
    const res = await authFetch('/api/admin/addons', {
      method: 'POST',
      body: JSON.stringify({
        name: newAddon.name.trim(),
        categoryScope: newAddon.categoryScope,
        price: Number(newAddon.price || 0),
        isAvailable: true,
      }),
    });
    if (res.ok) {
      setNewAddon({ name: '', categoryScope: 'all', price: '5000' });
      await onRefreshCatalog();
      showNotice('Add-on baru ditambahkan.');
    }
  };

  const handleAddBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBundle.name.trim()) return;
    const res = await authFetch('/api/admin/bundles', {
      method: 'POST',
      body: JSON.stringify({
        name: newBundle.name.trim(),
        description: newBundle.description.trim() || 'Paket hemat Tasty Pastry.',
        itemsSummary: newBundle.itemsSummary.trim() || 'Kombinasi pilihan menu',
        originalPrice: Number(newBundle.originalPrice || 60000),
        bundlePrice: Number(newBundle.bundlePrice || 49000),
        imageUrl: newBundle.imageUrl,
        isActive: true,
      }),
    });
    if (res.ok) {
      setNewBundle({
        name: '',
        description: '',
        itemsSummary: '',
        originalPrice: '60000',
        bundlePrice: '49000',
        imageUrl: IMAGE_PRESETS[0].url,
      });
      await onRefreshCatalog();
      showNotice('Paket bundling baru ditambahkan.');
    }
  };

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromo.code.trim()) return;
    const res = await authFetch('/api/admin/promotions', {
      method: 'POST',
      body: JSON.stringify({
        code: newPromo.code.trim().toUpperCase(),
        title: newPromo.title.trim() || 'Promo Spesial Tasty Pastry',
        discountType: newPromo.discountType,
        discountValue: Number(newPromo.discountValue || 0),
        minPurchase: Number(newPromo.minPurchase || 0),
        maxDiscount: Number(newPromo.maxDiscount || 0),
        validFrom: '2026-01-01',
        validUntil: newPromo.validUntil,
        isActive: true,
      }),
    });
    if (res.ok) {
      setNewPromo({
        code: '',
        title: '',
        discountType: 'fixed',
        discountValue: '10000',
        minPurchase: '50000',
        maxDiscount: '0',
        validUntil: '2027-12-31',
      });
      await loadAdminData();
      await onRefreshCatalog();
      showNotice('Kode voucher berhasil dibuat.');
    } else {
      const d = await res.json();
      showNotice(d.error || 'Gagal membuat voucher.');
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ElementType }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Pesanan & Dapur', icon: ChefHat },
    { id: 'menu', label: 'Kelola Menu', icon: Coffee },
    { id: 'addons', label: 'Add-ons & Bundling', icon: Layers },
    { id: 'customers', label: 'Pelanggan', icon: Users },
    { id: 'promos', label: 'Promo & Voucher', icon: Tag },
    { id: 'reports', label: 'Laporan Penjualan', icon: BarChart3 },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row bg-[#FAF6F2]">
      {/* Sidebar */}
      <aside className="no-print lg:w-64 shrink-0 bg-[#FFFDFB] border-b lg:border-b-0 lg:border-r border-[#E4D5C7] p-4 lg:p-5 flex flex-col">
        <div className="flex items-center justify-between lg:block mb-4 lg:mb-6">
          <div>
            <p className="text-[11px] font-medium text-[#9C6644]">Dashboard Pengelola</p>
            <h2 className="font-display text-lg font-semibold text-[#4A3525]">
              TASTY PASTRY Admin
            </h2>
          </div>
          <button
            onClick={onExitAdmin}
            className="lg:hidden inline-flex items-center gap-1.5 text-xs text-[#785D47] hover:text-[#4A3525]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Toko</span>
          </button>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
          {navItems.map((it) => {
            const Icon = it.icon;
            const active = tab === it.id;
            return (
              <button
                key={it.id}
                onClick={() => setTab(it.id)}
                className={`inline-flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4A3525] text-[#FFFDFB]'
                    : 'text-[#5C442E] hover:bg-[#EDE0D4]/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>{it.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto pt-6 border-t border-[#E4D5C7] space-y-3">
          <div className="rounded-xl overflow-hidden border border-[#E4D5C7] aspect-[16/10] relative">
            <ProductImage
              src={IMAGES.cafeInterior}
              alt="Outlet Tasty Pastry"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C12]/75 via-transparent to-transparent" />
            <span className="absolute bottom-2 left-2.5 text-[10px] font-medium text-[#FFFDFB]">
              Kemang Outlet · Open
            </span>
          </div>
          <p className="text-[11px] text-[#785D47] truncate">{profile.email}</p>
          <button
            onClick={onExitAdmin}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#E4D5C7] text-xs font-medium text-[#4A3525] hover:bg-[#EDE0D4] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Halaman Toko</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Atmospheric Cafe Header Banner */}
        <div className="relative rounded-2xl overflow-hidden border border-[#E4D5C7] soft-warm-shadow">
          <ProductImage
            src={IMAGES.cafeInterior}
            alt="Suasana cafe Tasty Pastry"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2A1C12]/88 via-[#3B281B]/72 to-[#4A3525]/45" />
          <div className="relative z-10 p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
            <div className="text-[#FFFDFB]">
              <p className="text-xs text-[#EDE0D4]/90">
                TASTY PASTRY Admin / {navItems.find((n) => n.id === tab)?.label}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-xs text-[#EDE0D4]/85 mt-1 max-w-md">
                Kelola stok menu harian, pantau antrean dapur & barista, cetak invoice resi PDF,
                dan lihat performa penjualan outlet secara real-time.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  loadAdminData();
                  onRefreshCatalog();
                }}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#FFFDFB]/35 bg-[#FFFDFB]/15 backdrop-blur-xs text-xs font-medium text-[#FFFDFB] hover:bg-[#FFFDFB]/25 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Segarkan Data</span>
              </button>
              {tab === 'menu' && (
              <button
                onClick={() =>
                  setEditingProduct({
                    categoryId: categories[0]?.id,
                    name: '',
                    description: '',
                    ingredients: '',
                    price: 30000,
                    imageUrl: IMAGE_PRESETS[0].url,
                    imageFocus: 'center',
                    stockQty: 25,
                    isAvailable: true,
                    isBestSeller: false,
                    isNewArrival: true,
                    variantTag: 'Sweet',
                    hasTempOption: true,
                    hasSugarOption: true,
                    hasIceOption: true,
                    hasReheatOption: false,
                    hasSpicyOption: false,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#FFFDFB] text-[#4A3525] text-xs font-semibold hover:bg-[#EDE0D4] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Menu</span>
              </button>
            )}
            </div>
          </div>
        </div>

        {toast && (
          <div className="p-3 rounded-xl bg-[#EDE0D4] border border-[#DDB892] text-xs font-medium text-[#4A3525]">
            {toast}
          </div>
        )}

        {/* === OVERVIEW === */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              {[
                { label: 'Pendapatan Hari Ini', val: formatIDR(analytics?.todayRevenue ?? 0) },
                { label: 'Pendapatan Bulan Ini', val: formatIDR(analytics?.monthRevenue ?? 0) },
                { label: 'Pesanan Masuk', val: String(analytics?.totalOrders ?? 0) },
                { label: 'Menu Aktif', val: String(analytics?.activeProducts ?? 0) },
                { label: 'Pelanggan', val: String(analytics?.totalCustomers ?? 0) },
                { label: 'Item Terjual', val: String(analytics?.totalItemsSold ?? 0) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-xl p-4"
                >
                  <p className="text-[11px] text-[#785D47]">{kpi.label}</p>
                  <p className="font-mono text-lg font-semibold text-[#4A3525] mt-1 tabular-nums truncate">
                    {kpi.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-7 bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5">
                <h3 className="font-display text-base font-semibold text-[#4A3525] mb-4">
                  Tren Penjualan 7 Hari Terakhir
                </h3>
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics?.dailySales ?? []}>
                      <defs>
                        <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#B08968" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#B08968" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4D5C7" />
                      <XAxis dataKey="date" tick={{ fill: '#785D47', fontSize: 11 }} />
                      <YAxis
                        tick={{ fill: '#785D47', fontSize: 11 }}
                        tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                      />
                      <Tooltip
                        formatter={(val: unknown) => [formatIDR(Number(val)), 'Pendapatan']}
                        contentStyle={{
                          background: '#FFFDFB',
                          borderColor: '#DDB892',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#9C6644"
                        strokeWidth={2}
                        fill="url(#revFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="xl:col-span-5 bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5">
                <h3 className="font-display text-base font-semibold text-[#4A3525] mb-4">
                  Menu Paling Laris
                </h3>
                <div className="divide-y divide-[#E4D5C7] text-xs">
                  {(analytics?.topProducts ?? []).slice(0, 6).map((tp) => (
                    <div key={tp.name} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-[#4A3525] truncate">{tp.name}</p>
                        <p className="text-[11px] text-[#785D47]">{tp.category}</p>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <p className="font-mono font-semibold text-[#4A3525]">{tp.qty} terjual</p>
                        <p className="text-[11px] text-[#785D47]">{formatIDR(tp.revenue)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent orders */}
            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-[#E4D5C7] flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[#4A3525]">
                  Pesanan Terbaru
                </h3>
                <button
                  onClick={() => setTab('orders')}
                  className="text-xs font-medium text-[#9C6644] hover:text-[#4A3525] underline cursor-pointer"
                >
                  Kelola Semua
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6F2] text-[#785D47]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Invoice & Resi</th>
                      <th className="py-3 px-4 font-medium">Pelanggan</th>
                      <th className="py-3 px-4 font-medium">Tipe</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Total</th>
                      <th className="py-3 px-4 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D5C7]">
                    {orders.slice(0, 6).map((o) => {
                      const meta = ORDER_STATUS_META[o.orderStatus] ?? ORDER_STATUS_META['pending_payment'];
                      return (
                        <tr key={o.id} className="hover:bg-[#FAF6F2]/60">
                          <td className="py-3 px-4 font-mono">
                            <p className="font-medium text-[#4A3525]">{o.orderCode}</p>
                            <p className="text-[11px] text-[#785D47]">{o.trackingNumber}</p>
                          </td>
                          <td className="py-3 px-4 text-[#4A3525]">{o.customerName}</td>
                          <td className="py-3 px-4 text-[#785D47]">
                            {ORDER_TYPE_LABEL[o.orderType]}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded border text-[11px] ${meta.tone}`}>
                              {meta.shortLabel}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-medium tabular-nums">
                            {formatIDR(o.totalAmount)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => onOpenInvoice(o)}
                              className="inline-flex items-center gap-1 text-[#9C6644] hover:text-[#4A3525] font-medium cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Resi</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* === ORDERS & KITCHEN VIEW === */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {['all', 'pending_payment', 'confirmed', 'preparing', 'ready', 'delivering', 'completed'].map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      orderStatusFilter === st
                        ? 'bg-[#4A3525] text-[#FFFDFB] border-[#4A3525]'
                        : 'bg-[#FFFDFB] text-[#5C442E] border-[#E4D5C7] hover:bg-[#EDE0D4]'
                    }`}
                  >
                    {st === 'all' ? 'Semua Status' : ORDER_STATUS_META[st]?.shortLabel || st}
                  </button>
                ),
              )}
              <select
                value={orderTypeFilter}
                onChange={(e) => setOrderTypeFilter(e.target.value)}
                className="ml-auto px-3 py-1.5 rounded-lg border border-[#E4D5C7] bg-[#FFFDFB] text-xs text-[#4A3525]"
              >
                <option value="all">Semua Layanan</option>
                <option value="dine_in">Dine-In</option>
                <option value="takeaway">Takeaway</option>
                <option value="delivery">Delivery</option>
              </select>
            </div>

            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-10 text-center text-sm text-[#785D47]">
                  Tidak ada pesanan yang cocok dengan filter saat ini.
                </div>
              ) : (
                filteredOrders.map((o) => {
                  const meta = ORDER_STATUS_META[o.orderStatus] ?? ORDER_STATUS_META['pending_payment'];
                  return (
                    <div
                      key={o.id}
                      className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-[#E4D5C7]">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#785D47]">
                            <span className="font-mono font-semibold text-[#4A3525]">
                              {o.orderCode}
                            </span>
                            <span>·</span>
                            <span className="font-mono text-[#9C6644]">{o.trackingNumber}</span>
                            <span>·</span>
                            <span>Antrean {o.queueNumber}</span>
                          </div>
                          <p className="text-sm font-semibold text-[#4A3525] mt-1">
                            {o.customerName} ({o.customerPhone}) · {ORDER_TYPE_LABEL[o.orderType]}
                            {o.orderType === 'dine_in' && o.tableNumber
                              ? ` — ${o.tableNumber}`
                              : ''}
                          </p>
                          <p className="text-xs text-[#785D47] mt-0.5 tabular-nums">
                            {formatDateTime(o.createdAt)} ·{' '}
                            {PAYMENT_METHOD_LABEL[o.paymentMethod]} ·{' '}
                            <strong
                              className={
                                o.paymentStatus === 'paid' ? 'text-[#2E5D3B]' : 'text-[#8C5828]'
                              }
                            >
                              {PAYMENT_STATUS_LABEL[o.paymentStatus]}
                            </strong>
                          </p>
                          {o.orderType === 'delivery' && (
                            <p className="text-xs text-[#5C442E] mt-1">
                              Alamat: {o.shippingAddress}, {o.shippingCity} {o.shippingPostalCode} ·
                              Kurir: <strong>{o.courierName}</strong>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-1 rounded border text-xs ${meta.tone}`}>
                            {meta.shortLabel}
                          </span>
                          <button
                            onClick={() => onOpenInvoice(o)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Cetak Invoice & Resi</span>
                          </button>
                        </div>
                      </div>

                      {/* Kitchen items detail */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        {o.items.map((it, i) => (
                          <div key={i} className="p-2.5 rounded-lg bg-[#FAF6F2] border border-[#E4D5C7]/70">
                            <div className="flex justify-between font-semibold text-[#4A3525]">
                              <span>
                                {it.qty}x {it.itemName}
                              </span>
                              <span className="font-mono tabular-nums">{formatIDR(it.lineTotal)}</span>
                            </div>
                            {it.customizationText && (
                              <p className="text-[#5C442E] mt-0.5">{it.customizationText}</p>
                            )}
                            {it.note && (
                              <p className="text-[#9C6644] italic mt-0.5">Catatan: {it.note}</p>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Workflow Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4D5C7]">
                        <div className="flex flex-wrap items-center gap-2">
                          {o.paymentStatus !== 'paid' && (
                            <button
                              onClick={() =>
                                updateOrder(o.id, { paymentStatus: 'paid', orderStatus: 'confirmed' })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2E5D3B] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Konfirmasi Bayar</span>
                            </button>
                          )}
                          {o.orderStatus === 'confirmed' && (
                            <button
                              onClick={() => updateOrder(o.id, { orderStatus: 'preparing' })}
                              className="px-3 py-1.5 rounded-lg bg-[#9C6644] text-white text-xs font-medium cursor-pointer"
                            >
                              Mulai Siapkan
                            </button>
                          )}
                          {o.orderStatus === 'preparing' && (
                            <button
                              onClick={() =>
                                updateOrder(o.id, {
                                  orderStatus: o.orderType === 'delivery' ? 'delivering' : 'ready',
                                })
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#9C6644] text-white text-xs font-medium cursor-pointer"
                            >
                              {o.orderType === 'delivery' ? 'Kirim Kurir' : 'Siap Diambil'}
                            </button>
                          )}
                          {(o.orderStatus === 'ready' || o.orderStatus === 'delivering') && (
                            <button
                              onClick={() => updateOrder(o.id, { orderStatus: 'completed' })}
                              className="px-3 py-1.5 rounded-lg bg-[#4A3525] text-white text-xs font-medium cursor-pointer"
                            >
                              Tandai Selesai
                            </button>
                          )}
                          {o.orderType === 'delivery' && (
                            <button
                              onClick={() => {
                                setEditingCourierOrder(o);
                                setCourierDraft({
                                  courierName: o.courierName,
                                  trackingUrl: o.trackingUrl,
                                });
                              }}
                              className="px-3 py-1.5 rounded-lg border border-[#E4D5C7] text-xs text-[#4A3525] hover:bg-[#EDE0D4] cursor-pointer"
                            >
                              Atur Kurir & Resi
                            </button>
                          )}
                        </div>

                        <p className="font-mono text-sm font-semibold text-[#4A3525] tabular-nums">
                          Total: {formatIDR(o.totalAmount)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* === MENU CRUD === */}
        {tab === 'menu' && (
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[#785D47] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Cari menu atau kategori..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FFFDFB] text-xs"
              />
            </div>

            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6F2] text-[#785D47]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Menu</th>
                      <th className="py-3 px-4 font-medium">Kategori</th>
                      <th className="py-3 px-4 font-medium text-right">Harga</th>
                      <th className="py-3 px-4 font-medium text-center">Stok</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D5C7]">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF6F2]/55">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#EDE0D4] shrink-0">
                              <ProductImage src={p.imageUrl} alt={p.name} focus={p.imageFocus} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#4A3525] truncate">{p.name}</p>
                              <p className="text-[11px] text-[#785D47]">
                                {p.isBestSeller ? 'Best Seller' : ''}
                                {p.isBestSeller && p.isNewArrival ? ' · ' : ''}
                                {p.isNewArrival ? 'New' : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#785D47]">{p.categoryName}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatIDR(p.price)}
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums">
                          {p.stockQty}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleToggleProductAvailability(p)}
                            className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                              p.isAvailable
                                ? 'text-[#2E5D3B] bg-[#EEF6F0] border-[#B6D7BE]'
                                : 'text-[#8E2F2F] bg-[#F8E7E7] border-[#E5C1C1]'
                            }`}
                          >
                            {p.isAvailable ? 'Tersedia' : 'Sold Out'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => setEditingProduct(p)}
                            className="p-1.5 text-[#785D47] hover:text-[#4A3525] cursor-pointer"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1.5 text-[#785D47] hover:text-[#8E2F2F] cursor-pointer ml-1"
                            aria-label={`Hapus ${p.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* === ADDONS & BUNDLES === */}
        {tab === 'addons' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5 space-y-4">
              <h3 className="font-display text-lg font-semibold text-[#4A3525]">
                Kelola Add-ons & Topping
              </h3>
              <form onSubmit={handleAddAddon} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newAddon.name}
                  onChange={(e) => setNewAddon({ ...newAddon, name: e.target.value })}
                  placeholder="Nama topping"
                  className="px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-xs"
                />
                <select
                  value={newAddon.categoryScope}
                  onChange={(e) => setNewAddon({ ...newAddon, categoryScope: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-xs"
                >
                  <option value="all">Semua Menu</option>
                  <option value="drink">Minuman</option>
                  <option value="pastry">Pastry & Cake</option>
                  <option value="savory">Makanan Berat</option>
                </select>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={0}
                    value={newAddon.price}
                    onChange={(e) => setNewAddon({ ...newAddon, price: e.target.value })}
                    placeholder="Harga"
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-xs font-mono"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-[#4A3525] text-white text-xs shrink-0 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </form>

              <div className="divide-y divide-[#E4D5C7] text-xs">
                {addons.map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-[#4A3525]">{a.name}</p>
                      <p className="text-[11px] text-[#785D47]">
                        Scope: {a.categoryScope} · {formatIDR(a.price)}
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        await authFetch(`/api/admin/addons/${a.id}`, { method: 'DELETE' });
                        await onRefreshCatalog();
                        showNotice('Add-on dihapus.');
                      }}
                      className="p-1.5 text-[#785D47] hover:text-[#8E2F2F] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5 space-y-4">
              <h3 className="font-display text-lg font-semibold text-[#4A3525]">
                Kelola Paket Bundling Hemat
              </h3>
              <form onSubmit={handleAddBundle} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  required
                  value={newBundle.name}
                  onChange={(e) => setNewBundle({ ...newBundle, name: e.target.value })}
                  placeholder="Nama paket (mis. Afternoon Tea Set)"
                  className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
                />
                <input
                  type="text"
                  value={newBundle.itemsSummary}
                  onChange={(e) => setNewBundle({ ...newBundle, itemsSummary: e.target.value })}
                  placeholder="Isi paket (mis. 1 Coffee + 1 Salt Bread)"
                  className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={newBundle.originalPrice}
                    onChange={(e) => setNewBundle({ ...newBundle, originalPrice: e.target.value })}
                    placeholder="Harga normal"
                    className="px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] font-mono"
                  />
                  <input
                    type="number"
                    value={newBundle.bundlePrice}
                    onChange={(e) => setNewBundle({ ...newBundle, bundlePrice: e.target.value })}
                    placeholder="Harga bundling"
                    className="px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#4A3525] text-white font-medium cursor-pointer"
                >
                  Simpan Paket Bundling
                </button>
              </form>

              <div className="divide-y divide-[#E4D5C7] text-xs">
                {bundles.map((b) => (
                  <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#4A3525]">{b.name}</p>
                      <p className="text-[11px] text-[#785D47] truncate">{b.itemsSummary}</p>
                      <p className="font-mono text-[11px] mt-0.5">
                        <span className="line-through text-[#9C8470] mr-2">
                          {formatIDR(b.originalPrice)}
                        </span>
                        <span className="text-[#9C6644] font-semibold">
                          {formatIDR(b.bundlePrice)}
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        await authFetch(`/api/admin/bundles/${b.id}`, { method: 'DELETE' });
                        await onRefreshCatalog();
                        showNotice('Bundling dihapus.');
                      }}
                      className="p-1.5 text-[#785D47] hover:text-[#8E2F2F] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* === CUSTOMERS === */}
        {tab === 'customers' && (
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[#785D47] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={custSearch}
                onChange={(e) => setCustSearch(e.target.value)}
                placeholder="Cari nama, email, atau nomor WA..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FFFDFB] text-xs"
              />
            </div>

            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6F2] text-[#785D47]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Nama Pelanggan</th>
                      <th className="py-3 px-4 font-medium">Email & WhatsApp</th>
                      <th className="py-3 px-4 font-medium">Alamat</th>
                      <th className="py-3 px-4 font-medium text-center">Transaksi</th>
                      <th className="py-3 px-4 font-medium text-right">Total Belanja</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D5C7]">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-[#FAF6F2]/50">
                        <td className="py-3 px-4 font-medium text-[#4A3525]">
                          {c.fullName}
                          {c.role === 'admin' && (
                            <span className="ml-2 text-[10px] text-[#9C6644]">(Admin)</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#5C442E]">
                          <p>{c.email}</p>
                          <p className="text-[11px] text-[#785D47]">{c.phone || '-'}</p>
                        </td>
                        <td className="py-3 px-4 text-[#785D47]">
                          {c.address ? `${c.address}, ${c.city}` : '-'}
                        </td>
                        <td className="py-3 px-4 text-center font-mono tabular-nums">
                          {c.totalOrders ?? 0}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-medium tabular-nums">
                          {formatIDR(c.totalSpent ?? 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* === PROMOTIONS & VOUCHERS === */}
        {tab === 'promos' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddPromo}
              className="xl:col-span-4 bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5 space-y-3 text-xs h-fit"
            >
              <h3 className="font-display text-lg font-semibold text-[#4A3525]">
                Buat Voucher Baru
              </h3>
              <input
                type="text"
                required
                value={newPromo.code}
                onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                placeholder="Kode (mis. KOPIHEMAT20)"
                className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] font-mono"
              />
              <input
                type="text"
                required
                value={newPromo.title}
                onChange={(e) => setNewPromo({ ...newPromo, title: e.target.value })}
                placeholder="Judul promo"
                className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newPromo.discountType}
                  onChange={(e) =>
                    setNewPromo({
                      ...newPromo,
                      discountType: e.target.value as 'fixed' | 'percent',
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
                >
                  <option value="fixed">Potongan Nominal</option>
                  <option value="percent">Persentase (%)</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={newPromo.discountValue}
                  onChange={(e) => setNewPromo({ ...newPromo, discountValue: e.target.value })}
                  placeholder="Nilai"
                  className="px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[#785D47] mb-1">Min. Belanja</label>
                  <input
                    type="number"
                    min={0}
                    value={newPromo.minPurchase}
                    onChange={(e) => setNewPromo({ ...newPromo, minPurchase: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#785D47] mb-1">Berlaku s/d</label>
                  <input
                    type="date"
                    value={newPromo.validUntil}
                    onChange={(e) => setNewPromo({ ...newPromo, validUntil: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#4A3525] text-white font-medium cursor-pointer"
              >
                Aktifkan Voucher
              </button>
            </form>

            <div className="xl:col-span-8 bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF6F2] text-[#785D47]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Kode</th>
                    <th className="py-3 px-4 font-medium">Diskon</th>
                    <th className="py-3 px-4 font-medium">Min. Belanja</th>
                    <th className="py-3 px-4 font-medium">Dipakai</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4D5C7]">
                  {promotions.map((pr) => (
                    <tr key={pr.id}>
                      <td className="py-3 px-4">
                        <p className="font-mono font-semibold text-[#4A3525]">{pr.code}</p>
                        <p className="text-[11px] text-[#785D47]">{pr.title}</p>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {pr.discountType === 'percent'
                          ? `${pr.discountValue}%`
                          : formatIDR(pr.discountValue)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        {formatIDR(pr.minPurchase)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">{pr.usageCount}x</td>
                      <td className="py-3 px-4">
                        <button
                          onClick={async () => {
                            await authFetch(`/api/admin/promotions/${pr.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ isActive: !pr.isActive }),
                            });
                            await loadAdminData();
                            await onRefreshCatalog();
                          }}
                          className={`px-2.5 py-1 rounded border text-[11px] cursor-pointer ${
                            pr.isActive
                              ? 'text-[#2E5D3B] bg-[#EEF6F0] border-[#B6D7BE]'
                              : 'text-[#785D47] bg-[#FAF6F2] border-[#E4D5C7]'
                          }`}
                        >
                          {pr.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={async () => {
                            await authFetch(`/api/admin/promotions/${pr.id}`, { method: 'DELETE' });
                            await loadAdminData();
                            await onRefreshCatalog();
                          }}
                          className="p-1.5 text-[#785D47] hover:text-[#8E2F2F] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* === SALES REPORT === */}
        {tab === 'reports' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-xl p-5">
                <p className="text-xs text-[#785D47]">Average Order Value (AOV)</p>
                <p className="font-mono text-2xl font-semibold text-[#4A3525] mt-1 tabular-nums">
                  {formatIDR(analytics?.avgOrderValue ?? 0)}
                </p>
              </div>
              <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-xl p-5">
                <p className="text-xs text-[#785D47]">Customer Retention Rate</p>
                <p className="font-mono text-2xl font-semibold text-[#4A3525] mt-1 tabular-nums">
                  {analytics?.retentionRate ?? 0}%
                </p>
              </div>
              <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-xl p-5">
                <p className="text-xs text-[#785D47]">Total Pendapatan Bulan Ini</p>
                <p className="font-mono text-2xl font-semibold text-[#4A3525] mt-1 tabular-nums">
                  {formatIDR(analytics?.monthRevenue ?? 0)}
                </p>
              </div>
            </div>

            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="font-display text-base font-semibold text-[#4A3525]">
                  Grafik Pendapatan {reportView === 'daily' ? 'Harian' : 'Bulanan'}
                </h3>
                <div className="flex p-1 bg-[#EDE0D4] rounded-lg">
                  <button
                    onClick={() => setReportView('daily')}
                    className={`px-3 py-1 text-xs rounded-md cursor-pointer ${
                      reportView === 'daily' ? 'bg-[#FFFDFB] text-[#4A3525]' : 'text-[#785D47]'
                    }`}
                  >
                    Harian
                  </button>
                  <button
                    onClick={() => setReportView('monthly')}
                    className={`px-3 py-1 text-xs rounded-md cursor-pointer ${
                      reportView === 'monthly' ? 'bg-[#FFFDFB] text-[#4A3525]' : 'text-[#785D47]'
                    }`}
                  >
                    Bulanan
                  </button>
                </div>
              </div>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={
                      reportView === 'daily'
                        ? (analytics?.dailySales ?? []).map((d) => ({
                            label: d.date,
                            revenue: d.revenue,
                            orders: d.orders,
                          }))
                        : (analytics?.monthlySales ?? []).map((m) => ({
                            label: m.month,
                            revenue: m.revenue,
                            orders: m.orders,
                          }))
                    }
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4D5C7" />
                    <XAxis dataKey="label" tick={{ fill: '#785D47', fontSize: 11 }} />
                    <YAxis
                      tick={{ fill: '#785D47', fontSize: 11 }}
                      tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [formatIDR(Number(val)), 'Pendapatan']}
                      contentStyle={{ background: '#FFFDFB', borderColor: '#DDB892', borderRadius: 10 }}
                    />
                    <Bar dataKey="revenue" fill="#B08968" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5">
                <h3 className="font-display text-base font-semibold text-[#4A3525] mb-4">
                  Performa per Kategori
                </h3>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.categoryPerformance ?? []} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4D5C7" />
                      <XAxis
                        type="number"
                        tick={{ fill: '#785D47', fontSize: 11 }}
                        tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                      />
                      <YAxis
                        dataKey="category"
                        type="category"
                        width={100}
                        tick={{ fill: '#4A3525', fontSize: 11 }}
                      />
                      <Tooltip formatter={(val: unknown) => [formatIDR(Number(val)), 'Omzet']} />
                      <Bar dataKey="revenue" fill="#9C6644" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5">
                <h3 className="font-display text-base font-semibold text-[#4A3525] mb-4">
                  Jam Tersibuk (Peak Hours)
                </h3>
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.peakHours ?? []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E4D5C7" />
                      <XAxis dataKey="hour" tick={{ fill: '#785D47', fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fill: '#785D47', fontSize: 11 }} />
                      <Tooltip formatter={(val: unknown) => [String(val ?? 0), 'Pesanan']} />
                      <Bar dataKey="orders" fill="#DDB892" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Edit Courier Modal */}
      {editingCourierOrder && (
        <div className="fixed inset-0 z-50 bg-[#2C1E14]/55 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FFFDFB] rounded-2xl border border-[#E4D5C7] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#4A3525]">
                Atur Kurir & Link Tracking
              </h3>
              <button
                onClick={() => setEditingCourierOrder(null)}
                className="p-1 text-[#785D47] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-mono text-xs text-[#9C6644]">{editingCourierOrder.trackingNumber}</p>
            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">Nama Kurir</label>
              <input
                type="text"
                value={courierDraft.courierName}
                onChange={(e) =>
                  setCourierDraft({ ...courierDraft, courierName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">Link Tracking</label>
              <input
                type="url"
                value={courierDraft.trackingUrl}
                onChange={(e) =>
                  setCourierDraft({ ...courierDraft, trackingUrl: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm"
              />
            </div>
            <button
              onClick={async () => {
                await updateOrder(editingCourierOrder.id, courierDraft);
                setEditingCourierOrder(null);
              }}
              className="w-full py-2.5 rounded-xl bg-[#4A3525] text-white text-xs font-medium cursor-pointer"
            >
              Simpan Pengiriman
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#2C1E14]/55 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-2xl bg-[#FFFDFB] rounded-2xl border border-[#E4D5C7] p-6 space-y-4 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#4A3525]">
                {editingProduct.id ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1 text-[#785D47] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Kategori *</label>
                <select
                  value={editingProduct.categoryId || categories[0]?.id}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, categoryId: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Harga (Rp) *</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={editingProduct.price ?? 25000}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Stok Porsi Hari Ini</label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.stockQty ?? 25}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, stockQty: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] font-mono"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium mb-1">Deskripsi Rasa & Tekstur *</label>
              <textarea
                rows={2}
                required
                value={editingProduct.description || ''}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, description: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
              />
            </div>

            <div className="text-xs">
              <label className="block font-medium mb-1">Komposisi Bahan</label>
              <input
                type="text"
                value={editingProduct.ingredients || ''}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, ingredients: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Pilih Foto Galeri / Upload</label>
                <select
                  value={
                    IMAGE_PRESETS.some((p) => p.url === editingProduct.imageUrl)
                      ? editingProduct.imageUrl
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      setEditingProduct({ ...editingProduct, imageUrl: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] mb-2"
                >
                  <option value="">-- Gunakan URL / Upload --</option>
                  {IMAGE_PRESETS.map((pr) => (
                    <option key={pr.url} value={pr.url}>
                      {pr.label}
                    </option>
                  ))}
                </select>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageFileChange}
                  className="text-[11px] text-[#785D47]"
                />
              </div>
              <div className="flex items-center gap-3">
                <div className="w-24 h-20 rounded-xl overflow-hidden border border-[#E4D5C7] shrink-0">
                  <ProductImage src={editingProduct.imageUrl || ''} alt="Preview" />
                </div>
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.isBestSeller)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, isBestSeller: e.target.checked })
                      }
                    />
                    <span>Best Seller</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.isNewArrival)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, isNewArrival: e.target.checked })
                      }
                    />
                    <span>New Arrival</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(editingProduct.isAvailable)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, isAvailable: e.target.checked })
                      }
                    />
                    <span>Tersedia</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs pt-2 border-t border-[#E4D5C7]">
              {[
                { key: 'hasTempOption', label: 'Hot / Iced' },
                { key: 'hasSugarOption', label: 'Level Gula' },
                { key: 'hasIceOption', label: 'Level Es' },
                { key: 'hasReheatOption', label: 'Opsi Reheat' },
                { key: 'hasSpicyOption', label: 'Level Pedas' },
              ].map((opt) => (
                <label key={opt.key} className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean((editingProduct as Record<string, unknown>)[opt.key])}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        [opt.key]: e.target.checked,
                      })
                    }
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E4D5C7]">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 rounded-lg border border-[#E4D5C7] text-xs cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#4A3525] text-white text-xs font-medium cursor-pointer"
              >
                Simpan Menu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
