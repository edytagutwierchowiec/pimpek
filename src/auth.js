const crypto = require('node:crypto');

const TOKEN_TTL_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Jednorazowy token z linku w mailu. W bazie tylko jego skrót.
function createLoginToken(db, email, now) {
  const raw = crypto.randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM login_tokens WHERE expires_at < ?').run(now);
  db.prepare('INSERT INTO login_tokens (hash, email, expires_at) VALUES (?, ?, ?)').run(sha256(raw), email, now + TOKEN_TTL_MS);
  return raw;
}

function consumeLoginToken(db, raw, now) {
  if (typeof raw !== 'string' || raw.length < 20 || raw.length > 100) return null;
  const row = db.prepare('SELECT email, expires_at FROM login_tokens WHERE hash = ?').get(sha256(raw));
  if (!row) return null;
  db.prepare('DELETE FROM login_tokens WHERE hash = ?').run(sha256(raw));
  return row.expires_at >= now ? row.email : null;
}

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('base64url');

function signSession(secret, sub, now) {
  const body = Buffer.from(JSON.stringify({ sub, exp: now + SESSION_TTL_MS })).toString('base64url');
  return `${body}.${hmac(secret, body)}`;
}

function readSession(secret, value, now) {
  if (typeof value !== 'string') return null;
  const [body, sig] = value.split('.');
  if (!body || !sig) return null;
  const expected = hmac(secret, body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.exp >= now ? data.sub : null;
  } catch {
    return null;
  }
}

function parseCookies(header) {
  const out = {};
  for (const part of (header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function cookieString(name, value, { maxAgeSec, secure }) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure ? '; Secure' : ''}`;
}

module.exports = {
  createLoginToken, consumeLoginToken, signSession, readSession, parseCookies, cookieString, sha256,
  SESSION_TTL_MS,
};
