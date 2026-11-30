/* Разовая проверка auth-API: регистрация, вход, сессии, заказы. */
const base = process.env.BASE || 'http://localhost:3011';
let cookie = '';

async function req(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (cookie && !options.skipCookie) headers.Cookie = cookie;
  const res = await fetch(base + path, { ...options, headers });
  const allCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const setCookie = allCookies.find(c => c.startsWith('rechords_session='));
  if (setCookie) cookie = setCookie.split(';')[0];
  let data = null;
  try { data = await res.json(); } catch (e) { /* нет тела */ }
  return { status: res.status, data, cookie: setCookie };
}

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name} ${extra}`); }
}

(async () => {
  const email = `test-${Date.now()}@example.com`;
  const password = 'secret123';

  const health = await req('/api/health');
  check('health 200', health.status === 200 && health.data.status === 'ok');

  const reg = await req('/api/register', { method: 'POST', body: JSON.stringify({ name: 'Тест Тестов', email, password }) });
  check('register 201', reg.status === 201 && reg.data.user && reg.data.user.email === email, JSON.stringify(reg.data));
  check('cookie выставлен', /rechords_session=/.test(reg.cookie || ''));

  const me = await req('/api/me');
  check('me 200 после регистрации', me.status === 200 && me.data.user.email === email);

  const dup = await req('/api/register', { method: 'POST', body: JSON.stringify({ name: 'Дубль', email, password }) });
  check('дубль email -> 409', dup.status === 409);

  const badReg = await req('/api/register', { method: 'POST', body: JSON.stringify({ name: 'X', email: 'bad', password: '123' }) });
  check('невалидная регистрация -> 400', badReg.status === 400);

  const logout = await req('/api/logout', { method: 'POST', body: '{}' });
  check('logout ok', logout.status === 200 && logout.data.ok === true);

  const meAfter = await req('/api/me');
  check('me 401 после logout', meAfter.status === 401);

  const wrong = await req('/api/login', { method: 'POST', body: JSON.stringify({ email, password: 'wrong-pass' }) });
  check('неверный пароль -> 401', wrong.status === 401);

  const login = await req('/api/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  check('login 200', login.status === 200 && login.data.user.email === email);

  const albums = await req('/api/albums?limit=1');
  const slug = albums.data.items[0].slug;
  const order = await req('/api/orders', { method: 'POST', body: JSON.stringify({ customer: { address: 'Москва, ул. Пятницкая, 12' }, items: [{ slug, quantity: 1 }] }) });
  check('заказ оформлен', order.status === 201 && order.data.ok, JSON.stringify(order.data));

  const mine = await req('/api/me/orders');
  check('me/orders 200', mine.status === 200 && Array.isArray(mine.data.orders));
  check('заказ привязан к аккаунту', mine.data.orders.some(o => o.id === order.data.orderId));
  check('состав заказа заполнен', mine.data.orders[0] && mine.data.orders[0].items.length > 0);

  const demo = await req('/api/login', { method: 'POST', body: JSON.stringify({ email: 'demo@rechords.ru', password: 'demo1234' }) });
  check('демо-аккаунт работает', demo.status === 200);

  const noAuth = await req('/api/me/orders', { skipCookie: true });
  check('me/orders 401 без сессии', noAuth.status === 401);

  console.log(`\nИтог: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
