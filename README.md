<p align="center">
  <img src="public/pimpek.svg" alt="PIMPEK – kundelek" width="150">
</p>

<h1 align="center">PIMPEK</h1>

<p align="center">
  <strong>Sprawiedliwe spacery psów w schronisku.</strong><br>
  Kod QR na klatce, jedno kliknięcie wolontariusza, ranking psów, które wychodzą najrzadziej.
</p>

<p align="center">
  <a href="https://github.com/edytagutwierchowiec/pimpek/actions/workflows/testy.yml"><img src="https://github.com/edytagutwierchowiec/pimpek/actions/workflows/testy.yml/badge.svg" alt="Testy"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencja-MIT-db2a48" alt="Licencja MIT"></a>
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933" alt="Node.js 24+">
  <img src="https://img.shields.io/badge/dane%20wolontariuszy-zero-141414" alt="Zero danych wolontariuszy">
</p>

<p align="center">
  <a href="README.en.md">🇬🇧 English version</a> ·
  <a href="#uruchomienie-w-5-minut">Uruchomienie</a> ·
  <a href="#własna-instalacja-dla-schroniska">Instalacja</a> ·
  <a href="CONTRIBUTING.md">Jak pomóc</a>
</p>

---

## Po co to jest

W schroniskach część psów wychodzi codziennie, bo są wesołe i widoczne. Inne – nieśmiałe albo z tylnych klatek – tygodniami nie widzą smyczy. Wolontariusze nie robią tego ze złej woli: po prostu nie wiedzą, kto już był na spacerze.

**PIMPEK podpowiada, kogo wziąć teraz.** Bez zakładania kont, bez aplikacji do pobrania i bez zbierania danych wolontariuszy.

<p align="center">
  <img src="public/jak/krok-5.png" alt="Telefon wolontariusza: psy w klatce i przycisk „Idę z nim na spacer”" width="300">
  &nbsp;&nbsp;
  <img src="public/jak/krok-6.png" alt="Telefon wolontariusza: ranking psów, które najdłużej czekają na spacer" width="300">
</p>

## Jak to działa

**Wolontariusz (bez logowania)**
1. Skanuje kod QR przyklejony na klatce.
2. Widzi psy z tej klatki: imię, zdjęcie, krótki opis, „dziś X spacerów”, „ostatnie 3 dni: Y”.
3. Klika **„Idę z nim na spacer”**. Pomyłkę może cofnąć przez 5 minut.
4. Przy wejściu wisi drugi kod QR z **rankingiem**: psy od tych, które potrzebują spaceru najbardziej.

Pies z flagą **„Nie wyprowadzać!”** (np. po zabiegu) ma czerwony komunikat zamiast przycisku i nie pojawia się w rankingu.

**Administrator schroniska (logowanie linkiem z maila, bez haseł)**
- dodaje klatki i drukuje ich kody QR (karta do druku albo plik PNG),
- dodaje psy ze zdjęciem z telefonu, przenosi je między klatkami i usuwa,
- ustawia i zdejmuje flagę „Nie wyprowadzać!”, widzi listę takich psów,
- zaprasza innych administratorów mailem.

**Właściciel usługi** (tylko gdy jedna instalacja obsługuje wiele schronisk) akceptuje nowe schroniska jednym kliknięciem.

<p align="center">
  <img src="public/jak/krok-3.png" alt="Panel administratora schroniska z listą klatek" width="420">
  &nbsp;
  <img src="public/jak/krok-4.png" alt="Karta klatki z kodem QR do wydruku" width="300">
</p>

## Zasady liczenia

- Spacer to jedno kliknięcie: zapisujemy psa i czas. Nic więcej.
- „Dziś” liczy się w strefie czasowej schroniska (północ lokalna, także przy zmianie czasu). „3 dni” to dziś i dwa poprzednie dni kalendarzowe.
- Kolejność w rankingu: najmniej spacerów dziś → najmniej w 3 dni → najdawniejszy ostatni spacer (pies bez spaceru jest pierwszy).
- Ochrona przed nabijaniem: ten sam pies z tego samego telefonu nie dostanie drugiego spaceru w ciągu 30 minut.

## Dane i prywatność

Aplikacja zapisuje wyłącznie: schronisko, **adresy e-mail administratorów**, klatki, psy (imię, zdjęcie, opis, flaga) i spacery (pies + czas).

Wolontariusze **nie są identyfikowani**. Telefon dostaje losowy, anonimowy znacznik (ciasteczko), który służy tylko do limitu 30 minut i do cofania spaceru. W bazie leży jego skrót, którego nie da się powiązać z osobą. Nie ma analityki, reklam ani zewnętrznych skryptów (wyjątek: opcjonalna CAPTCHA, opis niżej). Zdjęcia psów są publiczne – taki jest cel aplikacji – dlatego nie wgrywaj zdjęć ludzi.

Regulamin i informacja o prywatności są w aplikacji pod adresem `/regulamin` (link w stopce). Tekst jest w `src/views.js` (stała `TERMS`). **Stawiając własną instalację, zmień w nim dane administratora usługi i kontakt** – obecny tekst opisuje instalację prowadzoną przez WideScope.

## Uruchomienie w 5 minut

Potrzebny jest [Node.js](https://nodejs.org) w wersji **24 lub nowszej**.

```bash
git clone https://github.com/edytagutwierchowiec/pimpek.git
cd pimpek
npm install
npm run demo
```

Otwórz http://localhost:3000. Tryb demo wczytuje wymyślone schronisko z psami i zdjęciami, a link do panelu administratora wypisuje w konsoli.

Pusta aplikacja (bez danych przykładowych): `npm start`. Bez pliku `.env` działa w trybie testowym – linki logowania pojawiają się w konsoli zamiast w mailu.

## Własna instalacja dla schroniska

Aplikację może postawić samo schronisko albo życzliwy informatyk – za darmo albo za kilka złotych miesięcznie. Potrzebujesz:

- serwera z Node.js 24,
- własnej domeny z HTTPS,
- skrzynki pocztowej (SMTP) albo darmowego konta w [Resend](https://resend.com) do wysyłki linków logowania.

Gotowa paczka do wgrania na serwer jest w zakładce [**Releases**](https://github.com/edytagutwierchowiec/pimpek/releases). Instrukcje krok po kroku:

- hosting MyDevil (Phusion Passenger, katalog `public_nodejs`): [docs/INSTALACJA-MYDEVIL.md](docs/INSTALACJA-MYDEVIL.md)
- własny serwer z `pm2`: [docs/INSTALACJA-PM2.md](docs/INSTALACJA-PM2.md)

Przy instalacji dla jednego schroniska ustaw `REQUIRE_APPROVAL=false` – schronisko jest wtedy aktywne zaraz po potwierdzeniu maila.

## Ustawienia (plik `.env`)

Wzór: [`env.example`](env.example) – skopiuj jako `.env`. Plik `.env` nigdy nie trafia do gita.

| Zmienna | Znaczenie |
|---|---|
| `NODE_ENV` | `production` na serwerze (bezpieczne ciasteczka, wymusza sekret i wysyłkę maili) |
| `BASE_URL` | publiczny adres aplikacji, bez `/` na końcu (trafia do linków w mailach i do kodów QR) |
| `SESSION_SECRET` | losowy ciąg min. 32 znaków (podpisuje sesje logowania) |
| `DATA_DIR` | gdzie leży baza i zdjęcia (domyślnie folder `data/`) |
| `PORT` | port aplikacji (domyślnie 3000) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | wysyłka maili z własnej skrzynki (port 587 albo 465); gdy `SMTP_HOST` jest ustawiony, działa SMTP |
| `RESEND_API_KEY` | wysyłka maili przez Resend – tylko gdy `SMTP_HOST` jest pusty |
| `MAIL_FROM` | nadawca maili (przy SMTP: adres tej samej skrzynki); w trybie `production` wymagany SMTP albo Resend |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | CAPTCHA (Cloudflare Turnstile) przy rejestracji schroniska; oba puste = wyłączona |
| `SUPERADMIN_EMAIL` | konto właściciela usługi (akceptuje schroniska); puste przy własnej instalacji |
| `REQUIRE_APPROVAL` | `true` = nowe schronisko czeka na akceptację; `false` = aktywne od razu |
| `DEFAULT_TIMEZONE` | strefa nowych schronisk, np. `Europe/Warsaw` |
| `TRUST_PROXY` | `true`, gdy aplikacja stoi za serwerem pośredniczącym (poprawne adresy IP w limitach zapytań) |

**Usługa zewnętrzna:** jedyną jest opcjonalna CAPTCHA [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/). Domyślnie wyłączona; gdy ją włączysz, przeglądarka osoby rejestrującej schronisko łączy się z Cloudflare.

## Jak jest zbudowany kod

Prosta aplikacja serwerowa: Node.js + Express, baza SQLite w jednym pliku, strony HTML generowane po stronie serwera, **prawie zero JavaScriptu w przeglądarce** (przycisk „Drukuj”, pytanie „na pewno?” przy odrzucaniu zgłoszenia i opcjonalny widżet CAPTCHA). Bez fontów i skryptów z zewnątrz – strony korzystają z fontów systemowych.

```
server.js          uruchomienie serwera (lokalnie: npm start)
app.js             punkt wejścia dla hostingu z Passenger (np. MyDevil)
src/app.js         wszystkie ścieżki (strony publiczne, logowanie, panel admina) i zabezpieczenia
src/auth.js        jednorazowe linki logowania, podpisane sesje, ciasteczka
src/walks.js       liczenie spacerów, ranking, limit 30 min, cofanie 5 min
src/time.js        granice dni w strefie schroniska (także zmiana czasu)
src/db.js          schemat bazy SQLite (wbudowany moduł node:sqlite)
src/mailer.js      wysyłka maili: SMTP albo Resend (albo wypisanie w konsoli w trybie testowym)
src/photos.js      zmniejszanie zdjęć (900 px) i miniatury (240 px)
src/views.js       szablony stron HTML po polsku; każda wartość od użytkownika przechodzi przez esc()
src/config.js      odczyt i sprawdzenie ustawień
public/            styl, logo, kundelek, ekrany do sekcji „Jak to działa” (public/jak/)
scripts/demo.js    dane demonstracyjne (npm run demo)
scripts/zrzuty-ekranow.js   odtworzenie ekranów do „Jak to działa” (Microsoft Edge w trybie bez okna)
test/              testy (npm test)
```

**Biblioteki:**

| Biblioteka | Do czego | Licencja |
|---|---|---|
| [express](https://expressjs.com) | serwer i ścieżki | MIT |
| [helmet](https://helmetjs.github.io) | nagłówki bezpieczeństwa | MIT |
| [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) | limity zapytań | MIT |
| [multer](https://github.com/expressjs/multer) | przyjmowanie zdjęć | MIT |
| [sharp](https://sharp.pixelplumbing.com) | zmniejszanie zdjęć | Apache-2.0 (+ libvips: LGPL-3.0) |
| [nodemailer](https://nodemailer.com) | wysyłka maili (SMTP) | MIT-0 |
| [qrcode](https://github.com/soldair/node-qrcode) | kody QR | MIT |

Pełny wykaz licencji, także bibliotek pośrednich: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Testy

```bash
npm test
```

52 testy: liczenie dni i zmiana czasu, ranking, limity, cofanie, izolacja schronisk, logowanie, rejestracja i akceptacja schronisk, CAPTCHA, wysyłka maili, zdjęcia i miniatury, ochrona przed zleceniami z obcych stron. Testy uruchamiają się też automatycznie na GitHubie przy każdej zmianie.

## Bezpieczeństwo

Opis zabezpieczeń i sposób zgłaszania luk: [SECURITY.md](SECURITY.md). Luk **nie** zgłaszaj w publicznych zgłoszeniach (Issues).

## Jak pomóc

Pracujesz w schronisku albo jesteś wolontariuszem? Najcenniejsze są uwagi z prawdziwego użycia. Programujesz? Zajrzyj do [CONTRIBUTING.md](CONTRIBUTING.md). Historia zmian: [CHANGELOG.md](CHANGELOG.md).

## Licencja i autorzy

Kod: licencja [MIT](LICENSE) – możesz go używać, zmieniać i rozpowszechniać, także komercyjnie, zachowując informację o autorach. Grafika kundelka (`public/pimpek.svg`) jest częścią projektu i podlega tej samej licencji.

**Nazwa i logo WideScope nie są objęte licencją MIT.** We własnej instalacji usuń logo ze stopki (`src/views.js`) albo zostaw je jako informację, kto wspiera projekt.

Zdjęcia psów w trybie demo i na zrzutach ekranu pochodzą z Wikimedia Commons (domena publiczna lub CC0) – źródła w [`scripts/demo-photos/CREDITS.md`](scripts/demo-photos/CREDITS.md).

Projekt pro bono [WideScope](https://widescope.pl) – AI Experience LAB. © 2026 WideScope Sp. z o.o.
