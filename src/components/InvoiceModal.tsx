import React, { useMemo, useState } from 'react';
import { Download, FileText, Printer, Receipt, Scissors, X } from 'lucide-react';
import type { Order } from '../types.ts';
import {
  formatDateTime,
  formatIDR,
  ORDER_STATUS_META,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  STORE_INFO,
} from '../lib/constants.ts';
import { downloadInvoiceA4Pdf, downloadReceipt80mmPdf } from '../lib/invoice-pdf.ts';

interface InvoiceModalProps {
  order: Order;
  onClose: () => void;
}

const BarcodeSvg: React.FC<{ code: string; height?: number }> = ({ code, height = 42 }) => {
  const bars = useMemo(() => {
    const out: Array<{ x: number; w: number }> = [];
    const seed = code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 19, 13);
    let cursor = 0;
    // Start guard
    out.push({ x: cursor, w: 3 });
    cursor += 5;
    out.push({ x: cursor, w: 2 });
    cursor += 5;

    for (let i = 0; i < 48; i++) {
      const ch = code.charCodeAt(i % code.length);
      const val = (ch * (i + 5) + seed) % 7;
      const w = val % 3 === 0 ? 3.2 : val % 2 === 0 ? 1.8 : 1.1;
      out.push({ x: cursor, w });
      cursor += w + (val > 4 ? 2.8 : 1.5);
    }

    // End guard
    out.push({ x: cursor, w: 2 });
    cursor += 4;
    out.push({ x: cursor, w: 3 });
    cursor += 3;

    return { items: out, totalWidth: cursor };
  }, [code]);

  return (
    <svg
      viewBox={`0 0 ${bars.totalWidth} ${height}`}
      className="w-full max-w-[260px] h-auto"
      role="img"
      aria-label={`Barcode resi ${code}`}
    >
      {bars.items.map((b, idx) => (
        <rect key={idx} x={b.x} y={0} width={b.w} height={height} fill="#2A1D13" />
      ))}
    </svg>
  );
};

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, onClose }) => {
  const [format, setFormat] = useState<'a4' | 'thermal'>('a4');

  const handleDownloadPdf = () => {
    if (format === 'a4') {
      downloadInvoiceA4Pdf(order);
    } else {
      downloadReceipt80mmPdf(order);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isPaid = order.paymentStatus === 'paid';

  return (
    <div className="fixed inset-0 z-50 bg-[#2C1E14]/60 backdrop-blur-xs flex items-start justify-center overflow-y-auto p-3 sm:p-6">
      <div className="w-full max-w-4xl bg-[#FAF6F2] rounded-2xl border border-[#E4D5C7] soft-warm-shadow overflow-hidden my-auto">
        {/* Toolbar — hidden when printing */}
        <div className="no-print px-5 py-4 bg-[#FFFDFB] border-b border-[#E4D5C7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-semibold text-[#4A3525]">
              Invoice & Resi Pengiriman
            </h2>
            <span className="text-xs text-[#785D47] font-mono hidden sm:inline">
              {order.trackingNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Format Switcher */}
            <div className="flex items-center p-1 bg-[#EDE0D4] rounded-lg">
              <button
                onClick={() => setFormat('a4')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  format === 'a4'
                    ? 'bg-[#FFFDFB] text-[#4A3525] shadow-xs'
                    : 'text-[#785D47] hover:text-[#4A3525]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>A4 + Resi</span>
              </button>
              <button
                onClick={() => setFormat('thermal')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  format === 'thermal'
                    ? 'bg-[#FFFDFB] text-[#4A3525] shadow-xs'
                    : 'text-[#785D47] hover:text-[#4A3525]'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Struk 80mm</span>
              </button>
            </div>

            <button
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9C6644] text-[#FFFDFB] text-xs font-medium hover:bg-[#4A3525] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh PDF</span>
            </button>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFFDFB] border border-[#DDB892] text-[#4A3525] text-xs font-medium hover:bg-[#EDE0D4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak</span>
            </button>

            <button
              onClick={onClose}
              aria-label="Tutup invoice"
              className="p-2 rounded-lg text-[#785D47] hover:bg-[#EDE0D4] hover:text-[#4A3525] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="p-4 sm:p-8 flex justify-center bg-[#EDE0D4]/45">
          {format === 'a4' ? (
            <div
              id="invoice-print-root"
              className="w-full max-w-[794px] bg-white text-[#2A1D13] rounded-xl border border-[#DFD2C5] p-6 sm:p-10 soft-warm-shadow"
            >
              {/* Brand & Invoice Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b-2 border-[#4A3525]">
                <div>
                  <h1 className="font-display text-3xl font-bold tracking-tight text-[#4A3525]">
                    {STORE_INFO.name}
                  </h1>
                  <p className="text-xs italic text-[#785D47] mt-0.5">{STORE_INFO.tagline}</p>
                  <div className="mt-3 text-xs text-[#5C442E] space-y-0.5 leading-relaxed">
                    <p>{STORE_INFO.address}</p>
                    <p>
                      WhatsApp: {STORE_INFO.phone} · Email: {STORE_INFO.email}
                    </p>
                    <p>Jam Operasional: {STORE_INFO.hours}</p>
                  </div>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-semibold tracking-wider text-[#9C6644]">
                    INVOICE & RESI PENGIRIMAN
                  </p>
                  <p className="font-mono text-base font-semibold text-[#2A1D13] mt-1 tabular-nums">
                    {order.orderCode}
                  </p>
                  <p className="text-xs text-[#785D47] mt-1 tabular-nums">
                    Tanggal: {formatDateTime(order.createdAt)}
                  </p>
                  <div className="mt-3 inline-flex items-center gap-2 text-xs font-semibold">
                    <span
                      className={`px-2.5 py-1 border rounded ${
                        isPaid
                          ? 'text-[#2E5D3B] bg-[#EEF6F0] border-[#B6D7BE]'
                          : 'text-[#8C5828] bg-[#FAF0E4] border-[#E0BE96]'
                      }`}
                    >
                      {PAYMENT_STATUS_LABEL[order.paymentStatus]?.toUpperCase() ||
                        order.paymentStatus.toUpperCase()}
                    </span>
                    <span className="text-[#4A3525] font-mono tabular-nums">
                      Antrean {order.queueNumber}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cut-line Shipping Label / Resi Pengiriman */}
              <div className="print-break-inside-avoid mt-6 border-2 border-dashed border-[#9C6644]/75 rounded-lg p-5 bg-[#FAF6F2]/60">
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#9C6644] mb-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5" />
                    <span>Label Pengiriman / Resi Paket — Gunting pada garis putus-putus</span>
                  </span>
                  <span className="font-mono text-[#4A3525]">
                    {ORDER_TYPE_LABEL[order.orderType]}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pb-4 border-b border-[#DFD2C5]">
                  <div className="md:col-span-5 bg-white border border-[#DFD2C5] rounded-md p-3 flex flex-col items-center">
                    <BarcodeSvg code={order.trackingNumber} height={38} />
                    <p className="font-mono text-xs font-semibold tracking-wider text-[#2A1D13] mt-1.5 tabular-nums">
                      {order.trackingNumber}
                    </p>
                  </div>

                  <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                    <div>
                      <p className="text-[#785D47] mb-0.5">Layanan</p>
                      <p className="font-semibold text-[#2A1D13]">
                        {order.orderType === 'dine_in' && order.tableNumber
                          ? `Dine-In · ${order.tableNumber}`
                          : ORDER_TYPE_LABEL[order.orderType]}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#785D47] mb-0.5">Kurir</p>
                      <p className="font-semibold text-[#2A1D13]">
                        {order.courierName || 'Tasty Express'}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-[#785D47] mb-0.5">Status Pesanan</p>
                      <p className="font-semibold text-[#2A1D13]">
                        {ORDER_STATUS_META[order.orderStatus]?.shortLabel || order.orderStatus}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 text-xs leading-relaxed">
                  <div>
                    <p className="font-semibold text-[#9C6644] mb-1">Pengirim (Sender)</p>
                    <p className="font-semibold text-[#2A1D13]">{STORE_INFO.name}</p>
                    <p className="text-[#5C442E]">{STORE_INFO.address}</p>
                    <p className="text-[#5C442E]">Telp: {STORE_INFO.phone}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#9C6644] mb-1">Penerima (Recipient)</p>
                    <p className="font-semibold text-[#2A1D13]">
                      {order.customerName} · {order.customerPhone}
                    </p>
                    {order.orderType === 'delivery' ? (
                      <p className="text-[#5C442E]">
                        {order.shippingAddress || '-'}
                        {order.shippingCity ? `, ${order.shippingCity}` : ''}
                        {order.shippingPostalCode ? ` ${order.shippingPostalCode}` : ''}
                      </p>
                    ) : order.orderType === 'dine_in' ? (
                      <p className="text-[#5C442E]">
                        Makan di tempat — {order.tableNumber || 'Area Cafe'}
                      </p>
                    ) : (
                      <p className="text-[#5C442E]">Ambil di outlet {STORE_INFO.name}</p>
                    )}
                    {order.shippingNotes && (
                      <p className="text-[#7A4A21] mt-0.5">Catatan: {order.shippingNotes}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Order Items Table */}
              <div className="mt-7 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#4A3525] text-[#FFFDFB] text-xs">
                      <th className="py-2.5 px-3 font-medium w-10">No</th>
                      <th className="py-2.5 px-3 font-medium">Menu & Kustomisasi</th>
                      <th className="py-2.5 px-3 font-medium text-center w-14">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right w-28">Harga</th>
                      <th className="py-2.5 px-3 font-medium text-right w-32">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D5C7] text-xs">
                    {order.items.map((item, idx) => (
                      <tr key={idx} className={idx % 2 === 1 ? 'bg-[#FAF6F2]/65' : 'bg-white'}>
                        <td className="py-3 px-3 align-top text-[#785D47] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 align-top">
                          <div className="font-semibold text-[#2A1D13]">
                            {item.itemName}{' '}
                            <span className="font-normal text-[#785D47]">
                              · {item.categoryName}
                            </span>
                          </div>
                          {item.customizationText && (
                            <p className="text-[#5C442E] mt-0.5">{item.customizationText}</p>
                          )}
                          {item.note && (
                            <p className="text-[#9C6644] mt-0.5 italic">Catatan: {item.note}</p>
                          )}
                        </td>
                        <td className="py-3 px-3 align-top text-center font-medium tabular-nums">
                          {item.qty}
                        </td>
                        <td className="py-3 px-3 align-top text-right tabular-nums text-[#5C442E]">
                          {formatIDR(item.unitPrice + item.addonTotal)}
                        </td>
                        <td className="py-3 px-3 align-top text-right font-semibold tabular-nums text-[#2A1D13]">
                          {formatIDR(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Financial Summary */}
              <div className="print-break-inside-avoid mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-7 bg-[#FAF6F2] rounded-lg border border-[#E4D5C7] p-4 text-xs text-[#5C442E] space-y-1.5">
                  <p className="font-semibold text-[#2A1D13]">Rincian Pembayaran & Catatan</p>
                  <p>
                    Metode: {PAYMENT_METHOD_LABEL[order.paymentMethod] || order.paymentMethod}
                  </p>
                  <p>
                    Status: {PAYMENT_STATUS_LABEL[order.paymentStatus] || order.paymentStatus}
                  </p>
                  {order.promoCode && <p>Voucher digunakan: {order.promoCode}</p>}
                  {order.trackingUrl && (
                    <p className="font-mono text-[11px] break-all">
                      Lacak kurir: {order.trackingUrl}
                    </p>
                  )}
                  <p className="pt-1.5 text-[#785D47] leading-relaxed">
                    Seluruh pastry dipanggang segar setiap pagi. Simpan di suhu ruang dan hangatkan
                    1–2 menit di oven/air fryer untuk tekstur terbaik.
                  </p>
                </div>

                <div className="md:col-span-5 text-xs space-y-2 tabular-nums">
                  <div className="flex justify-between text-[#5C442E]">
                    <span>Subtotal Pesanan</span>
                    <span>{formatIDR(order.subtotal)}</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between text-[#2E5D3B]">
                      <span>Diskon Voucher</span>
                      <span>- {formatIDR(order.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5C442E]">
                    <span>Ongkos Kirim</span>
                    <span>
                      {order.deliveryFee === 0 ? 'Gratis' : formatIDR(order.deliveryFee)}
                    </span>
                  </div>
                  {order.serviceFee > 0 && (
                    <div className="flex justify-between text-[#5C442E]">
                      <span>Biaya Layanan Dine-In</span>
                      <span>{formatIDR(order.serviceFee)}</span>
                    </div>
                  )}
                  <div className="pt-2.5 mt-1 border-t-2 border-[#4A3525] flex justify-between items-baseline text-base font-bold text-[#2A1D13]">
                    <span>Total Akhir</span>
                    <span className="font-mono">{formatIDR(order.totalAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="print-break-inside-avoid mt-12 pt-4 grid grid-cols-2 gap-10 text-center text-xs text-[#785D47]">
                <div>
                  <div className="h-12" />
                  <div className="border-t border-[#CBB9A8] pt-2 max-w-[200px] mx-auto">
                    Kasir / QC {STORE_INFO.name}
                  </div>
                </div>
                <div>
                  <div className="h-12" />
                  <div className="border-t border-[#CBB9A8] pt-2 max-w-[200px] mx-auto">
                    Penerima / Pelanggan
                  </div>
                </div>
              </div>

              <p className="mt-6 text-center text-[11px] text-[#785D47]">
                Terima kasih telah menikmati kehangatan dari {STORE_INFO.name} ·{' '}
                {STORE_INFO.instagram}
              </p>
            </div>
          ) : (
            /* 80mm Thermal Receipt Format */
            <div
              id="invoice-print-root"
              className="w-[320px] bg-white text-[#1F1610] font-mono text-xs p-5 border border-[#DFD2C5] rounded-lg soft-warm-shadow"
            >
              <div className="text-center pb-3 border-b border-dashed border-[#8E7968]">
                <p className="text-base font-bold tracking-tight">{STORE_INFO.name}</p>
                <p className="text-[10px] mt-0.5 leading-snug">{STORE_INFO.address}</p>
                <p className="text-[10px]">WA: {STORE_INFO.phone}</p>
              </div>

              <div className="py-3 border-b border-dashed border-[#8E7968] text-[10.5px] space-y-1">
                <div className="flex justify-between">
                  <span>INV</span>
                  <span className="font-semibold">{order.orderCode}</span>
                </div>
                <div className="flex justify-between">
                  <span>RESI</span>
                  <span className="font-semibold">{order.trackingNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>ANTREAN</span>
                  <span>
                    {order.queueNumber} · {ORDER_TYPE_LABEL[order.orderType]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>TANGGAL</span>
                  <span>{formatDateTime(order.createdAt)}</span>
                </div>
                <p className="pt-1">
                  Pelanggan: {order.customerName} ({order.customerPhone})
                </p>
                {order.orderType === 'dine_in' && order.tableNumber && (
                  <p>Meja: {order.tableNumber}</p>
                )}
                {order.orderType === 'delivery' && order.shippingAddress && (
                  <p className="leading-snug">
                    Kirim: {order.shippingAddress}, {order.shippingCity}
                  </p>
                )}
              </div>

              <div className="py-3 border-b border-dashed border-[#8E7968] space-y-2.5 text-[10.5px]">
                {order.items.map((it, i) => (
                  <div key={i}>
                    <div className="flex justify-between gap-2 font-semibold">
                      <span>
                        {it.qty}x {it.itemName}
                      </span>
                      <span className="shrink-0 tabular-nums">{formatIDR(it.lineTotal)}</span>
                    </div>
                    {it.customizationText && (
                      <p className="text-[9.5px] text-[#5C442E] pl-3">{it.customizationText}</p>
                    )}
                    {it.note && (
                      <p className="text-[9.5px] text-[#9C6644] pl-3 italic">* {it.note}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="py-3 border-b border-dashed border-[#8E7968] space-y-1 text-[10.5px] tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatIDR(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between">
                    <span>Diskon ({order.promoCode})</span>
                    <span>-{formatIDR(order.discountAmount)}</span>
                  </div>
                )}
                {order.deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span>Ongkir</span>
                    <span>{formatIDR(order.deliveryFee)}</span>
                  </div>
                )}
                {order.serviceFee > 0 && (
                  <div className="flex justify-between">
                    <span>Layanan</span>
                    <span>{formatIDR(order.serviceFee)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm pt-1.5">
                  <span>TOTAL</span>
                  <span>{formatIDR(order.totalAmount)}</span>
                </div>
              </div>

              <div className="pt-3 text-center space-y-2 text-[10px]">
                <p>
                  {PAYMENT_METHOD_LABEL[order.paymentMethod]} ·{' '}
                  <strong>{PAYMENT_STATUS_LABEL[order.paymentStatus]?.toUpperCase()}</strong>
                </p>
                <div className="flex justify-center pt-1">
                  <BarcodeSvg code={order.trackingNumber} height={32} />
                </div>
                <p className="tracking-wider">{order.trackingNumber}</p>
                <p className="pt-1 italic text-[#5C442E]">{STORE_INFO.tagline}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
