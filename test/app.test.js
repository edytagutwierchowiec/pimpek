const test = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const { startTestApp, lastToken, setupShelter } = require('./helpers');

const MIN = 60 * 1000;

async function withApp(fn, overrides) {
  const t = await startTestApp(overrides);
  try { await fn(t); } finally { await t.close(); }
}

async function addKennelWithDog(admin, number = '7', dog = { name: 'Burek', info: 'Spokojny, 3 lata' }) {
  await admin.post('/admin/klatki', { number });
  const kennelId = (await admin.get('/admin')).text.match(new RegExp(`/admin/klatki/(\\d+)"><strong>Klatka ${number}</strong>`))[1];
  const fd = new FormData();
  for (const [k, v] of Object.entries(dog)) fd.append(k, v);
  const res = await admin.postMultipart(`/admin/klatki/${kennelId}/psy`, fd);
  return { kennelId, res };
}

test('strona główna i publiczne strony nieistniejącego schroniska', () => withApp(async (t) => {
  const c = t.client();
  assert.equal((await c.get('/')).status, 200);
  assert.equal((await c.get('/s/nie-ma/ranking')).status, 404);
}));

test('rejestracja: mail z linkiem, schronisko czeka na akceptację, po akceptacji jest publiczne', () => withApp(async (t) => {
  const admin = t.client();
  const reg = await admin.post('/rejestracja', { terms: '1', name: 'Schronisko Leśne', place: 'lesne.example.org', email: 'Admin@Example.org' });
  assert.equal(reg.status, 200);
  assert.equal(t.mails.at(-1).to, 'admin@example.org');
  // niezaakceptowane: publiczne strony nie istnieją
  assert.equal((await admin.get('/s/schronisko-lesne/ranking')).status, 404);
  const v = await admin.post('/admin/verify', { token: lastToken(t.mails) });
  assert.equal(v.status, 302);
  const panel = await admin.get('/admin');
  assert.match(panel.text, /czeka na akceptację/i);
  // powiadomienie dla właściciela usługi
  assert.ok(t.mails.some((m) => m.to === 'wlasciciel@example.org'));
  const { slug } = await setupShelter(t, { name: 'Inne Schronisko', email: 'inny@example.org' });
  assert.equal((await t.client().get(`/s/${slug}/ranking`)).status, 200);
}));

test('token logowania działa tylko raz i wygasa po 15 minutach', () => withApp(async (t) => {
  const c = t.client();
  await c.post('/rejestracja', { terms: '1', name: 'Schronisko Test', place: 'test.example.org', email: 'a@example.org' });
  const token = lastToken(t.mails);
  t.clock.t += 16 * MIN;
  assert.equal((await c.post('/admin/verify', { token })).status, 400);
  await c.post('/admin/login', { email: 'a@example.org' });
  const token2 = lastToken(t.mails);
  assert.equal((await c.post('/admin/verify', { token: token2 })).status, 302);
  assert.equal((await t.client().post('/admin/verify', { token: token2 })).status, 400);
}));

test('login nie zdradza, czy konto istnieje (ta sama odpowiedź, brak maila)', () => withApp(async (t) => {
  const before = t.mails.length;
  const res = await t.client().post('/admin/login', { email: 'nikt@example.org' });
  assert.equal(res.status, 200);
  assert.match(res.text, /Jeśli ten adres ma konto/);
  assert.equal(t.mails.length, before);
}));

test('panel admina wymaga logowania', () => withApp(async (t) => {
  const c = t.client();
  for (const p of ['/admin', '/admin/nie-wyprowadzac', '/admin/ranking', '/admin/admini']) {
    const r = await c.get(p);
    assert.equal(r.status, 302, p);
    assert.equal(r.location, '/admin/login', p);
  }
  assert.equal((await c.post('/admin/klatki', { number: '1' })).status, 302);
}));

test('POST z obcego źródła (Origin) jest odrzucony', () => withApp(async (t) => {
  const c = t.client();
  const r = await c.post('/admin/login', { email: 'a@example.org' }, { origin: 'https://zlosliwa.example.com' });
  assert.equal(r.status, 403);
}));

test('przeglądarka musi wysyłać prawdziwy Origin przy własnych formularzach (Referrer-Policy: same-origin), a Origin: null jest odrzucany', () => withApp(async (t) => {
  const c = t.client();
  const home = await c.get('/');
  assert.equal(home.headers.get('referrer-policy'), 'same-origin');
  assert.equal((await c.post('/admin/login', { email: 'a@example.org' }, { origin: 'null' })).status, 403);
}));

test('pełny obieg: klatka, pies, spacer, liczniki, cofnięcie, limit 30 minut', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await addKennelWithDog(admin);
  const v = t.client();
  const page = await v.get(`/s/${slug}/klatka/7`);
  assert.equal(page.status, 200);
  assert.match(page.text, /Burek/);
  assert.match(page.text, /Dziś: 0/);
  const dogId = t.db.prepare('SELECT id FROM dogs').get().id;
  const walk = await v.post(`/s/${slug}/klatka/7/pies/${dogId}/spacer`);
  assert.equal(walk.status, 303);
  const after = await v.get(`/s/${slug}/klatka/7`);
  assert.match(after.text, /Dziś: 1/);
  assert.match(after.text, /Cofnij/);
  // kolejny wolontariusz (inny telefon) od razu widzi licznik
  assert.match((await t.client().get(`/s/${slug}/klatka/7`)).text, /Dziś: 1/);
  // ten sam telefon w 30 minut - odrzucone
  t.clock.t += 10 * MIN;
  const dup = await v.post(`/s/${slug}/klatka/7/pies/${dogId}/spacer`);
  assert.match(dup.location, /m=limit|e=limit/);
  assert.match((await v.get(`/s/${slug}/klatka/7`)).text, /Dziś: 1/);
  // po 10 minutach cofnięcie nie jest już możliwe
  await v.post(`/s/${slug}/klatka/7/pies/${dogId}/cofnij`);
  assert.match((await v.get(`/s/${slug}/klatka/7`)).text, /Dziś: 1/);
}));

test('cofnięcie w ciągu 5 minut zdejmuje spacer', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await addKennelWithDog(admin);
  const v = t.client();
  const dogId = t.db.prepare('SELECT id FROM dogs').get().id;
  await v.post(`/s/${slug}/klatka/7/pies/${dogId}/spacer`);
  t.clock.t += 2 * MIN;
  await v.post(`/s/${slug}/klatka/7/pies/${dogId}/cofnij`);
  assert.match((await v.get(`/s/${slug}/klatka/7`)).text, /Dziś: 0/);
}));

test('pies "Nie wyprowadzać!": brak przycisku, nie ma go w rankingu, spacer odrzucony, admin widzi go na liście i zdejmuje flagę', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await addKennelWithDog(admin, '3', { name: 'Chory', no_walk: '1', no_walk_reason: 'Po zabiegu' });
  const v = t.client();
  const page = await v.get(`/s/${slug}/klatka/3`);
  assert.match(page.text, /Nie wyprowadzać!/);
  assert.match(page.text, /Po zabiegu/);
  assert.doesNotMatch(page.text, /Idę z nim na spacer/);
  assert.doesNotMatch((await v.get(`/s/${slug}/ranking`)).text, /Chory/);
  const dogId = t.db.prepare('SELECT id FROM dogs').get().id;
  const r = await v.post(`/s/${slug}/klatka/3/pies/${dogId}/spacer`);
  assert.match(r.location, /nowalk|no_walk/);
  assert.equal(t.db.prepare('SELECT COUNT(*) c FROM walks').get().c, 0);
  const list = await admin.get('/admin/nie-wyprowadzac');
  assert.match(list.text, /Chory/);
  await admin.post(`/admin/psy/${dogId}/zdejmij-flage`);
  assert.doesNotMatch((await admin.get('/admin/nie-wyprowadzac')).text, /Chory/);
  assert.match((await v.get(`/s/${slug}/ranking`)).text, /Chory/);
}));

test('ranking: kolejność od psów bez spacerów, z numerem klatki; admin też go widzi', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await addKennelWithDog(admin, '1', { name: 'Aaa' });
  await addKennelWithDog(admin, '2', { name: 'Bbb' });
  const v = t.client();
  const aaa = t.db.prepare("SELECT id FROM dogs WHERE name='Aaa'").get().id;
  await v.post(`/s/${slug}/klatka/1/pies/${aaa}/spacer`);
  const r = (await t.client().get(`/s/${slug}/ranking`)).text;
  assert.ok(r.indexOf('Bbb') < r.indexOf('Aaa'));
  assert.match(r, /klatka 2/);
  assert.match((await admin.get('/admin/ranking')).text, /Bbb/);
}));

test('izolacja schronisk: admin jednego nie widzi ani nie zmienia klatek i psów drugiego', () => withApp(async (t) => {
  const a = await setupShelter(t, { name: 'Schronisko A', email: 'a@example.org' });
  const b = await setupShelter(t, { name: 'Schronisko B', email: 'b@example.org' });
  const { kennelId } = await addKennelWithDog(a.admin, '1', { name: 'PiesA' });
  const dogA = t.db.prepare('SELECT id FROM dogs').get().id;
  assert.equal((await b.admin.get(`/admin/klatki/${kennelId}`)).status, 404);
  assert.equal((await b.admin.get(`/admin/psy/${dogA}`)).status, 404);
  await b.admin.post(`/admin/psy/${dogA}/usun`);
  await b.admin.post(`/admin/klatki/${kennelId}/usun`);
  assert.equal(t.db.prepare('SELECT COUNT(*) c FROM dogs').get().c, 1);
  assert.doesNotMatch((await b.admin.get('/admin')).text, /PiesA/);
  assert.equal((await t.client().get(`/s/${b.slug}/klatka/1`)).status, 404);
  // spacer przez adres innego schroniska nie działa
  const r = await t.client().post(`/s/${b.slug}/klatka/1/pies/${dogA}/spacer`);
  assert.equal(r.status, 404);
}));

test('zaproszenie admina: tylko zalogowany admin zaprasza, zaproszony loguje się linkiem; nie można usunąć siebie', () => withApp(async (t) => {
  const { admin } = await setupShelter(t);
  await admin.post('/admin/admini', { email: 'drugi@example.org' });
  assert.equal(t.mails.at(-1).to, 'drugi@example.org');
  const second = t.client();
  await second.post('/admin/verify', { token: lastToken(t.mails) });
  assert.match((await second.get('/admin/admini')).text, /admin@example.org/);
  const me = t.db.prepare("SELECT id FROM admins WHERE email='admin@example.org'").get().id;
  await admin.post(`/admin/admini/${me}/usun`);
  assert.equal(t.db.prepare('SELECT COUNT(*) c FROM admins').get().c, 2);
  const other = t.db.prepare("SELECT id FROM admins WHERE email='drugi@example.org'").get().id;
  await admin.post(`/admin/admini/${other}/usun`);
  assert.equal(t.db.prepare('SELECT COUNT(*) c FROM admins').get().c, 1);
  // anonim nie zaprosi
  assert.equal((await t.client().post('/admin/admini', { email: 'x@example.org' })).status, 302);
}));

test('rejestracja istniejącego adresu nie przejmuje konta i nie tworzy drugiego schroniska', () => withApp(async (t) => {
  await setupShelter(t, { email: 'admin@example.org' });
  const before = t.db.prepare('SELECT COUNT(*) c FROM shelters').get().c;
  await t.client().post('/rejestracja', { terms: '1', name: 'Próba przejęcia', place: 'x.example.org', email: 'admin@example.org' });
  assert.equal(t.db.prepare('SELECT COUNT(*) c FROM shelters').get().c, before);
}));

test('walidacja: zły numer klatki, duplikat, pusty pies, za długi tekst', () => withApp(async (t) => {
  const { admin } = await setupShelter(t);
  assert.match((await admin.post('/admin/klatki', { number: '<script>' })).location, /e=number/);
  await admin.post('/admin/klatki', { number: '5' });
  assert.match((await admin.post('/admin/klatki', { number: '5' })).location, /e=duplicate/);
  const kennelId = t.db.prepare('SELECT id FROM kennels').get().id;
  const fd = new FormData(); fd.append('name', '   ');
  assert.match((await admin.postMultipart(`/admin/klatki/${kennelId}/psy`, fd)).location, /e=name/);
  const fd2 = new FormData(); fd2.append('name', 'X'); fd2.append('info', 'a'.repeat(501));
  assert.match((await admin.postMultipart(`/admin/klatki/${kennelId}/psy`, fd2)).location, /e=text/);
  assert.equal(t.db.prepare('SELECT COUNT(*) c FROM dogs').get().c, 0);
}));

test('XSS: imię psa i opis są zakodowane w HTML', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await addKennelWithDog(admin, '9', { name: '<img src=x onerror=alert(1)>', info: '"><script>alert(2)</script>' });
  const page = (await t.client().get(`/s/${slug}/klatka/9`)).text;
  assert.doesNotMatch(page, /<img src=x/);
  assert.doesNotMatch(page, /<script>alert/);
  assert.match(page, /&lt;img src=x/);
}));

test('zdjęcie: poprawny obraz jest zmniejszany i serwowany, plik niebędący obrazem odrzucony', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await admin.post('/admin/klatki', { number: '2' });
  const kennelId = t.db.prepare('SELECT id FROM kennels').get().id;
  const png = await sharp({ create: { width: 2000, height: 1500, channels: 3, background: '#c33' } }).png().toBuffer();
  const ok = new FormData(); ok.append('name', 'Foto'); ok.append('photo', new Blob([png], { type: 'image/png' }), 'x.png');
  assert.doesNotMatch((await admin.postMultipart(`/admin/klatki/${kennelId}/psy`, ok)).location, /e=/);
  const photo = t.db.prepare('SELECT photo FROM dogs').get().photo;
  const img = await fetch(`${t.base}/foto/${photo}`);
  assert.equal(img.status, 200);
  const meta = await sharp(Buffer.from(await img.arrayBuffer())).metadata();
  assert.ok(meta.width <= 900 && meta.format === 'jpeg');
  const thumb = await fetch(`${t.base}/foto/${photo.replace(/\.jpg$/, '-t.jpg')}`);
  assert.equal(thumb.status, 200);
  const tmeta = await sharp(Buffer.from(await thumb.arrayBuffer())).metadata();
  assert.ok(tmeta.width === 240 && tmeta.height === 240);
  assert.match((await t.client().get(`/s/${slug}/ranking`)).text, new RegExp(photo.replace('.jpg', '-t\\.jpg')));
  assert.match((await admin.get(`/admin/psy/${t.db.prepare('SELECT id FROM dogs').get().id}`)).text, new RegExp(`/foto/${photo.replace('.', '\\.')}`));
  const bad = new FormData(); bad.append('name', 'Zły'); bad.append('photo', new Blob(['to nie jest obraz'], { type: 'image/png' }), 'x.png');
  assert.match((await admin.postMultipart(`/admin/klatki/${kennelId}/psy`, bad)).location, /e=photo/);
  assert.equal(t.db.prepare("SELECT COUNT(*) c FROM dogs WHERE name='Zły'").get().c, 0);
}));

test('kody QR: karta do wydruku zawiera adres klatki, PNG działa; klatka z psami nie da się usunąć', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  const { kennelId } = await addKennelWithDog(admin, '7');
  const sheet = await admin.get(`/admin/klatki/${kennelId}/qr`);
  assert.equal(sheet.status, 200);
  assert.match(sheet.text, /<svg/);
  assert.match(sheet.text, new RegExp(`/s/${slug}/klatka/7`));
  const png = await fetch(`${t.base}/admin/klatki/${kennelId}/qr.png`, { headers: { cookie: Object.entries(admin.jar).map(([k, v]) => `${k}=${v}`).join('; ') } });
  assert.equal(png.headers.get('content-type'), 'image/png');
  assert.match((await admin.get('/admin/instrukcja')).text, new RegExp(`/s/${slug}/instrukcja`));
  assert.match((await admin.post(`/admin/klatki/${kennelId}/usun`)).location, /e=notempty/);
}));

test('przeniesienie psa do innej klatki i zmiana flagi', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await addKennelWithDog(admin, '1', { name: 'Wędrowiec' });
  await admin.post('/admin/klatki', { number: '2' });
  const k2 = t.db.prepare("SELECT id FROM kennels WHERE number='2'").get().id;
  const dogId = t.db.prepare('SELECT id FROM dogs').get().id;
  const fd = new FormData(); fd.append('name', 'Wędrowiec'); fd.append('kennel_id', String(k2)); fd.append('no_walk', '1');
  await admin.postMultipart(`/admin/psy/${dogId}`, fd);
  assert.match((await t.client().get(`/s/${slug}/klatka/2`)).text, /Wędrowiec/);
  assert.doesNotMatch((await t.client().get(`/s/${slug}/klatka/1`)).text, /Wędrowiec/);
  assert.equal(t.db.prepare('SELECT no_walk FROM dogs').get().no_walk, 1);
}));

test('dziś/3 dni według strefy schroniska: spacer przed północą lokalną liczy się do wczoraj', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  await addKennelWithDog(admin);
  const dogId = t.db.prepare('SELECT id FROM dogs').get().id;
  t.clock.t = Date.UTC(2026, 6, 14, 21, 50); // 14.07 23:50 lokalnie
  await t.client().post(`/s/${slug}/klatka/7/pies/${dogId}/spacer`);
  t.clock.t = Date.UTC(2026, 6, 14, 22, 10); // 15.07 00:10 lokalnie
  const page = (await t.client().get(`/s/${slug}/klatka/7`)).text;
  assert.match(page, /Dziś: 0<\/strong> · ostatnie 3 dni: 1/);
}));

// ---------- wersja 1.1: ochrona przed spamem i akceptacja ----------
const shelterCount = (t) => t.db.prepare('SELECT COUNT(*) AS n FROM shelters').get().n;

test('pole-pułapka: bot dostaje zwykłą odpowiedź, ale nic się nie zapisuje i nie wysyła', () => withApp(async (t) => {
  const res = await t.client().post('/rejestracja', { terms: '1', name: 'Fałszywe Schronisko', place: 'spam.example.org', email: 'bot@example.org', homepage: 'http://spam' });
  assert.equal(res.status, 200);
  assert.match(res.text, /Sprawdź skrzynkę/);
  assert.equal(shelterCount(t), 0);
  assert.equal(t.mails.length, 0);
}));

test('rejestracja wymaga adresu lub strony schroniska, a ta trafia do maila dla właściciela', () => withApp(async (t) => {
  const bad = await t.client().post('/rejestracja', { terms: '1', name: 'Schronisko Bez Adresu', email: 'a@example.org' });
  assert.match(bad.location, /e=place/);
  assert.equal(shelterCount(t), 0);
  await t.client().post('/rejestracja', { terms: '1', name: 'Schronisko Dobre', place: 'dobre.example.org', email: 'b@example.org' });
  const owner = t.mails.find((m) => m.to === 'wlasciciel@example.org');
  assert.match(owner.text, /Strona lub adres: dobre\.example\.org/);
}));

test('CAPTCHA włączona: bez poprawnego tokenu nic się nie dzieje, z poprawnym rejestracja przechodzi', () => withApp(async (t) => {
  const seen = [];
  t.config.captchaVerify = async (secret, token) => { seen.push([secret, token]); return token === 'dobry'; };
  const bad = await t.client().post('/rejestracja', { terms: '1', name: 'Schronisko Botów', place: 'x.example.org', email: 'bot@example.org', 'cf-turnstile-response': 'zly' });
  assert.match(bad.location, /e=captcha/);
  assert.equal(shelterCount(t), 0);
  assert.equal(t.mails.length, 0);
  const none = await t.client().post('/rejestracja', { terms: '1', name: 'Schronisko Botów', place: 'x.example.org', email: 'bot@example.org' });
  assert.match(none.location, /e=captcha/);
  const ok = await t.client().post('/rejestracja', { terms: '1', name: 'Schronisko Ludzi', place: 'y.example.org', email: 'czlowiek@example.org', 'cf-turnstile-response': 'dobry' });
  assert.equal(ok.status, 200);
  assert.equal(shelterCount(t), 1);
  assert.equal(seen[0][0], 'sekret');
}, { turnstileSiteKey: 'klucz', turnstileSecret: 'sekret' }));

test('CAPTCHA włączona: strona główna pokazuje widżet, a CSP przepuszcza tylko Cloudflare', () => withApp(async (t) => {
  const res = await t.client().get('/');
  assert.match(res.text, /class="cf-turnstile" data-sitekey="klucz"/);
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /script-src 'self' https:\/\/challenges\.cloudflare\.com/);
  assert.match(csp, /frame-src https:\/\/challenges\.cloudflare\.com/);
}, { turnstileSiteKey: 'klucz', turnstileSecret: 'sekret' }));

test('CAPTCHA wyłączona (brak kluczy): brak widżetu i zablokowane zewnętrzne skrypty', () => withApp(async (t) => {
  const res = await t.client().get('/');
  assert.doesNotMatch(res.text, /cf-turnstile/);
  assert.doesNotMatch(res.headers.get('content-security-policy'), /cloudflare/);
}));

test('strona główna pokazuje „Jak to działa” w 6 krokach z obrazkami', () => withApp(async (t) => {
  const res = await t.client().get('/');
  assert.match(res.text, /Jak to działa/);
  assert.equal((res.text.match(/class="how-step"/g) || []).length, 6);
  for (let i = 2; i <= 6; i++) assert.equal((await t.client().get(`/static/jak/krok-${i}.png`)).status, 200);
}));

test('akceptacja wysyła mail do schroniska, odrzucenie usuwa tylko oczekujące zgłoszenie', () => withApp(async (t) => {
  const { owner, id } = await setupShelter(t, { name: 'Przyjęte Schronisko', email: 'przyjete@example.org' });
  assert.ok(t.mails.some((m) => m.to === 'przyjete@example.org' && /zaakceptowane/.test(m.subject)));
  // aktywnego schroniska nie da się odrzucić
  await owner.post(`/admin/schroniska/${id}/odrzuc`);
  assert.equal(shelterCount(t), 1);
  // oczekujące można
  await t.client().post('/rejestracja', { terms: '1', name: 'Spamerskie Schronisko', place: 'spam.example.org', email: 'spam@example.org' });
  const pendingId = t.db.prepare("SELECT id FROM shelters WHERE status = 'pending'").get().id;
  const list = await owner.get('/admin/schroniska');
  assert.match(list.text, /Strona lub adres: spam\.example\.org/);
  const rej = await owner.post(`/admin/schroniska/${pendingId}/odrzuc`);
  assert.match(rej.location, /m=rejected/);
  assert.equal(shelterCount(t), 1);
  assert.equal(t.db.prepare('SELECT COUNT(*) AS n FROM admins WHERE email = ?').get('spam@example.org').n, 0);
}));

// ---------- wersja 1.2: regulamin i szybkie przenoszenie psa ----------
test('regulamin: strona publiczna z kluczowymi zapisami, link w stopce każdej strony', () => withApp(async (t) => {
  const page = await t.client().get('/regulamin');
  assert.equal(page.status, 200);
  for (const re of [/pro bono/, /raz w miesiącu/, /Nie gwarantujemy/, /oficjalny adres e-mail schroniska/, /nie odpowiada WideScope|a nie WideScope/, /widescope\.pl/]) assert.match(page.text, re);
  assert.match((await t.client().get('/')).text, /href="\/regulamin"/);
  assert.match((await t.client().get('/admin/login')).text, /href="\/regulamin"/);
}));

test('rejestracja bez akceptacji regulaminu jest odrzucona i nic nie zapisuje', () => withApp(async (t) => {
  const before = shelterCount(t);
  const res = await t.client().post('/rejestracja', { name: 'Schronisko Bez Zgody', place: 'x.example.org', email: 'z@example.org' });
  assert.match(res.location, /e=terms/);
  assert.equal(shelterCount(t), before);
  assert.equal(t.mails.length, 0);
}));

test('szybkie przenoszenie psa: przycisk na liście klatki, historia spacerów zostaje, obca klatka odrzucona', () => withApp(async (t) => {
  const { admin, slug } = await setupShelter(t);
  const { kennelId } = await addKennelWithDog(admin, '1', { name: 'Wędrowiec' });
  await admin.post('/admin/klatki', { number: '2' });
  const k2 = t.db.prepare("SELECT id FROM kennels WHERE number='2'").get().id;
  const dogId = t.db.prepare('SELECT id FROM dogs').get().id;
  await t.client().post(`/s/${slug}/klatka/1/pies/${dogId}/spacer`);
  const list = (await admin.get(`/admin/klatki/${kennelId}`)).text;
  assert.match(list, new RegExp(`/admin/psy/${dogId}/przenies`));
  assert.match(list, new RegExp(`<option value="${k2}">Klatka 2</option>`));
  assert.doesNotMatch(list, new RegExp(`<option value="${kennelId}">`));
  const r = await admin.post(`/admin/psy/${dogId}/przenies`, { kennel_id: String(k2) });
  assert.equal(r.location, `/admin/klatki/${kennelId}?m=moved`);
  assert.equal(t.db.prepare('SELECT kennel_id FROM dogs').get().kennel_id, k2);
  assert.match((await t.client().get(`/s/${slug}/klatka/2`)).text, /Dziś: 1/);
  assert.doesNotMatch((await t.client().get(`/s/${slug}/klatka/1`)).text, /Wędrowiec/);
  // klatka innego schroniska i brak wyboru nie przenoszą psa
  const other = await setupShelter(t, { name: 'Obce Schronisko', email: 'obce@example.org' });
  await other.admin.post('/admin/klatki', { number: '9' });
  const foreign = t.db.prepare("SELECT id FROM kennels WHERE number='9'").get().id;
  assert.match((await admin.post(`/admin/psy/${dogId}/przenies`, { kennel_id: String(foreign) })).location, /e=kennel/);
  assert.match((await admin.post(`/admin/psy/${dogId}/przenies`, { kennel_id: '' })).location, /e=kennel/);
  assert.equal(t.db.prepare('SELECT kennel_id FROM dogs').get().kennel_id, k2);
  // cudzy admin nie ruszy psa
  assert.equal((await other.admin.post(`/admin/psy/${dogId}/przenies`, { kennel_id: String(foreign) })).status, 404);
}));
