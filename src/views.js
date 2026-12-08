// Widoki HTML (po polsku). Każda wartość od użytkownika przechodzi przez esc().
const { thumbName } = require('./photos');

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const MESSAGES = {
  saved: 'Zapisano.',
  deleted: 'Usunięto.',
  invited: 'Zaproszenie wysłane mailem.',
  approved: 'Schronisko zaakceptowane.',
  rejected: 'Zgłoszenie odrzucone i usunięte.',
  limit: 'Ten pies został już przed chwilą zgłoszony z tego telefonu.',
  nowalk: 'Tego psa nie wolno wyprowadzać.',
  missing: 'Nie znaleziono.',
  undone: 'Cofnięto.',
  walked: 'Zapisano. Miłego spaceru!',
  moved: 'Pies przeniesiony do wybranej klatki.',
};
const ERRORS = {
  number: 'Numer klatki: 1-20 znaków (litery, cyfry, spacja, kropka, myślnik).',
  duplicate: 'Taka klatka już istnieje.',
  name: 'Imię psa jest wymagane (maks. 60 znaków).',
  text: 'Tekst jest za długi.',
  photo: 'Zdjęcie nie zostało przyjęte (dozwolone: JPG, PNG, WebP do 8 MB).',
  notempty: 'Klatka ma psy. Najpierw przenieś je lub usuń.',
  email: 'Podaj poprawny adres e-mail.',
  exists: 'Ten adres jest już zajęty.',
  self: 'Nie możesz usunąć własnego konta.',
  kennel: 'Wybierz klatkę.',
  name_shelter: 'Nazwa schroniska: 3-80 znaków.',
  place: 'Podaj stronę www lub adres schroniska (3-200 znaków).',
  captcha: 'Nie udało się potwierdzić, że jesteś człowiekiem. Spróbuj jeszcze raz.',
  terms: 'Zaznacz, że akceptujesz regulamin i masz upoważnienie schroniska.',
};

function flash(q) {
  const m = MESSAGES[q?.m];
  const e = ERRORS[q?.e];
  return (m ? `<p class="flash ok" role="status">${esc(m)}</p>` : '') + (e ? `<p class="flash err" role="alert">${esc(e)}</p>` : '');
}

function layout({ title, body, nav = '', brand = 'PIMPEK', brandHref = '/', wide = false }) {
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · PIMPEK</title>
<link rel="stylesheet" href="/static/style.css">
</head>
<body>
<header class="top"><a class="brand" href="${esc(brandHref)}"><img src="/static/pimpek.svg" alt="">${esc(brand)}</a>${nav}</header>
<main${wide ? ' class="wide"' : ''}>${body}</main>
<footer class="foot">PIMPEK – sprawiedliwe spacery psów · <a href="https://github.com/edytagutwierchowiec/pimpek">otwarty kod (MIT)</a> · <a href="/regulamin">Regulamin i prywatność</a><p class="support">Wspierane przez</p><a class="wslogo" href="https://widescope.pl"><img src="/static/widescope-logo.jpg" alt="WideScope" width="130" height="64"></a></footer>
</body>
</html>`;
}

// Na listach miniatura; pełne zdjęcie (full) tylko na stronie edycji psa.
const dogPhoto = (d, full = false) =>
  d.photo ? `<img class="photo" src="/foto/${esc(full ? d.photo : thumbName(d.photo))}" alt="Zdjęcie: ${esc(d.name)}" loading="lazy">` : `<img class="photo none" src="/static/pimpek.svg" alt="" loading="lazy">`;

const counts = (d) => `<p class="counts"><strong>Dziś: ${d.today}</strong> · ostatnie 3 dni: ${d.days3}</p>`;

function publicNav(base) {
  return `<nav><a href="${base}/ranking">Ranking</a><a href="${base}/instrukcja">Instrukcja</a></nav>`;
}

function kennelPage({ shelter, kennel, dogs, undoSet, q }) {
  const base = `/s/${encodeURIComponent(shelter.slug)}`;
  const kBase = `${base}/klatka/${encodeURIComponent(kennel.number)}`;
  const cards = dogs
    .map((d) => {
      let action;
      if (d.no_walk) {
        action = `<p class="stop">⛔ Nie wyprowadzać!${d.no_walk_reason ? ` <span>${esc(d.no_walk_reason)}</span>` : ''}</p>`;
      } else {
        action = `<form method="post" action="${kBase}/pies/${d.id}/spacer"><button class="big" type="submit">Idę z nim na spacer</button></form>`;
        if (undoSet.has(d.id)) {
          action += `<form method="post" action="${kBase}/pies/${d.id}/cofnij"><button class="link" type="submit">Pomyłka? Cofnij</button></form>`;
        }
      }
      const own = String(d.id) === q?.d ? flash(q) : '';
      return `<article class="dog${d.no_walk ? ' blocked' : ''}" id="pies-${d.id}">${dogPhoto(d)}<div class="dogbody"><h2>${esc(d.name)}</h2>${d.info ? `<p class="info">${esc(d.info)}</p>` : ''}${counts(d)}${own}${action}</div></article>`;
    })
    .join('');
  const topFlash = dogs.some((d) => String(d.id) === q?.d) ? '' : flash(q);
  return layout({
    title: `Klatka ${kennel.number}`,
    brand: shelter.name,
    brandHref: `${base}/ranking`,
    nav: publicNav(base),
    body: `<h1>Klatka ${esc(kennel.number)}</h1>${topFlash}${cards || '<p>W tej klatce nie ma teraz żadnych psów.</p>'}
<p class="hint"><a href="${base}/ranking">Zobacz ranking – kto potrzebuje spaceru najbardziej →</a></p>`,
  });
}

function rankingBody({ shelter, rows }) {
  const base = `/s/${encodeURIComponent(shelter.slug)}`;
  const items = rows
    .map(
      (d, i) => `<li><a class="rank" href="${base}/klatka/${encodeURIComponent(d.kennel_number)}#pies-${d.id}">
<span class="pos">${i + 1}</span>${dogPhoto(d)}
<span class="rname"><strong>${esc(d.name)}</strong><span>klatka ${esc(d.kennel_number)}</span></span>
<span class="rcounts">dziś ${d.today}<br>3 dni ${d.days3}</span></a></li>`
    )
    .join('');
  return `<h1>Kto potrzebuje spaceru najbardziej</h1>
<p class="hint">Od psów, które dziś i przez ostatnie 3 dni nie wychodziły wcale. Wybierz kogoś z początku listy, podejdź do klatki z podanym numerem i zeskanuj jej kod.</p>
${items ? `<ol class="ranking">${items}</ol>` : '<p>Brak psów do wyprowadzenia.</p>'}`;
}

function rankingPage({ shelter, rows }) {
  const base = `/s/${encodeURIComponent(shelter.slug)}`;
  return layout({ title: 'Ranking', brand: shelter.name, brandHref: `${base}/ranking`, nav: publicNav(base), body: rankingBody({ shelter, rows }) });
}

function instructionPage({ shelter }) {
  const base = `/s/${encodeURIComponent(shelter.slug)}`;
  return layout({
    title: 'Instrukcja',
    brand: shelter.name,
    brandHref: `${base}/ranking`,
    nav: publicNav(base),
    body: `<div class="hero"><img src="/static/pimpek.svg" alt="Wesoły kundelek merdający ogonem"><h1>Dziękujemy, że wyprowadzasz nasze psy!</h1></div>
<ol class="steps">
<li><strong>Zeskanuj kod QR na klatce</strong> aparatem w telefonie.</li>
<li><strong>Zobacz psy z tej klatki</strong> i ile razy były dziś na spacerze.</li>
<li><strong>Kliknij „Idę z nim na spacer”</strong> przy psie (lub psach), z którym wychodzisz. Nie musisz się logować.</li>
</ol>
<p>Nie wiesz, kogo wziąć? <a href="${base}/ranking"><strong>Sprawdź ranking</strong></a> – na górze są psy, które wychodziły najrzadziej. Przy każdym jest numer klatki.</p>
<p class="hint">Psy z napisem „Nie wyprowadzać!” zostają w klatce.</p>`,
  });
}

const HOW_STEPS = [
  ['Zgłaszasz schronisko', 'Wpisujesz nazwę schroniska, jego stronę lub adres i swój e-mail. Dostajesz link do potwierdzenia. Haseł nie ma – logujesz się linkiem z maila.', null, ''],
  ['My akceptujemy', 'Sprawdzamy zgłoszenie, żeby do systemu nie trafiały fałszywe schroniska. Do tego czasu widzisz informację, że czekasz. Gdy będzie gotowe, dostaniesz maila.', 'krok-2.png', 'Ekran „Schronisko czeka na akceptację”'],
  ['Panel schroniska', 'Dodajesz klatki i psy ze zdjęciami, oznaczasz psy, których nie wolno wyprowadzać, i zapraszasz mailem kolejnych adminów.', 'krok-3.png', 'Panel admina schroniska z listą klatek'],
  ['Klatki z kodem QR', 'Każda klatka ma własną kartę z kodem QR. Drukujesz ją i wieszasz na klatce. To cała instalacja.', 'krok-4.png', 'Karta klatki z kodem QR do wydruku'],
  ['Wolontariusz skanuje kod', 'Skanuje kod aparatem w telefonie, widzi psy z tej klatki i klika „Idę z nim na spacer”. Bez logowania i bez danych osobowych.', 'krok-5.png', 'Telefon: psy w klatce i przycisk spaceru'],
  ['Ranking pokazuje, kto czeka', 'Ranking zaczyna się od psów, które dziś i przez ostatnie 3 dni wychodziły najrzadziej. Wolontariusz od razu wie, kogo wziąć najpierw.', 'krok-6.png', 'Telefon: ranking psów'],
];

function landingPage({ q, captchaSiteKey = '' }) {
  const regForm = `<div class="regform" id="rejestracja"><h2>Zarejestruj schronisko</h2>
<form method="post" action="/rejestracja" class="stack">
<label>Nazwa schroniska<input name="name" required minlength="3" maxlength="80" autocomplete="organization"></label>
<label>Strona www lub adres schroniska<input name="place" required minlength="3" maxlength="200" autocomplete="off"></label>
<label>Twój e-mail (admin)<input name="email" type="email" required maxlength="120" autocomplete="email"></label>
<label class="check"><input type="checkbox" name="terms" value="1" required> <span>Akceptuję <a href="/regulamin" target="_blank" rel="noopener">regulamin</a> i mam upoważnienie schroniska do tej rejestracji.</span></label>
<div class="hp" aria-hidden="true"><label>Nie wypełniaj tego pola<input name="homepage" tabindex="-1" autocomplete="off"></label></div>
${captchaSiteKey ? `<div class="cf-turnstile" data-sitekey="${esc(captchaSiteKey)}" data-language="pl"></div><script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>` : ''}
<button type="submit">Zarejestruj</button>
</form>
<p class="hint">Wyślemy link potwierdzający na ten adres. Nowe schronisko aktywujemy po krótkiej akceptacji.</p>
</div>
`;
  const how = HOW_STEPS.map(
    ([title, text, img, alt], i) => `<li class="how-step"><div class="how-text"><span class="how-num">${i + 1}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></div>${i === 0 ? regForm : `<img src="/static/jak/${img}" alt="${esc(alt)}" loading="lazy"${i >= 4 ? ' class="phone"' : ''}>`}</li>`
  ).join('');
  return layout({
    title: 'Sprawiedliwe spacery psów',
    wide: true,
    body: `<div class="hero"><img src="/static/pimpek.svg" alt="Wesoły kundelek merdający ogonem"><h1>Każdy pies zasługuje na spacer</h1></div>
<p class="lead">PIMPEK pomaga schroniskom równo rozdzielać spacery. Wolontariusz skanuje kod QR na klatce, widzi, które psy dawno nie wychodziły, i jednym kliknięciem zgłasza spacer. Bez logowania, bez danych osobowych.</p>
${flash(q)}
<p class="cta"><a class="btn" href="#rejestracja">Zarejestruj schronisko</a> <a class="btn alt" href="/admin/login">Mam już konto – zaloguj się</a></p>
<section class="how"><h2>Jak to działa</h2><ol class="how-steps">${how}</ol>
<p class="hint">Ekrany pochodzą z wersji demonstracyjnej (wymyślone dane).</p></section>`,
  });
}

const TERMS_DATE = '3 listopada 2026';
const CONTACT = 'hello@widescope.pl';
const REPO = 'https://github.com/edytagutwierchowiec/pimpek';

// Regulamin i informacja o prywatności. Treść stała (bez danych od użytkowników), więc bez esc().
const TERMS = [
  ['Czym jest PIMPEK', `<p>PIMPEK to bezpłatna aplikacja internetowa, która pomaga schroniskom równo rozdzielać spacery psów. To <strong>projekt pro bono</strong>, wykonany przez WideScope Sp. z o.o. (al. Jana Pawła II 27, 00-867 Warszawa, NIP 5272942813, dalej „WideScope”) i działający na serwerach WideScope.</p>
<p>Nie jest to projekt komercyjny: nie pobieramy opłat, nie pokazujemy reklam i nie sprzedajemy żadnych danych.</p>`],
  ['Kto korzysta', `<p><strong>Wolontariusze</strong> skanują kod QR na klatce i klikają „Idę z nim na spacer”. Nie logują się i nie podają żadnych danych.</p>
<p><strong>Administratorzy schronisk</strong> dodają klatki i psy oraz zapraszają kolejnych administratorów. Logują się linkiem wysyłanym mailem, bez hasła.</p>`],
  ['Rejestracja schroniska', `<p>Schronisko rejestruje się, podając nazwę, stronę lub adres schroniska oraz <strong>oficjalny adres e-mail schroniska</strong>. Rejestrując, oświadczasz, że masz upoważnienie schroniska do korzystania z PIMPKA w jego imieniu. Każde zgłoszenie akceptujemy ręcznie i możemy je odrzucić, zwłaszcza gdy nie da się potwierdzić, że schronisko istnieje.</p>`],
  ['Jakie dane przetwarzamy', `<p><strong>Wolontariusze: żadnych danych osobowych.</strong> Przeglądarka dostaje losowy, anonimowy identyfikator urządzenia (plik cookie), który służy tylko do ograniczenia podwójnych zgłoszeń i do cofnięcia pomyłki. Nie wiemy, kim jest wolontariusz.</p>
<p><strong>Administratorzy:</strong> jedyne dane osobowe, jakie przetwarzamy, to adres e-mail administratora. Wykorzystujemy go do założenia i obsługi konta, wysyłania linku do logowania i powiadomień o koncie oraz do kontaktu w sprawach serwisu i bezpieczeństwa. Podstawą jest świadczenie bezpłatnej usługi (art. 6 ust. 1 lit. b RODO) oraz nasz prawnie uzasadniony interes, czyli zapobieganie nadużyciom (lit. f). Adres przechowujemy do czasu usunięcia konta lub schroniska.</p>
<p><strong>Administratorem danych jest WideScope</strong> (dane wyżej, kontakt: ${CONTACT}). Dane trafiają tylko do dostawców, bez których usługa nie działa: hostingu, poczty wysyłającej linki oraz, gdy ochrona przed botami jest włączona, Cloudflare (Turnstile). Przeglądarka łączy się wtedy z Cloudflare, który otrzymuje m.in. adres IP; szczegóły są w jego polityce prywatności. Serwer, jak każdy, zapisuje techniczne dzienniki połączeń, które mogą zawierać adres IP.</p>
<p>Masz prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania i sprzeciwu, a także prawo skargi do Prezesa Urzędu Ochrony Danych Osobowych. Napisz: ${CONTACT}. Podanie adresu e-mail jest dobrowolne, ale bez niego nie da się założyć konta.</p>`],
  ['Pliki cookie', `<p>Używamy tylko dwóch plików cookie, obu niezbędnych do działania serwisu: anonimowego identyfikatora urządzenia wolontariusza (ważny rok) oraz sesji zalogowanego administratora (do 30 dni). Nie używamy plików reklamowych ani analitycznych, dlatego nie pytamy o zgodę na cookie.</p>`],
  ['Treści dodawane przez administratorów', `<p>Imiona i opisy psów, zdjęcia, oznaczenia „Nie wyprowadzać!” i kolejne konta administratorów dodają administratorzy schronisk. <strong>Za te treści odpowiada schronisko i administrator, który je dodał, a nie WideScope.</strong> Nie sprawdzamy ich przed publikacją.</p>
<p>Administrator zobowiązuje się nie dodawać treści niezgodnych z prawem, cudzych zdjęć bez prawa do ich użycia ani danych osobowych osób trzecich (np. wolontariuszy, adoptujących, osób widocznych na zdjęciach).</p>
<p>Znalazłeś treść, która narusza prawo lub prawa innych osób? Napisz na ${CONTACT} i podaj adres strony, opis problemu oraz swoje dane kontaktowe. Po zgłoszeniu sprawdzimy sprawę i możemy usunąć treść lub zablokować konto.</p>`],
  ['Bezpieczeństwo spacerów', `<p>PIMPEK jest narzędziem organizacyjnym. Nie zastępuje zasad schroniska. <strong>Schronisko odpowiada</strong> za zasady spacerów, dobór i przeszkolenie wolontariuszy oraz za to, by oznaczenia „Nie wyprowadzać!” zgadzały się ze stanem faktycznym. Wolontariusz stosuje się do poleceń schroniska. WideScope nie odpowiada za zdarzenia podczas spacerów.</p>`],
  ['Opieka techniczna i dostępność', `<p>Zapewniamy podstawową opiekę techniczną. <strong>Kopię zapasową robimy raz w miesiącu</strong>, więc dane dodane między kopiami mogą zostać utracone w razie awarii. Nie traktuj PIMPKA jako jedynego miejsca, w którym schronisko przechowuje ważne informacje.</p>
<p><strong>Nie gwarantujemy dostępności serwisu ani czasu reakcji na awarię.</strong> Dokładamy jednak wszelkich starań, w ramach naszych możliwości, żeby serwis działał prawidłowo. Możemy zmienić zakres serwisu, wstrzymać go lub zakończyć; jeśli to możliwe, uprzedzimy administratorów mailem.</p>`],
  ['Odpowiedzialność', `<p>Serwis jest bezpłatny i udostępniany w stanie, w jakim jest. W granicach dozwolonych prawem WideScope nie odpowiada za przerwy w działaniu, utratę danych ani szkody wynikające z korzystania z serwisu. Nie wyłączamy odpowiedzialności za szkody wyrządzone umyślnie.</p>`],
  ['Zakończenie korzystania i usunięcie danych', `<p>Administrator może w każdej chwili zrezygnować. Wystarczy mail na ${CONTACT} z prośbą o usunięcie schroniska, administratorów, klatek, psów, zdjęć i historii spacerów. Możemy zablokować konto lub schronisko, które narusza regulamin.</p>`],
  ['Reklamacje i kontakt', `<p>Uwagi i reklamacje dotyczące działania serwisu wysyłaj na ${CONTACT}. Odpowiemy tak szybko, jak to możliwe. Do korzystania z serwisu potrzebujesz nowoczesnej przeglądarki z włączonymi plikami cookie, a administrator także dostępu do skrzynki e-mail.</p>`],
  ['Własna kopia aplikacji', `<p>Chcesz uruchomić taką aplikację u siebie? Kod źródłowy jest otwarty (licencja MIT) i bezpłatny: <a href="${REPO}">${REPO.replace('https://', '')}</a>. Znajdziesz tam instrukcję instalacji.</p>`],
  ['Zmiany regulaminu', `<p>Aktualną wersję zawsze znajdziesz na tej stronie, a data na górze mówi, od kiedy obowiązuje. O istotnych zmianach powiadomimy administratorów mailem. Regulamin podlega prawu polskiemu.</p>`],
];

function termsPage() {
  return layout({
    title: 'Regulamin i prywatność',
    body: `<h1>Regulamin i informacja o prywatności</h1><p class="hint">Obowiązuje od ${TERMS_DATE}.</p>
<div class="legal">${TERMS.map(([h, html], i) => `<h2>${i + 1}. ${h}</h2>${html}`).join('\n')}</div>
<p><a href="/">← Strona główna</a></p>`,
  });
}

function messagePage(title, text) {
  return layout({ title, body: `<h1>${esc(title)}</h1><p>${esc(text)}</p><p><a href="/">Strona główna</a></p>` });
}

function loginPage({ q, sent }) {
  return layout({
    title: 'Logowanie',
    body: `<h1>Logowanie dla adminów</h1>${flash(q)}
${sent ? '<p class="flash ok" role="status">Jeśli ten adres ma konto, wysłaliśmy na niego link do logowania (ważny 15 minut).</p>' : ''}
<form method="post" action="/admin/login" class="stack">
<label>E-mail<input name="email" type="email" required maxlength="120" autocomplete="email"></label>
<button type="submit">Wyślij link do logowania</button></form>`,
  });
}

function verifyPage({ token }) {
  return layout({
    title: 'Potwierdź logowanie',
    body: `<h1>Potwierdź logowanie</h1>
<form method="post" action="/admin/verify" class="stack"><input type="hidden" name="token" value="${esc(token)}"><button type="submit">Zaloguj mnie</button></form>`,
  });
}

function adminNav({ isSuper }) {
  return `<nav>${
    isSuper
      ? '<a href="/admin/schroniska">Schroniska</a>'
      : '<a href="/admin">Klatki i psy</a><a href="/admin/nie-wyprowadzac">Nie wyprowadzać</a><a href="/admin/ranking">Ranking</a><a href="/admin/instrukcja">Kody QR</a><a href="/admin/admini">Admini</a>'
  }<form method="post" action="/admin/logout" class="inline"><button class="link" type="submit">Wyloguj</button></form></nav>`;
}

function adminLayout({ title, body, shelter, isSuper }) {
  return layout({ title, brand: shelter ? `${shelter.name} – panel` : 'PIMPEK – panel', brandHref: '/admin', nav: adminNav({ isSuper }), body });
}

function dashboardPage({ shelter, kennels, q }) {
  const base = `/s/${encodeURIComponent(shelter.slug)}`;
  const rows = kennels
    .map(
      (k) => `<li><a class="kennel" href="/admin/klatki/${k.id}"><strong>Klatka ${esc(k.number)}</strong><span>${k.dog_count} ${k.dog_count === 1 ? 'pies' : 'psów'}</span></a></li>`
    )
    .join('');
  return adminLayout({
    title: 'Klatki i psy',
    shelter,
    body: `<h1>Klatki i psy</h1>${flash(q)}
<ul class="list">${rows || '<li>Nie ma jeszcze żadnej klatki. Dodaj pierwszą poniżej.</li>'}</ul>
<section class="card"><h2>Dodaj klatkę</h2>
<form method="post" action="/admin/klatki" class="stack"><label>Numer lub nazwa klatki<input name="number" required maxlength="20" placeholder="np. 7"></label><button type="submit">Dodaj klatkę</button></form></section>
<p class="hint">Strona publiczna schroniska: <a href="${base}/ranking">${esc(base)}/ranking</a></p>`,
  });
}

// Szybkie przeniesienie psa do innej klatki (jeden wybór i jeden przycisk; historia spacerów zostaje przy psie).
function moveForm(dog, otherKennels) {
  if (!otherKennels.length) return '';
  return `<form method="post" action="/admin/psy/${dog.id}/przenies" class="move"><select name="kennel_id" required aria-label="Klatka docelowa dla psa ${esc(dog.name)}"><option value="" selected disabled>Przenieś do klatki…</option>${otherKennels
    .map((k) => `<option value="${k.id}">Klatka ${esc(k.number)}</option>`)
    .join('')}</select><button type="submit">Przenieś</button></form>`;
}

function kennelAdminPage({ shelter, kennel, dogs, kennels = [], q }) {
  const base = `/s/${encodeURIComponent(shelter.slug)}`;
  const others = kennels.filter((k) => k.id !== kennel.id);
  const rows = dogs
    .map(
      (d) => `<li class="dogrow"><a class="kennel" href="/admin/psy/${d.id}">${dogPhoto(d)}<strong>${esc(d.name)}</strong>${d.no_walk ? '<span class="tag">Nie wyprowadzać!</span>' : ''}</a>${moveForm(d, others)}</li>`
    )
    .join('');
  return adminLayout({
    title: `Klatka ${kennel.number}`,
    shelter,
    body: `<p><a href="/admin">← Wszystkie klatki</a></p><h1>Klatka ${esc(kennel.number)}</h1>${flash(q)}
<p><a class="btn" href="/admin/klatki/${kennel.id}/qr">Kod QR do wydruku</a>
<a class="btn alt" href="${base}/klatka/${encodeURIComponent(kennel.number)}">Zobacz jako wolontariusz</a></p>
<ul class="list">${rows || '<li>W klatce nie ma psów.</li>'}</ul>
<section class="card"><h2>Dodaj psa do tej klatki</h2>${dogForm({ action: `/admin/klatki/${kennel.id}/psy`, dog: {}, submit: 'Dodaj psa' })}</section>
<section class="card"><h2>Usuń klatkę</h2><form method="post" action="/admin/klatki/${kennel.id}/usun"><button class="danger" type="submit">Usuń klatkę (musi być pusta)</button></form></section>`,
  });
}

function dogForm({ action, dog, submit, kennels, currentKennel }) {
  return `<form method="post" action="${action}" enctype="multipart/form-data" class="stack">
<label>Imię<input name="name" required maxlength="60" value="${esc(dog.name)}"></label>
<label>Krótka informacja (wiek, charakter, jak chodzi na smyczy)<textarea name="info" maxlength="500" rows="3">${esc(dog.info)}</textarea></label>
<label>Zdjęcie${dog.photo ? ' (zostaw puste, by nie zmieniać)' : ''}<input name="photo" type="file" accept="image/*"></label>
${
  kennels
    ? `<label>Klatka<select name="kennel_id">${kennels.map((k) => `<option value="${k.id}"${k.id === currentKennel ? ' selected' : ''}>Klatka ${esc(k.number)}</option>`).join('')}</select></label>`
    : ''
}
<label class="check"><input type="checkbox" name="no_walk" value="1"${dog.no_walk ? ' checked' : ''}> Nie wyprowadzać! (pies nie pojawi się w rankingu)</label>
<label>Powód (widoczny dla wolontariuszy, opcjonalnie)<input name="no_walk_reason" maxlength="200" value="${esc(dog.no_walk_reason)}"></label>
<button type="submit">${esc(submit)}</button></form>`;
}

function dogAdminPage({ shelter, dog, kennels, q }) {
  return adminLayout({
    title: dog.name,
    shelter,
    body: `<p><a href="/admin/klatki/${dog.kennel_id}">← Klatka</a></p><h1>${esc(dog.name)}</h1>${flash(q)}${dog.photo ? dogPhoto(dog, true) : ''}
${dogForm({ action: `/admin/psy/${dog.id}`, dog, submit: 'Zapisz', kennels, currentKennel: dog.kennel_id })}
<section class="card"><h2>Usuń psa</h2><form method="post" action="/admin/psy/${dog.id}/usun"><button class="danger" type="submit">Usuń psa i jego spacery</button></form></section>`,
  });
}

function noWalkPage({ shelter, dogs, q }) {
  const rows = dogs
    .map(
      (d) => `<li class="row"><a class="kennel" href="/admin/psy/${d.id}">${dogPhoto(d)}<strong>${esc(d.name)}</strong><span>klatka ${esc(d.kennel_number)}${d.no_walk_reason ? ` · ${esc(d.no_walk_reason)}` : ''}</span></a>
<form method="post" action="/admin/psy/${d.id}/zdejmij-flage"><button type="submit">Można wyprowadzać</button></form></li>`
    )
    .join('');
  return adminLayout({
    title: 'Nie wyprowadzać',
    shelter,
    body: `<h1>Psy oznaczone „Nie wyprowadzać!”</h1>${flash(q)}<ul class="list">${rows || '<li>Żaden pies nie ma tej flagi.</li>'}</ul>`,
  });
}

function adminRankingPage({ shelter, rows }) {
  return adminLayout({ title: 'Ranking', shelter, body: rankingBody({ shelter, rows }) });
}

function adminsPage({ shelter, admins, me, q }) {
  const rows = admins
    .map(
      (a) => `<li class="row"><span>${esc(a.email)}${a.id === me ? ' (Ty)' : ''}</span>${
        a.id === me ? '' : `<form method="post" action="/admin/admini/${a.id}/usun"><button class="danger" type="submit">Usuń</button></form>`
      }</li>`
    )
    .join('');
  return adminLayout({
    title: 'Admini',
    shelter,
    body: `<h1>Admini schroniska</h1>${flash(q)}<ul class="list">${rows}</ul>
<section class="card"><h2>Zaproś kolejnego admina</h2><form method="post" action="/admin/admini" class="stack">
<label>E-mail<input name="email" type="email" required maxlength="120"></label><button type="submit">Wyślij zaproszenie</button></form>
<p class="hint">Tylko zalogowany admin może dodać kolejnego. Nie ma publicznej rejestracji do tego schroniska. Zapraszając kogoś, potwierdzasz, że działa w imieniu schroniska i zna <a href="/regulamin">regulamin</a>.</p></section>`,
  });
}

function sheltersPage({ shelters, q }) {
  const rows = shelters
    .map(
      (s) => `<li class="row"><span><strong>${esc(s.name)}</strong> (${esc(s.slug)}) – ${esc(s.status === 'active' ? 'aktywne' : 'czeka na akceptację')}<br>${s.place ? `<small>Strona lub adres: ${esc(s.place)}</small><br>` : ''}<small>${esc(s.admin_emails)}</small></span>${
        s.status === 'active'
          ? ''
          : `<span class="actions"><form method="post" action="/admin/schroniska/${s.id}/akceptuj"><button type="submit">Akceptuj</button></form><form method="post" action="/admin/schroniska/${s.id}/odrzuc" data-confirm="Odrzucić i usunąć to zgłoszenie?"><button class="danger" type="submit">Odrzuć</button></form></span>`
      }</li>`
    )
    .join('');
  return adminLayout({ title: 'Schroniska', isSuper: true, body: `<h1>Schroniska</h1>${flash(q)}<ul class="list">${rows || '<li>Brak schronisk.</li>'}</ul><script src="/static/confirm.js"></script>` });
}

function pendingPage() {
  return layout({
    title: 'Czekamy na akceptację',
    body: '<h1>Schronisko czeka na akceptację</h1><p>Twój e-mail jest potwierdzony. Aktywujemy schronisko po krótkiej weryfikacji i damy znać mailem. Zaloguj się ponownie później.</p>',
  });
}

// Karta do wydruku z kodem QR (przeglądarka: Drukuj → zapisz jako PDF lub drukarka).
function printPage({ title, big, lines, qrSvg, pngHref, backHref, url }) {
  return layout({
    title,
    body: `<p class="noprint"><a href="${esc(backHref)}">← Wróć</a></p>
<section class="sheet">
<p class="sheet-big">${esc(big)}</p>
<div class="qr" role="img" aria-label="Kod QR">${qrSvg}</div>
${lines.map((l) => `<p class="sheet-line">${esc(l)}</p>`).join('')}
<p class="sheet-url">${esc(url)}</p>
</section>
<p class="noprint"><button id="print-btn" type="button">Drukuj</button> <a class="btn alt" href="${esc(pngHref)}" download>Pobierz obraz PNG</a></p>
<script src="/static/print.js"></script>`,
  });
}

module.exports = {
  esc, landingPage, termsPage, messagePage, loginPage, verifyPage, kennelPage, rankingPage, instructionPage, dashboardPage,
  kennelAdminPage, dogAdminPage, noWalkPage, adminRankingPage, adminsPage, sheltersPage, pendingPage, printPage,
};
