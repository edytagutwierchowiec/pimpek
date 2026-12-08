const crypto = require('node:crypto');
const path = require('node:path');

function loadConfig(env = process.env) {
  const prod = env.NODE_ENV === 'production';
  const sessionSecret = env.SESSION_SECRET || (prod ? '' : crypto.randomBytes(32).toString('hex'));
  if (prod && sessionSecret.length < 32) throw new Error('Brak SESSION_SECRET (min. 32 znaki) w pliku .env');
  const port = Number(env.PORT) || 3000;
  // Wysyłka maili: własna skrzynka (SMTP) albo usługa Resend. Jeśli ustawiono SMTP_HOST, działa SMTP.
  const smtpHost = env.SMTP_HOST || '';
  const smtpPort = Number(env.SMTP_PORT) || 587;
  const smtpUser = env.SMTP_USER || '';
  const smtpPass = env.SMTP_PASS || '';
  const resendApiKey = env.RESEND_API_KEY || '';
  const mailFrom = env.MAIL_FROM || '';
  if (prod) {
    if (smtpHost && !(smtpUser && smtpPass && mailFrom)) throw new Error('Przy SMTP_HOST wymagane są też SMTP_USER, SMTP_PASS i MAIL_FROM w pliku .env');
    if (!smtpHost && !(resendApiKey && mailFrom)) throw new Error('Brak ustawień wysyłki maili w pliku .env (w trybie production wymagane: SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM albo RESEND_API_KEY i MAIL_FROM)');
  }
  return {
    port,
    baseUrl: (env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, ''),
    dataDir: env.DATA_DIR || path.join(process.cwd(), 'data'),
    sessionSecret,
    superadminEmail: (env.SUPERADMIN_EMAIL || '').trim().toLowerCase(),
    requireApproval: env.REQUIRE_APPROVAL !== 'false',
    defaultTimezone: env.DEFAULT_TIMEZONE || 'Europe/Warsaw',
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPass,
    resendApiKey,
    mailFrom,
    turnstileSiteKey: env.TURNSTILE_SITE_KEY || '',
    turnstileSecret: env.TURNSTILE_SECRET || '',
    trustProxy: env.TRUST_PROXY === 'true',
    secureCookies: prod,
    testing: false,
  };
}

module.exports = { loadConfig };
