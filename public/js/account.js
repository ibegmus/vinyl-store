/* Личный кабинет: профиль, статистика и история заказов текущего пользователя. */
(function () {
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtPrice(n) {
    return Number(n).toLocaleString('ru-RU') + ' ₽';
  }

  function fmtDate(value) {
    const d = new Date(String(value).replace(' ', 'T'));
    if (isNaN(d.getTime())) return esc(value);
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function initials(name) {
    return String(name || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  }

  function renderGuest(root) {
    root.innerHTML = `
      <div class="account-guest">
        <div class="account-guest-icon">
          <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>
        </div>
        <h2>Вы ещё не вошли</h2>
        <p>Войдите или создайте аккаунт, чтобы видеть историю заказов, статусы доставки и персональные рекомендации.</p>
        <div class="account-guest-actions">
          <button type="button" class="btn btn-accent" data-auth-open="login">Войти</button>
          <button type="button" class="btn btn-outline" data-auth-open="register">Создать аккаунт</button>
        </div>
      </div>`;
    root.querySelectorAll('[data-auth-open]').forEach(btn => {
      btn.addEventListener('click', () => window.auth.open(btn.dataset.authOpen));
    });
  }

  function orderCard(order) {
    const items = order.items.map(item => `
      <a class="order-item" href="product.html?slug=${encodeURIComponent(item.slug)}">
        <img src="${esc(item.cover)}" alt="${esc(item.title)}" onerror="this.onerror=null;this.src='/img/covers/${item.slug}.svg'">
        <div class="order-item-info">
          <b>${esc(item.title)}</b>
          <span>${esc(item.artist)}</span>
          <span class="order-item-qty">${item.quantity} × ${fmtPrice(item.price)}</span>
        </div>
        <span class="order-item-sum">${fmtPrice(item.price * item.quantity)}</span>
      </a>`).join('');

    return `
      <article class="order-card">
        <div class="order-head">
          <div>
            <b class="order-num">Заказ #${order.id}</b>
            <span class="order-date">${fmtDate(order.created_at)}</span>
          </div>
          <div class="order-head-right">
            <span class="order-status status-${esc(order.status)}">${esc(order.statusLabel)}</span>
            <b class="order-total">${fmtPrice(order.total)}</b>
          </div>
        </div>
        <div class="order-items">${items}</div>
      </article>`;
  }

  function renderProfile(root, user, data) {
    const orders = data.orders || [];
    const totalSpent = orders.reduce((sum, o) => sum + o.total, 0);
    const totalItems = orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0);

    root.innerHTML = `
      <div class="account-layout">
        <aside class="account-side">
          <div class="account-card account-profile">
            <div class="account-avatar">${esc(initials(user.name))}</div>
            <div>
              <b class="account-name">${esc(user.name)}</b>
              <span class="account-email">${esc(user.email)}</span>
            </div>
            <p class="account-since">На RECHORDS с ${fmtDate(user.created_at)}</p>
            <button type="button" class="btn btn-outline btn-block" id="accountLogout">Выйти из аккаунта</button>
          </div>
          <div class="account-card account-stats">
            <div class="account-stat"><b>${orders.length}</b><span>заказов</span></div>
            <div class="account-stat"><b>${totalItems}</b><span>пластинок</span></div>
            <div class="account-stat"><b>${fmtPrice(totalSpent)}</b><span>на сумму</span></div>
          </div>
        </aside>

        <section class="account-main">
          <div class="section-head">
            <h2 class="section-title">Мои <span>заказы</span></h2>
            <a href="catalog.html" class="section-link">В каталог →</a>
          </div>
          <div id="ordersList" class="orders-list">
            ${orders.length ? orders.map(orderCard).join('') : `
              <div class="orders-empty">
                <p>Заказов пока нет.</p>
                <a href="catalog.html" class="btn btn-dark btn-sm">Выбрать пластинки</a>
              </div>`}
          </div>
        </section>
      </div>`;

    root.querySelector('#accountLogout').addEventListener('click', () => window.auth.logout());
  }

  async function render(root, user) {
    if (!user) return renderGuest(root);
    root.innerHTML = '<div class="spinner"></div>';
    try {
      const data = await api('/me/orders');
      renderProfile(root, user, data);
    } catch (e) {
      renderGuest(root);
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const root = document.getElementById('accountRoot');
    if (!root) return;
    const user = await window.auth.refresh();
    render(root, user);
    document.addEventListener('auth:change', e => render(root, e.detail.user));
  });
})();
