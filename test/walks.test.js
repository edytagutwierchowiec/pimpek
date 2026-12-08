const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const walks = require('../src/walks');

const TZ = 'Europe/Warsaw';
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
// Środa 15.07.2026, 12:00 w Warszawie
const NOW = Date.UTC(2026, 6, 15, 10, 0);

function setup() {
  const db = openDb(':memory:');
  const t = NOW;
  const shelter = db.prepare("INSERT INTO shelters (slug,name,timezone,status,created_at) VALUES ('test','Test',?, 'active',?)").run(TZ, t).lastInsertRowid;
  const kennel = db.prepare("INSERT INTO kennels (shelter_id,number,created_at) VALUES (?,'1',?)").run(shelter, t).lastInsertRowid;
  const addDog = (name, noWalk = 0) =>
    Number(db.prepare('INSERT INTO dogs (shelter_id,kennel_id,name,no_walk,created_at) VALUES (?,?,?,?,?)').run(shelter, kennel, name, noWalk, t).lastInsertRowid);
  const addWalkAt = (dogId, at, device = 'x') => db.prepare('INSERT INTO walks (dog_id,device,created_at) VALUES (?,?,?)').run(dogId, device, at);
  return { db, shelter: Number(shelter), addDog, addWalkAt };
}

test('statystyki: dziś liczy tylko spacery od północy lokalnej, 3 dni = dziś + 2 poprzednie', () => {
  const { db, shelter, addDog, addWalkAt } = setup();
  const d = addDog('Burek');
  addWalkAt(d, Date.UTC(2026, 6, 14, 21, 59)); // 14.07 23:59 lokalnie - wczoraj
  addWalkAt(d, Date.UTC(2026, 6, 14, 22, 1)); //  15.07 00:01 lokalnie - dziś
  addWalkAt(d, Date.UTC(2026, 6, 12, 21, 59)); // 12.07 23:59 lokalnie - poza oknem 3 dni
  addWalkAt(d, Date.UTC(2026, 6, 12, 22, 1)); //  13.07 00:01 lokalnie - w oknie 3 dni
  const [s] = walks.dogStats(db, { id: shelter, timezone: TZ }, NOW);
  assert.equal(s.today, 1);
  assert.equal(s.days3, 3);
});

test('ranking: najpierw 0 dziś i 0 w 3 dni, potem rosnąco; remis rozstrzyga najdawniejszy spacer', () => {
  const { db, shelter, addDog, addWalkAt } = setup();
  const nigdy = addDog('Nigdy');
  const wczoraj = addDog('Wczoraj');
  const dawniej = addDog('Dawniej');
  const dwaDzis = addDog('DwaDzis');
  const jedenDzis = addDog('JedenDzis');
  addWalkAt(wczoraj, NOW - 20 * HOUR);
  addWalkAt(dawniej, NOW - 40 * HOUR);
  addWalkAt(dwaDzis, NOW - 1 * HOUR);
  addWalkAt(dwaDzis, NOW - 2 * HOUR);
  addWalkAt(jedenDzis, NOW - 1 * HOUR);
  const names = walks.ranking(walks.dogStats(db, { id: shelter, timezone: TZ }, NOW)).map((r) => r.name);
  // wczoraj/dawniej: 0 dziś, po 1 w 3 dni -> remis, wygrywa ten, który dłużej nie wychodził (Dawniej)
  assert.deepEqual(names, ['Nigdy', 'Dawniej', 'Wczoraj', 'JedenDzis', 'DwaDzis']);
});

test('ranking: psy "nie wyprowadzać" nie trafiają do rankingu', () => {
  const { db, shelter, addDog } = setup();
  addDog('Zdrowy');
  addDog('Chory', 1);
  const names = walks.ranking(walks.dogStats(db, { id: shelter, timezone: TZ }, NOW)).map((r) => r.name);
  assert.deepEqual(names, ['Zdrowy']);
});

test('recordWalk: zapisuje spacer, a drugi z tego samego urządzenia w 30 minut jest odrzucony', () => {
  const { db, addDog } = setup();
  const d = addDog('Burek');
  assert.equal(walks.recordWalk(db, { dogId: d, device: 'tel1', now: NOW }).ok, true);
  const again = walks.recordWalk(db, { dogId: d, device: 'tel1', now: NOW + 29 * MIN });
  assert.deepEqual([again.ok, again.reason], [false, 'limit']);
  assert.equal(walks.recordWalk(db, { dogId: d, device: 'tel1', now: NOW + 31 * MIN }).ok, true);
});

test('recordWalk: inne urządzenie może zgłosić tego samego psa; jedno urządzenie kilka różnych psów', () => {
  const { db, addDog } = setup();
  const a = addDog('A');
  const b = addDog('B');
  assert.equal(walks.recordWalk(db, { dogId: a, device: 'tel1', now: NOW }).ok, true);
  assert.equal(walks.recordWalk(db, { dogId: a, device: 'tel2', now: NOW + MIN }).ok, true);
  assert.equal(walks.recordWalk(db, { dogId: b, device: 'tel1', now: NOW + MIN }).ok, true);
});

test('recordWalk: pies "nie wyprowadzać" i nieistniejący pies są odrzucone', () => {
  const { db, addDog } = setup();
  const chory = addDog('Chory', 1);
  assert.equal(walks.recordWalk(db, { dogId: chory, device: 'x', now: NOW }).reason, 'no_walk');
  assert.equal(walks.recordWalk(db, { dogId: 99999, device: 'x', now: NOW }).reason, 'missing');
});

test('undoWalk: cofnięcie tylko własnego spaceru i tylko do 5 minut', () => {
  const { db, shelter, addDog } = setup();
  const d = addDog('Burek');
  walks.recordWalk(db, { dogId: d, device: 'tel1', now: NOW });
  assert.equal(walks.undoWalk(db, { dogId: d, device: 'tel2', now: NOW + MIN }), false); // cudze urządzenie
  assert.equal(walks.undoWalk(db, { dogId: d, device: 'tel1', now: NOW + 6 * MIN }), false); // za późno
  assert.equal(walks.undoWalk(db, { dogId: d, device: 'tel1', now: NOW + 4 * MIN }), true);
  const [s] = walks.dogStats(db, { id: shelter, timezone: TZ }, NOW + 4 * MIN);
  assert.equal(s.today, 0);
});

test('undoable: lista psów, których spacer to urządzenie może jeszcze cofnąć', () => {
  const { db, addDog } = setup();
  const a = addDog('A');
  const b = addDog('B');
  walks.recordWalk(db, { dogId: a, device: 'tel1', now: NOW });
  walks.recordWalk(db, { dogId: b, device: 'tel1', now: NOW - 10 * MIN });
  const set = walks.undoable(db, { device: 'tel1', now: NOW + MIN });
  assert.deepEqual([...set], [a]);
});
