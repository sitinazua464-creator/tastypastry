import { jsPDF } from 'jspdf';
import type { Order } from '../types.ts';
import {
  formatDateTime,
  formatIDR,
  ORDER_STATUS_META,
  ORDER_TYPE_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  STORE_INFO,
} from './constants.ts';

// Deterministic barcode bars pattern from tracking number string
function drawBarcode(
  doc: jsPDF,
  code: string,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  doc.setFillColor(36, 24, 16);
  const seed = code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 7);
  const barCount = 54;
  const unitW = width / (barCount * 1.45);
  let cursor = x;
  // Guard bars
  doc.rect(cursor, y, unitW * 1.6, height, 'F');
  cursor += unitW * 2.4;
  doc.rect(cursor, y, unitW * 1.2, height, 'F');
  cursor += unitW * 2.1;

  for (let i = 0; i < barCount - 8; i++) {
    const chCode = code.charCodeAt(i % code.length);
    const val = (chCode * (i + 3) + seed) % 7;
    const isThick = val % 3 === 0;
    const w = isThick ? unitW * 1.4 : unitW * 0.72;
    if (cursor + w > x + width - unitW * 5) break;
    doc.rect(cursor, y, w, height, 'F');
    cursor += w + unitW * (val > 4 ? 1.15 : 0.65);
  }

  // End guard
  doc.rect(x + width - unitW * 3.8, y, unitW * 1.2, height, 'F');
  doc.rect(x + width - unitW * 1.8, y, unitW * 1.6, height, 'F');
}

export function downloadInvoiceA4Pdf(order: Order): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 14;
  const contentW = pageW - margin * 2;
  let y = 14;

  // Header band
  doc.setFillColor(250, 246, 242);
  doc.roundedRect(margin, y, contentW, 28, 3, 3, 'F');
  doc.setDrawColor(221, 184, 146);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, y, contentW, 28, 3, 3, 'S');

  doc.setTextColor(74, 53, 37);
  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.text(STORE_INFO.name, margin + 6, y + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(120, 93, 71);
  doc.text(STORE_INFO.tagline, margin + 6, y + 15.2);
  doc.text(`${STORE_INFO.address}`, margin + 6, y + 20);
  doc.text(`WA: ${STORE_INFO.phone}  |  ${STORE_INFO.email}  |  ${STORE_INFO.instagram}`, margin + 6, y + 24.4);

  // Right title block
  doc.setTextColor(74, 53, 37);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('INVOICE & RESI PENGIRIMAN', pageW - margin - 6, y + 9.5, { align: 'right' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(156, 102, 68);
  doc.text(order.orderCode, pageW - margin - 6, y + 15.2, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(74, 53, 37);
  doc.text(`Tanggal: ${formatDateTime(order.createdAt)}`, pageW - margin - 6, y + 20.2, { align: 'right' });

  // Payment status stamp
  const payLabel = (PAYMENT_STATUS_LABEL[order.paymentStatus] || order.paymentStatus).toUpperCase();
  const isPaid = order.paymentStatus === 'paid';
  doc.setFillColor(isPaid ? 230 : 245, isPaid ? 241 : 232, isPaid ? 232 : 216);
  doc.setTextColor(isPaid ? 46 : 140, isPaid ? 93 : 88, isPaid ? 59 : 40);
  doc.roundedRect(pageW - margin - 34, y + 21.8, 28, 4.8, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.text(payLabel, pageW - margin - 20, y + 25.1, { align: 'center' });

  y += 33;

  // Shipping label & Resi Box (Cut-line dashed border)
  doc.setDrawColor(156, 102, 68);
  doc.setLineWidth(0.35);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.roundedRect(margin, y, contentW, 44, 2, 2, 'S');
  doc.setLineDashPattern([], 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(156, 102, 68);
  doc.text('LABEL PAKET / RESI PENGIRIMAN  —  GUNTING DI GARIS PUTUS-PUTUS', margin + 4, y + 4.8);

  // Barcode + Tracking metadata
  doc.setFillColor(255, 253, 251);
  doc.rect(margin + 4, y + 7, 74, 17, 'F');
  drawBarcode(doc, order.trackingNumber, margin + 6, y + 8, 70, 10.5);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(36, 24, 16);
  doc.text(order.trackingNumber, margin + 41, y + 22.3, { align: 'center' });

  // Right order routing info
  const metaX = margin + 84;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 93, 71);
  doc.text('LAYANAN / TIPE', metaX, y + 10);
  doc.text('NO. ANTREAN', metaX + 35, y + 10);
  doc.text('KURIR', metaX + 64, y + 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(74, 53, 37);
  const typeText =
    order.orderType === 'dine_in' && order.tableNumber
      ? `Dine-In (${order.tableNumber})`
      : ORDER_TYPE_LABEL[order.orderType] || order.orderType;
  doc.text(typeText, metaX, y + 15.2);
  doc.text(order.queueNumber, metaX + 35, y + 15.2);
  doc.text(order.courierName || 'Tasty Express', metaX + 64, y + 15.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 93, 71);
  const statusText = ORDER_STATUS_META[order.orderStatus]?.label || order.orderStatus;
  doc.text(`Status: ${statusText}`, metaX, y + 21);

  // Horizontal divider inside shipping label
  doc.setDrawColor(228, 213, 199);
  doc.setLineWidth(0.25);
  doc.line(margin + 4, y + 25.5, pageW - margin - 4, y + 25.5);

  // Sender & Recipient columns
  const colMid = margin + contentW / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(156, 102, 68);
  doc.text('PENGIRIM (SENDER)', margin + 4, y + 29.8);
  doc.text('PENERIMA (RECIPIENT)', colMid + 4, y + 29.8);

  doc.setTextColor(36, 24, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(STORE_INFO.name, margin + 4, y + 34.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  const senderAddr = doc.splitTextToSize(`${STORE_INFO.address} · Telp: ${STORE_INFO.phone}`, contentW / 2 - 10);
  doc.text(senderAddr, margin + 4, y + 38.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.text(`${order.customerName}  (${order.customerPhone})`, colMid + 4, y + 34.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  const recAddr =
    order.orderType === 'delivery'
      ? `${order.shippingAddress || '-'}, ${order.shippingCity || ''} ${order.shippingPostalCode || ''}${order.shippingNotes ? ` (Catatan: ${order.shippingNotes})` : ''}`
      : order.orderType === 'dine_in'
        ? `Makan di Tempat — ${order.tableNumber || 'Area Cafe'}`
        : `Ambil Sendiri di Outlet ${STORE_INFO.name}${order.shippingNotes ? ` (${order.shippingNotes})` : ''}`;
  const recLines = doc.splitTextToSize(recAddr, contentW / 2 - 8);
  doc.text(recLines.slice(0, 2), colMid + 4, y + 38.2);

  y += 50;

  // Items Table Header
  doc.setFillColor(74, 53, 37);
  doc.rect(margin, y, contentW, 8, 'F');
  doc.setTextColor(255, 253, 251);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.text('NO', margin + 3, y + 5.2);
  doc.text('MENU, KUSTOMISASI & CATATAN', margin + 12, y + 5.2);
  doc.text('QTY', margin + 114, y + 5.2, { align: 'center' });
  doc.text('HARGA SATUAN', margin + 146, y + 5.2, { align: 'right' });
  doc.text('SUBTOTAL', pageW - margin - 3, y + 5.2, { align: 'right' });
  y += 8;

  // Table rows
  doc.setFont('helvetica', 'normal');
  order.items.forEach((item, idx) => {
    const customLines = item.customizationText
      ? doc.splitTextToSize(item.customizationText, 92)
      : [];
    const noteLines = item.note ? doc.splitTextToSize(`Catatan: ${item.note}`, 92) : [];
    const rowH = Math.max(10, 7 + customLines.length * 3.5 + noteLines.length * 3.5);

    if (y + rowH > 262) {
      doc.addPage();
      y = 16;
    }

    if (idx % 2 === 1) {
      doc.setFillColor(250, 246, 242);
      doc.rect(margin, y, contentW, rowH, 'F');
    }

    doc.setTextColor(74, 53, 37);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.text(String(idx + 1), margin + 4.5, y + 5);
    doc.text(`${item.itemName}`, margin + 12, y + 5);

    let subY = y + 8.4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(120, 93, 71);
    if (customLines.length > 0) {
      doc.text(customLines, margin + 12, subY);
      subY += customLines.length * 3.5;
    }
    if (noteLines.length > 0) {
      doc.setTextColor(156, 102, 68);
      doc.text(noteLines, margin + 12, subY);
    }

    doc.setTextColor(74, 53, 37);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.text(String(item.qty), margin + 114, y + 5, { align: 'center' });
    doc.text(formatIDR(item.unitPrice + item.addonTotal), margin + 146, y + 5, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatIDR(item.lineTotal), pageW - margin - 3, y + 5, { align: 'right' });

    y += rowH;
    doc.setDrawColor(235, 224, 214);
    doc.setLineWidth(0.2);
    doc.line(margin, y, pageW - margin, y);
  });

  y += 6;

  // Summary block on right + Payment info on left
  if (y + 42 > 275) {
    doc.addPage();
    y = 18;
  }

  // Left: Payment details & note
  doc.setFillColor(250, 246, 242);
  doc.roundedRect(margin, y, 92, 34, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(74, 53, 37);
  doc.text('Informasi Pembayaran & Pengiriman', margin + 4, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(100, 76, 56);
  doc.text(`Metode Bayar: ${PAYMENT_METHOD_LABEL[order.paymentMethod] || order.paymentMethod}`, margin + 4, y + 12);
  doc.text(`Status Bayar: ${PAYMENT_STATUS_LABEL[order.paymentStatus] || order.paymentStatus}`, margin + 4, y + 17);
  if (order.promoCode) {
    doc.text(`Kode Voucher: ${order.promoCode}`, margin + 4, y + 22);
  }
  const noteTxt = doc.splitTextToSize(
    'Produk bakery & kopi dibuat segar setiap hari. Simpan pastry di suhu ruang atau hangatkan 1-2 menit sebelum dinikmati.',
    84,
  );
  doc.text(noteTxt, margin + 4, y + (order.promoCode ? 27 : 23));

  // Right: Totals breakdown
  const sumX = margin + 104;
  const valX = pageW - margin - 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 76, 56);
  doc.text('Subtotal Pesanan', sumX, y + 6);
  doc.setTextColor(74, 53, 37);
  doc.text(formatIDR(order.subtotal), valX, y + 6, { align: 'right' });

  let sy = y + 11.5;
  if (order.discountAmount > 0) {
    doc.setTextColor(46, 93, 59);
    doc.text(`Diskon Voucher${order.promoCode ? ` (${order.promoCode})` : ''}`, sumX, sy);
    doc.text(`- ${formatIDR(order.discountAmount)}`, valX, sy, { align: 'right' });
    sy += 5.5;
  }

  doc.setTextColor(100, 76, 56);
  doc.text('Ongkos Kirim', sumX, sy);
  doc.setTextColor(74, 53, 37);
  doc.text(order.deliveryFee === 0 ? 'Gratis' : formatIDR(order.deliveryFee), valX, sy, { align: 'right' });
  sy += 5.5;

  if (order.serviceFee > 0) {
    doc.setTextColor(100, 76, 56);
    doc.text('Biaya Layanan Dine-In', sumX, sy);
    doc.setTextColor(74, 53, 37);
    doc.text(formatIDR(order.serviceFee), valX, sy, { align: 'right' });
    sy += 5.5;
  }

  doc.setDrawColor(176, 137, 104);
  doc.setLineWidth(0.4);
  doc.line(sumX, sy, valX, sy);
  sy += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(74, 53, 37);
  doc.text('TOTAL AKHIR', sumX, sy);
  doc.text(formatIDR(order.totalAmount), valX, sy, { align: 'right' });

  // Signatures footer
  const sigY = Math.max(y + 48, 250);
  doc.setDrawColor(228, 213, 199);
  doc.setLineWidth(0.25);
  doc.line(margin + 6, sigY + 14, margin + 52, sigY + 14);
  doc.line(pageW - margin - 52, sigY + 14, pageW - margin - 6, sigY + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 93, 71);
  doc.text('Kasir / QC Tasty Pastry', margin + 29, sigY + 18.2, { align: 'center' });
  doc.text('Penerima Paket / Pelanggan', pageW - margin - 29, sigY + 18.2, { align: 'center' });

  doc.setFontSize(7.2);
  doc.text(
    `Dokumen resmi dicetak dari ${STORE_INFO.name} · ${STORE_INFO.hours} · Terima kasih telah memesan!`,
    pageW / 2,
    sigY + 26,
    { align: 'center' },
  );

  doc.save(`Invoice-Resi-${order.trackingNumber}.pdf`);
}

export function downloadReceipt80mmPdf(order: Order): void {
  const estHeight = 128 + order.items.length * 14;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [80, Math.max(150, estHeight)] });
  let y = 8;

  doc.setFont('courier', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(36, 24, 16);
  doc.text(STORE_INFO.name, 40, y, { align: 'center' });
  y += 4.5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.6);
  doc.text(STORE_INFO.address, 40, y, { align: 'center' });
  y += 3.5;
  doc.text(`WA: ${STORE_INFO.phone}`, 40, y, { align: 'center' });
  y += 4;
  doc.text('------------------------------------------', 40, y, { align: 'center' });
  y += 4;

  doc.setFontSize(7);
  doc.text(`INV : ${order.orderCode}`, 5, y);
  y += 3.6;
  doc.text(`RESI: ${order.trackingNumber}`, 5, y);
  y += 3.6;
  doc.text(`ANTREAN: ${order.queueNumber} | ${ORDER_TYPE_LABEL[order.orderType]}`, 5, y);
  y += 3.6;
  doc.text(`TGL : ${formatDateTime(order.createdAt)}`, 5, y);
  y += 3.6;
  doc.text(`NAMA: ${order.customerName}`, 5, y);
  y += 3.6;
  doc.text(`TELP: ${order.customerPhone}`, 5, y);
  if (order.orderType === 'dine_in' && order.tableNumber) {
    y += 3.6;
    doc.text(`MEJA: ${order.tableNumber}`, 5, y);
  }
  if (order.orderType === 'delivery' && order.shippingAddress) {
    y += 3.6;
    const addr = doc.splitTextToSize(`ALAMAT: ${order.shippingAddress}, ${order.shippingCity}`, 70);
    doc.text(addr, 5, y);
    y += (addr.length - 1) * 3.4;
  }
  y += 3.5;
  doc.text('------------------------------------------', 40, y, { align: 'center' });
  y += 4;

  order.items.forEach((it) => {
    doc.setFont('courier', 'bold');
    doc.setFontSize(7.2);
    doc.text(`${it.qty}x ${it.itemName}`.slice(0, 30), 5, y);
    doc.text(formatIDR(it.lineTotal), 75, y, { align: 'right' });
    y += 3.5;
    if (it.customizationText) {
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.4);
      const cl = doc.splitTextToSize(`  ${it.customizationText}`, 68);
      doc.text(cl, 5, y);
      y += cl.length * 3;
    }
    if (it.note) {
      doc.setFont('courier', 'normal');
      doc.setFontSize(6.4);
      doc.text(`  * ${it.note}`.slice(0, 42), 5, y);
      y += 3.2;
    }
  });

  y += 1.5;
  doc.text('------------------------------------------', 40, y, { align: 'center' });
  y += 4;

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  doc.text('Subtotal', 5, y);
  doc.text(formatIDR(order.subtotal), 75, y, { align: 'right' });
  y += 3.8;
  if (order.discountAmount > 0) {
    doc.text('Diskon', 5, y);
    doc.text(`-${formatIDR(order.discountAmount)}`, 75, y, { align: 'right' });
    y += 3.8;
  }
  if (order.deliveryFee > 0) {
    doc.text('Ongkir', 5, y);
    doc.text(formatIDR(order.deliveryFee), 75, y, { align: 'right' });
    y += 3.8;
  }
  if (order.serviceFee > 0) {
    doc.text('Layanan', 5, y);
    doc.text(formatIDR(order.serviceFee), 75, y, { align: 'right' });
    y += 3.8;
  }

  doc.setFont('courier', 'bold');
  doc.setFontSize(9);
  doc.text('TOTAL', 5, y + 1);
  doc.text(formatIDR(order.totalAmount), 75, y + 1, { align: 'right' });
  y += 6;

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.8);
  doc.text(`Bayar : ${PAYMENT_METHOD_LABEL[order.paymentMethod] || order.paymentMethod}`, 5, y);
  y += 3.6;
  doc.text(`Status: ${PAYMENT_STATUS_LABEL[order.paymentStatus] || order.paymentStatus}`, 5, y);
  y += 5;

  drawBarcode(doc, order.trackingNumber, 14, y, 52, 8);
  y += 11.5;
  doc.setFontSize(6.5);
  doc.text(order.trackingNumber, 40, y, { align: 'center' });
  y += 4.5;
  doc.text('Warmth in Every Bite,', 40, y, { align: 'center' });
  y += 3.2;
  doc.text('Comfort in Every Sip.', 40, y, { align: 'center' });

  doc.save(`Struk-${order.trackingNumber}.pdf`);
}
