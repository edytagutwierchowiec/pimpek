# Historia zmian

Format według [Keep a Changelog](https://keepachangelog.com/pl/1.1.0/), numeracja wersji według [Semantic Versioning](https://semver.org/lang/pl/).

## [1.2.1] – 2026-12-09

### Zmienione
- Jasny górny pasek (biel, cienka linia, menu w „pigułkach”, „Wyloguj” po prawej).
- Odświeżone ekrany w sekcji „Jak to działa” (kroki 2–6).
- Stopka i regulamin prowadzą do otwartego kodu na GitHubie.
- Aktualizacje bibliotek w ramach tych samych wersji: `express-rate-limit` 8.7.5, `helmet` 8.3.1, `nodemailer` 10.6.5, `sharp` 0.35.6.

### Dodane
- Dokumentacja otwartego projektu: README po polsku i angielsku, wykaz licencji bibliotek, zasady współpracy, automatyczne testy na GitHubie.

## [1.2.0] – 2026-11-03

### Dodane
- Regulamin i informacja o prywatności pod `/regulamin` (link w stopce), zgoda na regulamin przy rejestracji schroniska.
- Szybkie przenoszenie psa do innej klatki.

## [1.1.0] – 2026-11-02

### Dodane
- Strona główna „Jak to działa” w 6 krokach, z formularzem rejestracji w kroku 1.
- Pole „strona lub adres schroniska” przy rejestracji.
- Ochrona przed botami: ukryte pole-pułapka i opcjonalna CAPTCHA Cloudflare Turnstile.
- Odrzucanie zgłoszeń schronisk i mail po akceptacji.
- Wysyłka maili przez własną skrzynkę (SMTP) albo Resend.

## [1.0.0] – 2026-10-30

### Dodane
- Pierwsza wersja: kody QR na klatkach, zgłaszanie spaceru jednym kliknięciem z cofaniem przez 5 minut, ranking psów, flaga „Nie wyprowadzać!”.
- Panel administratora z logowaniem linkiem z maila (bez haseł), zapraszanie administratorów, akceptacja schronisk.
- Zmniejszanie zdjęć i miniatury, przegląd bezpieczeństwa, instrukcje instalacji (MyDevil, pm2).

[1.2.1]: https://github.com/edytagutwierchowiec/pimpek/releases/tag/v1.2.1
