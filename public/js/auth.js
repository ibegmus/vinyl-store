/* Авторизация: модальное окно входа/регистрации, кнопка в шапке, выход из аккаунта. */
(function () {
  let currentUser = null;
  let modal = null;

  const personIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>';
  const caretIcon = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  const closeIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function toast(message, type) {
    if (typeof window.toast === 'function') return window.toast(message, type);
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  async function refresh() {
    try {
      const data = await api('/me');
      currentUser = data.user;
    } catch (e) {
      currentUser = null;
    }
    renderAuth();
    return currentUser;
  }

  function renderAuth() {
    const btn = document.getElementById('authButton');
    if (!btn) return;
    btn.querySelectorAll('.auth-menu').forEach(m => m.remove());

    if (currentUser) {
      btn.classList.add('is-user');
      btn.innerHTML = `${personIcon}<span class="auth-name">${esc(currentUser.name)}</span>${caretIcon}`;
      const menu = document.createElement('div');
      menu.className = 'auth-menu';
      menu.innerHTML = `
        <a href="account.html">${personIcon}<span>Личный кабинет</span></a>
        <button type="button" data-logout>${closeIcon}<span>Выйти</span></button>`;
      btn.appendChild(menu);
      menu.querySelector('[data-logout]').addEventListener('click', logout);
    } else {
      btn.classList.remove('is-user');
      btn.innerHTML = `${personIcon}<span>Войти</span>`;
    }
    document.dispatchEvent(new CustomEvent('auth:change', { detail: { user: currentUser } }));
  }

  function buildModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'auth-overlay';
    modal.id = 'authOverlay';
    modal.innerHTML = `
      <div class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="authTitle">
        <button class="auth-close" id="authClose" type="button" aria-label="Закрыть">${closeIcon}</button>
        <div class="auth-head">
          <span class="logo-mark"></span>
          <h2 id="authTitle">Вход</h2>
          <p>Ваши заказы, адреса и персональные рекомендации — в одном месте.</p>
        </div>
        <div class="auth-tabs">
          <button class="auth-tab active" type="button" data-tab="login">Вход</button>
          <button class="auth-tab" type="button" data-tab="register">Регистрация</button>
        </div>

        <form class="auth-form" id="loginForm" novalidate>
          <label class="auth-field">
            <span>Email</span>
            <input type="email" name="email" placeholder="you@example.com" autocomplete="email" required>
          </label>
          <label class="auth-field">
            <span>Пароль</span>
            <input type="password" name="password" placeholder="••••••••" autocomplete="current-password" required>
          </label>
          <div class="auth-error" id="loginError"></div>
          <button type="submit" class="btn btn-accent btn-block">Войти</button>
          <p class="auth-hint">Нет аккаунта? <button type="button" class="auth-switch" data-tab="register">Создать аккаунт</button></p>
        </form>

        <form class="auth-form hidden" id="registerForm" novalidate>
          <label class="auth-field">
            <span>Имя</span>
            <input type="text" name="name" placeholder="Как к вам обращаться" autocomplete="name" maxlength="60" required>
          </label>
          <label class="auth-field">
            <span>Email</span>
            <input type="email" name="email" placeholder="you@example.com" autocomplete="email" required>
          </label>
          <label class="auth-field">
            <span>Пароль</span>
            <input type="password" name="password" placeholder="Минимум 6 символов" autocomplete="new-password" minlength="6" maxlength="72" required>
          </label>
          <label class="auth-field">
            <span>Повторите пароль</span>
            <input type="password" name="password2" placeholder="Ещё раз пароль" autocomplete="new-password" required>
          </label>
          <div class="auth-error" id="registerError"></div>
          <button type="submit" class="btn btn-accent btn-block">Создать аккаунт</button>
          <p class="auth-hint">Уже есть аккаунт? <button type="button" class="auth-switch" data-tab="login">Войти</button></p>
        </form>
      </div>`;
    document.body.appendChild(modal);

    modal.addEventListener('click', e => {
      if (e.target === modal) closeAuth();
    });
    modal.querySelector('#authClose').addEventListener('click', closeAuth);
    modal.querySelectorAll('[data-tab]').forEach(el => {
      el.addEventListener('click', () => switchTab(el.dataset.tab));
    });

    modal.querySelector('#loginForm').addEventListener('submit', e => submitAuth(e, 'login'));
    modal.querySelector('#registerForm').addEventListener('submit', e => submitAuth(e, 'register'));

    return modal;
  }

  function switchTab(tab) {
    if (!modal) return;
    modal.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    modal.querySelectorAll('.auth-switch').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    modal.querySelector('#loginForm').classList.toggle('hidden', tab !== 'login');
    modal.querySelector('#registerForm').classList.toggle('hidden', tab !== 'register');
    modal.querySelector('#authTitle').textContent = tab === 'login' ? 'Вход' : 'Регистрация';
    modal.querySelector('#loginError').textContent = '';
    modal.querySelector('#registerError').textContent = '';
    const first = modal.querySelector(tab === 'login' ? '#loginForm input' : '#registerForm input');
    if (first) first.focus();
  }

  function openAuth(tab = 'login') {
    buildModal();
    switchTab(tab);
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeAuth() {
    if (!modal) return;
    modal.classList.remove('show');
    document.body.style.overflow = '';
  }

  function setLoading(form, loading) {
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    btn.disabled = loading;
    btn.innerHTML = loading
      ? '<span class="spinner" style="width:18px;height:18px;margin:0;border-width:2px"></span>'
      : (form.id === 'loginForm' ? 'Войти' : 'Создать аккаунт');
  }

  function showError(form, message) {
    const box = form.querySelector('.auth-error');
    if (box) box.textContent = message || '';
  }

  async function submitAuth(e, mode) {
    e.preventDefault();
    const form = e.target;
    const errBox = form.querySelector('.auth-error');
    errBox.textContent = '';
    const fields = Object.fromEntries(new FormData(form).entries());

    if (mode === 'register') {
      if (fields.name.trim().length < 2) return showError(form, 'Имя должно быть не короче 2 символов');
      if (fields.password !== fields.password2) return showError(form, 'Пароли не совпадают');
    }

    setLoading(form, true);
    try {
      const payload = mode === 'login'
        ? { email: fields.email, password: fields.password }
        : { name: fields.name, email: fields.email, password: fields.password };
      const data = await api(mode === 'login' ? '/login' : '/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      currentUser = data.user;
      renderAuth();
      closeAuth();
      form.reset();
      toast(mode === 'login' ? `С возвращением, ${data.user.name}!` : `Добро пожаловать, ${data.user.name}!`, 'success');
    } catch (err) {
      showError(form, err.message || 'Что-то пошло не так');
    } finally {
      setLoading(form, false);
    }
  }

  async function logout() {
    try {
      await api('/logout', { method: 'POST', body: '{}' });
    } catch (e) { /* игнорируем, всё равно выходим локально */ }
    currentUser = null;
    renderAuth();
    toast('Вы вышли из аккаунта');
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildModal();
    renderAuth();
    refresh();

    const btn = document.getElementById('authButton');
    if (btn) {
      btn.addEventListener('click', e => {
        if (currentUser) {
          const menu = btn.querySelector('.auth-menu');
          if (menu) menu.classList.toggle('open');
        } else {
          e.preventDefault();
          openAuth('login');
        }
      });
    }

    document.addEventListener('click', e => {
      if (!e.target.closest('#authButton')) {
        document.querySelectorAll('.auth-menu.open').forEach(m => m.classList.remove('open'));
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.auth-menu.open').forEach(m => m.classList.remove('open'));
        closeAuth();
      }
    });
  });

  window.auth = {
    getUser: () => currentUser,
    refresh,
    logout,
    open: openAuth,
    close: closeAuth
  };
})();
