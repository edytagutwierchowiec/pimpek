// Zrzuty ekranów do sekcji „Jak to działa”: uruchamia aplikację na wymyślonych danych i fotografuje strony przez Edge (headless).
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const P = 'C:/Users/Edyta/Documents/WIDESCOPE/widescope-agency/apps/pimpek';
const SCR = __dirname;
const req = require('node:module').createRequire(P + '/package.json');
const sharp = req('sharp');
const { openDb } = req('./src/db');
const { createApp } = req('./src/app');
const { createLoginToken } = req('./src/auth');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 3111;
const BASE = `http://localhost:${PORT}`;

const dataDir = path.join(SCR, 'data');
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
const config = {
  port: PORT, baseUrl: BASE, dataDir, sessionSecret: 'x'.repeat(40), superadminEmail: 'wlasciciel@example.org',
  requireApproval: true, defaultTimezone: 'Europe/Warsaw', mailFrom: '', trustProxy: false, secureCookies: false, testing: true,
};
const db = openDb(':memory:');
const { processPhoto } = (() => { try { return req('./src/photos'); } catch { return {}; } })();
const DOGS = [
  ['1', 'Burek', 'Spokojny, 3 lata, lubi długie spacery.', 0, 3],
  ['1', 'Luna', 'Nieśmiała, 2 lata, ciągnie na smyczy.', 0, 1],
  ['2', 'Reksio', 'Po zabiegu, spacery wstrzymane.', 1, 0],
  ['3', 'Azor', 'Duży, silny, dla doświadczonych opiekunów.', 0, 0],
  ['3', 'Mruczek', '5 lat, kocha ludzi.', 0, 0],
  ['4', 'Fila', 'Młoda, energiczna, uwielbia piłkę.', 0, 2],
];
const t = Date.now();
const sid = db.prepare("INSERT INTO shelters (slug, name, place, timezone, status, created_at) VALUES ('demo', 'Schronisko Demo', 'schronisko-demo.example.org', 'Europe/Warsaw', 'active', ?)").run(t).lastInsertRowid;
db.prepare('INSERT INTO admins (shelter_id, email, created_at) VALUES (?, ?, ?)').run(sid, 'demo@example.org', t);
const pid = db.prepare("INSERT INTO shelters (slug, name, place, timezone, status, created_at) VALUES ('nadzieja', 'Schronisko Nadzieja', 'nadzieja.example.org', 'Europe/Warsaw', 'pending', ?)").run(t).lastInsertRowid;
db.prepare('INSERT INTO admins (shelter_id, email, created_at) VALUES (?, ?, ?)').run(pid, 'nowa@example.org', t);
const kennels = {};
for (const [number, name, info, noWalk, walkCount] of DOGS) {
  if (!kennels[number]) kennels[number] = db.prepare('INSERT INTO kennels (shelter_id, number, created_at) VALUES (?, ?, ?)').run(sid, number, t).lastInsertRowid;
  const photo = `${name.toLowerCase()}.jpg`;
  fs.copyFileSync(`${P}/scripts/demo-photos/${photo}`, path.join(dataDir, 'uploads', photo));
  fs.copyFileSync(`${P}/data-demo/uploads/${name.toLowerCase()}-t.jpg`, path.join(dataDir, 'uploads', `${name.toLowerCase()}-t.jpg`));
  const dogId = db.prepare('INSERT INTO dogs (shelter_id, kennel_id, name, info, photo, no_walk, no_walk_reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(sid, kennels[number], name, info, photo, noWalk, noWalk ? 'Po zabiegu, do odwołania' : '', t).lastInsertRowid;
  for (let i = 0; i < walkCount; i++) db.prepare('INSERT INTO walks (dog_id, device, created_at) VALUES (?, ?, ?)').run(dogId, `d${i}`, t - (i + 1) * 40 * 60 * 1000);
}

async function login(email) {
  const token = createLoginToken(db, email, Date.now());
  const r = await fetch(`${BASE}/admin/verify`, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token }) });
  return r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

async function shoot(html, name, width, height) {
  const f = path.join(SCR, `${name}.html`);
  const out = path.join(SCR, `${name}-raw.png`);
  const mime = { '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png' };
  html = html.replace('<link rel="stylesheet" href="/static/style.css">', () => '<style>' + fs.readFileSync(P + '/public/style.css', 'utf8') + '</style>')
    .replace(/src="\/(static|foto)\/([^"]+)"/g, (m, kind, file) => {
      const p = kind === 'static' ? P + '/public/' + file : path.join(dataDir, 'uploads', file);
      return fs.existsSync(p) ? 'src="data:' + mime[path.extname(p)] + ';base64,' + fs.readFileSync(p).toString('base64') + '"' : m;
    });
  if (width < 500) {
    const esc = html.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    html = `<!doctype html><body style="margin:0"><iframe srcdoc="${esc}" width="${width}" height="${height}" style="border:0"></iframe></body>`;
    width = 500;
  }
  fs.writeFileSync(f, html);
  await new Promise((resolve) => { const c = spawn(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${path.join(SCR, 'edge')}`, '--force-device-scale-factor=2',
    `--window-size=${width},${height}`, `--screenshot=${out}`, 'file:///' + f.replace(/\\/g, '/')], { stdio: 'ignore' }); const k = setTimeout(() => c.kill(), 60000); c.on('exit', () => { clearTimeout(k); resolve(); }); });
  for (let i = 0; i < 60 && !fs.existsSync(out); i++) await new Promise((r) => setTimeout(r, 500));
  await new Promise((r) => setTimeout(r, 800));
  return out;
}

// Przycina biały dół i/lub ogranicza wysokość (w pikselach CSS, zrzut jest w skali 2×).
async function finish(raw, outName, maxCssH) {
  const { data, info } = await sharp(raw).raw().toBuffer({ resolveWithObject: true });
  let last = info.height - 1;
  const bpp = info.channels;
  for (; last > 0; last--) {
    let ink = false;
    for (let x = 0; x < info.width; x++) { const i = (last * info.width + x) * bpp; if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) { ink = true; break; } }
    if (ink) break;
  }
  const h = Math.min(last + 24, maxCssH ? maxCssH * 2 : info.height, info.height);
  const dest = path.join(P, 'public', 'jak', outName);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await sharp(raw).extract({ left: 0, top: 0, width: outName.match(/[56]/) ? 780 : info.width, height: h }).png({ palette: true, quality: 90 }).toFile(dest);
  console.log(outName, info.width, h, fs.statSync(dest).size);
}

(async () => {
  const app = createApp({ db, config, mailer: { async send() {} }, now: Date.now });
  const server = await new Promise((r) => { const s = app.listen(PORT, () => r(s)); });
  try {
    const get = async (url, cookie = '') => (await fetch(BASE + url, { headers: { cookie } })).text();
    const adminCookie = await login('demo@example.org');
    const pendingCookie = await login('nowa@example.org');

    // 1: formularz jest w stronie na żywo (nie obrazek) – pomijamy
    const land = await get('/');
    // 2: czeka na akceptację
    await finish(await shoot(await get('/admin', pendingCookie), 'k2', 520, 600), 'krok-2.png', 0);
    // 3: panel
    await finish(await shoot(await get('/admin', adminCookie), 'k3', 520, 900), 'krok-3.png', 540);
    // 4: karta QR
    await finish(await shoot(await get('/admin/klatki/1/qr', adminCookie), 'k4', 520, 1000), 'krok-4.png', 678);
    // 5, 6: telefon
    await finish(await shoot(await get('/s/demo/klatka/1'), 'k5', 390, 1100), 'krok-5.png', 520);
    await finish(await shoot(await get('/s/demo/ranking'), 'k6', 390, 1100), 'krok-6.png', 686);
    // podgląd całej strony głównej
    fs.writeFileSync(path.join(SCR, 'podglad-landing.html'), land);
  } finally { server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
