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
  function totals(cart, promo, delivery = 'lahore') {
    const subtotal = cart.reduce((sum, item) => sum + item.price * (item.qty || 1), 0);
    const offer = RayeData.promo(promo);
    const discount = offer?.kind === 'pct' ? Math.round(subtotal * offer.value / 100) : 0;
    const qualifiesForFreeDelivery = delivery !== 'express' && subtotal >= freeDeliveryThreshold;
    const shipping = qualifiesForFreeDelivery || offer?.kind === 'ship' ? 0 : deliveryFees[delivery];
    return { subtotal, discount, shipping, total: subtotal - discount + shipping };
  }

  return { addToCart, productSlug, totals, freeDeliveryThreshold };
})();

const RayeMotion = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(0.2, 0.7, 0.3, 1)';
  const disclosures = new WeakMap();
  const emphasis = new WeakMap();

  function enter(element, distance = 5) {
    if (!element || reduced.matches) return;
    emphasis.get(element)?.cancel();
    const animation = element.animate([
      { opacity: 0, translate: `0 ${distance}px` },
      { opacity: 1, translate: 'none' }
    ], { duration: 200, easing: ease });
    emphasis.set(element, animation);
  }

  function updateText(element, content) {
    if (element.textContent === content) return;
    const hadValue = Boolean(element.textContent.trim());
    element.textContent = content;
    if (hadValue) enter(element, 3);
  }

  function list(root, update) {
    if (!root || reduced.matches) {
      update();
      return;
    }
    const previous = new Map([...root.querySelectorAll('[data-motion-key]')].map(element =>
      [element.dataset.motionKey, { element, rect: element.getBoundingClientRect() }]));
    update();
    for (const element of root.querySelectorAll('[data-motion-key]')) {
      const old = previous.get(element.dataset.motionKey);
      if (!old) {
        enter(element);
        continue;
      }
      previous.delete(element.dataset.motionKey);
      const now = element.getBoundingClientRect();
      const x = old.rect.left - now.left;
      const y = old.rect.top - now.top;
      if (Math.abs(x) + Math.abs(y) > 1) {
        element.animate({ translate: [`${x}px ${y}px`, 'none'] }, { duration: 240, easing: ease });
      }
    }
    for (const { element, rect } of previous.values()) {
      if (!rect.height || rect.bottom < 0 || rect.top > document.documentElement.clientHeight) continue;
      const ghost = element.cloneNode(true);
      ghost.removeAttribute('id');
      ghost.querySelectorAll('[id]').forEach(child => child.removeAttribute('id'));
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      Object.assign(ghost.style, {
        position: 'fixed', top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`,
        height: `${rect.height}px`, margin: '0', boxSizing: 'border-box',
        pointerEvents: 'none', zIndex: 40, overflow: 'hidden'
      });
      document.body.append(ghost);
      const animation = ghost.animate([
        { opacity: 1, clipPath: 'inset(0)' },
        { opacity: 0, clipPath: 'inset(0 0 100% 0)' }
      ], { duration: 180, easing: ease, fill: 'forwards' });
      animation.onfinish = animation.oncancel = () => ghost.remove();
    }
  }

  function disclose(panel, open, setVisible) {
    const dimensions = () => {
      const style = getComputedStyle(panel);
      return {
        height: `${panel.getBoundingClientRect().height}px`,
        paddingTop: style.paddingTop, paddingBottom: style.paddingBottom,
        borderTopWidth: style.borderTopWidth, borderBottomWidth: style.borderBottomWidth,
        marginTop: style.marginTop, marginBottom: style.marginBottom, opacity: style.opacity
      };
    };
    const previous = dimensions();
    disclosures.get(panel)?.cancel();
    panel.inert = !open;
    if (reduced.matches || (!open && !parseFloat(previous.height))) {
      setVisible(open);
      return;
    }
    if (open) setVisible(true);
    const collapsed = Object.fromEntries(Object.keys(previous).map(key => [key, key === 'opacity' ? 0 : '0px']));
    const from = parseFloat(previous.height) ? previous : collapsed;
    const animation = panel.animate([from, open ? dimensions() : collapsed].map(frame => ({
      ...frame, overflow: 'hidden', boxSizing: 'border-box'
    })), { duration: 230, easing: ease, fill: 'both' });
    disclosures.set(panel, animation);
    animation.onfinish = () => {
      if (!open) setVisible(false);
      animation.cancel();
      disclosures.delete(panel);
    };
  }

  return { enter, updateText, list, disclose };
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
