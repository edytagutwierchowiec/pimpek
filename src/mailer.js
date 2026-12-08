// Wysyłka maili z linkami logującymi. Do wyboru w .env:
//  - SMTP (własna skrzynka, np. na MyDevil) – gdy ustawiono SMTP_HOST,
//  - Resend (API po HTTPS) – gdy ustawiono RESEND_API_KEY.
// Lokalnie bez żadnych ustawień: treść maila trafia do konsoli (tylko do testów na własnym komputerze).
const nodemailer = require('nodemailer');

function createMailer(config) {
  if (config.smtpHost && config.mailFrom) {
    const ssl = config.smtpPort === 465; // 465 = SSL/TLS od razu; 587 = STARTTLS (szyfrowanie wymagane)
    const transport = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: ssl,
      requireTLS: !ssl,
      auth: { user: config.smtpUser, pass: config.smtpPass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    return {
      async send({ to, subject, text }) {
        await transport.sendMail({ from: config.mailFrom, to, subject, text });
      },
    };
  }
  if (config.resendApiKey && config.mailFrom) {
    return {
      async send({ to, subject, text }) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: config.mailFrom, to: [to], subject, text }),
        });
        if (!res.ok) throw new Error(`Wysyłka maila nie powiodła się (kod ${res.status})`);
      },
    };
  }
  return {
    async send({ to, subject, text }) {
      console.log(`
[MAIL - tryb testowy, nic nie wysłano]
Do: ${to}
Temat: ${subject}
${text}
`);
    },
  };
}

module.exports = { createMailer };
