const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sharp = require('sharp');
const { savePhoto, removePhoto, backfillThumbnails, thumbName } = require('../src/photos');

const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pimpek-foto-'));
const png = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#369' } }).png().toBuffer();

test('thumbName: dopisuje -t przed rozszerzeniem', () => {
  assert.equal(thumbName('abc.jpg'), 'abc-t.jpg');
});

test('savePhoto: zapisuje zdjęcie (max 900 px) i kwadratową miniaturę 240 px', async () => {
  const dir = tmpDir();
  const name = await savePhoto(await png(2000, 1000), dir);
  assert.equal((await sharp(path.join(dir, name)).metadata()).width, 900);
  const t = await sharp(path.join(dir, thumbName(name))).metadata();
  assert.deepEqual([t.width, t.height], [240, 240]);
});

test('savePhoto: plik niebędący obrazem jest odrzucony i nic nie zostaje na dysku', async () => {
  const dir = tmpDir();
  await assert.rejects(savePhoto(Buffer.from('to nie jest obraz'), dir));
  assert.deepEqual(fs.readdirSync(dir), []);
});

test('removePhoto: usuwa zdjęcie razem z miniaturą', async () => {
  const dir = tmpDir();
  const name = await savePhoto(await png(300, 300), dir);
  removePhoto(dir, name);
  await new Promise((r) => setTimeout(r, 100));
  assert.deepEqual(fs.readdirSync(dir), []);
});

test('backfillThumbnails: tworzy brakujące miniatury i nie rusza istniejących', async () => {
  const dir = tmpDir();
  await sharp(await png(600, 600)).jpeg().toFile(path.join(dir, 'stare.jpg'));
  assert.equal(await backfillThumbnails(dir), 1);
  assert.ok(fs.existsSync(path.join(dir, 'stare-t.jpg')));
  assert.equal(await backfillThumbnails(dir), 0);
});
