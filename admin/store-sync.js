const RayeAdminSync = (() => {
  let token;
  try { token = sessionStorage.getItem('raye_admin_access'); } catch { /* Session storage may be unavailable. */ }
  let remote;
  let receive;
  let banner;
  let queue = Promise.resolve();
  let pending = 0;

  function localOrders() {
    try { return JSON.parse(localStorage.getItem('raye_orders') || '[]'); }
    catch { return []; }
  }

  function orders() {
    const delivery = { lahore: 'dhaka', outside: 'outside', express: 'express' };
    const payment = { 'Cash on delivery': 'cod', JazzCash: 'bkash', Easypaisa: 'nagad', 'Credit or Debit Card': 'card' };
    const source = remote ? remote.orders : localOrders();
    return source.filter(order => Array.isArray(order.items) && typeof order.email === 'string').map(order => ({
      ...order, t: Date.parse(order.date), delivery: delivery[order.delivery] || 'dhaka',
      payment: payment[order.paymentMethod] || 'cod', lines: order.items.map(item => ({
        ...item, slug: RayeStore.productSlug(item.slug || item.id)
      })).filter(item => RayeCatalog.some(product => product.slug === item.slug))
    }));
  }

  async function request(method, body) {
    const response = await fetch('/api/admin', {
      method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, cache: 'no-store', signal: AbortSignal.timeout(5000)
    });
    if (response.status === 401) throw new Error('The admin token was rejected.');
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('This preview has no shared store service.');
    const value = await response.json();
    if (!response.ok) throw new Error(value.error || 'Shared store service unavailable.');
    return value;
  }

  function paint(message) {
    if (banner) banner.querySelector('[role="status"]').textContent = message;
  }

  function apply(value) {
    remote = value;
    if (pending === 0) receive?.(value);
  }

  function difference(before, after) {
    const changes = {};
    for (const key of ['stock', 'price', 'promos', 'status', 'settings']) {
      const keys = new Set([...Object.keys(before[key] ?? {}), ...Object.keys(after[key] ?? {})]);
      const entries = [...keys].filter(name => JSON.stringify(before[key]?.[name]) !== JSON.stringify(after[key]?.[name]))
        .map(name => [name, after[key]?.[name] ?? null])
        .filter(([, value]) => key === 'promos' || value !== null);
      if (entries.length) changes[key] = Object.fromEntries(entries);
    }
    return changes;
  }

  function save(before, after) {
    if (!remote) return;
    const changes = difference(before, after);
    if (!Object.keys(changes).length) return;
    pending += 1;
    queue = queue.then(async () => {
      try {
        remote = await request('PATCH', { revision: remote.revision, ...changes });
        paint('Connected to the shared store.');
        try { localStorage.setItem('raye:shared-store-revision', String(remote.revision)); }
        catch { /* Other storefront tabs can pick up the change through polling. */ }
      } catch (error) {
        paint(error.message);
        try { remote = await request('GET'); } catch { /* Keep the last confirmed snapshot. */ }
      } finally {
        pending -= 1;
        if (pending === 0) receive?.(remote);
      }
    });
  }

  function start(callback) {
    receive = callback;
    if (new URLSearchParams(location.search).has('record')) return;
    window.addEventListener('storage', event => {
      if (!remote && ['raye_orders', 'raye:admin:v1'].includes(event.key)) receive(null);
    });
    banner = document.createElement('form');
    banner.className = 'raye-store-connection';
    banner.setAttribute('aria-label', 'Shared store connection');
    banner.innerHTML = '<span role="status">Browser preview. Connect to manage the shared store.</span><label>Admin token <input type="password" required autocomplete="off"></label><button type="submit">Connect</button>';
    document.body.insertBefore(banner, document.getElementById('root'));
    const input = banner.querySelector('input');
    async function refresh() {
      if (!token || pending) return false;
      try {
        apply(await request('GET'));
        paint('Connected to the shared store.');
        return true;
      } catch (error) {
        paint(error.message);
        return false;
      }
    }
    banner.addEventListener('submit', async event => {
      event.preventDefault();
      const previous = token;
      token = input.value.trim();
      const connected = await refresh();
      input.value = '';
      if (connected) sessionStorage.setItem('raye_admin_access', token);
      else token = previous;
    });
    if (token) refresh();
    window.addEventListener('focus', refresh);
    setInterval(() => { if (!document.hidden) refresh(); }, 8000);
  }

  return { orders, save, start, connected: () => Boolean(remote) };
})();
