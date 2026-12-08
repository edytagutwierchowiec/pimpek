const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

// Uruchamia prawdziwą aplikację na wolnym porcie z bazą w pamięci i sterowanym zegarem.
async function startTestApp(overrides = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pimpek-test-'));
  const clock = { t: Date.UTC(2026, 6, 15, 10, 0) };
  const mails = [];
  const config = {
    port: 0, baseUrl: 'http://localhost', dataDir, sessionSecret: 'x'.repeat(40),
    superadminEmail: 'wlasciciel@example.org', requireApproval: true, defaultTimezone: 'Europe/Warsaw',
    resendApiKey: '', mailFrom: '', trustProxy: false, secureCookies: false, testing: true, ...overrides,
  };
  const db = openDb(':memory:');
  const mailer = { async send(m) { mails.push(m); } };
  const app = createApp({ db, config, mailer, now: () => clock.t });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://localhost:${server.address().port}`;
  config.baseUrl = base;
  return {
    base, db, clock, mails, config,
    client: () => makeClient(base),
    close: () => new Promise((resolve) => { server.close(resolve); fs.rmSync(dataDir, { recursive: true, force: true }); }),
  };
}

// Klient z ciasteczkami (jak przeglądarka); nie podąża za przekierowaniami, żeby je sprawdzać.
function makeClient(base) {
  const jar = {};
  const store = (res) => {
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(';');
      const i = kv.indexOf('=');
      const name = kv.slice(0, i);
      const value = kv.slice(i + 1);
      if (/Max-Age=0/i.test(c) || value === '') delete jar[name]; else jar[name] = value;
    }
  };
  const cookie = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  const send = async (method, p, body, headers = {}) => {
    const res = await fetch(base + p, { method, redirect: 'manual', headers: { cookie: cookie(), origin: base, ...headers }, body });
    store(res);
    const text = await res.text();
    return { status: res.status, location: res.headers.get('location'), text, headers: res.headers };
  };
  return {
    jar,
    get: (p, headers) => send('GET', p, undefined, headers),
    post: (p, form = {}, headers = {}) =>
      send('POST', p, new URLSearchParams(form).toString(), { 'content-type': 'application/x-www-form-urlencoded', ...headers }),
    postMultipart: (p, formData) => send('POST', p, formData),
  };
}

function lastToken(mails) {
  const m = mails[mails.length - 1].text.match(/token=([A-Za-z0-9_-]+)/);
  return m[1];
}

// Rejestruje schronisko, potwierdza mail, akceptuje je jako właściciel usługi i zwraca zalogowanego klienta admina.
async function setupShelter(t, { name = 'Schronisko Leśne', email = 'admin@example.org' } = {}) {
  const admin = t.client();
  await admin.post('/rejestracja', { terms: '1', name, place: 'adres.example.org', email });
  await admin.post('/admin/verify', { token: lastToken(t.mails) });
  const owner = t.client();
  await owner.post('/admin/login', { email: t.config.superadminEmail });
  await owner.post('/admin/verify', { token: lastToken(t.mails) });
  const list = await owner.get('/admin/schroniska');
  const id = list.text.match(/\/admin\/schroniska\/(\d+)\/akceptuj/)[1];
  await owner.post(`/admin/schroniska/${id}/akceptuj`);
  const slug = t.db.prepare('SELECT slug FROM shelters WHERE id = ?').get(Number(id)).slug;
  return { admin, owner, slug, id: Number(id) };
}

module.exports = { startTestApp, lastToken, setupShelter };
