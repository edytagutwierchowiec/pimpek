const { dayStart } = require('./time');

const LIMIT_MS = 30 * 60 * 1000; // ten sam pies z tego samego urządzenia nie częściej niż co 30 minut
const UNDO_MS = 5 * 60 * 1000; // "Cofnij" przez 5 minut

// Psy schroniska z liczbą spacerów dziś, w ostatnich 3 dniach (dziś + 2 poprzednie) i czasem ostatniego spaceru.
function dogStats(db, shelter, now) {
  const todayStart = dayStart(now, shelter.timezone, 0);
  const days3Start = dayStart(now, shelter.timezone, 2);
  return db
    .prepare(
      `SELECT d.id, d.name, d.info, d.photo, d.no_walk, d.no_walk_reason, d.kennel_id,
              k.number AS kennel_number,
              (SELECT COUNT(*) FROM walks w WHERE w.dog_id = d.id AND w.created_at >= ? AND w.created_at <= ?) AS today,
              (SELECT COUNT(*) FROM walks w WHERE w.dog_id = d.id AND w.created_at >= ? AND w.created_at <= ?) AS days3,
              (SELECT MAX(created_at) FROM walks w WHERE w.dog_id = d.id) AS last_walk
         FROM dogs d JOIN kennels k ON k.id = d.kennel_id
        WHERE d.shelter_id = ?
        ORDER BY d.id`
    )
    .all(todayStart, now, days3Start, now, shelter.id)
    .map((r) => ({ ...r }));
}

// Od psów z 0 spacerów dziś i 0 w 3 dni; remis rozstrzyga najdawniejszy ostatni spacer (brak spaceru = najpierw).
function ranking(stats) {
  return stats
    .filter((s) => !s.no_walk)
    .sort(
      (a, b) =>
        a.today - b.today ||
        a.days3 - b.days3 ||
        (a.last_walk ?? -Infinity) - (b.last_walk ?? -Infinity) ||
        a.id - b.id
    );
}

function recordWalk(db, { dogId, device, now }) {
  const dog = db.prepare('SELECT id, no_walk FROM dogs WHERE id = ?').get(dogId);
  if (!dog) return { ok: false, reason: 'missing' };
  if (dog.no_walk) return { ok: false, reason: 'no_walk' };
  const last = db
    .prepare('SELECT MAX(created_at) AS t FROM walks WHERE dog_id = ? AND device = ?')
    .get(dogId, device);
  if (last.t != null && now - last.t < LIMIT_MS) return { ok: false, reason: 'limit' };
  db.prepare('INSERT INTO walks (dog_id, device, created_at) VALUES (?, ?, ?)').run(dogId, device, now);
  return { ok: true };
}

// Cofa ostatni spacer tego psa zgłoszony z tego urządzenia, jeśli minęło mniej niż 5 minut.
function undoWalk(db, { dogId, device, now }) {
  const w = db
    .prepare('SELECT id, created_at FROM walks WHERE dog_id = ? AND device = ? ORDER BY created_at DESC LIMIT 1')
    .get(dogId, device);
  if (!w || now - w.created_at >= UNDO_MS) return false;
  db.prepare('DELETE FROM walks WHERE id = ?').run(w.id);
  return true;
}

// Zbiór psów, których spacer to urządzenie może jeszcze cofnąć.
function undoable(db, { device, now }) {
  const rows = db
    .prepare('SELECT DISTINCT dog_id FROM walks WHERE device = ? AND created_at > ?')
    .all(device, now - UNDO_MS);
  return new Set(rows.map((r) => r.dog_id));
}

module.exports = { dogStats, ranking, recordWalk, undoWalk, undoable, LIMIT_MS, UNDO_MS };
