const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');

const LIMIT_PIXELS = 50e6;
const FULL_PX = 900;
const THUMB_PX = 240; // listy pokazują zdjęcia do 96 px; 240 px wystarcza też dla ekranów o podwójnej gęstości

// Miniatura leży obok zdjęcia: "abc.jpg" -> "abc-t.jpg".
const thumbName = (name) => name.replace(/\.jpg$/, '-t.jpg');

const isThumb = (name) => name.endsWith('-t.jpg');

const writeThumb = (input, file) =>
  sharp(input, { limitInputPixels: LIMIT_PIXELS }).rotate().resize({ width: THUMB_PX, height: THUMB_PX, fit: 'cover' }).jpeg({ quality: 75 }).toFile(file);

// Zapisuje zdjęcie (max 900 px) i jego miniaturę; zwraca nazwę pliku zdjęcia.
async function savePhoto(buffer, dir) {
  const meta = await sharp(buffer, { limitInputPixels: LIMIT_PIXELS }).metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw new Error('format');
  const name = `${crypto.randomUUID()}.jpg`;
  try {
    await sharp(buffer, { limitInputPixels: LIMIT_PIXELS }).rotate().resize({ width: FULL_PX, height: FULL_PX, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 80 }).toFile(path.join(dir, name));
    await writeThumb(buffer, path.join(dir, thumbName(name)));
  } catch (err) {
    removePhoto(dir, name);
    throw err;
  }
  return name;
}

function removePhoto(dir, name) {
  if (!name) return;
  for (const n of [name, thumbName(name)]) fs.promises.unlink(path.join(dir, path.basename(n))).catch(() => {});
}

// Zdjęcia wgrane przed wprowadzeniem miniatur dostają miniaturę przy starcie serwera.
async function backfillThumbnails(dir) {
  let made = 0;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.jpg') || isThumb(name) || fs.existsSync(path.join(dir, thumbName(name)))) continue;
    try {
      await writeThumb(path.join(dir, name), path.join(dir, thumbName(name)));
      made++;
    } catch (err) {
      console.error(`Miniatura dla ${name} nie powstała:`, err.message);
    }
  }
  return made;
}

module.exports = { savePhoto, removePhoto, backfillThumbnails, thumbName };
