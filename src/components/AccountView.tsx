import React, { useEffect, useState } from 'react';
import { FileText, LayoutDashboard, LogIn, LogOut, RotateCcw, Save, ShieldCheck, User } from 'lucide-react';
import type { Order, UserProfile } from '../types.ts';
import { formatDateTime, formatIDR, ORDER_STATUS_META } from '../lib/constants.ts';
import { authFetch } from '../lib/firebase.ts';

interface AccountViewProps {
  profile: UserProfile | null;
  myOrders: Order[];
  authLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onProfileUpdated: (p: UserProfile) => void;
  onOpenInvoice: (order: Order) => void;
  onReorder: (order: Order) => void;
  onOpenAdmin: () => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  profile,
  myOrders,
  authLoading,
  onSignIn,
  onSignOut,
  onProfileUpdated,
  onOpenInvoice,
  onReorder,
  onOpenAdmin,
}) => {
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || 'Jakarta Selatan');
  const [postalCode, setPostalCode] = useState(profile?.postalCode || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setCity(profile.city || 'Jakarta Selatan');
      setPostalCode(profile.postalCode || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const res = await authFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify({ fullName, phone, address, city, postalCode }),
      });
      const data = await res.json();
      if (res.ok && data.profile) {
        onProfileUpdated(data.profile as UserProfile);
        setMsg('Profil dan alamat berhasil disimpan.');
      } else {
        setMsg(data.error || 'Gagal menyimpan profil.');
      }
    } catch {
      setMsg('Gagal menghubungi server.');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#785D47]">
        Memeriksa sesi akun...
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="max-w-xl mx-auto px-4 py-16 sm:py-24">
        <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-8 sm:p-10 text-center soft-warm-shadow space-y-5">
          <div className="w-14 h-14 rounded-full bg-[#EDE0D4] text-[#9C6644] flex items-center justify-center mx-auto">
            <User className="w-7 h-7" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#4A3525]">
              Masuk ke Akun Tasty Pastry
            </h1>
            <p className="text-sm text-[#785D47] mt-2 leading-relaxed">
              Simpan alamat pengiriman, pantau riwayat pesanan secara real-time, pesan ulang dalam
              1 klik, dan akses Dashboard Admin bila akun Anda terdaftar sebagai pengelola toko.
            </p>
          </div>

          <button
            onClick={onSignIn}
            className="inline-flex items-center justify-center gap-2.5 w-full py-3.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-sm font-medium hover:bg-[#9C6644] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk / Daftar dengan Google</span>
          </button>

          <p className="text-xs text-[#785D47] leading-relaxed">
            Akses cepat ke panel Admin tersedia otomatis untuk akun pengelola yang terverifikasi.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#9C6644] font-medium">
            {profile.role === 'admin' ? 'Akun Admin / Kasir' : 'Akun Pelanggan'}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#4A3525] mt-0.5">
            Halo, {profile.fullName}
          </h1>
          <p className="text-xs text-[#785D47] mt-1">{profile.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {profile.role === 'admin' && (
            <button
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9C6644] text-[#FFFDFB] text-xs font-medium hover:bg-[#4A3525] transition-colors cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Buka Admin Dashboard</span>
            </button>
          )}
          <button
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FFFDFB] text-[#4A3525] text-xs font-medium hover:bg-[#EDE0D4] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 soft-warm-shadow space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#4A3525]">
              Profil & Alamat Tersimpan
            </h2>
            {profile.role === 'admin' && (
              <ShieldCheck className="w-4 h-4 text-[#2E5D3B]" />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A3525] mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A3525] mb-1">
              Nomor WhatsApp / Telepon
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A3525] mb-1">Alamat Lengkap</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">Kota</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">Kode Pos</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525]"
              />
            </div>
          </div>

          {msg && <p className="text-xs text-[#2E5D3B]">{msg}</p>}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] transition-colors cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        </form>

        {/* Order History */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#4A3525]">
            Riwayat Pesanan ({myOrders.length})
          </h2>

          {myOrders.length === 0 ? (
            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-8 text-center text-sm text-[#785D47]">
              Anda belum memiliki riwayat pesanan. Mulai pesan dari katalog menu kami.
            </div>
          ) : (
            <div className="space-y-4">
              {myOrders.map((order) => {
                const meta =
                  ORDER_STATUS_META[order.orderStatus] ?? ORDER_STATUS_META['pending_payment'];
                return (
                  <div
                    key={order.id}
                    className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-5 soft-warm-shadow space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-[#9C6644]">{order.orderCode}</p>
                        <p className="text-xs text-[#785D47] mt-0.5 tabular-nums">
                          {formatDateTime(order.createdAt)} · Resi {order.trackingNumber}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-1 rounded border ${meta.tone}`}
                      >
                        {meta.shortLabel}
                      </span>
                    </div>

                    <div className="text-xs text-[#5C442E] space-y-0.5">
                      {order.items.slice(0, 3).map((it, i) => (
                        <p key={i}>
                          {it.qty}x {it.itemName}
                        </p>
                      ))}
                      {order.items.length > 3 && (
                        <p className="text-[#785D47]">
                          +{order.items.length - 3} item lainnya
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#E4D5C7] flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-sm font-semibold text-[#4A3525] tabular-nums">
                        {formatIDR(order.totalAmount)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onOpenInvoice(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4D5C7] text-xs font-medium text-[#4A3525] hover:bg-[#EDE0D4] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Invoice / Resi</span>
                        </button>
                        <button
                          onClick={() => onReorder(order)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Pesan Lagi</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
