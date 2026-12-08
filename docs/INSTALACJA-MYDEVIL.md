# PIMPEK – instalacja na MyDevil (katalog `public_nodejs`)

Instrukcja dla osoby, która ma konto na [MyDevil](https://www.mydevil.net) i dostęp przez SSH. Kroki oznaczone ⚠️ nie były jeszcze sprawdzone na prawdziwym koncie MyDevil – przy pierwszej instalacji zapisz, co wyszło, i popraw tę instrukcję.

W instrukcji zamień:
- `LOGIN` – login do konta MyDevil,
- `DOMENA` – domena, pod którą ma działać PIMPEK (np. `pimpek.example.pl`),
- `sXX.mydevil.net` – adres serwera z maila powitalnego MyDevil.

Katalog aplikacji to `/usr/home/LOGIN/domains/DOMENA/public_nodejs` (tak wymaga MyDevil). Plik startowy musi nazywać się `app.js` – w paczce jest już gotowy.

## Co jest potrzebne
1. Domena dodana do konta MyDevil, wskazująca na serwer MyDevil, z certyfikatem HTTPS (Let's Encrypt w panelu DevilWEB).
2. Strona typu **Node.js** dla tej domeny w panelu DevilWEB (zakładka WWW). ⚠️ Typ strony wybierz w panelu; po dodaniu MyDevil tworzy katalog `public_nodejs`.
3. Skrzynka pocztowa w tej domenie (np. `logowanie@DOMENA`) do wysyłki maili z linkami logowania – zakładasz ją w kroku 6. Zamiast niej można użyć darmowego konta w [Resend](https://resend.com); ta instrukcja opisuje skrzynkę (SMTP). Bez żadnej z dróg aplikacja w trybie `production` się nie uruchomi – to celowe zabezpieczenie.
4. Paczka `pimpek-1.2.1.tar.gz` – pobierz ją z zakładki [Releases](https://github.com/edytagutwierchowiec/pimpek/releases) na GitHubie.
5. Opcjonalnie (zalecane przy publicznej rejestracji): darmowe konto Cloudflare z widżetem Turnstile – krok 8.

## Krok 1. Wgraj paczkę

Z własnego komputera:

```bash
scp pimpek-1.2.1.tar.gz LOGIN@sXX.mydevil.net:~/
```

## Krok 2. Rozpakuj w `public_nodejs`

Zaloguj się: `ssh LOGIN@sXX.mydevil.net`, potem:

```bash
cd ~/domains/DOMENA/public_nodejs
rm -f public/index.html
tar xzf ~/pimpek-1.2.1.tar.gz
ls
```

Powinieneś zobaczyć: `app.js`, `server.js`, `package.json`, `src`, `public` i inne. Paczka nie zawiera `node_modules` ani danych.

## Krok 3. Ustaw Node.js 24

Według [instrukcji MyDevil](https://pomoc.mydevil.net/Node.js) wersję wybiera się dowiązaniami (dostępne m.in. v22, v24):

```bash
mkdir -p ~/bin
ln -fs /usr/local/bin/node24 ~/bin/node
ln -fs /usr/local/bin/npm24 ~/bin/npm
source $HOME/.bash_profile
node -v
```

`node -v` musi pokazać wersję **24** lub nowszą (PIMPEK korzysta z wbudowanego SQLite, którego starsze wersje nie mają).

⚠️ Strona Node.js w DevilWEB może mieć własne ustawienie wersji Node – jeśli jest, ustaw tam też 24.

## Krok 4. Zainstaluj zależności

```bash
cd ~/domains/DOMENA/public_nodejs
npm install --omit=dev
node -e "require('sharp'); console.log('sharp OK')"
```

Biblioteka `sharp` (zmniejszanie zdjęć psów) nie ma gotowej wersji dla FreeBSD, na którym działa MyDevil, poza wersją WebAssembly ([dokumentacja sharp](https://sharp.pixelplumbing.com/install)). Jeśli ostatnia komenda wypisze błąd, dodaj ją:

```bash
npm install --omit=dev @img/sharp-wasm32
node -e "require('sharp'); console.log('sharp OK')"
```

⚠️ Nie sprawdzone na MyDevil. Jeśli nadal błąd, opisz go w [zgłoszeniu na GitHubie](https://github.com/edytagutwierchowiec/pimpek/issues) – to jedyne miejsce, gdzie instalacja może się nie udać. Gdyby instalacja się nie kompilowała, MyDevil podpowiada: `export CC=clang CXX=clang++` i ponowić `npm install`.

## Krok 5. Dane poza katalogiem aplikacji

Baza i zdjęcia mają leżeć **poza** `public_nodejs`, żeby aktualizacja aplikacji ich nie ruszyła:

```bash
mkdir -p ~/pimpek-data
chmod 700 ~/pimpek-data
```

## Krok 6. Skrzynka pocztowa do wysyłki maili

W DevilWEB: **Poczta** → domena `DOMENA` → „+ Dodaj nowy adres e-mail”. Utwórz `logowanie@DOMENA` z długim, losowym hasłem (domena musi być skonfigurowana do poczty w MyDevil). To samo z SSH:

```bash
devil mail account add logowanie@DOMENA
```

Dane serwera SMTP według [pomocy MyDevil](https://pomoc.mydevil.net/Poczta): host `mailX.mydevil.net`, gdzie X to numer Twojego serwera (dla `s0` będzie to `mail0.mydevil.net`), port **587** (STARTTLS) albo **465** (SSL/TLS). Nazwa użytkownika to zwykle pełny adres (`logowanie@DOMENA`). Hasła nikomu nie wysyłaj – wpiszesz je tylko do `.env`.

## Krok 7. Plik `.env` z ustawieniami

Wygeneruj tajny klucz sesji i skopiuj wynik:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Utwórz plik (edytor `nano`):

```bash
cd ~/domains/DOMENA/public_nodejs
nano .env
```

Wpisz (swoje wartości zamiast przykładów):

```
NODE_ENV=production
BASE_URL=https://DOMENA
SESSION_SECRET=wklej_tu_wynik_z_poprzedniej_komendy
DATA_DIR=/usr/home/LOGIN/pimpek-data
SMTP_HOST=mailX.mydevil.net
SMTP_PORT=587
SMTP_USER=logowanie@DOMENA
SMTP_PASS=haslo_skrzynki
MAIL_FROM=PIMPEK <logowanie@DOMENA>
SUPERADMIN_EMAIL=adres_wlasciciela_uslugi@example.pl
REQUIRE_APPROVAL=true
DEFAULT_TIMEZONE=Europe/Warsaw
TRUST_PROXY=true
```

Zapisz (`Ctrl+O`, Enter, `Ctrl+X`) i zablokuj dostęp innym:

```bash
chmod 600 .env
```

Znaczenie ustawień: tabela w [README](../README.md#ustawienia-plik-env). Ważne:
- `BASE_URL` musi zaczynać się od `https://` i nie kończyć `/` – trafia do linków w mailach i kodów QR.
- Dla **jednego** schroniska (własna instalacja) wpisz `REQUIRE_APPROVAL=false` i pomiń `SUPERADMIN_EMAIL`.
- `MAIL_FROM` musi być adresem tej samej skrzynki, na którą się logujesz (serwery poczty zwykle odrzucają obce adresy nadawcy).
- Nie wyłączaj sprawdzania certyfikatu serwera poczty. Przy błędzie certyfikatu sprawdź, czy host jest dokładnie taki jak w pomocy MyDevil.
- Hasła skrzynki i `SESSION_SECRET` nie wysyłaj mailem ani czatem.
- Wolisz Resend? Zamiast pięciu linii `SMTP_*` wpisz `RESEND_API_KEY=...` (i `MAIL_FROM` z domeną zweryfikowaną w Resend).

## Krok 8. CAPTCHA przy rejestracji (zalecane)

Bez niej boty zakładają fałszywe schroniska (formularz ma też ukryte pole-pułapkę, ale ta działa tylko na proste boty). Aplikacja używa darmowego Cloudflare Turnstile. Domena **nie** przechodzi do Cloudflare – to tylko usługa sprawdzająca, czy formularz wypełnia człowiek.

1. Właściciel usługi zakłada konto Cloudflare i w zakładce **Turnstile** dodaje widżet dla domeny `DOMENA` (nazwy przycisków w panelu mogą się trochę różnić). Dostaje dwa klucze: **klucz witryny** (publiczny) i **klucz tajny**. Tajny przekazuje się tak jak hasła, nie mailem i nie na czacie.
2. Dopisz do `.env`:

```
TURNSTILE_SITE_KEY=klucz_witryny
TURNSTILE_SECRET=klucz_tajny
```

Oba puste = CAPTCHA wyłączona (strona działa, tylko bez ochrony). Po wpisaniu kluczy aplikacja sama poluzowuje zabezpieczenia strony wyłącznie dla `challenges.cloudflare.com`.

## Krok 9. Ogranicz liczbę procesów do jednego

Limity zapytań działają w pamięci procesu, więc dla jednej instalacji wystarczy jeden proces:

```bash
devil www options DOMENA processes 1
```

## Krok 10. Uruchom i sprawdź

```bash
devil www restart DOMENA
```

Otwórz `https://DOMENA` – powinna pojawić się strona główna PIMPKA. Aplikacja startuje przy pierwszym wejściu (po 24 godzinach bez ruchu MyDevil ją usypia i budzi przy następnym wejściu – to normalne).

Test logowania: na stronie głównej zarejestruj schronisko (nazwa, strona lub adres, e-mail), kliknij link z maila i dodaj klatkę. Jeśli mail nie dotrze, zajrzyj do logu.

## Krok 11. Sprawdzenie po instalacji (5 minut)

- [ ] `https://DOMENA` otwiera się z kłódką (HTTPS).
- [ ] `https://DOMENA/admin` bez logowania przekierowuje na logowanie.
- [ ] Mail z linkiem logowania dociera (zajrzyj też do spamu), link działa jeden raz.
- [ ] Formularz rejestracji pokazuje widżet CAPTCHA (jeśli ustawiono klucze), a zgłoszenie testowe daje mail dla właściciela z linią „Strona lub adres”.
- [ ] Lista schronisk (konto właściciela, `/admin/schroniska`) pokazuje przyciski „Akceptuj” i „Odrzuć”; po akceptacji zgłaszający dostaje mail.
- [ ] Strona główna pokazuje „Jak to działa” z sześcioma krokami i ekranami.
- [ ] Dodanie psa ze zdjęciem z telefonu działa (to sprawdza `sharp`).
- [ ] Kod QR klatki otwiera stronę klatki na telefonie.
- [ ] ⚠️ Limity zapytań widzą prawdziwe adresy użytkowników: wpisz 11 razy z rzędu błędny e-mail na stronie logowania z jednego telefonu – od 11. próby powinien pojawić się komunikat o limicie, a **drugi telefon w tym samym czasie nadal może się zalogować**. Jeśli limit blokuje wszystkich naraz, zmień `TRUST_PROXY` na `false` i zgłoś to Edycie.

## Logi i diagnoza

Błędy aplikacji: `~/domains/DOMENA/logs/error.log` (nie usuwaj katalogu `logs`).

```bash
tail -n 50 ~/domains/DOMENA/logs/error.log
```

| Objaw | Najczęstsza przyczyna |
|---|---|
| Strona błędu zaraz po starcie | brak lub błąd w `.env`: w `production` wymagane są `SESSION_SECRET` (min. 32 znaki) oraz `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (albo `RESEND_API_KEY` i `MAIL_FROM`) – komunikat jest w `error.log` |
| `node:sqlite` nie znaleziono | uruchamia się za stara wersja Node – wróć do kroku 3 (i do ustawienia wersji w DevilWEB) |
| Błąd `sharp` | krok 4 (wersja WebAssembly) |
| `Invalid login` / `Authentication failed` w `error.log` | złe hasło skrzynki albo zła forma loginu (pełny adres) |
| `self-signed certificate` | zła nazwa hosta; użyj dokładnie `mailX.mydevil.net` |
| `ETIMEDOUT` / `ECONNREFUSED` | zły port; użyj 587 lub 465 |
| Rejestracja „działa”, ale maila brak | aplikacja łyka błąd wysyłki i zapisuje go w `error.log` (wiersz „Błąd wysyłki maila:”) – tam jest przyczyna |
| Mail wysłany, ale nie dociera | spam; brak SPF/DKIM (poniżej); `MAIL_FROM` z innej skrzynki niż login |
| Widżet CAPTCHA się nie pokazuje | brak któregoś klucza w `.env` albo brak restartu |
| „Nie udało się potwierdzić, że jesteś człowiekiem” mimo ptaszka | zły klucz tajny albo domena niedodana w Cloudflare; „Błąd weryfikacji CAPTCHA” w `error.log` = serwer nie łączy się z `challenges.cloudflare.com` |
| Po zmianie `.env` bez efektu | `devil www restart DOMENA` |

## Dostarczalność maili (żeby nie lądowały w spamie)

1. Wyślij logowanie na adres w Gmailu, otwórz wiadomość → „Pokaż oryginał” i sprawdź, czy przy **SPF** i **DKIM** stoi `PASS`.
2. Jeśli któregoś brakuje, dodaj wpisy DNS dla domeny według instrukcji MyDevil dla poczty (panel domeny / DNS). Treści wpisów podaje MyDevil, nie ta instrukcja.
3. Zachęć pierwsze schroniska, żeby sprawdzały spam i dodały `logowanie@DOMENA` do kontaktów.

## Aktualizacja do nowej wersji

```bash
cd ~/domains/DOMENA/public_nodejs
tar xzf ~/pimpek-NOWA-WERSJA.tar.gz     # nadpisuje pliki aplikacji, zostawia .env i node_modules
npm install --omit=dev
devil www restart DOMENA
```

Dane (`~/pimpek-data`) i `.env` zostają nietknięte.

## Kopia zapasowa

Wszystko, co trzeba chronić, leży w `~/pimpek-data` (baza `pimpek.db` wraz z plikami `-wal` i `-shm` oraz folder `uploads/`). Regulamin (`/regulamin`) obiecuje kopię **co najmniej raz w miesiącu**; częściej (np. co tydzień) jest bezpieczniej. Najprościej skopiować cały folder, np. do archiwum:

```bash
tar czf ~/pimpek-kopia-$(date +%F).tar.gz -C ~ pimpek-data
```

Kopię pobierz na swój komputer (`scp`). Najspokojniej robić ją, gdy w schronisku jest cisza (nocą).

## Bezpieczeństwo wdrożenia

- Tylko HTTPS; `BASE_URL` z `https://`.
- `.env` z uprawnieniami 600, `~/pimpek-data` z uprawnieniami 700; klucze nie trafiają do gita ani na czat.
- Co miesiąc: `npm audit` w katalogu aplikacji (informuje o znanych lukach w bibliotekach) i aktualizacja.
- Konta administratorów to adresy e-mail – dostęp do skrzynki = dostęp do panelu. Zachęć schroniska do skrzynek zabezpieczonych logowaniem dwuskładnikowym.
- Zachowaj `REQUIRE_APPROVAL=true` w usłudze dla wielu schronisk, inaczej każdy mógłby założyć schronisko i wgrywać zdjęcia.
- Zasady zgłaszania luk: [SECURITY.md](../SECURITY.md).
