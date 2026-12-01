const RayeCatalog = [
      { id: 'sunday', slug: 'sunday', name: 'Sunday Stripe', sleeve: 'short', badge: 'POPULAR', badgeClass: 'badge-popular', price: 2890, origPrice: null, rating: 4.6, reviews: 214, colorFamily: 'Coral', hex: '#ff6b4a', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'lido', slug: 'lido', name: 'Lido Stripe', sleeve: 'short', badge: 'NEW', badgeClass: 'badge-new', price: 2890, origPrice: null, rating: 4.9, reviews: 168, colorFamily: 'Teal', hex: '#0e4f4b', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'harbour', slug: 'harbour', name: 'Harbour Stripe', sleeve: 'long', badge: 'POPULAR', badgeClass: 'badge-popular', price: 2690, origPrice: null, rating: 4.9, reviews: 94, colorFamily: 'Blue', hex: '#5B8FB9', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'clay', slug: 'clay', name: 'Clay Stripe', sleeve: 'long', badge: 'NEW', badgeClass: 'badge-new', price: 2690, origPrice: null, rating: 5.0, reviews: 62, colorFamily: 'Earth', hex: '#A0522D', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'butter', slug: 'butter', name: 'Butter Stripe', sleeve: 'short', badge: 'NEW', badgeClass: 'badge-new', price: 2590, origPrice: null, rating: 4.8, reviews: 81, colorFamily: 'Yellow', hex: '#ffd66b', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'ink', slug: 'ink', name: 'Ink Stripe', sleeve: 'oversized', badge: 'LIMITED', badgeClass: 'badge-limited', price: 2790, origPrice: null, rating: 4.7, reviews: 110, colorFamily: 'Mono', hex: '#17130f', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'marina', slug: 'marina', name: 'Marina Stripe', sleeve: 'short', badge: 'SALE', badgeClass: 'badge-sale', price: 2590, origPrice: 2890, rating: 4.7, reviews: 53, colorFamily: 'Teal', hex: '#14675f', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'pistachio', slug: 'pistachio', name: 'Pistachio Stripe', sleeve: 'long', badge: null, badgeClass: '', price: 2790, origPrice: null, rating: 4.9, reviews: 47, colorFamily: 'Green', hex: '#7A9A78', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'rust', slug: 'rust', name: 'Rust Bengal', sleeve: 'oversized', badge: 'LIMITED', badgeClass: 'badge-limited', price: 3190, origPrice: null, rating: 5.0, reviews: 89, colorFamily: 'Earth', hex: '#e5512f', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'seafoam', slug: 'seafoam', name: 'Seafoam Stripe', sleeve: 'short', badge: null, badgeClass: '', price: 2590, origPrice: null, rating: 4.8, reviews: 36, colorFamily: 'Green', hex: '#A2C2B5', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'midnight', slug: 'midnight', name: 'Midnight Pinstripe', sleeve: 'long', badge: null, badgeClass: '', price: 2890, origPrice: null, rating: 4.9, reviews: 74, colorFamily: 'Blue', hex: '#1B2A4A', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true },
      { id: 'tangerine', slug: 'tangerine', name: 'Tangerine Candy', sleeve: 'oversized', badge: 'NEW', badgeClass: 'badge-new', price: 2790, origPrice: null, rating: 4.6, reviews: 41, colorFamily: 'Yellow', hex: '#FF8C42', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], inStock: true }
    ];
const RayeDefaultStock = {'sunday': '4,9,14,11,6,0', 'lido': '2,6,10,8,5,3', 'harbour': '3,8,12,10,6,2', 'clay': '0,4,7,9,5,2', 'butter': '5,10,13,12,7,4', 'ink': '3,6,9,8,4,2', 'marina': '2,5,6,4,3,1', 'pistachio': '3,7,9,8,5,2', 'rust': '1,3,4,3,2,0', 'seafoam': '4,8,11,9,5,3', 'midnight': '2,6,8,7,4,2', 'tangerine': '2,4,7,6,3,1'};
function normalizePromoCode(code) {
  return code === 'RAYE10' ? 'TULIPS10' : code;
}

function normalizeStoreBrand(state) {
  for (const entries of [state.promos, state.promoUses]) {
    if (!entries || !Object.hasOwn(entries, 'RAYE10')) continue;
    if (!Object.hasOwn(entries, 'TULIPS10')) entries.TULIPS10 = entries.RAYE10;
    delete entries.RAYE10;
  }
  if (state.promoAdded) state.promoAdded = state.promoAdded.filter(code => code !== 'RAYE10');
  const settings = state.settings;
  if (settings?.storeName === 'Rayé' || settings?.storeName === 'Raye') settings.storeName = 'Tulips';
  if (settings?.email === 'hello@raye.example') settings.email = 'hello@tulips.example';
  return state;
}

if (typeof module !== 'undefined') module.exports = { RayeCatalog, RayeDefaultStock, normalizePromoCode, normalizeStoreBrand };
