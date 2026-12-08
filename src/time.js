// Granice dni w strefie czasowej schroniska ("dziś" i "3 dni" liczone lokalnie, nie wg serwera).

function offsetAt(ts, tz) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(f.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(ts / 1000) * 1000;
}

function localDate(ts, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day };
}

// Początek (północ czasu lokalnego) dnia, który był daysBack dni temu, jako znacznik czasu w ms.
function dayStart(ts, tz, daysBack = 0) {
  const { y, m, d } = localDate(ts, tz);
  const guess = Date.UTC(y, m - 1, d - daysBack);
  const first = guess - offsetAt(guess, tz);
  return guess - offsetAt(first, tz);
}

function isValidTimezone(tz) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return typeof tz === 'string' && tz.length < 60;
  } catch {
    return false;
  }
}

module.exports = { dayStart, isValidTimezone };
