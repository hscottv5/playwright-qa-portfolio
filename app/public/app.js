// Shared helpers for the demo shop pages. Cart and session token live in localStorage.
const Shop = {
  token: () => localStorage.getItem('token'),
  cart: () => JSON.parse(localStorage.getItem('cart') || '{}'),
  saveCart: (cart) => localStorage.setItem('cart', JSON.stringify(cart)),
  money: (cents) => `$${(cents / 100).toFixed(2)}`,
  requireLogin() {
    if (!Shop.token()) location.href = '/login.html';
  },
  cartCount() {
    return Object.values(Shop.cart()).reduce((a, b) => a + b, 0);
  },
  renderHeader() {
    const header = document.querySelector('header');
    if (!header) return;
    const count = Shop.cartCount();
    header.innerHTML = `
      <strong>Demo Shop</strong>
      <nav>
        <a href="/products.html">Products</a>
        <a href="/cart.html" aria-label="Cart">Cart ${count ? `<span class="badge" data-testid="cart-badge">${count}</span>` : ''}</a>
        <a href="#" id="logout">Log out</a>
      </nav>`;
    header.querySelector('#logout').addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.clear();
      location.href = '/login.html';
    });
  },
  async products() {
    const res = await fetch('/api/products');
    return res.json();
  },
};
