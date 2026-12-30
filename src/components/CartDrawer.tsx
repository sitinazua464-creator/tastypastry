import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types.ts';
import { formatIDR } from '../lib/constants.ts';
import { ProductImage } from './ProductImage.tsx';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  promoCode: string;
  promoTitle: string;
  discountAmount: number;
  promoError: string;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onApplyPromo: (code: string) => Promise<void>;
  onClearPromo: () => void;
  onProceedCheckout: () => void;
}

export function formatCustomizationSummary(item: CartItem): string {
  const parts: string[] = [];
  if (item.customization.temperature) parts.push(item.customization.temperature);
  if (item.customization.sugarLevel) parts.push(`Sugar ${item.customization.sugarLevel}`);
  if (item.customization.iceLevel) parts.push(item.customization.iceLevel);
  if (item.customization.serving) parts.push(item.customization.serving);
  if (item.customization.spicyLevel) parts.push(item.customization.spicyLevel);
  return parts.join(' · ');
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  promoCode,
  promoTitle,
  discountAmount,
  promoError,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onApplyPromo,
  onClearPromo,
  onProceedCheckout,
}) => {
  const [codeInput, setCodeInput] = useState(promoCode);
  const [checking, setChecking] = useState(false);

  if (!open) return null;

  const subtotal = items.reduce((sum, it) => {
    const addSum = it.addons.reduce((s, a) => s + a.price, 0);
    return sum + (it.unitPrice + addSum) * it.qty;
  }, 0);
  const estimatedTotal = Math.max(0, subtotal - discountAmount);

  const handlePromoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setChecking(true);
    try {
      await onApplyPromo(codeInput.trim().toUpperCase());
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-[#2C1E14]/45 backdrop-blur-xs"
        onClick={onClose}
      />
      <aside className="relative w-full max-w-md bg-[#FFFDFB] h-full flex flex-col border-l border-[#E4D5C7] soft-warm-shadow">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4D5C7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#9C6644]" strokeWidth={1.75} />
            <h2 className="font-display text-lg font-semibold text-[#4A3525]">
              Keranjang Pesanan
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="p-2 rounded-full text-[#785D47] hover:bg-[#EDE0D4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-14 h-14 rounded-full bg-[#EDE0D4] flex items-center justify-center text-[#9C6644] mb-4">
                <ShoppingBag className="w-6 h-6" strokeWidth={1.5} />
              </div>
              <p className="font-display text-lg font-medium text-[#4A3525]">
                Keranjang masih kosong
              </p>
              <p className="text-xs text-[#785D47] mt-1 max-w-[240px]">
                Pilih salt bread hangat, cheesecake lumer, atau kopi racikan barista favoritmu.
              </p>
              <button
                onClick={onClose}
                className="mt-5 px-5 py-2.5 rounded-full bg-[#4A3525] text-[#FFFDFB] text-xs font-medium hover:bg-[#9C6644] transition-colors cursor-pointer"
              >
                Jelajahi Menu
              </button>
            </div>
          ) : (
            items.map((item) => {
              const addonSum = item.addons.reduce((s, a) => s + a.price, 0);
              const unitTotal = item.unitPrice + addonSum;
              const customStr = formatCustomizationSummary(item);

              return (
                <div
                  key={item.key}
                  className="flex gap-3.5 pb-4 border-b border-[#E4D5C7]/80 last:border-b-0"
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#EDE0D4] shrink-0">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.itemName}
                      focus={item.imageFocus}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#4A3525] truncate">
                        {item.itemName}
                      </h3>
                      <button
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Hapus ${item.itemName}`}
                        className="text-[#785D47] hover:text-[#8E2F2F] p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {customStr && (
                      <p className="text-[11px] text-[#785D47] mt-0.5">{customStr}</p>
                    )}
                    {item.addons.length > 0 && (
                      <p className="text-[11px] text-[#785D47]">
                        + {item.addons.map((a) => a.name).join(', ')}
                      </p>
                    )}
                    {item.note && (
                      <p className="text-[11px] italic text-[#9C6644] mt-0.5">“{item.note}”</p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-[#E4D5C7] rounded-lg bg-[#FAF6F2]">
                        <button
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="Kurangi"
                          className="w-7 h-7 flex items-center justify-center text-[#4A3525] hover:bg-[#EDE0D4] rounded-l-lg cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label="Tambah"
                          className="w-7 h-7 flex items-center justify-center text-[#4A3525] hover:bg-[#EDE0D4] rounded-r-lg cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#4A3525] tabular-nums">
                        {formatIDR(unitTotal * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer: Promo & Checkout */}
        {items.length > 0 && (
          <div className="p-6 border-t border-[#E4D5C7] bg-[#FAF6F2] space-y-4">
            <form onSubmit={handlePromoSubmit} className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-[#785D47] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    placeholder="Kode voucher (mis. WARMBITE10)"
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E4D5C7] bg-[#FFFDFB] text-xs text-[#4A3525] focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={checking}
                  className="px-3.5 py-2 rounded-lg border border-[#4A3525] text-xs font-medium text-[#4A3525] hover:bg-[#EDE0D4] transition-colors cursor-pointer shrink-0"
                >
                  {checking ? 'Cek...' : 'Pakai'}
                </button>
              </div>
              {promoError && <p className="text-[11px] text-[#8E2F2F]">{promoError}</p>}
              {promoCode && discountAmount > 0 && (
                <div className="flex items-center justify-between text-[11px] text-[#2E5D3B]">
                  <span>
                    Voucher {promoCode} aktif · {promoTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearPromo();
                      setCodeInput('');
                    }}
                    className="underline cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-[#785D47]">
                <span>Subtotal</span>
                <span>{formatIDR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#2E5D3B]">
                  <span>Diskon Voucher</span>
                  <span>- {formatIDR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold text-[#4A3525] pt-2 border-t border-[#E4D5C7]">
                <span>Estimasi Total</span>
                <span className="font-mono">{formatIDR(estimatedTotal)}</span>
              </div>
            </div>

            <button
              onClick={onProceedCheckout}
              className="w-full py-3.5 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-sm font-medium hover:bg-[#9C6644] transition-colors cursor-pointer"
            >
              Lanjut ke Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
