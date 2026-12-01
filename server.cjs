const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID, timingSafeEqual } = require('node:crypto');
const { RayeCatalog, RayeDefaultStock, normalizePromoCode, normalizeStoreBrand } = require('./storefront-catalog.js');

const pages = new Set('index shop product cart wishlist about journal help account checkout order activity admin'.split(' '));
const publicFiles = new Set(['storefront.js', 'storefront.css', 'storefront-templates.js', 'storefront-footer.css',
  'storefront-data.js', 'storefront-layout.js', 'storefront-catalog.js',
  'fonts/instrument-sans-latin-navbar.woff2', 'fonts/instrument-serif-italic-latin-navbar.woff2',
  'admin/index.html', 'admin/admin_bundle.js', 'admin/store-sync.js']);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const products = new Map(RayeCatalog.map(product => [product.slug, product]));
const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const deliveryRates = { lahore: 80, outside: 150, express: 250 };
const deliveryLabels = { lahore: 'Lahore / Karachi (TCS)', outside: 'All Across Pakistan (TCS / Trax)', express: 'Express Delivery' };
const payments = new Map([['Cash on delivery', 'cod'], ['JazzCash', 'bkash'], ['Easypaisa', 'nagad'], ['Credit or Debit Card', 'card']]);
const statusOptions = new Set(['new', 'packing', 'shipped', 'delivered', 'returned', 'cancelled']);
const defaults = {
  TULIPS10: { active: true, kind: 'pct', value: 10, label: '10% off' },
  SALTAIR: { active: true, kind: 'ship', value: 0, label: 'Free delivery' }
};

function problem(status, message) { return Object.assign(new Error(message), { status }); }
function publicState(state) {
  return { revision: state.revision, price: state.price, stock: state.stock, promos: state.promos, settings: state.settings ?? {} };
}
function tokenMatches(supplied, expected) {
  if (!expected || typeof supplied !== 'string') return false;
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}
async function readBody(request) {
  if (!request.headers['content-type']?.startsWith('application/json')) throw problem(415, 'Expected a JSON request.');
  let content = '';
  for await (const bytes of request) {
    content += bytes;
    if (content.length > 64_000) throw problem(413, 'Request is too large.');
  }
  try {
    const data = JSON.parse(content);
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* Report a validation error below. */ }
  throw problem(400, 'Invalid request data.');
}

function available(state, slug, size) {
  return state.stock[slug]?.[size] ?? Number(RayeDefaultStock[slug].split(',')[sizes.indexOf(size)]);
}

function placeOrder(state, body) {
  if (typeof body.id !== 'string' || !/^RY-[A-F0-9-]{12,36}$/.test(body.id) ||
      typeof body.receipt !== 'string' || !/^[a-f0-9-]{36}$/.test(body.receipt)) throw problem(400, 'Invalid order reference.');
  const existing = state.orders.find(order => order.id === body.id);
  if (existing) {
    if (!tokenMatches(body.receipt, existing.receipt)) throw problem(409, 'That order reference is already in use.');
    return existing;
  }
  const customer = {};
  for (const [field, limit] of Object.entries({ name: 120, email: 254, phone: 40, address: 600, district: 100 })) {
    const value = body[field];
    if (typeof value !== 'string' || !value.trim() || value.length > limit) throw problem(400, 'Check your contact and delivery details.');
    customer[field] = value.trim();
  }
  if (!customer.email.includes('@') || !Object.hasOwn(deliveryRates, body.delivery) || !payments.has(body.paymentMethod)) {
    throw problem(400, 'Check your email, delivery, and payment selection.');
  }
  if (state.settings?.[payments.get(body.paymentMethod)] === false) throw problem(409, 'That payment option is no longer available.');
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 72) throw problem(400, 'Your bag is empty or invalid.');
  const items = body.items.map(line => {
    const product = products.get(line?.slug);
    if (!product || !sizes.includes(line.size) || !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 99) {
      throw problem(400, 'A shirt in your bag is invalid.');
    }
    const count = available(state, product.slug, line.size);
    if (line.qty > count) throw problem(409, `Only ${count} left in ${product.name}, size ${line.size}.`);
    (state.stock[product.slug] ??= {})[line.size] = count - line.qty;
    return { id: product.slug, slug: product.slug, name: product.name, size: line.size,
      price: state.price[product.slug] ?? product.price, qty: line.qty };
  });
  const promo = typeof body.promo === 'string' && /^[A-Z0-9_-]{1,32}$/.test(body.promo) ? normalizePromoCode(body.promo) : null;
  const offer = promo && (Object.hasOwn(state.promos, promo) ? state.promos[promo] : defaults[promo]);
  if (body.promo && !offer?.active) throw problem(409, 'That promo is no longer active. Review your updated total.');
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = offer?.kind === 'pct' ? Math.round(subtotal * offer.value / 100) : 0;
  const freeShipping = offer?.kind === 'ship' || (body.delivery !== 'express' && subtotal >= 3000);
  const shipping = freeShipping ? 0 : deliveryRates[body.delivery];
  const total = subtotal - discount + shipping;
  if (total !== body.total) throw problem(409, 'The price has changed. Review your updated total.');
  const order = { id: body.id, receipt: body.receipt, date: new Date().toISOString(), ...customer,
    deliveryMethod: deliveryLabels[body.delivery], paymentMethod: body.paymentMethod, items, promo,
    subtotal, discount, shipping, total };
  state.orders.unshift(order);
  if (promo) state.promoUses[promo] = (state.promoUses[promo] || 0) + 1;
  return order;
}

function updateAdmin(state, change) {
  if (change.revision !== state.revision) throw problem(409, 'The store changed. Reloaded the latest data. Please try the edit again.');
  for (const [slug, price] of Object.entries(change.price ?? {})) {
    if (!products.has(slug) || !Number.isInteger(price) || price < 1 || price > 1_000_000) throw problem(400, 'Invalid shirt price.');
    state.price[slug] = price;
  }
  for (const [slug, values] of Object.entries(change.stock ?? {})) {
    if (!products.has(slug) || !values || typeof values !== 'object') throw problem(400, 'Invalid shirt stock.');
    for (const [size, quantity] of Object.entries(values)) {
      if (!sizes.includes(size) || !Number.isInteger(quantity) || quantity < 0 || quantity > 999) throw problem(400, 'Invalid size stock.');
      (state.stock[slug] ??= {})[size] = quantity;
    }
  }
  for (const [rawCode, offer] of Object.entries(change.promos ?? {})) {
    const code = normalizePromoCode(rawCode);
    if (!/^[A-Z0-9_-]{1,32}$/.test(code)) throw problem(400, 'Invalid promo code.');
    if (offer === null) { delete state.promos[code]; continue; }
    if (typeof offer?.active !== 'boolean' || !['pct', 'ship'].includes(offer.kind) ||
        !Number.isInteger(offer.value) || offer.value < 0 || offer.value > 100 ||
        typeof offer.label !== 'string' || offer.label.length > 100) throw problem(400, 'Invalid promo details.');
    state.promos[code] = { active: offer.active, kind: offer.kind, value: offer.value, label: offer.label };
  }
  for (const [id, status] of Object.entries(change.status ?? {})) {
    if (!statusOptions.has(status)) throw problem(400, 'Invalid order status.');
    if (state.orders.some(order => order.id === id)) state.status[id] = status;
  }
  for (const setting of [...payments.values(), 'showNavbarPromotion', 'showAnnouncementBar']) {
    if (typeof change.settings?.[setting] === 'boolean') (state.settings ??= {})[setting] = change.settings[setting];
  }
}

function createServer({ file, adminToken }) {
  const emptyState = () => ({ revision: 0, price: {}, stock: {}, promos: {}, status: {}, promoUses: {}, orders: [] });
  let queue = Promise.resolve();
  async function load() {
    try { return normalizeStoreBrand(JSON.parse(await fs.readFile(file, 'utf8'))); }
    catch (error) { if (error.code === 'ENOENT') return emptyState(); throw error; }
  }
  function mutate(callback) {
    const result = queue.then(async () => {
      const state = await load();
      const value = callback(state);
      state.revision += 1;
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file + '.tmp', JSON.stringify(state), { mode: 0o600 });
      await fs.rename(file + '.tmp', file);
      return value;
    });
    queue = result.catch(() => {});
    return result;
  }
  function adminView(state) {
    return { ...publicState(state), status: state.status, promoUses: state.promoUses,
      orders: state.orders.map(({ receipt, ...order }) => order) };
  }
  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');
      const authorization = request.headers.authorization?.replace(/^Bearer /, '');
      if (url.pathname === '/api/store') {
        if (!adminToken) throw problem(503, 'Shared store configuration is missing.');
        if (request.method === 'POST') {
          const body = await readBody(request);
          return json(response, 201, await mutate(state => placeOrder(state, body)));
        }
        if (request.method !== 'GET') throw problem(405, 'Method not allowed.');
        const state = await load();
        if (!url.searchParams.has('order')) return json(response, 200, publicState(state));
        const id = url.searchParams.get('order');
        const order = state.orders.find(item => item.id === id);
        if (!order || !tokenMatches(authorization, order.receipt)) throw problem(404, 'Order not found.');
        return json(response, 200, { status: state.status[id] ?? 'new' });
      }
      if (url.pathname === '/api/admin') {
        if (!tokenMatches(authorization, adminToken)) throw problem(401, 'An admin access token is required.');
        if (request.method === 'GET') return json(response, 200, adminView(await load()));
        if (request.method !== 'PATCH') throw problem(405, 'Method not allowed.');
        const body = await readBody(request);
        return json(response, 200, await mutate(state => {
          updateAdmin(state, body);
          return { ...adminView(state), revision: state.revision + 1 };
        }));
      }
      if (!['GET', 'HEAD'].includes(request.method)) throw problem(405, 'Method not allowed.');
      const fragment = url.pathname.slice(1);
      const asset = fragment === '' ? 'index.html' : fragment === 'admin/' ? 'admin/index.html' :
        pages.has(fragment) ? fragment + '.html' : fragment;
      if (!pages.has(asset.replace(/\.html$/, '')) && !publicFiles.has(asset) &&
          !/^images\/[a-z0-9-]+\.(jpg|svg)$/.test(asset)) throw problem(404, 'Page not found.');
      let content = await fs.readFile(path.join(__dirname, asset));
      if (adminToken && asset.endsWith('.html')) {
        content = content.toString('utf8').replace('</head>', '  <meta name="raye-shared-store" content="enabled">\n</head>');
      }
      const headers = { 'Content-Type': mime[path.extname(asset)], 'X-Content-Type-Options': 'nosniff' };
      if (asset.endsWith('.woff2')) headers['Cache-Control'] = 'public, max-age=86400';
      response.writeHead(200, headers);
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch (error) {
      const code = error.status ?? (error.code === 'ENOENT' ? 404 : 500);
      if (code === 500) console.error(error);
      json(response, code, { error: code === 500 ? 'Store service unavailable.' : error.message });
    }
  });
}

module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const file = process.env.RAYE_DATA_FILE || path.join(__dirname, 'tmp', 'raye-store.json');
  createServer({ file, adminToken: process.env.RAYE_ADMIN_TOKEN }).listen(port, host, () => {
    console.log(`Tulips is listening on http://${host}:${port}/`);
  });
}
