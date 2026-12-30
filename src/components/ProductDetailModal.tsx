import React, { useMemo, useState } from 'react';
import { Minus, Plus, Star, X } from 'lucide-react';
import type { Addon, CustomizationSelection, Product, SelectedAddon } from '../types.ts';
import { formatIDR } from '../lib/constants.ts';
import { ProductImage } from './ProductImage.tsx';

interface ProductDetailModalProps {
  product: Product;
  allProducts: Product[];
  addons: Addon[];
  onClose: () => void;
  onAddToCart: (payload: {
    product: Product;
    qty: number;
    customization: CustomizationSelection;
    addons: SelectedAddon[];
    note: string;
    orderNow?: boolean;
  }) => void;
  onSelectPairing: (pairing: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  allProducts,
  addons,
  onClose,
  onAddToCart,
  onSelectPairing,
}) => {
  const [temperature, setTemperature] = useState<'Hot' | 'Iced'>(
    product.hasTempOption ? 'Iced' : 'Iced',
  );
  const [sugarLevel, setSugarLevel] = useState<'100%' | '70%' | '50%' | 'No Sugar'>('70%');
  const [iceLevel, setIceLevel] = useState<'Normal Ice' | 'Less Ice' | 'No Ice'>('Normal Ice');
  const [serving, setServing] = useState<'Warm / Reheat' | 'Room Temp'>('Warm / Reheat');
  const [spicyLevel, setSpicyLevel] = useState<'Original' | 'Sedang' | 'Pedas'>('Original');
  const [selectedAddonIds, setSelectedAddonIds] = useState<number[]>([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  const relevantAddons = useMemo(() => {
    const slug = product.categorySlug || '';
    const scope =
      slug === 'coffee' || slug === 'non-coffee'
        ? 'drink'
        : slug === 'pastry-cake'
          ? 'pastry'
          : 'savory';
    return addons.filter(
      (a) => a.isAvailable && (a.categoryScope === 'all' || a.categoryScope === scope),
    );
  }, [addons, product.categorySlug]);

  const pairingProduct = useMemo(() => {
    if (!product.pairingSlug) return null;
    return allProducts.find((p) => p.slug === product.pairingSlug && p.id !== product.id) ?? null;
  }, [allProducts, product]);

  const chosenAddons: SelectedAddon[] = useMemo(
    () =>
      relevantAddons
        .filter((a) => selectedAddonIds.includes(a.id))
        .map((a) => ({ id: a.id, name: a.name, price: a.price })),
    [relevantAddons, selectedAddonIds],
  );

  const addonTotal = chosenAddons.reduce((s, a) => s + a.price, 0);
  const unitWithAddons = product.price + addonTotal;
  const totalPrice = unitWithAddons * qty;

  const toggleAddon = (id: number) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const buildCustomization = (): CustomizationSelection => {
    const c: CustomizationSelection = {};
    if (product.hasTempOption) c.temperature = temperature;
    if (product.hasSugarOption) c.sugarLevel = sugarLevel;
    if (product.hasIceOption && (!product.hasTempOption || temperature === 'Iced')) {
      c.iceLevel = iceLevel;
    }
    if (product.hasReheatOption) c.serving = serving;
    if (product.hasSpicyOption) c.spicyLevel = spicyLevel;
    return c;
  };

  const handleSubmit = (orderNow = false) => {
    if (!product.isAvailable || product.stockQty <= 0) return;
    onAddToCart({
      product,
      qty,
      customization: buildCustomization(),
      addons: chosenAddons,
      note: note.trim(),
      orderNow,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2C1E14]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#FFFDFB] rounded-2xl border border-[#E4D5C7] soft-warm-shadow overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="grid grid-cols-1 md:grid-cols-12 overflow-y-auto flex-1">
          {/* Image column */}
          <div className="md:col-span-5 relative bg-[#EDE0D4] aspect-square md:aspect-auto md:min-h-[460px]">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              focus={product.imageFocus}
              className="w-full h-full object-cover"
            />
            <button
              onClick={onClose}
              aria-label="Tutup detail menu"
              className="md:hidden absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FFFDFB]/90 text-[#4A3525] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Contiguous purchase module */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#785D47]">
                  <span>{product.categoryName || 'Menu'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#B08968] text-[#B08968]" />
                    {product.rating.toFixed(1)} ({product.reviewCount})
                  </span>
                  {product.isBestSeller && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#9C6644] font-medium">Best Seller</span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#4A3525] mt-1">
                  {product.name}
                </h2>
              </div>
              <button
                onClick={onClose}
                aria-label="Tutup detail menu"
                className="hidden md:flex p-2 rounded-full text-[#785D47] hover:bg-[#EDE0D4] hover:text-[#4A3525] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-2 flex items-baseline justify-between gap-4">
              <p className="font-mono text-xl font-semibold text-[#9C6644] tabular-nums">
                {formatIDR(product.price)}
              </p>
              <p className="text-xs text-[#785D47] tabular-nums">
                {product.isAvailable && product.stockQty > 0
                  ? `Tersedia ${product.stockQty} porsi hari ini`
                  : 'Stok habis untuk hari ini'}
              </p>
            </div>

            <p className="mt-4 text-sm text-[#5C442E] leading-relaxed">{product.description}</p>
            {product.ingredients && (
              <p className="mt-2 text-xs text-[#785D47]">
                <span className="font-medium text-[#4A3525]">Komposisi:</span> {product.ingredients}
              </p>
            )}

            <div className="mt-6 space-y-5 border-t border-[#E4D5C7] pt-5">
              {/* Temperature */}
              {product.hasTempOption && (
                <div>
                  <label className="block text-xs font-semibold text-[#4A3525] mb-2">
                    Penyajian Suhu
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['Hot', 'Iced'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setTemperature(opt)}
                        className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          temperature === opt
                            ? 'bg-[#4A3525] text-[#FFFDFB] border-[#4A3525]'
                            : 'bg-[#FAF6F2] text-[#4A3525] border-[#E4D5C7] hover:border-[#B08968]'
                        }`}
                      >
                        {opt === 'Hot' ? 'Hot (Hangat)' : 'Iced (Dingin)'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sugar Level */}
              {product.hasSugarOption && (
                <div>
                  <label className="block text-xs font-semibold text-[#4A3525] mb-2">
                    Tingkat Kemanisan (Sugar Level)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['100%', '70%', '50%', 'No Sugar'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setSugarLevel(opt)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          sugarLevel === opt
                            ? 'bg-[#4A3525] text-[#FFFDFB] border-[#4A3525]'
                            : 'bg-[#FAF6F2] text-[#4A3525] border-[#E4D5C7] hover:border-[#B08968]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ice Level */}
              {product.hasIceOption && (!product.hasTempOption || temperature === 'Iced') && (
                <div>
                  <label className="block text-xs font-semibold text-[#4A3525] mb-2">
                    Tingkat Es (Ice Level)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['Normal Ice', 'Less Ice', 'No Ice'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setIceLevel(opt)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          iceLevel === opt
                            ? 'bg-[#4A3525] text-[#FFFDFB] border-[#4A3525]'
                            : 'bg-[#FAF6F2] text-[#4A3525] border-[#E4D5C7] hover:border-[#B08968]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Reheat Option */}
              {product.hasReheatOption && (
                <div>
                  <label className="block text-xs font-semibold text-[#4A3525] mb-2">
                    Suhu Sajian Pastry & Cake
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['Warm / Reheat', 'Room Temp'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setServing(opt)}
                        className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          serving === opt
                            ? 'bg-[#4A3525] text-[#FFFDFB] border-[#4A3525]'
                            : 'bg-[#FAF6F2] text-[#4A3525] border-[#E4D5C7] hover:border-[#B08968]'
                        }`}
                      >
                        {opt === 'Warm / Reheat' ? 'Hangatkan (Warm)' : 'Suhu Ruang'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Spicy Level */}
              {product.hasSpicyOption && (
                <div>
                  <label className="block text-xs font-semibold text-[#4A3525] mb-2">
                    Level Pedas
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['Original', 'Sedang', 'Pedas'] as const).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setSpicyLevel(opt)}
                        className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          spicyLevel === opt
                            ? 'bg-[#4A3525] text-[#FFFDFB] border-[#4A3525]'
                            : 'bg-[#FAF6F2] text-[#4A3525] border-[#E4D5C7] hover:border-[#B08968]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Add-ons */}
              {relevantAddons.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#4A3525] mb-2">
                    Add-ons / Topping Tambahan
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {relevantAddons.map((addon) => {
                      const active = selectedAddonIds.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#EDE0D4] border-[#9C6644] text-[#4A3525] font-medium'
                              : 'bg-[#FAF6F2] border-[#E4D5C7] text-[#5C442E] hover:border-[#DDB892]'
                          }`}
                        >
                          <span className="truncate">{addon.name}</span>
                          <span className="font-mono shrink-0 tabular-nums">
                            +{formatIDR(addon.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Note */}
              <div>
                <label
                  htmlFor="kitchen-note"
                  className="block text-xs font-semibold text-[#4A3525] mb-1.5"
                >
                  Catatan untuk Dapur / Barista (opsional)
                </label>
                <textarea
                  id="kitchen-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={200}
                  placeholder="Contoh: pisahkan es, extra sauce, atau tulis ucapan ulang tahun..."
                  className="w-full rounded-lg border border-[#E4D5C7] bg-[#FAF6F2] px-3 py-2 text-xs text-[#4A3525] placeholder:text-[#785D47]/70 focus:outline-none focus:ring-2 focus:ring-[#B08968]"
                />
              </div>

              {/* Perfect Pairing */}
              {pairingProduct && (
                <div className="pt-3 border-t border-[#E4D5C7] flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#EDE0D4] shrink-0">
                      <ProductImage
                        src={pairingProduct.imageUrl}
                        alt={pairingProduct.name}
                        focus={pairingProduct.imageFocus}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#9C6644] font-medium">Perfect Pairing</p>
                      <p className="text-sm font-medium text-[#4A3525] truncate">
                        {pairingProduct.name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onSelectPairing(pairingProduct)}
                    className="text-xs font-medium text-[#9C6644] hover:text-[#4A3525] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Lihat Menu
                  </button>
                </div>
              )}
            </div>

            {/* Quantity & Actions */}
            <div className="mt-6 pt-5 border-t border-[#E4D5C7] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center justify-between sm:justify-start border border-[#E4D5C7] rounded-xl bg-[#FAF6F2] p-1">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Kurangi jumlah"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4A3525] hover:bg-[#EDE0D4] cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stockQty), q + 1))}
                  aria-label="Tambah jumlah"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4A3525] hover:bg-[#EDE0D4] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                disabled={!product.isAvailable || product.stockQty <= 0}
                onClick={() => handleSubmit(false)}
                className="flex-1 px-4 py-3 rounded-xl border border-[#4A3525] text-[#4A3525] text-sm font-medium hover:bg-[#EDE0D4] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                + Keranjang
              </button>

              <button
                disabled={!product.isAvailable || product.stockQty <= 0}
                onClick={() => handleSubmit(true)}
                className="flex-1 px-4 py-3 rounded-xl bg-[#4A3525] text-[#FFFDFB] text-sm font-medium hover:bg-[#9C6644] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap tabular-nums"
              >
                Pesan · {formatIDR(totalPrice)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
