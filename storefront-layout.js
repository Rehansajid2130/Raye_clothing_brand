const RayeLayout = (() => {
  if (!('onpageswap' in window)) document.documentElement.classList.add('raye-fallback');
  const textMotion = matchMedia('(prefers-reduced-motion: no-preference)');
  const canRevealText = textMotion.matches && 'IntersectionObserver' in window;
  if (canRevealText) document.documentElement.classList.add('raye-text-motion');
  let pageTransition = Promise.resolve();
  window.addEventListener('pagereveal', event => {
    pageTransition = event.viewTransition?.finished.catch(() => {}) ?? Promise.resolve();
  });

  function setupTextReveals() {
    const main = document.querySelector('main');
    if (!main || !canRevealText) return;
    const selector = '[data-raye-title], [data-raye-copy]';
    const prepared = new WeakSet();
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        pageTransition.then(() => target.classList.add('raye-text-visible'));
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -18px' });

    function prepare(element) {
      if (prepared.has(element)) return;
      prepared.add(element);
      if (element.hasAttribute('data-raye-title')) {
        const text = element.textContent.trim().replace(/\s+/g, ' ');
        if (text && !element.hasAttribute('aria-label')) element.setAttribute('aria-label', text);
        const reader = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (reader.nextNode()) nodes.push(reader.currentNode);
        let index = 0;
        for (const node of nodes) {
          const fragment = document.createDocumentFragment();
          for (const part of node.data.match(/\s+|\S+/g) ?? []) {
            if (!part.trim()) {
              fragment.append(part);
              continue;
            }
            const mask = document.createElement('span');
            const word = document.createElement('span');
            mask.className = 'raye-word-mask';
            word.className = 'raye-word';
            word.style.setProperty('--raye-word-delay', `${150 + Math.min(index++, 12) * 65}ms`);
            word.textContent = part;
            mask.append(word);
            fragment.append(mask);
          }
          node.replaceWith(fragment);
        }
      }
      element.classList.add('raye-text-ready');
      observer.observe(element);
    }

    main.querySelectorAll(selector).forEach(prepare);
    const changes = new MutationObserver(records => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(selector)) prepare(node);
          node.querySelectorAll(selector).forEach(prepare);
        }
      }
    });
    changes.observe(main, { childList: true, subtree: true });
  }
  function mount(script, markup) {
    script.insertAdjacentHTML('beforebegin', markup);
    return script.previousElementSibling;
  }

  function markCurrentLink(container) {
    if (!container) return;
    const normalize = pathname => pathname.replace(/\/+$/, '').replace(/\.html$/, '') || '/index';
    const current = normalize(location.pathname);
    const links = Array.from(container.querySelectorAll('a[href]'));
    links.forEach(link => link.removeAttribute('aria-current'));
    const matches = links.filter(link => normalize(new URL(link.href).pathname) === current);
    const exact = matches.find(link => new URL(link.href).search === location.search);
    (exact ?? matches.find(link => !new URL(link.href).search))?.setAttribute('aria-current', 'page');
  }

  function syncCurrentLinks() {
    markCurrentLink(document.querySelector('.raye-nav'));
    markCurrentLink(document.getElementById('raye-menu'));
  }

  function header(script) {
    setupAnnouncements(mount(script, RayeHeader));
    syncCurrentLinks();
    updateBadges();
  }

  function setupAnnouncements(chrome) {
    const bar = chrome.querySelector('.raye-announcement');
    const label = bar.querySelector('span');
    let index = 0;
    let messages;

    function refreshMessages() {
      const next = RayeData.announcements();
      if (messages && messages.length === next.length && messages.every((message, i) => message === next[i])) return;
      messages = next;
      index = 0;
      bar.hidden = messages.length === 0;
      if (!bar.hidden) RayeMotion.updateText(label, messages[index]);
    }

    refreshMessages();
    RayeData.onChange(refreshMessages);
    setInterval(() => {
      if (document.hidden || window.scrollY > 0 || messages.length < 2) return;
      index = (index + 1) % messages.length;
      RayeMotion.updateText(label, messages[index]);
    }, 4500);
  }

  function footer(script) { mount(script, RayeFooter); }

  function quickAdd(sizes, button) {
    return `
      <div class="card-quick-add" role="group" aria-label="Quick add">
        <span class="card-quick-add-label">${sizes.length ? 'Quick add' : 'Sold out'}</span>
        ${sizes.length ? `<div class="card-quick-add-sizes">${sizes.map(button).join('')}</div>` : ''}
      </div>`;
  }

  function updateBadges() {
    const cart = RayeData.array('raye_cart');
    const favorites = RayeData.array('raye_wishlist');
    const quantity = cart.reduce((sum, line) => sum + (Number(line.qty) || 1), 0);
    const count = document.getElementById('bagCount');
    const badge = document.getElementById('wishlistBadge');
    if (count) count.textContent = `Bag (${quantity})`;
    if (badge) {
      badge.textContent = favorites.length;
      badge.style.display = favorites.length ? 'inline-flex' : 'none';
    }
  }

  function setupDialogs() {
    document.body.insertAdjacentHTML('beforeend', `
      <dialog class="raye-dialog raye-menu" id="raye-menu" aria-labelledby="raye-menu-title">
        <div class="raye-dialog-heading"><h2 id="raye-menu-title">Tulips</h2><button data-close-dialog aria-label="Close menu">×</button></div>
        <nav aria-label="Mobile navigation">
          <button data-open-search>Search shirts</button>
          <a href="shop.html">Shop</a><a href="shop.html?badge=new">New in</a>
          <a href="about.html">About</a><a href="journal.html">Journal</a><a href="help.html">Help</a>
          <a href="account.html">Account &amp; orders</a><a href="wishlist.html">Saved shirts</a><a href="cart.html">Shopping bag</a>
        </nav>
      </dialog>
      <dialog class="raye-dialog raye-search" aria-labelledby="raye-search-title">
        <div class="raye-dialog-heading"><h2 id="raye-search-title">Search shirts</h2><button data-close-dialog aria-label="Close search">×</button></div>
        <div class="raye-search-body">
          <input type="search" aria-label="Search shirts" placeholder="Try linen, long sleeve or blue" autocomplete="off" autofocus>
          <div class="raye-search-results" aria-live="polite"></div>
        </div>
      </dialog>`);
    const menu = document.getElementById('raye-menu');
    markCurrentLink(menu);
    const search = document.querySelector('.raye-search');
    const input = search.querySelector('input');
    const results = search.querySelector('.raye-search-results');
    const menuToggle = document.querySelector('[data-open-menu]');
    for (const dialog of [menu, search]) {
      dialog.querySelector('[data-close-dialog]').addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    }
    menu.addEventListener('close', () => menuToggle?.setAttribute('aria-expanded', 'false'));
    matchMedia('(width > 820px)').addEventListener('change', event => {
      if (event.matches && menu.open) menu.close();
    });

    function renderResults() {
      const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const matches = RayeCatalog.map(item => RayeData.product(item.slug)).filter(item =>
        words.every(word => `${item.name} ${item.colorFamily} ${item.sleeve} sleeve linen cotton`.toLowerCase().includes(word)));
      results.replaceChildren();
      if (!matches.length) {
        const message = document.createElement('p');
        message.textContent = 'No shirts match that search.';
        results.append(message);
      }
      for (const item of matches) {
        const link = document.createElement('a');
        link.href = 'product.html?slug=' + item.slug;
        const name = document.createElement('span');
        const price = document.createElement('strong');
        name.textContent = item.name;
        price.textContent = 'Rs. ' + item.price.toLocaleString('en-PK');
        link.append(name, price);
        results.append(link);
      }
    }
    input.addEventListener('input', renderResults);
    RayeData.onChange(() => { if (search.open) renderResults(); });
    document.addEventListener('click', event => {
      if (event.target.closest('[data-open-menu]')) {
        menu.showModal();
        menuToggle?.setAttribute('aria-expanded', 'true');
      }
      if (event.target.closest('[data-open-search]')) {
        if (menu.open) menu.close();
        search.showModal();
        renderResults();
        input.focus();
      }
    });
  }

  function setupNavigation() {
    if ('onpageswap' in window || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
      const to = new URL(link.href, location.href);
      if (to.origin !== location.origin || !/^https?:$/.test(to.protocol) ||
          (to.pathname === location.pathname && to.search === location.search) ||
          to.pathname.startsWith('/admin')) return;
      event.preventDefault();
      document.documentElement.classList.add('raye-page-leaving');
      setTimeout(() => location.assign(to), 150);
    });
    window.addEventListener('pageshow', () => document.documentElement.classList.remove('raye-page-leaving'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupDialogs();
    setupNavigation();
    updateBadges();
    requestAnimationFrame(setupTextReveals);
    window.addEventListener('storage', event => {
      if (['raye_cart', 'raye_wishlist', null].includes(event.key)) updateBadges();
      if (event.key === 'raye:shared-store-revision') RayeData.refresh();
    });
    RayeData.refresh();
    window.addEventListener('focus', RayeData.refresh);
    setInterval(() => { if (!document.hidden && RayeData.connected()) RayeData.refresh(); }, 12000);
  });
  return { header, footer, quickAdd, updateBadges, syncCurrentLinks };
})();
