# Jak pomóc

Dziękujemy, że chcesz pomóc psom w schroniskach! PIMPEK jest projektem pro bono, więc każda uwaga i poprawka ma znaczenie.

*English: issues and pull requests in English are welcome too.*

## Zgłoś uwagę albo błąd

Otwórz [zgłoszenie (Issue)](https://github.com/edytagutwierchowiec/pimpek/issues/new/choose) i wybierz formularz:

- **Błąd** – coś nie działa tak, jak powinno,
- **Pomysł** – czego brakuje Tobie albo Twojemu schronisku.

Najcenniejsze są uwagi z prawdziwego użycia w schronisku: co było niejasne dla wolontariuszy, co zajmowało za dużo czasu administratorowi.

**Luki w zabezpieczeniach zgłaszaj prywatnie**, nie w Issues – zob. [SECURITY.md](SECURITY.md).

## Zaproponuj zmianę w kodzie

1. Zrób fork repozytorium i utwórz gałąź (np. `poprawka-rankingu`).
2. Zainstaluj zależności i uruchom testy:
   ```bash
   npm install
   npm test
   ```
3. Wprowadź zmianę. Przy zmianie liczenia, danych albo zabezpieczeń **dopisz test**.
4. Sprawdź wygląd w trybie demo: `npm run demo` → http://localhost:3000.
5. Otwórz pull request z krótkim opisem: co zmieniasz i po co.

## Zasady projektu

- **Zero danych wolontariuszy.** Nie dodajemy logowania wolontariuszy, analityki ani zewnętrznych skryptów.
- **Prosto.** Strony generowane na serwerze, minimum JavaScriptu w przeglądarce, mało zależności. Nowa biblioteka tylko wtedy, gdy naprawdę jest potrzebna, i na licencji zgodnej z MIT.
- **Bezpiecznie.** Każda wartość od użytkownika w HTML przechodzi przez `esc()`, zapytania SQL są parametryzowane, panel zawsze ograniczony do schroniska zalogowanego administratora.
- **Po ludzku.** Teksty w interfejsie krótkie i zrozumiałe dla osoby, która nie zna się na technice.

## Licencja

Wysyłając zmianę, zgadzasz się, że zostanie udostępniona na licencji [MIT](LICENSE), jak cały projekt.
