const RayeStore = (() => {
  const slugs = [
    'lido', 'sunday', 'harbour', 'clay', 'butter', 'marina',
    'pistachio', 'rust', 'seafoam', 'midnight', 'tangerine', 'ink'
  ];
  const aliases = new Map(Object.entries({
    biarritz: 'pistachio', positano: 'rust', capri: 'seafoam', amalfi: 'midnight',
    antibes: 'tangerine', monaco: 'ink', 'midnight-pinstripe': 'midnight',
    'rust-bengal': 'rust', 'tangerine-candy': 'tangerine'
  }));

  function productSlug(value = '') {
    const key = String(value ?? '').toLowerCase().replace(/-stripe$/, '');
    const legacyId = /^raye-(\d{2})$/.exec(key);
    return legacyId ? slugs[Number(legacyId[1]) - 1] || '' : aliases.get(key) || key;
  }

  function addToCart(cart, product, qty = 1, quantityLimit = Infinity) {
    const slug = productSlug(product.slug || product.id);
    const existing = cart.find(item => item.size === product.size &&
      productSlug(item.slug || item.id) === slug);
    if (existing) {
      const nextQuantity = Math.max(existing.qty || 1, Math.min(quantityLimit, (existing.qty || 1) + qty));
      Object.assign(existing, product, { slug, qty: nextQuantity });
    } else {
      cart.push({ ...product, slug, qty });
    }
  }

  const deliveryFees = { lahore: 80, outside: 150, express: 250 };
  const freeDeliveryThreshold = 3000;
  const promos = {
    RAYE10: { label: '10% off' },
    SALTAIR: { label: 'Free delivery' }
  };

  function totals(cart, promo, delivery = 'lahore') {
    const subtotal = cart.reduce((sum, item) => sum + item.price * (item.qty || 1), 0);
    const discount = promo === 'RAYE10' ? Math.round(subtotal * 0.1) : 0;
    const qualifiesForFreeDelivery = delivery !== 'express' && subtotal >= freeDeliveryThreshold;
    const shipping = qualifiesForFreeDelivery || promo === 'SALTAIR' ? 0 : deliveryFees[delivery];
    return { subtotal, discount, shipping, total: subtotal - discount + shipping };
  }

  return { addToCart, productSlug, totals, freeDeliveryThreshold, promos };
})();

document.addEventListener('DOMContentLoaded', () => {
  const overlays = Array.from(document.querySelectorAll('[aria-modal="true"]'));
  const menu = document.getElementById('mobileMenuBackdrop');
  const menuToggle = document.querySelector('.navbar .mobile-menu-btn');
  const desktop = matchMedia('(width > 820px)');
  const focusable = 'a[href], button, input, select, textarea, summary, [tabindex]';
  let activeOverlay;
  let returnFocus = document.activeElement;

  function controls(overlay) {
    return Array.from(overlay.querySelectorAll(focusable)).filter(element =>
      element.tabIndex >= 0 && !element.disabled && element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility === 'visible');
  }

  function syncOverlays() {
    const next = overlays.find(overlay => overlay.classList.contains('open'));
    overlays.forEach(overlay => { overlay.inert = overlay !== next; });
    if (menu && menuToggle) menuToggle.setAttribute('aria-expanded', String(next === menu));
    if (next === activeOverlay) return;
    const previous = activeOverlay;
    activeOverlay = next;
    if (next && !next.contains(document.activeElement)) {
      (next.querySelector('input[type="search"], #searchInput') || controls(next)[0])?.focus();
    } else if (!next && previous) {
      returnFocus?.focus();
    }
  }

  document.addEventListener('focusin', event => {
    if (!overlays.some(overlay => overlay.contains(event.target))) returnFocus = event.target;
  });
  document.addEventListener('keydown', event => {
    if (!activeOverlay) return;
    if (event.key === 'Escape') activeOverlay.classList.remove('open');
    if (event.key !== 'Tab') return;
    const elements = controls(activeOverlay);
    const first = elements[0];
    const last = elements.at(-1);
    if (!first) return;
    if (!activeOverlay.contains(document.activeElement) ||
        (event.shiftKey ? document.activeElement === first : document.activeElement === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }, true);

  if (menu && menuToggle) {
    menuToggle.setAttribute('aria-controls', menu.id);
    desktop.addEventListener('change', event => {
      if (event.matches) menu.classList.remove('open');
    });
  }
  const observer = new MutationObserver(syncOverlays);
  overlays.forEach(overlay => observer.observe(overlay, { attributes: true, attributeFilter: ['class'] }));
  syncOverlays();
});
