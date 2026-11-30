const base = process.env.BASE || 'http://localhost:3011';
(async () => {
  const email = `dbg2-${Date.now()}@example.com`;
  const res = await fetch(base + '/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Дебаг', email, password: 'secret123' })
  });
  const cookies = res.headers.getSetCookie();
  console.log('register status', res.status, 'cookies', cookies);
  const cookie = cookies.find(c => c.startsWith('rechords_session=')).split(';')[0];
  const me = await fetch(base + '/api/me', { headers: { Cookie: cookie } });
  console.log('me status', me.status, 'body', JSON.stringify(await me.json()));
})();
