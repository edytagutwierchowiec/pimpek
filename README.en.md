<p align="center">
  <img src="public/pimpek.svg" alt="PIMPEK – a little mutt" width="150">
</p>

<h1 align="center">PIMPEK</h1>

<p align="center">
  <strong>Fair walks for shelter dogs.</strong><br>
  A QR code on every kennel, one tap from a volunteer, and a ranking of the dogs who get walked the least.
</p>

<p align="center">
  <a href="https://github.com/edytagutwierchowiec/pimpek/actions/workflows/testy.yml"><img src="https://github.com/edytagutwierchowiec/pimpek/actions/workflows/testy.yml/badge.svg" alt="Tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-db2a48" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933" alt="Node.js 24+">
  <img src="https://img.shields.io/badge/volunteer%20data-none-141414" alt="No volunteer data">
</p>

<p align="center">
  <a href="README.md">🇵🇱 Wersja polska</a> ·
  <a href="#run-it-in-5-minutes">Quick start</a> ·
  <a href="#hosting-it-for-a-shelter">Hosting</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

> **Language note:** the app interface and the step-by-step hosting guides are in Polish. The code is small and easy to translate – all page texts live in `src/views.js`. Translations are very welcome.

## Why

In animal shelters some dogs go out every day because they are cheerful and easy to notice. Others – shy ones, or those in the back kennels – may not see a leash for weeks. Volunteers don't mean to skip them; they simply don't know who has already been out.

**PIMPEK tells volunteers who to take next.** No accounts, no app to install, no volunteer data collected.

<p align="center">
  <img src="public/jak/krok-5.png" alt="Volunteer's phone: dogs in a kennel and the walk button" width="300">
  &nbsp;&nbsp;
  <img src="public/jak/krok-6.png" alt="Volunteer's phone: ranking of dogs waiting longest for a walk" width="300">
</p>

## How it works

**Volunteer (no login)**
1. Scans the QR code on a kennel.
2. Sees the dogs in that kennel: name, photo, short note, "walks today", "last 3 days".
3. Taps **"I'm taking him for a walk"**. A mistake can be undone within 5 minutes.
4. A second QR code at the entrance opens the **ranking**: dogs who need a walk most come first.

A dog flagged **"Do not walk!"** (e.g. after surgery) shows a red warning instead of the button and is left out of the ranking.

**Shelter admin (passwordless login by email link)**
- adds kennels and prints their QR codes (printable card or PNG),
- adds dogs with a photo from the phone, moves them between kennels, removes them,
- sets and clears the "Do not walk!" flag and sees all flagged dogs,
- invites other admins by email.

**Service owner** (only when one installation serves many shelters) approves new shelters with one click.

## Counting rules

- A walk is one tap: we store the dog and the time. Nothing else.
- "Today" follows the shelter's time zone (local midnight, including daylight-saving changes). "3 days" means today and the two previous calendar days.
- Ranking order: fewest walks today → fewest in 3 days → longest since the last walk (a dog never walked comes first).
- Anti-cheating: the same dog cannot get a second walk from the same phone within 30 minutes.

## Data and privacy

The app stores only: the shelter, **admin email addresses**, kennels, dogs (name, photo, note, flag) and walks (dog + time).

Volunteers are **not identified**. Each phone gets a random anonymous cookie used only for the 30-minute limit and for undo; the database keeps its hash, which cannot be linked to a person. No analytics, no ads, no third-party scripts (except the optional CAPTCHA below). Dog photos are public by design – do not upload photos of people.

Terms of use and the privacy notice are built in at `/regulamin` (footer link), text in `src/views.js` (`TERMS`). **If you run your own installation, replace the operator details and contact** – the current text describes the instance run by WideScope.

## Run it in 5 minutes

You need [Node.js](https://nodejs.org) **24 or newer**.

```bash
git clone https://github.com/edytagutwierchowiec/pimpek.git
cd pimpek
npm install
npm run demo
```

Open http://localhost:3000. Demo mode loads a made-up shelter with dogs and photos and prints an admin login link in the console.

Empty app (no sample data): `npm start`. Without a `.env` file it runs in test mode – login links are printed in the console instead of being emailed.

## Hosting it for a shelter

A shelter (or a friendly IT person) can host it for free or for a few euros a month. You need:

- a server with Node.js 24,
- your own domain with HTTPS,
- a mailbox (SMTP) or a free [Resend](https://resend.com) account to send login links.

A ready-to-upload package is attached to each [**Release**](https://github.com/edytagutwierchowiec/pimpek/releases). Guides (Polish): [MyDevil / Phusion Passenger](docs/INSTALACJA-MYDEVIL.md), [own server with pm2](docs/INSTALACJA-PM2.md).

For a single shelter set `REQUIRE_APPROVAL=false` – the shelter becomes active right after the email is confirmed.

## Settings (`.env`)

Template: [`env.example`](env.example) – copy it to `.env`. The `.env` file is never committed.

| Variable | Meaning |
|---|---|
| `NODE_ENV` | `production` on a server (secure cookies, requires a secret and email delivery) |
| `BASE_URL` | public address of the app, no trailing `/` (used in email links and QR codes) |
| `SESSION_SECRET` | random string, at least 32 characters (signs login sessions) |
| `DATA_DIR` | where the database and photos live (default `data/`) |
| `PORT` | app port (default 3000) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | email through your own mailbox (port 587 or 465); used when `SMTP_HOST` is set |
| `RESEND_API_KEY` | email through Resend – only when `SMTP_HOST` is empty |
| `MAIL_FROM` | sender address (with SMTP: the same mailbox); `production` requires SMTP or Resend |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | CAPTCHA (Cloudflare Turnstile) on shelter sign-up; both empty = off |
| `SUPERADMIN_EMAIL` | service owner account (approves shelters); leave empty for a single shelter |
| `REQUIRE_APPROVAL` | `true` = new shelters wait for approval; `false` = active at once |
| `DEFAULT_TIMEZONE` | time zone for new shelters, e.g. `Europe/Warsaw` |
| `TRUST_PROXY` | `true` behind a reverse proxy (correct client IPs for rate limits) |

**External service:** the only one is the optional [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) CAPTCHA. It is off by default; when enabled, the browser of the person registering a shelter connects to Cloudflare.

## Under the hood

A small server-rendered app: Node.js + Express, a single-file SQLite database (built-in `node:sqlite`), HTML rendered on the server and **almost no client-side JavaScript**. No external fonts or scripts – system fonts only.

| Library | Purpose | License |
|---|---|---|
| [express](https://expressjs.com) | server and routing | MIT |
| [helmet](https://helmetjs.github.io) | security headers | MIT |
| [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) | rate limiting | MIT |
| [multer](https://github.com/expressjs/multer) | photo uploads | MIT |
| [sharp](https://sharp.pixelplumbing.com) | photo resizing | Apache-2.0 (+ libvips: LGPL-3.0) |
| [nodemailer](https://nodemailer.com) | SMTP email | MIT-0 |
| [qrcode](https://github.com/soldair/node-qrcode) | QR codes | MIT |

Full license inventory, including transitive dependencies: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Tests

```bash
npm test
```

52 tests covering day boundaries and DST, ranking, limits, undo, shelter isolation, login, shelter sign-up and approval, CAPTCHA, email delivery, photos and thumbnails, and cross-site request protection. They also run automatically on GitHub for every change.

## Security

See [SECURITY.md](SECURITY.md) (Polish). Please report vulnerabilities privately via **Security → Report a vulnerability**, not in public issues.

## License and credits

Code: [MIT](LICENSE). The dog illustration (`public/pimpek.svg`) is part of the project under the same license.

**The WideScope name and logo are not covered by the MIT License.** In your own installation remove the logo from the footer (`src/views.js`) or keep it as a note of who supports the project.

Dog photos in demo mode and in the screenshots come from Wikimedia Commons (public domain or CC0) – sources in [`scripts/demo-photos/CREDITS.md`](scripts/demo-photos/CREDITS.md).

A pro bono project by [WideScope](https://widescope.pl) – AI Experience LAB. © 2026 WideScope Sp. z o.o.
