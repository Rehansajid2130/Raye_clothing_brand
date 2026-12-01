const RayeData = (() => {
  const adminKey = 'raye:admin:v1';
  const ordersKey = 'raye_orders';
  const defaultPromos = {
    TULIPS10: { kind: 'pct', value: 10, label: '10% off', active: true },
    SALTAIR: { kind: 'ship', value: 0, label: 'Free delivery', active: true }
  };
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const baseProducts = new Map(RayeCatalog.map(product => [product.slug, product]));
  let liveState;

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }

  function array(key) {
    const value = read(key, []);
    return Array.isArray(value) ? value : [];
  }

  function state() {
    return liveState ?? normalizeStoreBrand(read(adminKey, {}));
  }

  function product(slug) {
    const base = baseProducts.get(slug);
    if (!base) return;
    const admin = state();
    const stock = RayeDefaultStock[slug].split(',').map(Number);
    const available = sizes.filter((size, index) => (admin.stock?.[slug]?.[size] ?? stock[index]) > 0);
    return {
      ...base, sizes: available, inStock: available.length > 0,
      price: admin.price?.[slug] ?? base.price
    };
  }

  function promo(code) {
    if (!code) return;
    code = normalizePromoCode(code);
    const overrides = state().promos ?? {};
    const entry = Object.hasOwn(overrides, code) ? overrides[code] :
      Object.hasOwn(defaultPromos, code) ? defaultPromos[code] : undefined;
    return entry && entry.active !== false ? entry : undefined;
  }

  function announcementMessages(settings, code) {
    if (settings?.showAnnouncementBar === false) return [];
    const messages = ['Free delivery on standard orders over Rs. 3,000'];
    if (settings?.cod !== false) messages.push('Cash on delivery across Pakistan');
    if (settings?.showNavbarPromotion !== false && code && code.active !== false) {
      messages.push(`Use TULIPS10 for ${code.label.toLowerCase()}`);
    }
    return messages;
  }

  function announcements() { return announcementMessages(state().settings, promo('TULIPS10')); }

  function saveOrder(order) {
    localStorage.setItem(ordersKey, JSON.stringify([order, ...array(ordersKey).filter(entry => entry.id !== order.id)]));
  }

  function refreshCart(cart) {
    return cart.map(line => {
      const details = product(RayeStore.productSlug(line.slug || line.id));
      return details ? { ...line, slug: details.slug, name: details.name, price: details.price } : line;
    });
  }

  function onChange(listener) {
    window.addEventListener('raye:store-change', listener);
    window.addEventListener('storage', event => {
      if (event.key === adminKey || event.key === null) listener();
    });
  }

  async function refresh() {
    if (!/^https?:$/.test(location.protocol)) return;
    try {
      const response = await fetch('/api/store', { cache: 'no-store', signal: AbortSignal.timeout(2500) });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
      const next = await response.json();
      if (next && JSON.stringify(next) !== JSON.stringify(liveState)) {
        liveState = normalizeStoreBrand(next);
        window.dispatchEvent(new Event('raye:store-change'));
      }
    } catch { /* Static previews can use the same-browser store data. */ }
  }

  function status(id) { return read(adminKey, {}).status?.[id] ?? 'new'; }
  const statusLabels = { new: 'Placed', packing: 'Packing', shipped: 'Shipped', delivered: 'Delivered', returned: 'Returned', cancelled: 'Cancelled' };
  function statusLabel(id, current = status(id)) { return statusLabels[current] || 'Placed'; }
  function paymentEnabled(type) {
    const adminKey = { jazzcash: 'bkash', easypaisa: 'nagad' }[type] || type;
    return state().settings?.[adminKey] !== false;
  }

  async function loadStatus(order) {
    if (!order.receipt || order.source !== 'shared') return status(order.id);
    try {
      const response = await fetch('/api/store?order=' + encodeURIComponent(order.id), {
        headers: { Authorization: 'Bearer ' + order.receipt },
        cache: 'no-store', signal: AbortSignal.timeout(3000)
      });
      if (response.ok) return (await response.json()).status;
    } catch { /* Retain the last status on the receipt. */ }
    return order.status;
  }

  async function submitOrder(order) {
    if (liveState || document.querySelector('meta[name="raye-shared-store"]')) {
      const response = await fetch('/api/store', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Your order could not be saved. Please try again.');
      const saved = { ...result, source: 'shared' };
      saveOrder(saved);
      return saved;
    }
    const admin = read(adminKey, {});
    const stock = structuredClone(admin.stock ?? {});
    for (const item of order.items) {
      const slug = RayeStore.productSlug(item.slug || item.id);
      const index = sizes.indexOf(item.size);
      if (!baseProducts.has(slug) || index < 0) throw new Error('A shirt in your bag is no longer available.');
      const available = stock[slug]?.[item.size] ?? Number(RayeDefaultStock[slug].split(',')[index]);
      if (item.qty > available) throw new Error(`Only ${available} left in ${item.name}, size ${item.size}.`);
      stock[slug] = { ...stock[slug], [item.size]: available - item.qty };
    }
    saveOrder(order);
    const promoUses = { ...admin.promoUses };
    if (order.promo) promoUses[order.promo] = (promoUses[order.promo] || 0) + 1;
    localStorage.setItem(adminKey, JSON.stringify({ ...admin, stock, promoUses }));
    return order;
  }

  return { ordersKey, read, array, product, promo, announcements, announcementMessages, onChange, refresh, statusLabel, loadStatus,
    paymentEnabled, submitOrder, refreshCart, connected: () => !!liveState };
})();
