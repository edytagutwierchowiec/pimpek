# Instalacja na własnym serwerze (Node.js + pm2)

Dla serwera z systemem Linux i dostępem przez SSH. Hosting MyDevil: osobna instrukcja, [INSTALACJA-MYDEVIL.md](INSTALACJA-MYDEVIL.md).

1. Zainstaluj Node.js 24 (np. przez [nvm](https://github.com/nvm-sh/nvm): `nvm install 24`) i pm2: `npm install -g pm2`.
2. Wgraj folder aplikacji (bez `node_modules` i `data`) i uruchom `npm install --omit=dev`.
3. Utwórz plik `.env` (wzór: `env.example`): `NODE_ENV=production`, `SESSION_SECRET`, `BASE_URL` (adres z https), dane wysyłki maili (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` albo `RESEND_API_KEY`, `MAIL_FROM`), `SUPERADMIN_EMAIL` albo `REQUIRE_APPROVAL=false`, `DATA_DIR` (folder poza katalogiem aplikacji).
4. `pm2 start server.js --name pimpek`, potem `pm2 startup` i `pm2 save`.
5. Ustaw przed aplikacją serwer z HTTPS (nginx, Caddy albo Cloudflare) i `TRUST_PROXY=true`.
6. Kopia zapasowa: cały folder `DATA_DIR` (baza `pimpek.db` wraz z plikami `-wal` i `-shm` oraz folder `uploads/`).
