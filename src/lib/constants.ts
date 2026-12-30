export const IMAGES = {
  // Cafe & Hero
  hero: '/src/assets/images/hero_tasty_pastry_1798310439594.jpg',
  cafeInterior: '/src/assets/images/cafe_interior_aesthetic_1798311974721.jpg',

  // Group / Category shots (real uploaded photos)
  coffee: '/assets/aistudio/Kopi_latte_5399e6b0.jpeg',
  nonCoffee: '/assets/aistudio/The_Perfect_Matcha_Moment_79884c69.jpeg',
  saltBread: '/assets/aistudio/1053209062881145981_61cb63ec.jpeg',
  cakePistachio: '/assets/aistudio/1094093303297187686_d2ae7749.jpeg',
  savory: '/assets/aistudio/Indonesia_Fried_Rice_b9090909.jpeg',

  // Exact Bundling Combo Photos
  bundleMorning: '/src/assets/images/bundle_butterscotch_saltbread_1798311977091.jpg',
  bundleLunch: '/src/assets/images/bundle_aglio_brownsugar_1798311976456.jpg',
  bundleSweet: '/assets/aistudio/_Blueberry_Cheese_Slice_-_Potongan_Cheesecake_Blueberry_yang_Netes__30580010.jpeg',
  bundleHangout: '/assets/aistudio/Satu_piring__banyak_alasan_untuk_duduk_lebih__4f36a6d5.jpeg',

  // Solo Menu Photos (kept for items without separate upload)
  soloClassicCheesecake: '/src/assets/images/solo_classic_cheesecake.jpg',
  soloStrawberryCheesecake: '/src/assets/images/menu_strawberry_cheesecake_1798311976316.jpg',
  soloLotusCheesecake: '/src/assets/images/solo_lotus_cheesecake.jpg',
  soloDubaiPistachio: '/src/assets/images/solo_dubai_pistachio.jpg',
} as const;

export const IMAGE_PRESETS = [
  // Cafe & Hero
  { label: 'Cafe Interior Aesthetic', url: IMAGES.cafeInterior },
  { label: 'Hero Cafe Spread', url: IMAGES.hero },
  // Non-Coffee
  { label: 'Matcha Latte', url: '/assets/aistudio/Premium_Iced_Matcha_Latte_at_Home_dd1b6d45.jpeg' },
  { label: 'Strawberry Matcha Latte', url: '/assets/aistudio/The_Perfect_Matcha_Moment_79884c69.jpeg' },
  { label: 'Ube Matcha Latte', url: '/assets/aistudio/Dreamy_Ube_Matcha_Layers___cae6f1d4.jpeg' },
  { label: 'Kyoto Matcha Cloud', url: '/assets/aistudio/Kyoto_Matcha_Cloud_006a2d70.jpeg' },
  { label: 'Red Velvet Latte', url: '/assets/aistudio/Red_Velvet_Romance____5a2236fb.jpeg' },
  { label: 'Cookies and Cream', url: '/assets/aistudio/The_Ultimate_Cookies_and_Cream_Oreo_Milkshake____5f814bf1.jpeg' },
  { label: 'Taro Latte', url: '/assets/aistudio/Un_latte_violet_comme_une_petite__uvre_d_art__On__f3b60c4d.jpeg' },
  { label: 'Signature Chocolate', url: '/assets/aistudio/1052012794315288741_f6f2cd35.jpeg' },
  // Coffee
  { label: 'Hazelnut Latte (Creamy)', url: '/assets/aistudio/Hazelnutt_latte_creamy_5d6ea95d.jpeg' },
  { label: 'Hazelnut Latte (Alt Glass)', url: '/assets/aistudio/Homemade_Hazelnut_Latte_60d68448.jpeg' },
  { label: 'Butterscotch Sea Salt Latte', url: '/assets/aistudio/Butterscotch_coffee_d8a2ffda.jpeg' },
  { label: 'Brown Sugar Latte', url: '/assets/aistudio/Brown_Sugar_Espresso-Style_Iced_Coffee_b01d2daf.jpeg' },
  { label: 'Cafe Latte (Hot)', url: '/assets/aistudio/308848486971619261_70532a84.jpeg' },
  { label: 'Iced Coffee Latte', url: '/assets/aistudio/Kopi_latte_5399e6b0.jpeg' },
  { label: 'Americano', url: '/assets/aistudio/Caf__Con_Hielo_-_Coffee_Class_0b07ecd2.jpeg' },
  { label: 'Mont Blanc', url: '/assets/aistudio/mont_blanc_coffee_-_Google_Search_070dcf19.jpeg' },
  { label: 'Pandan Coffee Latte', url: '/assets/aistudio/Es_Kopi_Pandan_3a690466.jpeg' },
  { label: 'Regal Coffee Latte', url: '/assets/aistudio/526850856420116803_b975e196.jpeg' },
  { label: 'Cappuccino Coffee Latte', url: '/assets/aistudio/Cappuccino_Caseiro_com_Caf__Normal__3_Varia__es_de_Sabor_F_ceis_b3e2f155.jpeg' },
  { label: 'Tiramisu Coffee Latte', url: '/assets/aistudio/_________________tiramisu_latte_06ac0b12.jpeg' },
  { label: 'Tiramisu Latte (Poster)', url: '/assets/aistudio/Minimalist_Tiramisu_Latte_poster_1222ade6.jpeg' },
  { label: 'Lotus Biscoff Iced Latte', url: '/assets/aistudio/Creamy_Biscoff_Iced_Latte_Aesthetic___a5a3de7e.jpeg' },
  { label: 'Iced Caramel Latte', url: '/assets/aistudio/Perfect_Iced_Caramel_Latte_Recipe____91bc0e0e.jpeg' },
  // Pastry & Cake
  { label: 'Salt Bread Original', url: '/assets/aistudio/Crispy_Buttery_Salt_Bread_in_Edmonton__ec7ab4e1.jpeg' },
  { label: 'Salt Bread Cheese / Egg', url: '/assets/aistudio/798966790188496937_c5824f35.jpeg' },
  { label: 'Salt Bread Choco Dubai', url: '/assets/aistudio/Dubai_Chocolate_Salt_Bread_d505ec94.jpeg' },
  { label: 'Salt Bread Garlic Cheese', url: '/assets/aistudio/1118370519986733671_2fecc218.jpeg' },
  { label: 'Coffee Salt Bread', url: '/assets/aistudio/Coffee_Salt_Bread_df028980.jpeg' },
  { label: 'Butter Croissant', url: '/assets/aistudio/1053209062881145981_61cb63ec.jpeg' },
  { label: 'Chocolate Almond Croissant', url: '/assets/aistudio/1068901292813634851_7a059810.jpeg' },
  { label: 'Pain au Chocolat', url: '/assets/aistudio/Himmlisches_Schoko-Croissant__Rezept_f_r_den_perfekten_Pain_au_Chocolat_Genuss_____1b0ba923.jpeg' },
  { label: 'Oreo Cinnamon Roll', url: '/assets/aistudio/Gulungan_Kayu_Manis_d0f34499.jpeg' },
  { label: 'Mocha Roll Cake', url: '/assets/aistudio/Mocha_Roll_Cake___Light___Fluffy_Coffee-chocolate_Swiss_Roll_Recipe_-_Etsy_9eb9a1e1.jpeg' },
  { label: 'Blueberry Cheesecake', url: '/assets/aistudio/_Blueberry_Cheese_Slice_-_Potongan_Cheesecake_Blueberry_yang_Netes__30580010.jpeg' },
  { label: 'Matcha Cake', url: '/assets/aistudio/17_Gluten_Free_Sugar_Free_Cake_Recipes__Healthy_Treats_Everyone_Enjoys_2ff5f4b1.jpeg' },
  { label: 'Matcha Cheesecake Slice', url: '/assets/aistudio/1094093303297187686_d2ae7749.jpeg' },
  { label: 'Matcha Cheesecake Whole', url: '/assets/aistudio/Matcha_Cheesecake_Recipe_7a8a29ed.jpeg' },
  { label: 'Chocolate Cake', url: '/assets/aistudio/603482418866986303_27a5d37a.jpeg' },
  { label: 'Classic Cheesecake', url: IMAGES.soloClassicCheesecake },
  { label: 'Strawberry Cheesecake', url: IMAGES.soloStrawberryCheesecake },
  { label: 'Lotus Burnt Cheesecake', url: IMAGES.soloLotusCheesecake },
  { label: 'Dubai Pistachio Pastry', url: IMAGES.soloDubaiPistachio },
  // Makanan Berat & Savory
  { label: 'Nasi Goreng Spesial', url: '/assets/aistudio/Indonesia_Fried_Rice_b9090909.jpeg' },
  { label: 'Bakso Kuah Pedas', url: '/assets/aistudio/_Spicy_Bakso_Kuah_Pedas_-_Juicy_Bakso__Mie__Bihun___Sambal___3046763e.jpeg' },
  { label: 'Mie Goreng Spesial', url: '/assets/aistudio/Nouvel_an_chinois___22_recettes_asiatiques_que_vos_enfants_vont_adorer___c8e822a0.jpeg' },
  { label: 'Mie Ayam Bakso', url: '/assets/aistudio/853291460671903445_a9269e9c.jpeg' },
  { label: 'Crispy Chicken Wings & Fries', url: '/assets/aistudio/1025694883899557164_e3767a2e.jpeg' },
  { label: 'Spaghetti Bolognese', url: '/assets/aistudio/Spaghetti_Bolognese_-_thetastejournal_com_c499ae5b.jpeg' },
  { label: 'Spaghetti Aglio e Olio', url: '/assets/aistudio/Spaghetti_Aglio_e_Olio_11bc1eac.jpeg' },
  { label: 'Spaghetti Carbonara', url: '/assets/aistudio/Creamy_Spaghetti_Carbonara___Authentic_Italian_Pasta_with_Crispy_Pancetta___7b282fd6.jpeg' },
  { label: 'Mix Platter', url: '/assets/aistudio/Satu_piring__banyak_alasan_untuk_duduk_lebih__4f36a6d5.jpeg' },
  { label: 'Kentang Goreng (French Fries)', url: '/assets/aistudio/1138214505841607725_c895b773.jpeg' },
  { label: 'Cireng Rujak', url: '/assets/aistudio/Cireng_Salju_022c257b.jpeg' },
  { label: 'Mac and Cheese', url: '/assets/aistudio/873276184005604975_ae2236d2.jpeg' },
];

export const STORE_INFO = {
  name: 'TASTY PASTRY',
  legalName: 'PT Tasty Pastry Artisan Bakery',
  tagline: 'Warmth in Every Bite, Comfort in Every Sip',
  address: 'Jl. Kemang Raya No. 48, Jakarta Selatan 12730',
  phone: '+62 812-8899-4410',
  email: 'hello@tastypastry.id',
  instagram: '@tastypastry.id',
  hours: 'Senin – Minggu, 08.00 – 22.00 WIB',
  npwp: '09.418.223.1-014.000',
};

export const DELIVERY_FEE = 12000;
export const SERVICE_FEE_DINE_IN = 3000;
export const FREE_DELIVERY_THRESHOLD = 150000;

export function formatIDR(value: number): string {
  return 'Rp ' + Math.round(value || 0).toLocaleString('id-ID');
}

export function formatDateTime(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; shortLabel: string; tone: string }
> = {
  pending_payment: {
    label: 'Menunggu Pembayaran',
    shortLabel: 'Menunggu Bayar',
    tone: 'text-[#8C5828] bg-[#F5E8D8] border-[#E4C9A8]',
  },
  confirmed: {
    label: 'Pembayaran Dikonfirmasi',
    shortLabel: 'Dikonfirmasi',
    tone: 'text-[#5C442E] bg-[#EDE0D4] border-[#D5BCA4]',
  },
  preparing: {
    label: 'Sedang Disiapkan Dapur/Barista',
    shortLabel: 'Disiapkan',
    tone: 'text-[#7A4A21] bg-[#F2E0CC] border-[#DCBE9D]',
  },
  ready: {
    label: 'Siap Diambil / Disajikan',
    shortLabel: 'Siap Diambil',
    tone: 'text-[#2E5D3B] bg-[#E6F1E8] border-[#C2DEC7]',
  },
  delivering: {
    label: 'Sedang Diantar Kurir',
    shortLabel: 'Dikirim',
    tone: 'text-[#314E6E] bg-[#E6EEF6] border-[#C0D3E5]',
  },
  completed: {
    label: 'Selesai',
    shortLabel: 'Selesai',
    tone: 'text-[#2E5D3B] bg-[#E6F1E8] border-[#C2DEC7]',
  },
  cancelled: {
    label: 'Dibatalkan',
    shortLabel: 'Dibatalkan',
    tone: 'text-[#8E2F2F] bg-[#F8E7E7] border-[#E5C1C1]',
  },
};

export const ORDER_TYPE_LABEL: Record<string, string> = {
  dine_in: 'Dine-In',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  va_bank: 'Transfer Bank (Virtual Account)',
  qris: 'QRIS / E-Wallet',
  cod_cashier: 'Bayar di Kasir / COD',
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  unpaid: 'Belum Bayar',
  paid: 'Lunas',
  refunded: 'Dikembalikan',
};
