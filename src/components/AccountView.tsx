import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { Order, UserProfile } from '../types.ts';
import { formatDateTime, formatIDR, ORDER_STATUS_META } from '../lib/constants.ts';
import type { FriendlyAuthError } from '../lib/firebase.ts';
import { updateLocalProfile } from '../lib/localStore.ts';

interface AccountViewProps {
  profile: UserProfile | null;
  myOrders: Order[];
  authLoading: boolean;
  authBusy: boolean;
  authError: FriendlyAuthError | null;
  authNotice: string;
  onClearAuthFeedback: () => void;
  onSignInGoogle: (useRedirect?: boolean) => Promise<void>;
  onSignInEmail: (email: string, password: string) => Promise<boolean>;
  onRegisterEmail: (fullName: string, email: string, password: string) => Promise<boolean>;
  onResetPassword: (email: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onProfileUpdated: (p: UserProfile) => void;
  onOpenInvoice: (order: Order) => void;
  onReorder: (order: Order) => void;
  onOpenAdmin: () => void;
  onOpenTracking: () => void;
  onOpenMenu: () => void;
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export const AccountView: React.FC<AccountViewProps> = ({
  profile,
  myOrders,
  authLoading,
  authBusy,
  authError,
  authNotice,
  onClearAuthFeedback,
  onSignInGoogle,
  onSignInEmail,
  onRegisterEmail,
  onResetPassword,
  onSignOut,
  onProfileUpdated,
  onOpenInvoice,
  onReorder,
  onOpenAdmin,
  onOpenTracking,
  onOpenMenu,
}) => {
  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authFullName, setAuthFullName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localFormError, setLocalFormError] = useState('');

  // Profile form state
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

  const switchMode = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setLocalFormError('');
    onClearAuthFeedback();
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalFormError('');
    onClearAuthFeedback();

    const cleanEmail = authEmail.trim();
    if (!cleanEmail) {
      setLocalFormError('Mohon masukkan alamat email Anda.');
      return;
    }
    if (!authPassword) {
      setLocalFormError('Mohon masukkan kata sandi Anda.');
      return;
    }

    if (authMode === 'register') {
      if (!authFullName.trim()) {
        setLocalFormError('Mohon masukkan nama lengkap Anda.');
        return;
      }
      if (authPassword.length < 6) {
        setLocalFormError('Kata sandi minimal terdiri dari 6 karakter.');
        return;
      }
      if (authPassword !== authConfirmPassword) {
        setLocalFormError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
      const ok = await onRegisterEmail(authFullName.trim(), cleanEmail, authPassword);
      if (ok) {
        setAuthPassword('');
        setAuthConfirmPassword('');
      }
    } else {
      const ok = await onSignInEmail(cleanEmail, authPassword);
      if (ok) {
        setAuthPassword('');
      }
    }
  };

  const handleResetClick = async () => {
    setLocalFormError('');
    onClearAuthFeedback();
    if (!authEmail.trim()) {
      setLocalFormError('Masukkan email akun Anda terlebih dahulu untuk menerima tautan reset kata sandi.');
      return;
    }
    await onResetPassword(authEmail.trim());
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMsg('');
    const updated = updateLocalProfile(profile.uid, {
      fullName,
      phone,
      address,
      city,
      postalCode,
    });
    if (updated) {
      onProfileUpdated(updated);
      setMsg('Profil dan alamat berhasil disimpan.');
    } else {
      setMsg('Gagal menyimpan profil.');
    }
    setSaving(false);
  };

  if (authLoading) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-[#785D47]">
        Memeriksa sesi akun Anda...
      </section>
    );
  }

  if (!profile) {
    const displayedError = localFormError || authError?.message || '';

    return (
      <section className="max-w-lg mx-auto px-4 py-12 sm:py-16 space-y-5">
        <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 sm:p-9 soft-warm-shadow space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-[#EDE0D4] text-[#9C6644] flex items-center justify-center mx-auto">
              <User className="w-6 h-6" strokeWidth={1.6} />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#4A3525]">
              {authMode === 'login' ? 'Masuk ke Akun Pelanggan' : 'Daftar Akun Baru'}
            </h1>
            <p className="text-xs sm:text-sm text-[#785D47] leading-relaxed">
              Simpan alamat pengiriman, pantau riwayat pesanan, unduh invoice & resi PDF, dan
              pesan ulang menu favorit Anda dalam satu klik.
            </p>
          </div>

          {/* Segmented Tabs: Masuk / Daftar */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#FAF6F2] border border-[#E4D5C7]">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                authMode === 'login'
                  ? 'bg-[#4A3525] text-[#FFFDFB]'
                  : 'text-[#785D47] hover:text-[#4A3525]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                authMode === 'register'
                  ? 'bg-[#4A3525] text-[#FFFDFB]'
                  : 'text-[#785D47] hover:text-[#4A3525]'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {/* Detailed Error Alert */}
          {displayedError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[#FBF0EF] border border-[#E6C5C2] text-xs text-[#7D2E2A] space-y-2 leading-relaxed"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A13D37]" />
                <span>{displayedError}</span>
              </div>
              {authError?.suggestRedirect && !localFormError && (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => onSignInGoogle(true)}
                  className="ml-6 text-[11px] font-semibold text-[#7D2E2A] underline underline-offset-4 hover:text-[#4A3525] cursor-pointer disabled:opacity-50"
                >
                  Coba masuk Google dengan alih halaman (redirect)
                </button>
              )}
            </div>
          )}

          {/* Success Notice */}
          {authNotice && !displayedError && (
            <div className="p-3.5 rounded-xl bg-[#EEF6F0] border border-[#BDD6C3] text-xs text-[#2E5D3B] flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
          )}

          {/* Email + Password Form */}
          <form onSubmit={handleAuthSubmit} className="space-y-3.5" noValidate>
            {authMode === 'register' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-medium text-[#4A3525] mb-1"
                >
                  Nama Lengkap
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={authFullName}
                  onChange={(e) => setAuthFullName(e.target.value)}
                  placeholder="Contoh: Nadia Kusuma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] placeholder:text-[#9C8470] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-[#4A3525] mb-1"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] placeholder:text-[#9C8470] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#4A3525]"
                >
                  Kata Sandi
                </label>
                {authMode === 'login' && (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleResetClick}
                    className="text-[11px] font-medium text-[#9C6644] hover:text-[#4A3525] underline underline-offset-2 cursor-pointer disabled:opacity-50"
                  >
                    Lupa kata sandi?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={authMode === 'register' ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] placeholder:text-[#9C8470] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#785D47] hover:text-[#4A3525] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authMode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-medium text-[#4A3525] mb-1"
                >
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={authConfirmPassword}
                  onChange={(e) => setAuthConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] placeholder:text-[#9C8470] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-sm font-medium hover:bg-[#9C6644] disabled:opacity-55 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {authBusy
                ? 'Memproses...'
                : authMode === 'login'
                  ? 'Masuk dengan Email'
                  : 'Daftar Akun Pelanggan'}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 text-[11px] text-[#9C8470]">
            <span className="h-px flex-1 bg-[#E4D5C7]" />
            <span>atau lanjutkan dengan</span>
            <span className="h-px flex-1 bg-[#E4D5C7]" />
          </div>

          {/* Google OAuth Button */}
          <button
            type="button"
            disabled={authBusy}
            onClick={() => onSignInGoogle(false)}
            className="inline-flex items-center justify-center gap-2.5 w-full py-3 rounded-xl border border-[#DDB892] bg-[#FFFDFB] text-[#4A3525] text-sm font-medium hover:bg-[#EDE0D4]/65 disabled:opacity-55 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <GoogleIcon />
            <span>{authBusy ? 'Menghubungkan ke Google...' : 'Masuk / Daftar dengan Google'}</span>
          </button>
        </div>

        {/* Guest Order Tracking Notice */}
        <div className="bg-[#EDE0D4]/55 border border-[#E4D5C7] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#4A3525]">
              Belum ingin masuk atau mendaftar?
            </p>
            <p className="text-xs text-[#785D47] leading-relaxed">
              Anda tetap dapat memesan dan memantau status pesanan menggunakan Kode Pesanan atau
              Nomor Resi tanpa akun.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenTracking}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFFDFB] border border-[#DDB892] text-xs font-medium text-[#4A3525] hover:bg-[#EDE0D4] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#9C6644]" />
            <span>Lacak Pesanan</span>
          </button>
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
              <ShieldCheck className="w-4 h-4 text-[#2E5D3B]" aria-label="Akun Admin" />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A3525] mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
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
              placeholder="0812xxxxxxxx"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A3525] mb-1">Alamat Lengkap</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Nama jalan, nomor rumah/gedung, patokan"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">Kota</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3525] mb-1">Kode Pos</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="12730"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] text-sm text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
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
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#4A3525]">
              Riwayat Pesanan ({myOrders.length})
            </h2>
            <button
              type="button"
              onClick={onOpenTracking}
              className="text-xs font-medium text-[#9C6644] hover:text-[#4A3525] underline underline-offset-4 cursor-pointer"
            >
              Lacak via Kode Pesanan
            </button>
          </div>

          {myOrders.length === 0 ? (
            <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-8 text-center space-y-4">
              <p className="text-sm text-[#785D47]">
                Anda belum memiliki riwayat pesanan. Mulai pesan pastry, cake, atau kopi hangat
                favorit Anda dari katalog menu kami.
              </p>
              <button
                type="button"
                onClick={onOpenMenu}
                className="px-5 py-2.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] transition-colors cursor-pointer"
              >
                Jelajahi Menu
              </button>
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
