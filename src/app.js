const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');
const helmet = require('helmet');
const multer = require('multer');
const QRCode = require('qrcode');
const { rateLimit } = require('express-rate-limit');

const auth = require('./auth');
const walks = require('./walks');
const photos = require('./photos');
const v = require('./views');
const { isValidTimezone } = require('./time');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NUMBER_RE = /^[\p{L}\p{N} ._-]{1,20}$/u;
const SESSION_COOKIE = 'ps';
const DEVICE_COOKIE = 'pd';
const YEAR_SEC = 365 * 24 * 3600;

const slugify = (s) =>
  s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'schronisko';

async function verifyTurnstile(secret, token) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    return (await res.json()).success === true;
  } catch (err) {
    console.error('Błąd weryfikacji CAPTCHA:', err.message);
    return false;
  }
}

const text = (value, max) => (typeof value === 'string' ? value.trim() : '').slice(0, max + 1);

function createApp({ db, config, mailer, now = Date.now }) {
  const app = express();
  const photoDir = path.join(config.dataDir, 'uploads');
  fs.mkdirSync(photoDir, { recursive: true });
  const secure = config.secureCookies;

  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', true);

  // CAPTCHA (Cloudflare Turnstile) działa tylko, gdy w .env są oba klucze; wtedy CSP przepuszcza skrypt i ramkę Cloudflare.
  const captchaOn = Boolean(config.turnstileSiteKey && config.turnstileSecret);
  const CF = 'https://challenges.cloudflare.com';
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:'], styleSrc: ["'self'"], scriptSrc: captchaOn ? ["'self'", CF] : ["'self'"],
          frameSrc: captchaOn ? [CF] : ["'none'"],
          objectSrc: ["'none'"], frameAncestors: ["'none'"], formAction: ["'self'"], baseUri: ["'self'"],
        },
      },
      // "no-referrer" (domyślne w helmet) każe przeglądarce wysyłać Origin: null przy własnych formularzach.
      referrerPolicy: { policy: 'same-origin' },
      crossOriginEmbedderPolicy: false,
    })
  );
  if (!config.testing) {
    app.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));
  }
  const loginLimiter = config.testing
    ? (req, res, next) => next()
    : rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false });

  app.use('/static', express.static(path.join(__dirname, '..', 'public'), { maxAge: 0 }));
  app.use('/foto', express.static(photoDir, { maxAge: '7d', index: false, dotfiles: 'ignore' }));

  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    req.cookies = auth.parseCookies(req.headers.cookie);
    next();
  });
  app.use(express.urlencoded({ extended: false, limit: '20kb' }));

  // Ochrona przed zleceniami z obcych stron: jeśli przeglądarka podała Origin, musi to być nasz adres.
  app.use((req, res, next) => {
    if (req.method === 'POST' && req.headers.origin) {
      let ok = false;
      try { ok = new URL(req.headers.origin).host === req.headers.host; } catch { ok = false; }
      if (!ok) console.error(`Odrzucono POST: Origin=${req.headers.origin} Host=${req.headers.host}`);
      if (!ok) return res.status(403).send(v.messagePage('Odrzucono', 'Żądanie z innej strony zostało odrzucone.'));
    }
    next();
  });

  const redirect = (res, to, params = {}, status = 302) => {
    const qs = new URLSearchParams(params).toString();
    res.redirect(status, qs ? `${to}?${qs}` : to);
  };
  const notFound = (res) => res.status(404).send(v.messagePage('Nie znaleziono', 'Tej strony nie ma.'));

  // ---------- Strona główna i rejestracja ----------
  app.get('/', (req, res) => res.send(v.landingPage({ q: req.query, captchaSiteKey: captchaOn ? config.turnstileSiteKey : '' })));

  app.get('/regulamin', (req, res) => res.send(v.termsPage()));

  async function sendLoginLink(email) {
    const token = auth.createLoginToken(db, email, now());
    try {
      await mailer.send({
        to: email,
        subject: 'PIMPEK – link do logowania',
        text: `Cześć!\n\nKliknij, aby się zalogować do PIMPKA (link działa 15 minut i tylko raz):\n${config.baseUrl}/admin/verify?token=${token}\n\nJeśli to nie Ty, zignoruj tę wiadomość.`,
      });
    } catch (err) {
      console.error('Błąd wysyłki maila:', err.message);
    }
  }

  const isOwnerEmail = (email) => config.superadminEmail && email === config.superadminEmail;

  app.post('/rejestracja', loginLimiter, async (req, res) => {
    const name = text(req.body.name, 80);
    const email = text(req.body.email, 120).toLowerCase();
    const place = text(req.body.place, 200);
    const sentPage = () => res.send(v.messagePage('Sprawdź skrzynkę', 'Jeśli adres jest poprawny, wysłaliśmy na niego link potwierdzający. Kliknij go, aby dokończyć rejestrację.'));
    // Pole-pułapka: człowiek go nie widzi, bot wypełnia. Odpowiadamy jak zwykle, ale nic nie zapisujemy ani nie wysyłamy.
    if (typeof req.body.homepage === 'string' && req.body.homepage !== '') return sentPage();
    if (name.length < 3 || name.length > 80) return redirect(res, '/', { e: 'name_shelter' });
    if (place.length < 3 || place.length > 200) return redirect(res, '/', { e: 'place' });
    if (!EMAIL_RE.test(email) || email.length > 120) return redirect(res, '/', { e: 'email' });
    if (req.body.terms !== '1') return redirect(res, '/', { e: 'terms' });
    if (captchaOn) {
      const verify = config.captchaVerify || verifyTurnstile;
      if (!(await verify(config.turnstileSecret, req.body['cf-turnstile-response']))) return redirect(res, '/', { e: 'captcha' });
    }
    const taken = db.prepare('SELECT 1 FROM admins WHERE email = ?').get(email) || isOwnerEmail(email);
    if (!taken) {
      let slug = slugify(name);
      for (let i = 2; db.prepare('SELECT 1 FROM shelters WHERE slug = ?').get(slug); i++) slug = `${slugify(name).slice(0, 36)}-${i}`;
      const t = now();
      const sid = db.prepare('INSERT INTO shelters (slug, name, place, timezone, status, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(slug, name, place, config.defaultTimezone, 'pending', t).lastInsertRowid;
      db.prepare('INSERT INTO admins (shelter_id, email, created_at) VALUES (?, ?, ?)').run(sid, email, t);
      if (config.requireApproval && config.superadminEmail) {
        try {
          await mailer.send({ to: config.superadminEmail, subject: 'PIMPEK – nowe schronisko czeka na akceptację', text: `Nowe schronisko: ${name}\nStrona lub adres: ${place}\nAdmin: ${email}\nAkceptacja: ${config.baseUrl}/admin/schroniska` });
        } catch (err) { console.error('Błąd wysyłki maila:', err.message); }
      }
      await sendLoginLink(email);
    }
    // Ta sama odpowiedź niezależnie od tego, czy adres już istnieje.
    sentPage();
  });

  // ---------- Strony publiczne schroniska ----------
  const publicShelter = (req, res, next) => {
    const shelter = db.prepare("SELECT id, slug, name, timezone FROM shelters WHERE slug = ? AND status = 'active'").get(req.params.slug);
    if (!shelter) return notFound(res);
    req.shelter = { ...shelter };
    // Anonimowy identyfikator urządzenia (tylko do limitu i cofania; bez żadnych danych osobowych).
    let device = req.cookies[DEVICE_COOKIE];
    if (!device || !/^[a-f0-9]{32}$/.test(device)) {
      device = crypto.randomBytes(16).toString('hex');
      res.append('Set-Cookie', auth.cookieString(DEVICE_COOKIE, device, { maxAgeSec: YEAR_SEC, secure }));
    }
    req.device = auth.sha256(device);
    next();
  };

  const loadKennel = (req, res, next) => {
    const kennel = db.prepare('SELECT id, number FROM kennels WHERE shelter_id = ? AND number = ?').get(req.shelter.id, req.params.number);
    if (!kennel) return notFound(res);
    req.kennel = { ...kennel };
    next();
  };

  app.get('/s/:slug', publicShelter, (req, res) => redirect(res, `/s/${encodeURIComponent(req.shelter.slug)}/ranking`));

  app.get('/s/:slug/klatka/:number', publicShelter, loadKennel, (req, res) => {
    const stats = walks.dogStats(db, req.shelter, now()).filter((d) => d.kennel_id === req.kennel.id);
    res.send(v.kennelPage({ shelter: req.shelter, kennel: req.kennel, dogs: stats, undoSet: walks.undoable(db, { device: req.device, now: now() }), q: req.query }));
  });

  app.post('/s/:slug/klatka/:number/pies/:dogId/spacer', publicShelter, loadKennel, (req, res) => {
    const dog = db.prepare('SELECT id FROM dogs WHERE id = ? AND kennel_id = ?').get(Number(req.params.dogId), req.kennel.id);
    if (!dog) return notFound(res);
    const r = walks.recordWalk(db, { dogId: dog.id, device: req.device, now: now() });
    const back = `/s/${encodeURIComponent(req.shelter.slug)}/klatka/${encodeURIComponent(req.kennel.number)}`;
    const m = r.ok ? 'walked' : r.reason === 'no_walk' ? 'nowalk' : r.reason;
    res.redirect(303, `${back}?m=${m}&d=${dog.id}#pies-${dog.id}`);
  });

  app.post('/s/:slug/klatka/:number/pies/:dogId/cofnij', publicShelter, loadKennel, (req, res) => {
    const dog = db.prepare('SELECT id FROM dogs WHERE id = ? AND kennel_id = ?').get(Number(req.params.dogId), req.kennel.id);
    if (!dog) return notFound(res);
    const done = walks.undoWalk(db, { dogId: dog.id, device: req.device, now: now() });
    const back = `/s/${encodeURIComponent(req.shelter.slug)}/klatka/${encodeURIComponent(req.kennel.number)}`;
    res.redirect(303, `${back}${done ? `?m=undone&d=${dog.id}` : ''}#pies-${dog.id}`);
  });

  const rankingRows = (shelter) => walks.ranking(walks.dogStats(db, shelter, now()));

  app.get('/s/:slug/ranking', publicShelter, (req, res) => res.send(v.rankingPage({ shelter: req.shelter, rows: rankingRows(req.shelter) })));
  app.get('/s/:slug/instrukcja', publicShelter, (req, res) => res.send(v.instructionPage({ shelter: req.shelter })));

  // ---------- Logowanie ----------
  app.get('/admin/login', (req, res) => res.send(v.loginPage({ q: req.query })));

  app.post('/admin/login', loginLimiter, async (req, res) => {
    const email = text(req.body.email, 120).toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 120) return redirect(res, '/admin/login', { e: 'email' });
    const known = db.prepare('SELECT 1 FROM admins WHERE email = ?').get(email) || isOwnerEmail(email);
    if (known) await sendLoginLink(email);
    res.send(v.loginPage({ q: {}, sent: true }));
  });

  app.get('/admin/verify', (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    res.send(v.verifyPage({ token }));
  });

  app.post('/admin/verify', loginLimiter, (req, res) => {
    const email = auth.consumeLoginToken(db, req.body.token, now());
    const sub = email ? identityFor(email) : null;
    if (!sub) return res.status(400).send(v.messagePage('Link nie działa', 'Link jest nieprawidłowy, wygasł albo został już użyty. Poproś o nowy na stronie logowania.'));
    if (sub !== 'super') {
      const admin = db.prepare('SELECT shelter_id FROM admins WHERE id = ?').get(Number(sub.slice(2)));
      if (!config.requireApproval) db.prepare("UPDATE shelters SET status = 'active' WHERE id = ? AND status = 'pending'").run(admin.shelter_id);
    }
    res.append('Set-Cookie', auth.cookieString(SESSION_COOKIE, auth.signSession(config.sessionSecret, sub, now()), { maxAgeSec: auth.SESSION_TTL_MS / 1000, secure }));
    res.redirect(302, '/admin');
  });

  function identityFor(email) {
    if (isOwnerEmail(email)) return 'super';
    const a = db.prepare('SELECT id FROM admins WHERE email = ?').get(email);
    return a ? `a:${a.id}` : null;
  }

  app.post('/admin/logout', (req, res) => {
    res.append('Set-Cookie', auth.cookieString(SESSION_COOKIE, '', { maxAgeSec: 0, secure }));
    res.redirect(302, '/');
  });

  // ---------- Panel: dostęp ----------
  const requireLogin = (req, res, next) => {
    const sub = auth.readSession(config.sessionSecret, req.cookies[SESSION_COOKIE], now());
    if (sub === 'super') { req.isSuper = true; return next(); }
    const admin = sub && sub.startsWith('a:') ? db.prepare('SELECT id, email, shelter_id FROM admins WHERE id = ?').get(Number(sub.slice(2))) : null;
    if (!admin) return res.redirect(302, '/admin/login');
    req.admin = { ...admin };
    req.shelter = { ...db.prepare('SELECT id, slug, name, timezone, status FROM shelters WHERE id = ?').get(admin.shelter_id) };
    next();
  };

  // Panel schroniska: zalogowany admin aktywnego schroniska.
  const requireShelterAdmin = [
    requireLogin,
    (req, res, next) => {
      if (req.isSuper) return res.redirect(302, '/admin/schroniska');
      if (req.shelter.status !== 'active') return res.send(v.pendingPage());
      next();
    },
  ];

  const requireSuper = [requireLogin, (req, res, next) => (req.isSuper ? next() : notFound(res))];

  app.get('/admin', ...requireShelterAdmin, (req, res) => {
    const kennels = db
      .prepare('SELECT k.id, k.number, (SELECT COUNT(*) FROM dogs d WHERE d.kennel_id = k.id) AS dog_count FROM kennels k WHERE k.shelter_id = ? ORDER BY k.id')
      .all(req.shelter.id)
      .map((k) => ({ ...k }));
    kennels.sort((a, b) => a.number.localeCompare(b.number, 'pl', { numeric: true }));
    res.send(v.dashboardPage({ shelter: req.shelter, kennels, q: req.query }));
  });

  // ---------- Klatki ----------
  const ownKennel = (req, res, next) => {
    const k = db.prepare('SELECT id, number FROM kennels WHERE id = ? AND shelter_id = ?').get(Number(req.params.id), req.shelter.id);
    if (!k) return notFound(res);
    req.kennel = { ...k };
    next();
  };

  app.post('/admin/klatki', ...requireShelterAdmin, (req, res) => {
    const number = text(req.body.number, 20);
    if (!NUMBER_RE.test(number)) return redirect(res, '/admin', { e: 'number' });
    if (db.prepare('SELECT 1 FROM kennels WHERE shelter_id = ? AND number = ?').get(req.shelter.id, number)) return redirect(res, '/admin', { e: 'duplicate' });
    db.prepare('INSERT INTO kennels (shelter_id, number, created_at) VALUES (?, ?, ?)').run(req.shelter.id, number, now());
    redirect(res, '/admin', { m: 'saved' });
  });

  app.get('/admin/klatki/:id', ...requireShelterAdmin, ownKennel, (req, res) => {
    const dogs = db.prepare('SELECT id, name, photo, no_walk FROM dogs WHERE kennel_id = ? ORDER BY name').all(req.kennel.id).map((d) => ({ ...d }));
    res.send(v.kennelAdminPage({ shelter: req.shelter, kennel: req.kennel, dogs, kennels: shelterKennels(req.shelter.id), q: req.query }));
  });

  app.post('/admin/klatki/:id/usun', ...requireShelterAdmin, ownKennel, (req, res) => {
    if (db.prepare('SELECT 1 FROM dogs WHERE kennel_id = ?').get(req.kennel.id)) return redirect(res, `/admin/klatki/${req.kennel.id}`, { e: 'notempty' });
    db.prepare('DELETE FROM kennels WHERE id = ?').run(req.kennel.id);
    redirect(res, '/admin', { m: 'deleted' });
  });

  const kennelUrl = (shelter, kennel) => `${config.baseUrl}/s/${encodeURIComponent(shelter.slug)}/klatka/${encodeURIComponent(kennel.number)}`;
  const qrOptions = { errorCorrectionLevel: 'M', margin: 1 };

  app.get('/admin/klatki/:id/qr', ...requireShelterAdmin, ownKennel, async (req, res) => {
    const url = kennelUrl(req.shelter, req.kennel);
    res.send(v.printPage({
      title: `Kod QR – klatka ${req.kennel.number}`, big: `Klatka ${req.kennel.number}`,
      lines: ['Zeskanuj kod, zobacz psy i kliknij, kogo bierzesz na spacer'],
      qrSvg: await QRCode.toString(url, { ...qrOptions, type: 'svg' }),
      pngHref: `/admin/klatki/${req.kennel.id}/qr.png`, backHref: `/admin/klatki/${req.kennel.id}`, url,
    }));
  });

  app.get('/admin/klatki/:id/qr.png', ...requireShelterAdmin, ownKennel, async (req, res) => {
    const png = await QRCode.toBuffer(kennelUrl(req.shelter, req.kennel), { ...qrOptions, width: 900, margin: 2 });
    res.set({ 'Content-Type': 'image/png', 'Content-Disposition': `attachment; filename="klatka-${req.kennel.id}-qr.png"` }).send(png);
  });

  app.get('/admin/instrukcja', ...requireShelterAdmin, async (req, res) => {
    const url = `${config.baseUrl}/s/${encodeURIComponent(req.shelter.slug)}/instrukcja`;
    res.send(v.printPage({
      title: 'Kod QR – instrukcja', big: 'Weź psa na spacer!',
      lines: ['Zeskanuj kod: instrukcja i ranking psów, które potrzebują spaceru najbardziej'],
      qrSvg: await QRCode.toString(url, { ...qrOptions, type: 'svg' }),
      pngHref: '/admin/instrukcja.png', backHref: '/admin', url,
    }));
  });

  app.get('/admin/instrukcja.png', ...requireShelterAdmin, async (req, res) => {
    const png = await QRCode.toBuffer(`${config.baseUrl}/s/${encodeURIComponent(req.shelter.slug)}/instrukcja`, { ...qrOptions, width: 900, margin: 2 });
    res.set({ 'Content-Type': 'image/png', 'Content-Disposition': 'attachment; filename="instrukcja-qr.png"' }).send(png);
  });

  // ---------- Psy ----------
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1, fields: 12, fieldSize: 4096 } });
  const parseUpload = (req, res, next) => upload.single('photo')(req, res, (err) => {
    if (err) return redirect(res, req.originalUrl.split('?')[0].replace(/\/(psy)$/, ''), { e: 'photo' });
    next();
  });

  const savePhoto = (file) => photos.savePhoto(file.buffer, photoDir);
  const removePhoto = (name) => photos.removePhoto(photoDir, name);

  // Wspólna walidacja pól psa; zwraca { error } albo { fields }.
  function dogFields(body) {
    const name = text(body.name, 60);
    const info = text(body.info, 500);
    const reason = text(body.no_walk_reason, 200);
    if (!name || name.length > 60) return { error: 'name' };
    if (info.length > 500 || reason.length > 200) return { error: 'text' };
    return { fields: { name, info, no_walk: body.no_walk === '1' ? 1 : 0, no_walk_reason: reason } };
  }

  app.post('/admin/klatki/:id/psy', ...requireShelterAdmin, ownKennel, parseUpload, async (req, res) => {
    const back = `/admin/klatki/${req.kennel.id}`;
    const { error, fields } = dogFields(req.body || {});
    if (error) return redirect(res, back, { e: error });
    let photo = null;
    if (req.file) {
      try { photo = await savePhoto(req.file); } catch { return redirect(res, back, { e: 'photo' }); }
    }
    db.prepare('INSERT INTO dogs (shelter_id, kennel_id, name, info, photo, no_walk, no_walk_reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(req.shelter.id, req.kennel.id, fields.name, fields.info, photo, fields.no_walk, fields.no_walk_reason, now());
    redirect(res, back, { m: 'saved' });
  });

  const ownDog = (req, res, next) => {
    const d = db.prepare('SELECT id, kennel_id, name, info, photo, no_walk, no_walk_reason FROM dogs WHERE id = ? AND shelter_id = ?').get(Number(req.params.id), req.shelter.id);
    if (!d) return notFound(res);
    req.dog = { ...d };
    next();
  };

  const shelterKennels = (shelterId) => db.prepare('SELECT id, number FROM kennels WHERE shelter_id = ?').all(shelterId).map((k) => ({ ...k })).sort((a, b) => a.number.localeCompare(b.number, 'pl', { numeric: true }));

  app.get('/admin/psy/:id', ...requireShelterAdmin, ownDog, (req, res) => {
    res.send(v.dogAdminPage({ shelter: req.shelter, dog: req.dog, kennels: shelterKennels(req.shelter.id), q: req.query }));
  });

  app.post('/admin/psy/:id', ...requireShelterAdmin, ownDog, parseUpload, async (req, res) => {
    const back = `/admin/psy/${req.dog.id}`;
    const { error, fields } = dogFields(req.body || {});
    if (error) return redirect(res, back, { e: error });
    const kennel = db.prepare('SELECT id FROM kennels WHERE id = ? AND shelter_id = ?').get(Number(req.body.kennel_id ?? req.dog.kennel_id), req.shelter.id);
    if (!kennel) return redirect(res, back, { e: 'kennel' });
    let photo = req.dog.photo;
    if (req.file) {
      try { photo = await savePhoto(req.file); } catch { return redirect(res, back, { e: 'photo' }); }
      removePhoto(req.dog.photo);
    }
    db.prepare('UPDATE dogs SET kennel_id = ?, name = ?, info = ?, photo = ?, no_walk = ?, no_walk_reason = ? WHERE id = ?')
      .run(kennel.id, fields.name, fields.info, photo, fields.no_walk, fields.no_walk ? fields.no_walk_reason : '', req.dog.id);
    redirect(res, back, { m: 'saved' });
  });

  // Szybkie przeniesienie psa do innej klatki z listy klatki; pies zostaje ten sam (spacery, zdjęcie, opis).
  app.post('/admin/psy/:id/przenies', ...requireShelterAdmin, ownDog, (req, res) => {
    const back = `/admin/klatki/${req.dog.kennel_id}`;
    const kennel = db.prepare('SELECT id FROM kennels WHERE id = ? AND shelter_id = ?').get(Number(req.body.kennel_id), req.shelter.id);
    if (!kennel) return redirect(res, back, { e: 'kennel' });
    db.prepare('UPDATE dogs SET kennel_id = ? WHERE id = ?').run(kennel.id, req.dog.id);
    redirect(res, back, { m: 'moved' });
  });

  app.post('/admin/psy/:id/usun',...requireShelterAdmin, ownDog, (req, res) => {
    db.prepare('DELETE FROM dogs WHERE id = ?').run(req.dog.id);
    removePhoto(req.dog.photo);
    redirect(res, `/admin/klatki/${req.dog.kennel_id}`, { m: 'deleted' });
  });

  app.get('/admin/nie-wyprowadzac', ...requireShelterAdmin, (req, res) => {
    const dogs = db
      .prepare('SELECT d.id, d.name, d.photo, d.no_walk_reason, k.number AS kennel_number FROM dogs d JOIN kennels k ON k.id = d.kennel_id WHERE d.shelter_id = ? AND d.no_walk = 1 ORDER BY d.name')
      .all(req.shelter.id)
      .map((d) => ({ ...d }));
    res.send(v.noWalkPage({ shelter: req.shelter, dogs, q: req.query }));
  });

  app.post('/admin/psy/:id/zdejmij-flage', ...requireShelterAdmin, ownDog, (req, res) => {
    db.prepare("UPDATE dogs SET no_walk = 0, no_walk_reason = '' WHERE id = ?").run(req.dog.id);
    redirect(res, '/admin/nie-wyprowadzac', { m: 'saved' });
  });

  app.get('/admin/ranking', ...requireShelterAdmin, (req, res) => {
    res.send(v.adminRankingPage({ shelter: req.shelter, rows: rankingRows(req.shelter) }));
  });

  // ---------- Admini schroniska ----------
  app.get('/admin/admini', ...requireShelterAdmin, (req, res) => {
    const admins = db.prepare('SELECT id, email FROM admins WHERE shelter_id = ? ORDER BY id').all(req.shelter.id).map((a) => ({ ...a }));
    res.send(v.adminsPage({ shelter: req.shelter, admins, me: req.admin.id, q: req.query }));
  });

  app.post('/admin/admini', ...requireShelterAdmin, async (req, res) => {
    const email = text(req.body.email, 120).toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 120) return redirect(res, '/admin/admini', { e: 'email' });
    if (db.prepare('SELECT 1 FROM admins WHERE email = ?').get(email) || isOwnerEmail(email)) return redirect(res, '/admin/admini', { e: 'exists' });
    db.prepare('INSERT INTO admins (shelter_id, email, created_at) VALUES (?, ?, ?)').run(req.shelter.id, email, now());
    await sendLoginLink(email);
    redirect(res, '/admin/admini', { m: 'invited' });
  });

  app.post('/admin/admini/:id/usun', ...requireShelterAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (id === req.admin.id) return redirect(res, '/admin/admini', { e: 'self' });
    db.prepare('DELETE FROM admins WHERE id = ? AND shelter_id = ?').run(id, req.shelter.id);
    redirect(res, '/admin/admini', { m: 'deleted' });
  });

  // ---------- Właściciel usługi ----------
  app.get('/admin/schroniska', ...requireSuper, (req, res) => {
    const shelters = db
      .prepare("SELECT s.id, s.slug, s.name, s.place, s.status, (SELECT group_concat(email, ', ') FROM admins a WHERE a.shelter_id = s.id) AS admin_emails FROM shelters s ORDER BY s.status DESC, s.id DESC")
      .all()
      .map((s) => ({ ...s }));
    res.send(v.sheltersPage({ shelters, q: req.query }));
  });

  app.post('/admin/schroniska/:id/akceptuj', ...requireSuper, async (req, res) => {
    const id = Number(req.params.id);
    const shelter = db.prepare('SELECT name, status FROM shelters WHERE id = ?').get(id);
    if (!shelter) return redirect(res, '/admin/schroniska', { m: 'missing' });
    db.prepare("UPDATE shelters SET status = 'active' WHERE id = ?").run(id);
    if (shelter.status !== 'active') {
      for (const a of db.prepare('SELECT email FROM admins WHERE shelter_id = ?').all(id)) {
        try {
          await mailer.send({ to: a.email, subject: 'PIMPEK – schronisko zaakceptowane', text: `Cześć!\n\nSchronisko „${shelter.name}” zostało zaakceptowane. Możesz już dodawać klatki i psy.\nZaloguj się (link do logowania przyjdzie mailem): ${config.baseUrl}/admin/login` });
        } catch (err) { console.error('Błąd wysyłki maila:', err.message); }
      }
    }
    redirect(res, '/admin/schroniska', { m: 'approved' });
  });

  // Odrzucenie dotyczy tylko zgłoszeń czekających na akceptację (aktywnego schroniska nie da się tu skasować).
  app.post('/admin/schroniska/:id/odrzuc', ...requireSuper, (req, res) => {
    const r = db.prepare("DELETE FROM shelters WHERE id = ? AND status = 'pending'").run(Number(req.params.id));
    redirect(res, '/admin/schroniska', r.changes ? { m: 'rejected' } : { m: 'missing' });
  });

  app.use((req, res) => notFound(res));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('Błąd:', err.message);
    res.status(500).send(v.messagePage('Coś poszło nie tak', 'Spróbuj ponownie za chwilę.'));
  });

  return app;
}

module.exports = { createApp };
