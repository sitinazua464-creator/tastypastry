import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, CreditCard, MapPin, QrCode, Store, Truck, Utensils, Wallet } from 'lucide-react';
import type { CartItem, Order, OrderType, PaymentMethod, UserProfile } from '../types.ts';
import {
  DELIVERY_FEE,
  formatIDR,
  FREE_DELIVERY_THRESHOLD,
  SERVICE_FEE_DINE_IN,
} from '../lib/constants.ts';
import { formatCustomizationSummary } from './CartDrawer.tsx';
import { authFetch } from '../lib/firebase.ts';

interface CheckoutViewProps {
  items: CartItem[];
  profile: UserProfile | null;
  promoCode: string;
  discountAmount: number;
  onBack: () => void;
  onOrderCreated: (order: Order) => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  items,
  profile,
  promoCode,
  discountAmount,
  onBack,
  onOrderCreated,
}) => {
  const [orderType, setOrderType] = useState<OrderType>('delivery');
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState(profile?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(profile?.address || '');
  const [shippingCity, setShippingCity] = useState(profile?.city || 'Jakarta Selatan');
  const [shippingPostalCode, setShippingPostalCode] = useState(profile?.postalCode || '');
  const [shippingNotes, setShippingNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('qris');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (profile) {
      if (!customerName && profile.fullName) setCustomerName(profile.fullName);
      if (!customerEmail && profile.email) setCustomerEmail(profile.email);
      if (!customerPhone && profile.phone) setCustomerPhone(profile.phone);
      if (!shippingAddress && profile.address) setShippingAddress(profile.address);
      if (!shippingCity && profile.city) setShippingCity(profile.city);
      if (!shippingPostalCode && profile.postalCode) setShippingPostalCode(profile.postalCode);
    }
  }, [profile]);

  const subtotal = items.reduce((sum, it) => {
    const addSum = it.addons.reduce((s, a) => s + a.price, 0);
    return sum + (it.unitPrice + addSum) * it.qty;
  }, 0);

  const deliveryFee =
    orderType === 'delivery' ? (subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE) : 0;
  const serviceFee = orderType === 'dine_in' ? SERVICE_FEE_DINE_IN : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount + deliveryFee + serviceFee);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (items.length === 0) {
      setErrorMsg('Keranjang masih kosong.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Mohon lengkapi nama pemesan dan nomor WhatsApp.');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setErrorMsg('Mohon masukkan nomor meja untuk layanan Dine-In.');
      return;
    }
    if (orderType === 'delivery' && !shippingAddress.trim()) {
      setErrorMsg('Mohon isi alamat lengkap pengiriman.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          orderType,
          tableNumber: tableNumber.trim(),
          shippingAddress: shippingAddress.trim(),
          shippingCity: shippingCity.trim(),
          shippingPostalCode: shippingPostalCode.trim(),
          shippingNotes: shippingNotes.trim(),
          paymentMethod,
          promoCode: discountAmount > 0 ? promoCode : '',
          items: items.map((it) => ({
            productId: it.productId ?? null,
            bundleId: it.bundleId ?? null,
            qty: it.qty,
            customizationText: formatCustomizationSummary(it),
            addonIds: it.addons.map((a) => a.id),
            note: it.note,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal membuat pesanan.');
        return;
      }
      onOrderCreated(data.order as Order);
    } catch {
      setErrorMsg('Terjadi kendala koneksi. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#785D47] hover:text-[#4A3525] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Menu</span>
      </button>

      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#4A3525]">
          Checkout Pesanan
        </h1>
        <p className="text-sm text-[#785D47] mt-1">
          Invoice resmi dan nomor resi pengiriman akan otomatis diterbitkan setelah pesanan dibuat.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Columns */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Order Type */}
          <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 soft-warm-shadow">
            <h2 className="font-display text-lg font-semibold text-[#4A3525] mb-4">
              01. Pilih Tipe Layanan
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'delivery' as OrderType,
                  label: 'Delivery',
                  desc: 'Diantar ke alamat',
                  icon: Truck,
                },
                {
                  id: 'takeaway' as OrderType,
                  label: 'Takeaway',
                  desc: 'Ambil di outlet',
                  icon: Store,
                },
                {
                  id: 'dine_in' as OrderType,
                  label: 'Dine-In',
                  desc: 'Makan di tempat',
                  icon: Utensils,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = orderType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setOrderType(opt.id)}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EDE0D4] border-[#9C6644] text-[#4A3525]'
                        : 'bg-[#FAF6F2] border-[#E4D5C7] text-[#5C442E] hover:border-[#DDB892]'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-2 text-[#9C6644]" strokeWidth={1.75} />
                    <p className="text-sm font-semibold">{opt.label}</p>
                    <p className="text-[11px] text-[#785D47] mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
            {orderType === 'delivery' && subtotal < FREE_DELIVERY_THRESHOLD && (
              <p className="mt-3 text-xs text-[#785D47]">
                Tambah belanja {formatIDR(FREE_DELIVERY_THRESHOLD - subtotal)} lagi untuk gratis
                ongkos kirim.
              </p>
            )}
          </div>

          {/* 2. Customer Info */}
          <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 soft-warm-shadow space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#4A3525]">
              02. Informasi Pemesan & Penerima
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A3525] mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama pemesan / penerima"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A3525] mb-1">
                  Nomor WhatsApp / Telepon *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">
                Email (untuk arsip nota)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
              />
            </div>

            {orderType === 'dine_in' && (
              <div>
                <label className="block text-xs font-medium text-[#4A3525] mb-1">
                  Nomor Meja *
                </label>
                <input
                  type="text"
                  required
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="Contoh: Meja 04"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                />
              </div>
            )}

            {orderType === 'delivery' && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9C6644]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Alamat Pengiriman (tercetak pada resi)</span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3525] mb-1">
                    Alamat Lengkap *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Nama jalan, nomor rumah/gedung, patokan"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4A3525] mb-1">
                      Kota / Area
                    </label>
                    <input
                      type="text"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      placeholder="Jakarta Selatan"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4A3525] mb-1">
                      Kode Pos
                    </label>
                    <input
                      type="text"
                      value={shippingPostalCode}
                      onChange={(e) => setShippingPostalCode(e.target.value)}
                      placeholder="12730"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">
                Catatan Pengantaran / Pengambilan (opsional)
              </label>
              <input
                type="text"
                value={shippingNotes}
                onChange={(e) => setShippingNotes(e.target.value)}
                placeholder="Misal: titip satpam, pisahkan es, atau ambil pukul 16.00"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
              />
            </div>
          </div>

          {/* 3. Payment Method */}
          <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 soft-warm-shadow">
            <h2 className="font-display text-lg font-semibold text-[#4A3525] mb-4">
              03. Metode Pembayaran
            </h2>
            <div className="space-y-2.5">
              {[
                {
                  id: 'qris' as PaymentMethod,
                  title: 'QRIS / E-Wallet',
                  desc: 'GoPay, OVO, DANA, ShopeePay, dan m-Banking',
                  icon: QrCode,
                },
                {
                  id: 'va_bank' as PaymentMethod,
                  title: 'Transfer Bank (Virtual Account)',
                  desc: 'BCA, Mandiri, BNI, dan BRI',
                  icon: CreditCard,
                },
                {
                  id: 'cod_cashier' as PaymentMethod,
                  title: 'Bayar di Kasir / COD',
                  desc: 'Tunai atau EDC saat pengambilan / pesanan tiba',
                  icon: Wallet,
                },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`w-full flex items-center justify-between gap-4 p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EDE0D4] border-[#9C6644]'
                        : 'bg-[#FAF6F2] border-[#E4D5C7] hover:border-[#DDB892]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <Icon className="w-5 h-5 text-[#9C6644]" strokeWidth={1.75} />
                      <div>
                        <p className="text-sm font-semibold text-[#4A3525]">{m.title}</p>
                        <p className="text-xs text-[#785D47]">{m.desc}</p>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#4A3525] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Column */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 soft-warm-shadow space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#4A3525]">
            Ringkasan Pesanan
          </h2>

          <div className="divide-y divide-[#E4D5C7] max-h-[300px] overflow-y-auto pr-1">
            {items.map((it) => {
              const addSum = it.addons.reduce((s, a) => s + a.price, 0);
              const line = (it.unitPrice + addSum) * it.qty;
              const customStr = formatCustomizationSummary(it);
              return (
                <div key={it.key} className="py-3 flex justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#4A3525]">
                      {it.qty}x {it.itemName}
                    </p>
                    {customStr && <p className="text-[#785D47] mt-0.5">{customStr}</p>}
                    {it.addons.length > 0 && (
                      <p className="text-[#785D47]">
                        + {it.addons.map((a) => a.name).join(', ')}
                      </p>
                    )}
                    {it.note && <p className="italic text-[#9C6644]">“{it.note}”</p>}
                  </div>
                  <span className="font-mono font-medium text-[#4A3525] shrink-0 tabular-nums">
                    {formatIDR(line)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-[#E4D5C7] pt-4 space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-[#785D47]">
              <span>Subtotal</span>
              <span>{formatIDR(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#2E5D3B]">
                <span>Diskon Voucher ({promoCode})</span>
                <span>- {formatIDR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#785D47]">
              <span>Ongkos Kirim</span>
              <span>{deliveryFee === 0 ? 'Gratis' : formatIDR(deliveryFee)}</span>
            </div>
            {serviceFee > 0 && (
              <div className="flex justify-between text-[#785D47]">
                <span>Biaya Layanan Dine-In</span>
                <span>{formatIDR(serviceFee)}</span>
              </div>
            )}
            <div className="pt-3 border-t border-[#E4D5C7] flex justify-between items-baseline text-base font-semibold text-[#4A3525]">
              <span>Total Akhir</span>
              <span className="font-mono">{formatIDR(finalTotal)}</span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-[#F8E7E7] border border-[#E5C1C1] text-xs text-[#8E2F2F]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="w-full py-3.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-sm font-medium hover:bg-[#9C6644] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {submitting ? 'Memproses Pesanan...' : `Buat Pesanan · ${formatIDR(finalTotal)}`}
          </button>

          <p className="text-[11px] text-[#785D47] text-center leading-relaxed">
            Harga, stok, ongkir, dan diskon divalidasi otomatis oleh server sebelum invoice & resi
            dicetak.
          </p>
        </div>
      </form>
    </section>
  );
};
