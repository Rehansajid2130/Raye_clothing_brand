const RayeHeader = `<div class="raye-chrome">
  <div class="raye-announcement" role="region" aria-label="Store announcements">
    <span>Free delivery on standard orders over Rs. 3,000</span>
  </div>
  <header class="navbar raye-nav">
    <div class="nav-brand-group">
      <!-- Mobile Hamburger Button -->
      <button class="icon-btn mobile-menu-btn" data-open-menu aria-controls="raye-menu" aria-expanded="false" aria-label="Open mobile menu">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
          stroke-linecap="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      <!-- Brand Mark -->
      <a href="index.html" class="nav-logo" aria-label="Tulips Home">Tulips</a>
    </div>

    <!-- Desktop Navigation Links -->
    <nav class="nav-links" aria-label="Navigation">
      <a href="shop.html" class="nav-link">Shop</a>
      <a href="shop.html?badge=new" class="nav-link">New in</a>
      <a href="about.html" class="nav-link">About</a>
      <a href="journal.html" class="nav-link">Journal</a>
      <a href="help.html" class="nav-link">Help</a>
    </nav>

    <div class="nav-actions">
      <!-- Search Button -->
      <button class="icon-btn nav-search-btn" data-open-search aria-haspopup="dialog" aria-label="Search catalog" title="Search">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
          stroke-linecap="round">
          <circle cx="11" cy="11" r="7" />
          <line x1="16.5" y1="16.5" x2="21" y2="21" />
        </svg>
      </button>

      <!-- Account Button -->
      <a href="account.html" class="icon-btn nav-account-btn" aria-label="Account & orders" title="Account">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
          <circle cx="12" cy="7" r="4" />
          <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
        </svg>
      </a>

      <!-- Wishlist / Saved Shirts Page Link with Badge -->
      <a href="wishlist.html" class="icon-btn" aria-label="Saved shirts" title="Saved shirts" id="wishlistNavBtn">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
        <span id="wishlistBadge" class="nav-badge" style="display: none;">0</span>
      </a>

      <!-- Dynamic Bag Pill Button -->
      <a href="cart.html" id="bagBtn" class="bag-pill-btn" aria-label="Shopping bag" title="Shopping Bag">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
        <span id="bagCount">Bag (0)</span>
      </a>
    </div>
  </header>
</div>`;
const RayeFooter = `<footer class="site-footer raye-footer">
    <div class="footer-container">
      <div class="footer-top">
        <div>
          <h2 class="footer-brand">Tulips</h2>
          <p class="footer-tagline">Eastern Clothing Brand</p>

        </div>

        <div>
          <p style="font-size: 13px; font-weight: 800; margin-bottom: 10px;">Get the good stuff in your inbox.</p>
          <div class="newsletter-input-wrap">
            <input type="email" aria-label="Email address" placeholder="Your email address" class="newsletter-input">
            <button class="newsletter-btn" type="button" aria-label="Subscribe" onclick="alert('Thanks for subscribing!')">→</button>
          </div>
        </div>
      </div>

      <div class="footer-nav-cols">
        <div>
          <h3 class="footer-col-title">SHOP</h3>
          <div class="footer-col-links">
            <a href="shop.html">All shirts</a>
            <a href="shop.html?sleeve=short">Short sleeve</a>
            <a href="shop.html?sleeve=long">Long sleeve</a>
            <a href="shop.html?badge=new">New in</a>
          </div>
        </div>

        <div>
          <h3 class="footer-col-title">HELP</h3>
          <div class="footer-col-links">
            <a href="help.html#faq">FAQs</a>
            <a href="help.html#shipping">Shipping & returns</a>
            <a href="help.html#sizes">Size guide</a>
            <a href="help.html#contact">Contact us</a>
          </div>
        </div>

        <div>
          <h3 class="footer-col-title">TULIPS</h3>
          <div class="footer-col-links">
            <a href="index.html#why-raye">Our story</a>
            <a href="journal.html">Journal</a>
            <a href="account.html">My account</a>
            <a href="wishlist.html">Saved shirts</a>
            <a href="admin.html">Admin portal ↗</a>
          </div>
        </div>

        <div>
          <h3 class="footer-col-title">FOLLOW</h3>
          <div class="footer-col-links">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Instagram</a>
            <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer">TikTok</a>
            <a href="https://pinterest.com" target="_blank" rel="noopener noreferrer">Pinterest</a>
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">Facebook</a>
          </div>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 TULIPS. MADE WITH LOVE in Pakistan. ALL RIGHTS RESERVED.</span>
        <span>VISA ✦ MASTERCARD ✦ JAZZCASH ✦ EASYPAISA ✦ RAAST ✦ CASH ON DELIVERY</span>
      </div>
    </div>
  </footer>`;
