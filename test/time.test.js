const test = require('node:test');
const assert = require('node:assert/strict');
const { dayStart, isValidTimezone } = require('../src/time');

const TZ = 'Europe/Warsaw';

test('dayStart: północ w Warszawie latem to 22:00 UTC dnia poprzedniego', () => {
  const now = Date.UTC(2026, 6, 15, 10, 30); // 15.07.2026 12:30 w Warszawie
  assert.equal(dayStart(now, TZ, 0), Date.UTC(2026, 6, 14, 22, 0));
});

test('dayStart: tuż po północy lokalnej to już nowy dzień, mimo że w UTC jeszcze stary', () => {
  const now = Date.UTC(2026, 6, 14, 22, 30); // 15.07.2026 00:30 w Warszawie
  assert.equal(dayStart(now, TZ, 0), Date.UTC(2026, 6, 14, 22, 0));
});

test('dayStart: tuż przed północą lokalną to jeszcze stary dzień', () => {
  const now = Date.UTC(2026, 6, 14, 21, 59); // 14.07.2026 23:59 w Warszawie
  assert.equal(dayStart(now, TZ, 0), Date.UTC(2026, 6, 13, 22, 0));
});

test('dayStart: koniec czasu letniego 25.10.2026 - doba ma 25 godzin', () => {
  const now = Date.UTC(2026, 9, 26, 10, 0); // 26.10.2026 w południe
  const start26 = dayStart(now, TZ, 0);
  const start25 = dayStart(now, TZ, 1);
  assert.equal(start26, Date.UTC(2026, 9, 25, 23, 0)); // zima: UTC+1
  assert.equal(start25, Date.UTC(2026, 9, 24, 22, 0)); // lato: UTC+2
  assert.equal((start26 - start25) / 3600000, 25);
});

test('dayStart: 3 dni = dziś + 2 poprzednie, także na przełomie miesiąca i roku', () => {
  const now = Date.UTC(2027, 0, 1, 12, 0); // 1.01.2027
  assert.equal(dayStart(now, TZ, 2), Date.UTC(2026, 11, 29, 23, 0)); // 30.12.2026 00:00 lokalnie
});

test('isValidTimezone', () => {
  assert.equal(isValidTimezone('Europe/Warsaw'), true);
  assert.equal(isValidTimezone('Mars/Olympus'), false);
  assert.equal(isValidTimezone(''), false);
});
