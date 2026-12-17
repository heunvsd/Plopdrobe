// The first photo doubles as the catalog cover. Keep the detail views in shooting order.
// A vertical focal point marks shots whose subject runs off a side of the frame.
const shopPhotos = [
  ['MAIN', 'Plopstand with two crossed wooden poles, an open steel ring and a round base'],
  ['2', 'Side view of the stand holding a jacket, a cap, a bag and a scarf'],
  ['3', 'Front view with a black jacket on the left and a white cap on the right'],
  ['4', 'Detail of the wooden poles and the open ring between a jacket and a bag', '33%'],
  ['5', 'The two open curves of the steel ring around the central post'],
  ['6', 'A hand lifting a white scarf from the ring beside a black bag'],
  ['7', 'A black bag handle slipping over the rounded tip of the ring', '30%'],
  ['8', 'Overhead view of the shoulder bag and round steel base', '0%'],
  ['9', 'A white scarf folded over the curved rail beside a wooden pole', '56%'],
  ['10', 'View down the central post toward the circular base', '5%'],
  ['11', 'Two wooden poles passing through the open steel ring']
].map(([file, alt, focusY]) => ({
  src: `assets/photos/shop/${file}.jpg`,
  thumb: `assets/photos/shop/${file}-small.jpg`,
  alt, focusY
}));
const PRODUCTS = [{ id: 'plop-01', name: 'PLOPSTAND', price: 0, photos: shopPhotos, category: 'coat-stands', collection: 'plop' }];
const shopView = document.querySelector('#shop-view');
const shopOpenButton = document.querySelector('[data-shop-open]');
const productGrid = document.querySelector('#product-grid');
const detail = document.querySelector('#product-detail');
const gallery = detail.querySelector('.detail-hero');
const galleryImage = gallery.querySelector('#product-detail-image');
const standardPhotoSizes = galleryImage.sizes;
const galleryCover = gallery.querySelector('.gallery-thumb');
const galleryCount = gallery.querySelector('#gallery-count');
let photoIndex = 0;
let swipeStart = null;

function showPhoto(index) {
  const photos = PRODUCTS[0].photos;
  photoIndex = (index + photos.length) % photos.length;
  const photo = photos[photoIndex];
  galleryImage.classList.toggle('edge-to-edge', !!photo.focusY);
  galleryImage.style.objectPosition = photo.focusY ? `center ${photo.focusY}` : '';
  galleryImage.sizes = photo.focusY ? '100vw' : standardPhotoSizes;
  galleryImage.alt = photo.alt;
  galleryImage.srcset = `${photo.thumb} 960w, ${photo.src} 2400w`;
  galleryImage.src = photo.src;
  galleryCount.textContent = `${photoIndex + 1} / ${photos.length}`;
  galleryCover.setAttribute('aria-pressed', String(photoIndex === 0));
}
galleryCover.addEventListener('click', () => showPhoto(0));
gallery.querySelector('#gallery-prev').addEventListener('click', () => showPhoto(photoIndex - 1));
gallery.querySelector('#gallery-next').addEventListener('click', () => showPhoto(photoIndex + 1));
document.addEventListener('keydown', event => {
  if (detail.hidden || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest('select, input, textarea, [contenteditable]')) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showPhoto(photoIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});
gallery.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button')) return;
  swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  gallery.setPointerCapture(event.pointerId);
});
gallery.addEventListener('pointerup', event => {
  if (swipeStart?.id !== event.pointerId) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) showPhoto(photoIndex + (dx < 0 ? 1 : -1));
});
gallery.addEventListener('lostpointercapture', () => { swipeStart = null; });

const pageTitles = { instructions: 'Instructions', about: 'About', cart: 'Cart' };
const cartStorageKey = 'plopdrobe-cart-v1';
let activeCategory = 'all';
let activeCollection = 'all';
let lastRoute = null;
const productSize = document.querySelector('#product-size');
const poleLengths = Array.from(productSize.options, option => option.value);
let cart = readCart();
const priceLabel = price => `₩${price.toLocaleString('en-US')}`;
function renderProducts() {
  productGrid.replaceChildren();
  const products = PRODUCTS.filter(p => (activeCategory === 'all' || p.category === activeCategory) && (activeCollection === 'all' || p.collection === activeCollection));
  for (const product of products) {
    const card = document.createElement('button');
    card.className = 'product-card'; card.type = 'button';
    const img = document.createElement('img');
    img.src = product.photos[0].thumb;
    img.alt = product.photos[0].alt;
    const name = document.createElement('h3'); name.textContent = product.name;
    const price = document.createElement('p'); price.textContent = priceLabel(product.price);
    card.append(img, name, price);
    card.addEventListener('click', () => { location.hash = `product/${product.id}`; });
    productGrid.append(card);
  }
  document.querySelector('#shop-empty').hidden = products.length > 0;
  document.querySelector('#shop-status').textContent = `${products.length} ITEMS`;
  document.querySelectorAll('[data-category]').forEach(b => {
    // Keep reference-sized filter boxes with the narrower Source Sans Pro lettering.
    b.style.setProperty('--label-length', b.textContent.trim().length);
    b.setAttribute('aria-pressed', String(b.dataset.category === activeCategory));
  });
  document.querySelectorAll('[data-collection]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.collection === activeCollection)));
}
function routeShop() {
  const isProduct = location.hash === '#product/plop-01';
  const isSimulation = location.hash === '#simulation';
  const requestedPage = location.hash.slice(1);
  const page = Object.hasOwn(pageTitles, requestedPage) ? requestedPage : null;
  for (const view of document.querySelectorAll('[data-site-page]')) view.hidden = view.dataset.sitePage !== page;
  document.querySelector('#site-footer').hidden = !(page || isProduct || location.hash.startsWith('#shop/'));
  document.body.classList.toggle('page-open', !!page);
  document.querySelectorAll('[data-page]').forEach(button => {
    if (button.dataset.page === page) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  document.querySelector('#simulation-view').hidden = !isSimulation;
  document.body.classList.toggle('simulation-open', isSimulation);
  document.querySelector('[data-simulation-open]').setAttribute('aria-pressed', String(isSimulation));
  const open = location.hash.startsWith('#shop/') || isProduct || isSimulation;
  document.querySelector('[data-shop-all]').setAttribute('aria-pressed', String(open && !isSimulation));
  detail.hidden = !isProduct;
  document.querySelector('.shop-content').hidden = isProduct || isSimulation;
  document.body.classList.toggle('product-open', isProduct);
  activeCollection = location.hash === '#shop/plop' ? 'plop' : 'all';
  shopView.hidden = !open;
  document.body.classList.toggle('shop-open', open);
  stage.inert = open || !!page;
  stage.setAttribute('aria-hidden', String(open || !!page));
  shopOpenButton.setAttribute('aria-expanded', String(open));
  if (open) { shopOpenButton.setAttribute('aria-current', 'page'); renderProducts(); }
  else shopOpenButton.removeAttribute('aria-current');
  if (isProduct) {
    const product = PRODUCTS[0];
    document.querySelector('#product-title').textContent = product.name;
    document.querySelector('#product-detail-price').textContent = priceLabel(product.price);
    document.querySelector('.cart-feedback').textContent = '';
    showPhoto(0);
    window.scrollTo(0, 0);
  }
  window.dispatchEvent(new CustomEvent('plopdrobe:route', { detail: location.hash }));
  if (isSimulation) { window.scrollTo(0, 0); loadSimulation(); }
  if (page === 'cart') renderCart();
  if (lastRoute !== location.hash) window.scrollTo(0, 0);
  lastRoute = location.hash;
  document.title = page ? `${pageTitles[page]} — Plopdrobe` : isSimulation ? 'Simulation — Plopdrobe' : isProduct ? PRODUCTS[0].name + ' — Plopdrobe' : open ? 'Shop — Plopdrobe' : 'Plopdrobe — A Place for Things to Land';
}
document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => {
  if (location.hash === `#${button.dataset.page}`) { routeShop(); window.scrollTo(0, 0); }
  else location.hash = button.dataset.page;
}));
function openAllItems() {
  activeCategory = 'all';
  if (location.hash === '#shop/all') routeShop(); else location.hash = 'shop/all';
  window.scrollTo(0, 0);
}
shopOpenButton.addEventListener('click', openAllItems);
document.querySelector('[data-shop-all]').addEventListener('click', openAllItems);
document.querySelector('[data-simulation-open]').addEventListener('click', () => {
  if (location.hash === '#simulation') routeShop(); else location.hash = 'simulation';
});
async function loadSimulation() {
  try {
    const module = await import('./simulation.mjs');
    await module.openSimulation();
  } catch (error) {
    console.error('Simulation failed to load:', error);
    document.querySelector('#simulation-view').dataset.ready = 'error';
    document.querySelector('#simulation-message').textContent = 'THE 3D SCENE COULD NOT LOAD. RELOAD THE PAGE TO TRY AGAIN.';
  }
}
document.querySelectorAll('[data-category]').forEach(b => b.addEventListener('click', () => { activeCategory = b.dataset.category; renderProducts(); }));
document.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', event => {
  event.preventDefault();
  if (location.hash) { history.pushState(null, '', location.pathname + location.search); routeShop(); }
  clear(); window.scrollTo(0, 0);
}));
window.addEventListener('hashchange', routeShop);
window.addEventListener('popstate', routeShop);
function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(cartStorageKey));
    // Preserve old one-size quantities without assigning a length the customer never chose.
    if (Number.isInteger(saved) && saved > 0 && saved <= 99) return { unselected: saved };
    const items = {};
    let remaining = 99;
    for (const length of [...poleLengths, 'unselected']) {
      const quantity = saved?.[length];
      if (Number.isInteger(quantity) && quantity > 0 && quantity <= remaining) {
        items[length] = quantity;
        remaining -= quantity;
      }
    }
    return items;
  } catch { return {}; }
}
function cartCount() {
  return Object.values(cart).reduce((total, quantity) => total + quantity, 0);
}
function createCartRow(length) {
  const row = document.querySelector('#cart-row').content.firstElementChild.cloneNode(true);
  const label = length === 'unselected' ? 'NOT SELECTED' : `${length} MM`;
  row.dataset.length = length;
  row.setAttribute('aria-label', `Plopstand, wooden pole length ${label}`);
  row.querySelector('.cart-length').textContent = `WOODEN POLE LENGTH: ${label}`;
  row.querySelector('.cart-unit-price').textContent = priceLabel(PRODUCTS[0].price);
  row.querySelector('.cart-increase').addEventListener('click', () => setCartQuantity(length, cart[length] + 1));
  row.querySelector('.cart-decrease').addEventListener('click', () => setCartQuantity(length, cart[length] - 1));
  row.querySelector('.cart-remove').addEventListener('click', () => setCartQuantity(length, 0));
  row.querySelector('input').addEventListener('change', event => {
    const value = event.target.valueAsNumber;
    setCartQuantity(length, Number.isFinite(value) ? Math.max(1, value) : cart[length]);
  });
  row.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    if (poleLengths.includes(length)) productSize.value = length;
  }));
  return row;
}
function renderCart() {
  const count = cartCount();
  const product = PRODUCTS[0];
  document.querySelector('#cart-count').textContent = count;
  document.querySelector('[data-page="cart"]').setAttribute('aria-label', `Cart, ${count} ${count === 1 ? 'item' : 'items'}`);
  document.querySelector('#cart-empty').hidden = count > 0;
  document.querySelector('#cart-items').hidden = count === 0;
  const lines = document.querySelector('#cart-lines');
  for (const row of [...lines.children]) {
    if (!cart[row.dataset.length]) row.remove();
  }
  for (const [length, quantity] of Object.entries(cart)) {
    let row = lines.querySelector(`[data-length="${length}"]`);
    if (!row) {
      row = createCartRow(length);
      lines.append(row);
    }
    row.querySelector('input').value = quantity;
    row.querySelector('.cart-increase').disabled = count >= 99;
    row.querySelector('.cart-line-total').textContent = priceLabel(product.price * quantity);
  }
  document.querySelector('#cart-subtotal').textContent = priceLabel(product.price * count);
}
function setCartQuantity(length, quantity) {
  const limit = 99 - cartCount() + (cart[length] || 0);
  if (quantity > 0) cart[length] = Math.min(limit, Math.trunc(quantity));
  else delete cart[length];
  try { localStorage.setItem(cartStorageKey, JSON.stringify(cart)); } catch {}
  renderCart();
  const count = cartCount();
  document.querySelector('#cart-status').textContent = count ? `${count} ${count === 1 ? 'ITEM' : 'ITEMS'}. SUBTOTAL ${priceLabel(PRODUCTS[0].price * count)}.` : 'YOUR CART IS EMPTY.';
  if (!quantity) document.querySelector(count ? '#cart-lines .cart-item-image' : '#cart-empty').focus({ preventScroll: true });
}
productSize.addEventListener('change', () => { document.querySelector('.cart-feedback').textContent = ''; });
document.querySelectorAll('[data-add-cart]').forEach(button => button.addEventListener('click', () => {
  if (cartCount() >= 99) { document.querySelector('.cart-feedback').textContent = 'MAXIMUM QUANTITY REACHED'; return; }
  const length = productSize.value;
  setCartQuantity(length, (cart[length] || 0) + 1);
  document.querySelector('.cart-feedback').textContent = `ADDED TO CART · ${length} MM`;
}));
window.addEventListener('storage', event => {
  if (event.key === cartStorageKey || event.key === null) { cart = readCart(); renderCart(); }
});
renderCart();
routeShop();
// Keep the floating button clear of the diagram, the main purchase button and the footer.
const visibleSections = new Set();
const purchaseObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visibleSections.add(entry.target);
    else visibleSections.delete(entry.target);
  }
  document.body.classList.toggle('show-sticky-purchase', !visibleSections.size);
});
document.querySelectorAll('.detail-hero, .add-to-cart, .configuration img, #site-footer')
  .forEach(section => purchaseObserver.observe(section));
