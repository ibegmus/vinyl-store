const db = require('../src/db');
const auth = require('../src/auth');
console.log('exports:', Object.keys(auth));
try {
  const s = auth.createSession(2);
  console.log('created', s);
  console.log('count', db.prepare('SELECT COUNT(*) c FROM sessions').get());
  console.log('getSessionUser:', auth.getSessionUser({ headers: { cookie: `rechords_session=${s.token}` } }));
} catch (e) {
  console.error('ERR', e);
}
