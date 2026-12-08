const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('./src/config');
const { openDb } = require('./src/db');
const { createMailer } = require('./src/mailer');
const { createApp } = require('./src/app');
const { backfillThumbnails } = require('./src/photos');

const config = loadConfig();
fs.mkdirSync(config.dataDir, { recursive: true });
const db = openDb(path.join(config.dataDir, 'pimpek.db'));
const app = createApp({ db, config, mailer: createMailer(config) });

// Zdjęcia wgrane przed wprowadzeniem miniatur dostają je przy starcie.
backfillThumbnails(path.join(config.dataDir, 'uploads')).catch((err) => console.error('Miniatury:', err.message));

app.listen(config.port, () => {
  console.log(`PIMPEK działa: ${config.baseUrl} (port ${config.port})`);
  if (!config.smtpHost && !config.resendApiKey) console.log('Uwaga: tryb testowy maili – linki logowania pojawią się tutaj, w konsoli.');
});
