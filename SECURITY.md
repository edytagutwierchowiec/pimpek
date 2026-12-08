# Bezpieczeństwo

## Zgłaszanie błędów
Jeśli znajdziesz lukę w zabezpieczeniach, **nie opisuj jej publicznie w zgłoszeniu (Issue)**. Użyj zakładki „Security” → „Report a vulnerability” w tym repozytorium (prywatne zgłoszenie). Odpowiadamy w miarę możliwości w ciągu kilku dni; to projekt pro bono.

## Co jest chronione i jak
- **Brak haseł.** Administrator loguje się jednorazowym linkiem z maila (ważny 15 minut). W bazie leży tylko skrót linku (SHA-256). Link otwiera stronę z przyciskiem – dopiero kliknięcie loguje, dzięki czemu skanery poczty nie „zużywają” linku.
- **Sesje** podpisane kluczem HMAC (`SESSION_SECRET`), ciasteczko `HttpOnly`, `SameSite=Lax`, `Secure` w trybie `production`, ważność 30 dni.
- **Zlecenia z obcych stron:** żądania POST z innym nagłówkiem `Origin` niż adres aplikacji są odrzucane; dodatkowo `SameSite=Lax`.
- **Nagłówki** (helmet): ścisła polityka CSP bez skryptów inline (`script-src 'self'`), zakaz osadzania w ramkach, `no-store` dla stron.
- **Wstrzykiwanie:** wszystkie zapytania SQL są parametryzowane; każda wartość wstawiana do HTML przechodzi przez `esc()`; komunikaty z adresu URL to zamknięty słownik.
- **Zdjęcia:** przyjmowane tylko od zalogowanego administratora, sprawdzany format (JPG/PNG/WebP), limit 8 MB i 50 mln pikseli, każde zdjęcie jest przetwarzane od nowa (znika zawartość dodatkowa, np. dane GPS) i zapisywane pod losową nazwą.
- **Izolacja schronisk:** każde zapytanie panelu jest ograniczone do schroniska zalogowanego administratora.
- **Limity zapytań:** 300 na minutę na adres IP, 10 prób logowania/rejestracji na 15 minut.
- **Dane osobowe:** tylko e-maile administratorów. Wolontariusze są anonimowi.

## Czego aplikacja nie robi (świadome decyzje)
- Każdy, kto zna adres klatki, może zgłosić spacer. Limit 30 minut na urządzenie ogranicza nabijanie, ale go nie wyklucza. Dane o spacerach nie są poufne.
- Sesji nie można unieważnić zdalnie przed upływem 30 dni (poza usunięciem administratora z panelu).

## Zalecenia dla osoby wdrażającej
Zob. sekcja „Bezpieczeństwo wdrożenia” w instrukcji instalacji: HTTPS, losowy `SESSION_SECRET`, `DATA_DIR` poza katalogiem aplikacji, plik `.env` z uprawnieniami 600, regularne `npm audit`.
