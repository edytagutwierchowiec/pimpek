// Tryb demo: wymyślone dane (schronisko, klatki, psy, spacery; zdjęcia z scripts/demo-photos, źródła w CREDITS.md) w osobnym folderze data-demo/
// i link do panelu admina w konsoli. Uruchom: npm run demo
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createLoginToken } = require('../src/auth');

process.env.DATA_DIR = path.join(__dirname, '..', 'data-demo');
process.env.PORT = process.env.PORT || '3000';
process.env.BASE_URL = `http://localhost:${process.env.PORT}`;
process.env.SUPERADMIN_EMAIL = '';
process.env.REQUIRE_APPROVAL = 'false';

fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(process.env.DATA_DIR, 'uploads'), { recursive: true });

const DOGS = [
  ['1', 'Burek', 'Spokojny, 3 lata, lubi długie spacery.', '#c98b4a', 0, 3],
  ['1', 'Luna', 'Nieśmiała, 2 lata, ciągnie na smyczy.', '#a85d3c', 0, 1],
  ['2', 'Reksio', 'Po zabiegu, spacery wstrzymane.', '#7a8b99', 1, 0],
  ['3', 'Azor', 'Duży, silny, dla doświadczonych opiekunów.', '#5b4a3a', 0, 0],
  ['3', 'Mruczek', '5 lat, kocha ludzi.', '#d9c7a3', 0, 0],
  ['4', 'Fila', 'Młoda, energiczna, uwielbia piłkę.', '#8a6d9b', 0, 2],
];

(async () => {
  const db = openDb(path.join(process.env.DATA_DIR, 'pimpek.db'));
  const t = Date.now();
  const sid = db.prepare("INSERT INTO shelters (slug, name, timezone, status, created_at) VALUES ('demo', 'Schronisko Demo', 'Europe/Warsaw', 'active', ?)").run(t).lastInsertRowid;
  db.prepare('INSERT INTO admins (shelter_id, email, created_at) VALUES (?, ?, ?)').run(sid, 'demo@example.org', t);
  const kennels = {};
  for (const [number, name, info, color, noWalk, walkCount] of DOGS) {
    if (!kennels[number]) kennels[number] = db.prepare('INSERT INTO kennels (shelter_id, number, created_at) VALUES (?, ?, ?)').run(sid, number, t).lastInsertRowid;
    const photo = `${name.toLowerCase()}.jpg`;
    fs.copyFileSync(path.join(__dirname, 'demo-photos', photo), path.join(process.env.DATA_DIR, 'uploads', photo));
    const dogId = db.prepare('INSERT INTO dogs (shelter_id, kennel_id, name, info, photo, no_walk, no_walk_reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(sid, kennels[number], name, info, photo, noWalk, noWalk ? 'Po zabiegu, do odwołania' : '', t).lastInsertRowid;
    for (let i = 0; i < walkCount; i++) db.prepare('INSERT INTO walks (dog_id, device, created_at) VALUES (?, ?, ?)').run(dogId, `demo${i}`, t - (i + 1) * 40 * 60 * 1000);
  }
  const token = createLoginToken(db, 'demo@example.org', t);
  db.close();
  const base = process.env.BASE_URL;
  console.log('\n=== PIMPEK – DEMO (dane wymyślone) ===');
  console.log(`Klatka 1:        ${base}/s/demo/klatka/1`);
  console.log(`Ranking:         ${base}/s/demo/ranking`);
  console.log(`Instrukcja:      ${base}/s/demo/instrukcja`);
  console.log(`Panel admina:    ${base}/admin/verify?token=${token}   (link ważny 15 minut, potem kliknij „Zaloguj mnie”)`);
  console.log('Zatrzymanie: Ctrl+C\n');
  require('../server.js');
})();
