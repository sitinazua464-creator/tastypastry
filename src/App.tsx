import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ArrowRight,
  Clock,
  Coffee,
  Croissant,
  Heart,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Search,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import type {
  Addon,
  Bundle,
  CartItem,
  Category,
  CustomizationSelection,
  Order,
  Product,
  Promotion,
  Review,
  SelectedAddon,
  UserProfile,
} from './types.ts';
import { formatIDR, IMAGES, STORE_INFO } from './lib/constants.ts';
import {
  auth,
  completeGoogleRedirectSignIn,
  getFriendlyAuthError,
  logOut,
  registerWithEmail,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  type FriendlyAuthError,
} from './lib/firebase.ts';
import {
  getLocalCatalog,
  getLocalMyOrders,
  getOrCreateLocalProfile,
  LOCAL_STORE_EVENT,
  LOCAL_STORE_KEY,
  refreshStateFromStorage,
  validateLocalPromotion,
} from './lib/localStore.ts';
import { Navbar, type ActivePage } from './components/Navbar.tsx';
import { ProductImage } from './components/ProductImage.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { OrderTrackingView } from './components/OrderTrackingView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { InvoiceModal } from './components/InvoiceModal.tsx';

const CART_STORAGE_KEY = 'tasty_pastry_cart_v1';

const PAGE_TO_PATH: Record<ActivePage, string> = {
  home: '/',
  menu: '/menu',
  bundles: '/bundling',
  tracking: '/lacak',
  account: '/akun',
  checkout: '/checkout',
  admin: '/admin',
};

function resolvePageFromPath(pathname: string): ActivePage {
  const clean = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/menu') return 'menu';
  if (clean === '/bundling' || clean === '/bundles' || clean === '/promo') return 'bundles';
  if (clean === '/lacak' || clean === '/tracking' || clean === '/track') return 'tracking';
  if (
    clean === '/akun' ||
    clean === '/account' ||
    clean === '/login' ||
    clean === '/register' ||
    clean === '/masuk' ||
    clean === '/daftar'
  ) {
    return 'account';
  }
  if (clean === '/checkout') return 'checkout';
  if (clean === '/admin' || clean.startsWith('/admin/')) return 'admin';
  return 'home';
}

export default function App() {
  const initialCatalog = useMemo(() => getLocalCatalog(), []);
  const [activePage, setActivePage] = useState<ActivePage>(() =>
    typeof window !== 'undefined' ? resolvePageFromPath(window.location.pathname) : 'home',
  );
  const [categories, setCategories] = useState<Category[]>(initialCatalog.categories);
  const [products, setProducts] = useState<Product[]>(initialCatalog.products);
  const [addons, setAddons] = useState<Addon[]>(initialCatalog.addons);
  const [bundles, setBundles] = useState<Bundle[]>(initialCatalog.bundles);
  const [reviews, setReviews] = useState<Review[]>(initialCatalog.reviews);
  const [activePromotions, setActivePromotions] = useState<Promotion[]>(
    initialCatalog.activePromotions,
  );

  // Auth & Profile
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<FriendlyAuthError | null>(null);
  const [authNotice, setAuthNotice] = useState('');
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [recentGuestOrders, setRecentGuestOrders] = useState<Order[]>([]);

  // Cart & Promo
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [promoError, setPromoError] = useState('');

  // Modals
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Menu Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [variantFilter, setVariantFilter] = useState('all');
  const [maxPrice, setMaxPrice] = useState(200000);
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'price_desc' | 'newest'>(
    'popular',
  );

  // Feedback toast & SSE refresh signal
  const [toast, setToast] = useState('');
  const [refreshSignal, setRefreshSignal] = useState(0);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2800);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const loadCatalog = useCallback(async () => {
    const data = getLocalCatalog();
    setCategories(data.categories);
    setProducts(data.products);
    setAddons(data.addons);
    setBundles(data.bundles);
    setReviews(data.reviews);
    setActivePromotions(data.activePromotions);
  }, []);

  const syncUrlToPage = useCallback((page: ActivePage, replace = false) => {
    if (typeof window === 'undefined') return;
    const targetPath = PAGE_TO_PATH[page] || '/';
    if (window.location.pathname !== targetPath) {
      if (replace) {
        window.history.replaceState({ page }, '', targetPath);
      } else {
        window.history.pushState({ page }, '', targetPath);
      }
    }
  }, []);

  // Keep React state synced with browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setActivePage(resolvePageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadMyOrders = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      setMyOrders([]);
      return;
    }
    setMyOrders(getLocalMyOrders(current.uid, current.email));
  }, []);

  const handleAuthSuccessRedirect = useCallback(
    (localProf: UserProfile) => {
      const currentPath =
        typeof window !== 'undefined' ? resolvePageFromPath(window.location.pathname) : 'home';
      if (localProf.role === 'admin' && currentPath === 'admin') {
        setActivePage('admin');
        syncUrlToPage('admin', true);
        return;
      }
      setActivePage('account');
      syncUrlToPage('account', true);
    },
    [syncUrlToPage],
  );

  // Handle Google OAuth redirect callback (when popup fallback or redirect flow was used)
  useEffect(() => {
    let active = true;
    completeGoogleRedirectSignIn()
      .then((result) => {
        if (!active || !result?.user) return;
        const localProf = getOrCreateLocalProfile({
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName,
        });
        setProfile(localProf);
        setMyOrders(getLocalMyOrders(result.user.uid, result.user.email));
        setAuthError(null);
        setAuthNotice('');
        handleAuthSuccessRedirect(localProf);
        showToast(`Selamat datang, ${localProf.fullName}.`);
      })
      .catch((err) => {
        if (!active) return;
        const friendly = getFriendlyAuthError(err);
        setAuthError(friendly);
        showToast(friendly.message);
      });
    return () => {
      active = false;
    };
  }, [handleAuthSuccessRedirect, showToast]);

  // Listen to Firebase Auth state and auto-provision profile locally (role = 'customer' by default)
  useEffect(() => {
    try {
      const unsub = onAuthStateChanged(auth, (user) => {
        if (!user) {
          setProfile(null);
          setMyOrders([]);
          setAuthLoading(false);
          return;
        }
        const localProf = getOrCreateLocalProfile({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        });
        setProfile(localProf);
        setMyOrders(getLocalMyOrders(user.uid, user.email));
        setAuthLoading(false);
      });
      return () => unsub();
    } catch (err) {
      setAuthError(getFriendlyAuthError(err));
      setAuthLoading(false);
      return undefined;
    }
  }, []);

  // Sync Customer Side & Admin Side instantaneously in local browser + across tabs
  useEffect(() => {
    const handleLocalUpdate = () => {
      loadCatalog();
      setRefreshSignal((s) => s + 1);
      const current = auth.currentUser;
      if (current?.uid) {
        setMyOrders(getLocalMyOrders(current.uid, current.email));
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_STORE_KEY) {
        refreshStateFromStorage();
        handleLocalUpdate();
      }
    };
    window.addEventListener(LOCAL_STORE_EVENT, handleLocalUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(LOCAL_STORE_EVENT, handleLocalUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, [loadCatalog]);

  const handleClearAuthFeedback = useCallback(() => {
    setAuthError(null);
    setAuthNotice('');
  }, []);

  const handleSignInGoogle = async (useRedirect = false) => {
    setAuthError(null);
    setAuthNotice('');
    setAuthBusy(true);
    try {
      const res = await signInWithGoogle({ useRedirect });
      if (res.redirected) {
        setAuthNotice('Mengalihkan Anda ke halaman login Google...');
        return;
      }
      const user = res.credential?.user;
      if (user) {
        const localProf = getOrCreateLocalProfile({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        });
        setProfile(localProf);
        setMyOrders(getLocalMyOrders(user.uid, user.email));
        handleAuthSuccessRedirect(localProf);
        showToast(`Selamat datang, ${localProf.fullName}.`);
      }
    } catch (err) {
      const friendly = getFriendlyAuthError(err);
      setAuthError(friendly);
      setActivePage('account');
      syncUrlToPage('account', true);
      showToast(friendly.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignInEmail = async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice('');
    setAuthBusy(true);
    try {
      const credential = await signInWithEmail(email, password);
      const user = credential.user;
      const localProf = getOrCreateLocalProfile({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
      });
      setProfile(localProf);
      setMyOrders(getLocalMyOrders(user.uid, user.email));
      handleAuthSuccessRedirect(localProf);
      showToast(`Selamat datang kembali, ${localProf.fullName}.`);
      return true;
    } catch (err) {
      const friendly = getFriendlyAuthError(err);
      setAuthError(friendly);
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegisterEmail = async (
    fullName: string,
    email: string,
    password: string,
  ): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice('');
    setAuthBusy(true);
    try {
      const credential = await registerWithEmail(fullName, email, password);
      const user = credential.user;
      const localProf = getOrCreateLocalProfile({
        uid: user.uid,
        email: user.email,
        displayName: fullName,
      });
      setProfile(localProf);
      setMyOrders(getLocalMyOrders(user.uid, user.email));
      handleAuthSuccessRedirect(localProf);
      showToast(`Akun berhasil dibuat. Halo, ${localProf.fullName}!`);
      return true;
    } catch (err) {
      const friendly = getFriendlyAuthError(err);
      setAuthError(friendly);
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetPassword = async (email: string): Promise<boolean> => {
    setAuthError(null);
    setAuthNotice('');
    setAuthBusy(true);
    try {
      await requestPasswordReset(email);
      setAuthNotice(
        `Tautan reset kata sandi telah dikirim ke ${email}. Periksa kotak masuk atau folder spam Anda.`,
      );
      return true;
    } catch (err) {
      const friendly = getFriendlyAuthError(err);
      setAuthError(friendly);
      return false;
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logOut();
    } catch {
      // ensure local UI signs out cleanly even if remote revoke fails
    }
    setProfile(null);
    setMyOrders([]);
    setAuthError(null);
    setAuthNotice('');
    if (activePage === 'admin') {
      setActivePage('home');
      syncUrlToPage('home', true);
    }
    showToast('Anda telah keluar dari akun.');
  };

  const handleAddToCart = (payload: {
    product: Product;
    qty: number;
    customization: CustomizationSelection;
    addons: SelectedAddon[];
    note: string;
    orderNow?: boolean;
  }) => {
    const addonKey = payload.addons
      .map((a) => a.id)
      .sort()
      .join(',');
    const custKey = JSON.stringify(payload.customization);
    const key = `p-${payload.product.id}-${custKey}-${addonKey}-${payload.note}`;

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + payload.qty };
        return next;
      }
      return [
        ...prev,
        {
          key,
          productId: payload.product.id,
          bundleId: null,
          itemName: payload.product.name,
          categoryName: payload.product.categoryName || 'Menu',
          unitPrice: payload.product.price,
          qty: payload.qty,
          imageUrl: payload.product.imageUrl,
          imageFocus: payload.product.imageFocus,
          customization: payload.customization,
          addons: payload.addons,
          note: payload.note,
        },
      ];
    });

    setSelectedProduct(null);
    if (payload.orderNow) {
      setActivePage('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      showToast(`${payload.product.name} ditambahkan ke keranjang.`);
    }
  };

  const handleAddBundleToCart = (bundle: Bundle) => {
    const key = `b-${bundle.id}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          key,
          productId: null,
          bundleId: bundle.id,
          itemName: `Paket ${bundle.name}`,
          categoryName: 'Bundling',
          unitPrice: bundle.bundlePrice,
          qty: 1,
          imageUrl: bundle.imageUrl,
          customization: {},
          addons: [],
          note: bundle.itemsSummary,
        },
      ];
    });
    showToast(`Paket ${bundle.name} ditambahkan ke keranjang.`);
  };

  const handleQuickAdd = (product: Product) => {
    if (!product.isAvailable || product.stockQty <= 0) return;
    const defaultCustom: CustomizationSelection = {};
    if (product.hasTempOption) defaultCustom.temperature = 'Iced';
    if (product.hasSugarOption) defaultCustom.sugarLevel = '70%';
    if (product.hasIceOption) defaultCustom.iceLevel = 'Normal Ice';
    if (product.hasReheatOption) defaultCustom.serving = 'Warm / Reheat';
    if (product.hasSpicyOption) defaultCustom.spicyLevel = 'Original';
    handleAddToCart({
      product,
      qty: 1,
      customization: defaultCustom,
      addons: [],
      note: '',
    });
  };

  const handleUpdateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => (it.key === key ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0),
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((it) => it.key !== key));
  };

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, it) => {
        const addSum = it.addons.reduce((s, a) => s + a.price, 0);
        return sum + (it.unitPrice + addSum) * it.qty;
      }, 0),
    [cart],
  );

  const handleApplyPromo = async (code: string) => {
    setPromoError('');
    const result = validateLocalPromotion(code, cartSubtotal);
    if (!result.ok) {
      setPromoCode('');
      setPromoTitle('');
      setDiscountAmount(0);
      setPromoError(result.error);
      return;
    }
    setPromoCode(result.code);
    setPromoTitle(result.title);
    setDiscountAmount(result.discountAmount);
    showToast(`Voucher ${result.code} diterapkan.`);
  };

  const handleOrderCreated = (order: Order) => {
    setCart([]);
    setPromoCode('');
    setPromoTitle('');
    setDiscountAmount(0);
    setPromoError('');
    setRecentGuestOrders((prev) => [order, ...prev]);
    if (profile) loadMyOrders();
    loadCatalog();
    setInvoiceOrder(order);
    setActivePage('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Pesanan ${order.orderCode} berhasil dibuat.`);
  };

  const handleReorder = (order: Order) => {
    let added = 0;
    for (const it of order.items) {
      const prod = products.find((p) => p.name === it.itemName && p.isAvailable);
      if (prod) {
        handleQuickAdd(prod);
        added += 1;
      }
    }
    if (added > 0) {
      setCartOpen(true);
    } else {
      showToast('Menu pada pesanan lama saat ini sedang habis.');
    }
  };

  const navigate = (page: ActivePage) => {
    setActivePage(page);
    syncUrlToPage(page);
    setCartOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartCount = useMemo(() => cart.reduce((s, it) => s + it.qty, 0), [cart]);

  const bestSellers = useMemo(
    () => products.filter((p) => p.isBestSeller).slice(0, 6),
    [products],
  );
  const newArrivals = useMemo(
    () => products.filter((p) => p.isNewArrival).slice(0, 3),
    [products],
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (variantFilter !== 'all' && p.variantTag !== variantFilter) return false;
      if (p.price > maxPrice) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q) &&
        !(p.categoryName || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'newest') sorted.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    else sorted.sort((a, b) => b.reviewCount - a.reviewCount);
    return sorted;
  }, [products, searchQuery, selectedCategory, variantFilter, maxPrice, sortBy]);

  const renderProductCard = (p: Product) => {
    const available = p.isAvailable && p.stockQty > 0;
    return (
      <article
        key={p.id}
        className="group bg-[#FFFDFB] rounded-2xl border border-[#E4D5C7] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:soft-warm-shadow-hover"
      >
        <div
          onClick={() => setSelectedProduct(p)}
          className="aspect-square w-full overflow-hidden bg-[#EDE0D4] cursor-pointer relative"
        >
          <ProductImage
            src={p.imageUrl}
            alt={p.name}
            focus={p.imageFocus}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {p.imageUrl.startsWith('art:') && (
            <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-[#4A3525]/70 text-[#FFFDFB] text-[10px] tracking-wide">
              Ilustrasi Menu
            </span>
          )}
          {!available && (
            <div className="absolute inset-0 bg-[#2C1E14]/55 flex items-center justify-center">
              <span className="text-xs font-semibold tracking-wider text-[#FFFDFB]">
                HABIS HARI INI
              </span>
            </div>
          )}
        </div>

        <div className="p-5 flex flex-col flex-1">
          {/* Clean unboxed metadata per Zero-Pill Discipline */}
          <div className="flex items-center gap-1.5 text-[11px] text-[#785D47]">
            <span>{p.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-0.5 tabular-nums">
              <Star className="w-3 h-3 fill-[#B08968] text-[#B08968]" />
              {p.rating.toFixed(1)}
            </span>
            {p.isBestSeller && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#9C6644] font-medium">Best Seller</span>
              </>
            )}
            {!p.isBestSeller && p.isNewArrival && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#9C6644] font-medium">Baru</span>
              </>
            )}
          </div>

          <h3
            onClick={() => setSelectedProduct(p)}
            className="font-display text-lg font-semibold text-[#4A3525] mt-1.5 line-clamp-1 cursor-pointer hover:text-[#9C6644] transition-colors"
          >
            {p.name}
          </h3>
          <p className="text-xs text-[#785D47] mt-1 line-clamp-2 leading-relaxed">
            {p.description}
          </p>

          <div className="mt-auto pt-4 flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-semibold text-[#4A3525] tabular-nums">
              {formatIDR(p.price)}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedProduct(p)}
                className="text-xs font-medium text-[#785D47] hover:text-[#4A3525] underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Detail
              </button>
              <button
                disabled={!available}
                onClick={() => handleQuickAdd(p)}
                className="px-3.5 py-2 rounded-lg bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                + Tambah
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F2] text-[#4A3525]">
      <Navbar
        activePage={activePage}
        cartCount={cartCount}
        isAdmin={profile?.role === 'admin'}
        onNavigate={navigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">

        {/* ================= HOME ================= */}
        {activePage === 'home' && (
          <div>
            {/* 1. Editorial Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 sm:pt-12 sm:pb-24">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center">
                  <p className="text-xs font-medium tracking-wide text-[#9C6644] mb-3">
                    Artisan Cafe, Bakery & Patisserie
                  </p>
                  <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#4A3525] leading-[1.1] tracking-tight text-balance">
                    Warmth in Every Bite, Comfort in Every Sip
                  </h1>
                  <p className="mt-5 text-sm sm:text-base text-[#785D47] leading-relaxed max-w-lg">
                    Freshly baked salt bread, creamy burnt cheesecake, racikan espresso barista,
                    serta comfort food hangat untuk menemani waktu santai, nugas, atau berkumpul.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => navigate('menu')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#4A3525] text-[#FFFDFB] text-sm font-medium hover:bg-[#9C6644] transition-colors cursor-pointer"
                    >
                      <span>Order Now</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => navigate('bundles')}
                      className="px-6 py-3 rounded-full border border-[#DDB892] bg-[#FFFDFB] text-[#4A3525] text-sm font-medium hover:bg-[#EDE0D4] transition-colors cursor-pointer"
                    >
                      Lihat Paket Hemat
                    </button>
                  </div>

                  {/* Subtle horizontal proof line */}
                  <div className="mt-10 pt-6 border-t border-[#E4D5C7] grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <p className="font-mono text-lg font-semibold text-[#4A3525] tabular-nums">
                        {products.length || 52}
                      </p>
                      <p className="text-[#785D47]">Menu Artisan</p>
                    </div>
                    <div>
                      <p className="font-mono text-lg font-semibold text-[#4A3525] tabular-nums">
                        08.00
                      </p>
                      <p className="text-[#785D47]">Fresh Setiap Pagi</p>
                    </div>
                    <div>
                      <p className="font-mono text-lg font-semibold text-[#4A3525] tabular-nums">
                        4.9
                      </p>
                      <p className="text-[#785D47]">Rating Pelanggan</p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 flex flex-col gap-4">
                  <div className="w-full h-full min-h-[280px] sm:min-h-[380px] rounded-3xl overflow-hidden border border-[#E4D5C7] soft-warm-shadow relative">
                    <ProductImage
                      src={IMAGES.hero}
                      alt="Tasty Pastry salt bread, burnt cheesecake, and iced butterscotch latte"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E4D5C7] relative">
                      <ProductImage
                        src={IMAGES.cafeInterior}
                        alt="Interior hangat cafe Tasty Pastry"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E4D5C7] relative">
                      <ProductImage
                        src={IMAGES.bundleMorning}
                        alt="Butterscotch Sea Salt Latte dan Salt Bread Cheese"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Best Seller Grid */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E4D5C7]">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-medium text-[#9C6644]">Favorit Pelanggan</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#4A3525] mt-1">
                    Best Seller Minggu Ini
                  </h2>
                </div>
                <button
                  onClick={() => navigate('menu')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9C6644] hover:text-[#4A3525] underline underline-offset-4 cursor-pointer"
                >
                  <span>Jelajahi Semua Menu</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {bestSellers.map(renderProductCard)}
              </div>
            </section>

            {/* 2b. Bundling Pairing Highlight */}
            {bundles.length > 0 && (
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E4D5C7]">
                <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs font-medium text-[#9C6644]">Pasangan Terbaik</p>
                    <h2 className="font-display text-3xl font-semibold text-[#4A3525] mt-1">
                      Paket Bundling Hemat
                    </h2>
                  </div>
                  <button
                    onClick={() => navigate('bundles')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9C6644] hover:text-[#4A3525] underline underline-offset-4 cursor-pointer"
                  >
                    <span>Lihat Semua Paket</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {bundles.slice(0, 2).map((bun) => (
                    <article
                      key={bun.id}
                      className="group bg-[#FFFDFB] rounded-2xl border border-[#E4D5C7] overflow-hidden grid grid-cols-1 sm:grid-cols-12 soft-warm-shadow hover:soft-warm-shadow-hover transition-all"
                    >
                      <div className="sm:col-span-6 aspect-[4/3] sm:aspect-auto overflow-hidden bg-[#EDE0D4]">
                        <ProductImage
                          src={bun.imageUrl}
                          alt={bun.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="sm:col-span-6 p-6 flex flex-col">
                        <p className="text-[11px] font-medium text-[#9C6644]">
                          Hemat {formatIDR(bun.originalPrice - bun.bundlePrice)}
                        </p>
                        <h3 className="font-display text-xl font-semibold text-[#4A3525] mt-1">
                          {bun.name}
                        </h3>
                        <p className="text-xs text-[#785D47] mt-1.5 leading-relaxed">
                          {bun.itemsSummary}
                        </p>
                        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                          <span className="font-mono text-base font-semibold text-[#4A3525] tabular-nums">
                            {formatIDR(bun.bundlePrice)}
                          </span>
                          <button
                            onClick={() => handleAddBundleToCart(bun)}
                            className="px-3.5 py-2 rounded-lg bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            + Pesan
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 2c. Aesthetic Cafe Atmosphere Banner */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="relative rounded-3xl overflow-hidden border border-[#E4D5C7] soft-warm-shadow min-h-[300px] sm:min-h-[380px] flex items-end">
                <ProductImage
                  src={IMAGES.cafeInterior}
                  alt="Suasana ruang dalam cafe Tasty Pastry bernuansa cokelat susu hangat"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C12]/88 via-[#2A1C12]/42 to-transparent" />
                <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl text-[#FFFDFB]">
                  <p className="text-xs font-medium tracking-wide text-[#EDE0D4]">
                    {STORE_INFO.address}
                  </p>
                  <h2 className="font-display text-2xl sm:text-4xl font-semibold mt-2 leading-tight text-balance">
                    Sudut Tenang untuk Kopi Pagi, Nugas Sore & Obrolan Hangat
                  </h2>
                  <p className="mt-3 text-xs sm:text-sm text-[#EDE0D4]/90 leading-relaxed">
                    Didesain dengan pencahayaan lembut, meja kayu oak hangat, dan aroma salt bread
                    yang baru keluar dari oven setiap harinya ({STORE_INFO.hours}).
                  </p>
                  <button
                    onClick={() => navigate('menu')}
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFFDFB] text-[#4A3525] text-xs font-semibold hover:bg-[#EDE0D4] transition-colors cursor-pointer"
                  >
                    <span>Pesan Dine-In / Takeaway</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* 3. Categories & Seasonal Arrivals */}
            <section className="bg-[#EDE0D4]/45 border-y border-[#E4D5C7] py-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#4A3525] mb-6">
                    Kategori Menu
                  </h2>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.slug);
                          navigate('menu');
                        }}
                        className="group text-left bg-[#FFFDFB] rounded-2xl border border-[#E4D5C7] overflow-hidden cursor-pointer hover:soft-warm-shadow-hover transition-all"
                      >
                        <div className="aspect-square overflow-hidden bg-[#EDE0D4]">
                          <ProductImage
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="p-4">
                          <p className="font-display text-base font-semibold text-[#4A3525]">
                            {cat.name}
                          </p>
                          <p className="text-[11px] text-[#785D47] mt-1 line-clamp-2">
                            {cat.description}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {newArrivals.length > 0 && (
                  <div>
                    <div className="flex items-end justify-between mb-6">
                      <div>
                        <p className="text-xs font-medium text-[#9C6644]">Musiman & Terbaru</p>
                        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#4A3525]">
                          New Arrivals
                        </h2>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      {newArrivals.map(renderProductCard)}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* 4. Craftsmanship, Why Choose & Testimonials */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-16">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {[
                  {
                    icon: Croissant,
                    title: 'Freshly Baked Daily',
                    desc: 'Salt bread dan cake dipanggang segar dalam batch kecil setiap pagi tanpa pengawet.',
                  },
                  {
                    icon: Coffee,
                    title: 'Premium Ingredients',
                    desc: 'Cultured butter Prancis, matcha Uji asli, serta biji kopi Arabica house blend pilihan.',
                  },
                  {
                    icon: Heart,
                    title: 'Cozy WFC Vibes',
                    desc: 'Pencahayaan hangat minimalis yang tenang untuk mengerjakan tugas atau bersantai sore.',
                  },
                  {
                    icon: Truck,
                    title: 'Fast Delivery & Resi PDF',
                    desc: 'Setiap pesanan dilengkapi nomor resi otomatis serta invoice resmi siap cetak & unduh PDF.',
                  },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="space-y-2.5">
                      <Icon className="w-6 h-6 text-[#9C6644]" strokeWidth={1.6} />
                      <h3 className="font-display text-lg font-semibold text-[#4A3525]">
                        {f.title}
                      </h3>
                      <p className="text-xs text-[#785D47] leading-relaxed">{f.desc}</p>
                    </div>
                  );
                })}
              </div>

              <div className="pt-12 border-t border-[#E4D5C7]">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#4A3525] mb-8">
                  Cerita Hangat Pelanggan
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {reviews.slice(0, 4).map((r) => (
                    <div
                      key={r.id}
                      className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 space-y-3"
                    >
                      <div className="flex items-center gap-0.5 text-[#B08968]">
                        {Array.from({ length: r.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <p className="text-sm text-[#4A3525] leading-relaxed">“{r.comment}”</p>
                      <div className="text-xs text-[#785D47]">
                        <span className="font-semibold text-[#4A3525]">{r.customerName}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{r.customerRole}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= MENU CATALOG ================= */}
        {activePage === 'menu' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#9C6644]">Katalog Lengkap</p>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#4A3525] mt-1">
                  Menu Tasty Pastry
                </h1>
              </div>
              <p className="text-xs text-[#785D47] tabular-nums">
                Menampilkan {filteredCatalog.length} dari {products.length} menu
              </p>
            </div>

            {/* Search & Filter Toolbar */}
            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5 relative">
                  <Search className="w-4 h-4 text-[#785D47] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nasi goreng, bakso, mie goreng, salt bread, matcha..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                  />
                </div>

                <div className="md:col-span-2">
                  <select
                    value={variantFilter}
                    onChange={(e) => setVariantFilter(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-xs text-[#4A3525]"
                  >
                    <option value="all">Semua Varian</option>
                    <option value="Sweet">Manis (Sweet)</option>
                    <option value="Savory">Gurih (Savory)</option>
                    <option value="Beverage">Minuman Klasik</option>
                  </select>
                </div>

                <div className="md:col-span-3 flex items-center gap-3 px-3 py-2 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2]">
                  <span className="text-[11px] text-[#785D47] whitespace-nowrap">
                    Maks: {formatIDR(maxPrice)}
                  </span>
                  <input
                    type="range"
                    min={20000}
                    max={200000}
                    step={10000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#9C6644]"
                  />
                </div>

                <div className="md:col-span-2">
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(
                        e.target.value as 'popular' | 'price_asc' | 'price_desc' | 'newest',
                      )
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-xs text-[#4A3525]"
                  >
                    <option value="popular">Terlaris</option>
                    <option value="price_asc">Termurah</option>
                    <option value="price_desc">Termahal</option>
                    <option value="newest">Terbaru</option>
                  </select>
                </div>
              </div>

              {/* Category segmented filter */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#4A3525] text-[#FFFDFB]'
                      : 'bg-[#EDE0D4]/65 text-[#4A3525] hover:bg-[#EDE0D4]'
                  }`}
                >
                  Semua Menu
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      selectedCategory === cat.slug
                        ? 'bg-[#4A3525] text-[#FFFDFB]'
                        : 'bg-[#EDE0D4]/65 text-[#4A3525] hover:bg-[#EDE0D4]'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredCatalog.length === 0 ? (
              <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-12 text-center text-sm text-[#785D47]">
                Tidak ada menu yang cocok dengan filter Anda. Coba reset pencarian.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCatalog.map(renderProductCard)}
              </div>
            )}
          </section>
        )}

        {/* ================= BUNDLING & PROMO ================= */}
        {activePage === 'bundles' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#9C6644]">Kombinasi Lebih Hemat</p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#4A3525] mt-1">
                Paket Bundling & Voucher Promo
              </h1>
              <p className="text-sm text-[#785D47] mt-2">
                Pasangkan minuman favoritmu dengan salt bread hangat atau cheesecake lumer dengan
                harga spesial.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {bundles
                .filter((b) => b.isActive)
                .map((bun) => (
                  <div
                    key={bun.id}
                    className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 soft-warm-shadow"
                  >
                    <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-[#EDE0D4]">
                      <ProductImage src={bun.imageUrl} alt={bun.name} />
                    </div>
                    <div className="sm:col-span-7 p-6 flex flex-col">
                      <p className="text-xs font-medium text-[#9C6644]">
                        Hemat {formatIDR(bun.originalPrice - bun.bundlePrice)}
                      </p>
                      <h2 className="font-display text-2xl font-semibold text-[#4A3525] mt-1">
                        {bun.name}
                      </h2>
                      <p className="text-xs text-[#785D47] mt-2 leading-relaxed">
                        {bun.description}
                      </p>
                      <p className="text-xs font-medium text-[#4A3525] mt-2">
                        Isi: {bun.itemsSummary}
                      </p>
                      <div className="mt-auto pt-5 flex items-center justify-between gap-3">
                        <div className="tabular-nums">
                          <span className="text-xs line-through text-[#9C8470] block">
                            {formatIDR(bun.originalPrice)}
                          </span>
                          <span className="font-mono text-lg font-semibold text-[#9C6644]">
                            {formatIDR(bun.bundlePrice)}
                          </span>
                        </div>
                        <button
                          onClick={() => handleAddBundleToCart(bun)}
                          className="px-4 py-2.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          + Pilih Paket
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {activePromotions.length > 0 && (
              <div className="pt-8 border-t border-[#E4D5C7]">
                <h2 className="font-display text-2xl font-semibold text-[#4A3525] mb-5">
                  Kode Voucher Aktif
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {activePromotions.map((pr) => (
                    <div
                      key={pr.id}
                      className="bg-[#FFFDFB] border border-dashed border-[#B08968] rounded-xl p-5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-[#9C6644]">
                          {pr.code}
                        </span>
                        <Sparkles className="w-4 h-4 text-[#B08968]" />
                      </div>
                      <p className="text-sm font-medium text-[#4A3525]">{pr.title}</p>
                      <p className="text-xs text-[#785D47] tabular-nums">
                        Min. belanja {formatIDR(pr.minPurchase)} · s/d {pr.validUntil}
                      </p>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(pr.code);
                          showToast(`Kode ${pr.code} disalin. Gunakan saat checkout!`);
                        }}
                        className="text-xs font-medium text-[#9C6644] hover:text-[#4A3525] underline underline-offset-4 cursor-pointer pt-1"
                      >
                        Salin Kode
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================= CHECKOUT ================= */}
        {activePage === 'checkout' && (
          <CheckoutView
            items={cart}
            profile={profile}
            promoCode={promoCode}
            discountAmount={discountAmount}
            onBack={() => navigate('menu')}
            onOrderCreated={handleOrderCreated}
          />
        )}

        {/* ================= ORDER TRACKING ================= */}
        {activePage === 'tracking' && (
          <OrderTrackingView
            myOrders={myOrders}
            recentGuestOrders={recentGuestOrders}
            isSignedIn={Boolean(profile)}
            onOpenInvoice={(o) => setInvoiceOrder(o)}
            onRefreshMyOrders={loadMyOrders}
          />
        )}

        {/* ================= CUSTOMER ACCOUNT ================= */}
        {activePage === 'account' && (
          <AccountView
            profile={profile}
            myOrders={myOrders}
            authLoading={authLoading}
            authBusy={authBusy}
            authError={authError}
            authNotice={authNotice}
            onClearAuthFeedback={handleClearAuthFeedback}
            onSignInGoogle={handleSignInGoogle}
            onSignInEmail={handleSignInEmail}
            onRegisterEmail={handleRegisterEmail}
            onResetPassword={handleResetPassword}
            onSignOut={handleSignOut}
            onProfileUpdated={(p) => setProfile(p)}
            onOpenInvoice={(o) => setInvoiceOrder(o)}
            onReorder={handleReorder}
            onOpenAdmin={() => navigate('admin')}
            onOpenTracking={() => navigate('tracking')}
            onOpenMenu={() => navigate('menu')}
          />
        )}

        {/* ================= ADMIN DASHBOARD ================= */}
        {activePage === 'admin' && (
          <AdminDashboard
            profile={profile}
            categories={categories}
            products={products}
            addons={addons}
            bundles={bundles}
            onRefreshCatalog={loadCatalog}
            onOpenInvoice={(o) => setInvoiceOrder(o)}
            onExitAdmin={() => navigate('home')}
            onOpenAccount={() => navigate('account')}
            onSignIn={() => handleSignInGoogle(false)}
            refreshSignal={refreshSignal}
          />
        )}
      </main>

      {/* Footer (hidden on Admin view & print) */}
      {activePage !== 'admin' && (
        <footer className="no-print bg-[#EDE0D4]/65 border-t border-[#E4D5C7] mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs text-[#5C442E]">
            <div className="md:col-span-5 space-y-3">
              <h3 className="font-display text-2xl font-semibold text-[#4A3525]">
                {STORE_INFO.name}
              </h3>
              <p className="italic text-[#785D47]">{STORE_INFO.tagline}</p>
              <p className="leading-relaxed max-w-sm">
                Artisan cafe, bakery, dan pastry dengan konsep hangat minimalis ala Korea & Jepang.
                Setiap pesanan dilengkapi invoice resmi dan resi pengiriman siap cetak PDF.
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5">
              <p className="font-semibold text-[#4A3525]">Lokasi & Jam Operasional</p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#9C6644] shrink-0 mt-0.5" />
                <span>{STORE_INFO.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#9C6644] shrink-0" />
                <span>{STORE_INFO.hours}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#9C6644] shrink-0" />
                <span>{STORE_INFO.phone}</span>
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <p className="font-semibold text-[#4A3525]">Tautan & Sosial</p>
              <p className="flex items-center gap-2">
                <Instagram className="w-4 h-4 text-[#9C6644] shrink-0" />
                <span>{STORE_INFO.instagram}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#9C6644] shrink-0" />
                <span>{STORE_INFO.email}</span>
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <button
                  onClick={() => navigate('tracking')}
                  className="underline underline-offset-4 hover:text-[#4A3525] cursor-pointer"
                >
                  Lacak & Resi PDF
                </button>
                <button
                  onClick={() => navigate('admin')}
                  className="underline underline-offset-4 hover:text-[#4A3525] cursor-pointer"
                >
                  Dashboard Admin
                </button>
              </div>
            </div>
          </div>
          <div className="border-t border-[#E4D5C7] py-4 text-center text-[11px] text-[#785D47]">
            © {new Date().getFullYear()} {STORE_INFO.name} · {STORE_INFO.legalName}
          </div>
        </footer>
      )}

      {/* Drawers & Modals */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        promoCode={promoCode}
        promoTitle={promoTitle}
        discountAmount={discountAmount}
        promoError={promoError}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onApplyPromo={handleApplyPromo}
        onClearPromo={() => {
          setPromoCode('');
          setPromoTitle('');
          setDiscountAmount(0);
          setPromoError('');
        }}
        onProceedCheckout={() => {
          setCartOpen(false);
          navigate('checkout');
        }}
      />

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          allProducts={products}
          addons={addons}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={handleAddToCart}
          onSelectPairing={(pairing) => setSelectedProduct(pairing)}
        />
      )}

      {invoiceOrder && (
        <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#4A3525] text-[#FFFDFB] text-xs font-medium soft-warm-shadow">
          {toast}
        </div>
      )}
    </div>
  );
}
