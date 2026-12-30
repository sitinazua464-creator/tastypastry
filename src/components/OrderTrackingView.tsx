import React, { useState } from 'react';
import { CheckCircle2, Clock, FileText, PackageCheck, Search, Truck, UtensilsCrossed } from 'lucide-react';
import type { Order } from '../types.ts';
import {
  formatDateTime,
  formatIDR,
  ORDER_STATUS_META,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
} from '../lib/constants.ts';
import { authFetch } from '../lib/firebase.ts';

interface OrderTrackingViewProps {
  myOrders: Order[];
  recentGuestOrders: Order[];
  isSignedIn: boolean;
  onOpenInvoice: (order: Order) => void;
  onRefreshMyOrders: () => void;
}

const TIMELINE_STEPS = [
  { key: 'pending_payment', label: 'Menunggu Bayar', icon: Clock },
  { key: 'confirmed', label: 'Dikonfirmasi', icon: CheckCircle2 },
  { key: 'preparing', label: 'Disiapkan', icon: UtensilsCrossed },
  { key: 'ready', label: 'Siap / Dikirim', icon: Truck },
  { key: 'completed', label: 'Selesai', icon: PackageCheck },
];

function getStepIndex(status: string): number {
  if (status === 'pending_payment') return 0;
  if (status === 'confirmed') return 1;
  if (status === 'preparing') return 2;
  if (status === 'ready' || status === 'delivering') return 3;
  if (status === 'completed') return 4;
  return -1;
}

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  myOrders,
  recentGuestOrders,
  isSignedIn,
  onOpenInvoice,
  onRefreshMyOrders,
}) => {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setSearchError('');
    try {
      const res = await authFetch(`/api/orders/track?code=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchError(data.error || 'Pesanan tidak ditemukan.');
        setTrackedOrder(null);
        return;
      }
      setTrackedOrder(data.order as Order);
    } catch {
      setSearchError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setSearching(false);
    }
  };

  const combinedOrders = [...myOrders];
  for (const g of recentGuestOrders) {
    if (!combinedOrders.some((o) => o.id === g.id)) {
      combinedOrders.unshift(g);
    }
  }

  const renderOrderCard = (order: Order, expanded = false) => {
    const stepIdx = getStepIndex(order.orderStatus);
    const meta = ORDER_STATUS_META[order.orderStatus] ?? ORDER_STATUS_META['pending_payment'];

    return (
      <div
        key={order.id}
        className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-6 soft-warm-shadow space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4D5C7]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#785D47]">
              <span className="font-mono font-medium text-[#4A3525]">{order.orderCode}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#9C6644]">{order.trackingNumber}</span>
              <span aria-hidden="true">·</span>
              <span>Antrean {order.queueNumber}</span>
            </div>
            <h3 className="font-display text-lg font-semibold text-[#4A3525] mt-1">
              {order.customerName} · {ORDER_TYPE_LABEL[order.orderType]}
              {order.orderType === 'dine_in' && order.tableNumber ? ` (${order.tableNumber})` : ''}
            </h3>
            <p className="text-xs text-[#785D47] mt-0.5 tabular-nums">
              {formatDateTime(order.createdAt)} ·{' '}
              {PAYMENT_METHOD_LABEL[order.paymentMethod] || order.paymentMethod} ·{' '}
              <span className="font-medium text-[#4A3525]">
                {PAYMENT_STATUS_LABEL[order.paymentStatus] || order.paymentStatus}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`text-xs font-medium px-3 py-1.5 rounded-lg border ${meta.tone}`}>
              {meta.shortLabel}
            </span>
            <button
              onClick={() => onOpenInvoice(order)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Invoice & Resi PDF</span>
            </button>
          </div>
        </div>

        {/* Status Timeline */}
        {order.orderStatus !== 'cancelled' && (
          <div className="grid grid-cols-5 gap-2 pt-1">
            {TIMELINE_STEPS.map((st, idx) => {
              const Icon = st.icon;
              const done = idx <= stepIdx;
              const active = idx === stepIdx;
              return (
                <div key={st.key} className="flex flex-col items-center text-center">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
                      done
                        ? 'bg-[#4A3525] border-[#4A3525] text-[#FFFDFB]'
                        : 'bg-[#FAF6F2] border-[#E4D5C7] text-[#9C8470]'
                    } ${active ? 'ring-4 ring-[#DDB892]/45' : ''}`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <span
                    className={`text-[10px] sm:text-xs mt-1.5 leading-tight ${
                      done ? 'text-[#4A3525] font-medium' : 'text-[#785D47]'
                    }`}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Items preview */}
        <div
          className={`pt-4 border-t border-[#E4D5C7] text-xs space-y-1.5 ${
            expanded ? '' : 'max-h-40 overflow-y-auto'
          }`}
        >
          {order.items.map((it, idx) => (
            <div key={idx} className="flex justify-between gap-4">
              <div>
                <span className="font-medium text-[#4A3525]">
                  {it.qty}x {it.itemName}
                </span>
                {it.customizationText && (
                  <span className="text-[#785D47]"> — {it.customizationText}</span>
                )}
              </div>
              <span className="font-mono text-[#4A3525] tabular-nums shrink-0">
                {formatIDR(it.lineTotal)}
              </span>
            </div>
          ))}
          <div className="pt-2.5 flex justify-between items-baseline border-t border-[#E4D5C7]/70 text-sm font-semibold text-[#4A3525] tabular-nums">
            <span>
              Total Akhir{' '}
              {order.orderType === 'delivery' && (
                <span className="text-xs font-normal text-[#785D47]">
                  · Kurir: {order.courierName}
                </span>
              )}
            </span>
            <span className="font-mono">{formatIDR(order.totalAmount)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[#9C6644] mb-1">Pelacakan Pesanan Real-Time</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#4A3525]">
          Lacak Status & Unduh Resi
        </h1>
        <p className="text-sm text-[#785D47] mt-2">
          Masukkan nomor invoice (<span className="font-mono text-xs">INV/TP/...</span>) atau nomor
          resi (<span className="font-mono text-xs">RESI-TP-...</span>) untuk memantau status
          persiapan dan mencetak invoice/resi pengiriman.
        </p>
      </div>

      {/* Lookup Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-4 sm:p-5 soft-warm-shadow flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#785D47] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Contoh: RESI-TP-261226-K9M2 atau INV/TP/20261226/0001"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E4D5C7] bg-[#FAF6F2] text-sm font-mono text-[#4A3525] placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#B08968]"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="px-6 py-2.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-sm font-medium hover:bg-[#9C6644] transition-colors cursor-pointer shrink-0"
        >
          {searching ? 'Mencari...' : 'Lacak Pesanan'}
        </button>
      </form>

      {searchError && (
        <div className="p-4 rounded-xl bg-[#F8E7E7] border border-[#E5C1C1] text-xs text-[#8E2F2F]">
          {searchError}
        </div>
      )}

      {trackedOrder && (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#4A3525]">Hasil Pencarian</h2>
          {renderOrderCard(trackedOrder, true)}
        </div>
      )}

      {/* User / Recent Orders */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#4A3525]">
            {isSignedIn ? 'Pesanan Aktif & Riwayat Anda' : 'Pesanan Terbaru di Sesi Ini'}
          </h2>
          {isSignedIn && (
            <button
              onClick={onRefreshMyOrders}
              className="text-xs font-medium text-[#9C6644] hover:text-[#4A3525] underline underline-offset-4 cursor-pointer"
            >
              Segarkan Status
            </button>
          )}
        </div>

        {combinedOrders.length === 0 ? (
          <div className="bg-[#FFFDFB] border border-[#E4D5C7] rounded-2xl p-10 text-center text-sm text-[#785D47]">
            Belum ada pesanan tersimpan. Anda dapat mencoba melacak kode contoh{' '}
            <button
              type="button"
              onClick={() => setQuery('RESI-TP-261226-K9M2')}
              className="font-mono text-[#9C6644] underline cursor-pointer"
            >
              RESI-TP-261226-K9M2
            </button>
            .
          </div>
        ) : (
          <div className="space-y-5">{combinedOrders.map((o) => renderOrderCard(o))}</div>
        )}
      </div>
    </section>
  );
};
