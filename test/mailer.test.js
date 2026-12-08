const test = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');
const { loadConfig } = require('../src/config');
const { createMailer } = require('../src/mailer');

const PROD = { NODE_ENV: 'production', SESSION_SECRET: 'x'.repeat(40) };
const SMTP = { SMTP_HOST: 'mail0.example.net', SMTP_USER: 'logowanie@example.org', SMTP_PASS: 'haslo', MAIL_FROM: 'PIMPEK <logowanie@example.org>' };

test('config: produkcja wymaga SMTP albo Resend', () => {
  assert.throws(() => loadConfig(PROD), /wysyłki maili/);
  assert.throws(() => loadConfig({ ...PROD, SMTP_HOST: 'h', MAIL_FROM: 'a@b.pl' }), /SMTP_USER, SMTP_PASS/);
  assert.equal(loadConfig({ ...PROD, ...SMTP }).smtpPort, 587);
  assert.equal(loadConfig({ ...PROD, RESEND_API_KEY: 'k', MAIL_FROM: 'a@b.pl' }).resendApiKey, 'k');
  assert.equal(loadConfig({ ...PROD, ...SMTP, SMTP_PORT: '465' }).smtpPort, 465);
});

test('mailer SMTP: port 587 wymusza STARTTLS, 465 używa SSL; wysyła z właściwym nadawcą', async (t) => {
  const sent = [];
  const create = t.mock.method(nodemailer, 'createTransport', () => ({ sendMail: async (m) => sent.push(m) }));
  await createMailer(loadConfig({ ...PROD, ...SMTP })).send({ to: 'a@example.org', subject: 'Temat', text: 'Treść' });
  assert.equal(create.mock.calls[0].arguments[0].requireTLS, true);
  assert.equal(create.mock.calls[0].arguments[0].secure, false);
  assert.deepEqual(sent[0], { from: SMTP.MAIL_FROM, to: 'a@example.org', subject: 'Temat', text: 'Treść' });
  createMailer(loadConfig({ ...PROD, ...SMTP, SMTP_PORT: '465' }));
  assert.equal(create.mock.calls[1].arguments[0].secure, true);
});

test('mailer: SMTP ma pierwszeństwo przed Resend, a Resend działa, gdy SMTP nie ustawiono', async (t) => {
  const smtpSent = [];
  t.mock.method(nodemailer, 'createTransport', () => ({ sendMail: async (m) => smtpSent.push(m) }));
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => ({ ok: true }));
  await createMailer(loadConfig({ ...PROD, ...SMTP, RESEND_API_KEY: 'k' })).send({ to: 'a@example.org', subject: 's', text: 't' });
  assert.equal(smtpSent.length, 1);
  assert.equal(fetchMock.mock.calls.length, 0);
  await createMailer(loadConfig({ ...PROD, RESEND_API_KEY: 'k', MAIL_FROM: 'a@b.pl' })).send({ to: 'a@example.org', subject: 's', text: 't' });
  assert.equal(fetchMock.mock.calls.length, 1);
  assert.match(fetchMock.mock.calls[0].arguments[0], /api\.resend\.com/);
});
