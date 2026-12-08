# Licencje komponentów zewnętrznych / Third-party notices

PIMPEK jest udostępniany na licencji [MIT](LICENSE). Korzysta z bibliotek open source, które zachowują **własne licencje**. Pełne teksty licencji są w plikach `LICENSE` każdej biblioteki w folderze `node_modules/` po wykonaniu `npm install`.

*PIMPEK is MIT-licensed. It uses open-source libraries that keep their own licenses; full license texts are in each package's `LICENSE` file under `node_modules/` after `npm install`.*

## Podsumowanie

- Bibliotek w instalacji produkcyjnej (bez narzędzi testowych): **138**, w tym 28 opcjonalnych wariantów dla różnych systemów – `npm` pobiera tylko ten, który pasuje do Twojego komputera lub serwera.
- Licencje: MIT (95), Apache-2.0 (14), ISC (12), LGPL-3.0-or-later (10), Apache-2.0 AND LGPL-3.0-or-later (3), MIT-0 (1), BSD-3-Clause (1), Apache-2.0 AND LGPL-3.0-or-later AND MIT (1), 0BSD (1).
- Wszystkie pozwalają na użycie, zmiany i rozpowszechnianie, także komercyjne. Żadna nie wymaga zmiany licencji PIMPKA.
- `busboy` i `streamsearch` nie mają licencji w opisie paczki; ich plik `LICENSE` to licencja MIT.

## Uwaga: sharp i libvips (LGPL-3.0)

Biblioteka [sharp](https://sharp.pixelplumbing.com) (Apache-2.0) przy instalacji pobiera gotowy moduł graficzny **libvips** na licencji **LGPL-3.0-or-later**. Moduł ten **nie jest częścią repozytorium ani paczki w Releases** – pobiera go `npm install` u osoby, która instaluje aplikację. libvips jest używany jako osobna, dynamicznie ładowana biblioteka, więc licencja LGPL nie obejmuje kodu PIMPKA. Kod źródłowy libvips: https://github.com/libvips/libvips. Jeśli rozpowszechniasz PIMPKA razem z folderem `node_modules`, dołącz informację o licencji libvips (jest w paczce `@img/sharp-libvips-*`).

## Usługi zewnętrzne

- **Cloudflare Turnstile** (opcjonalna CAPTCHA, domyślnie wyłączona) – usługa Cloudflare, nie biblioteka. Zasady: https://www.cloudflare.com/turnstile-privacy-policy/
- **Resend** (opcjonalna wysyłka maili zamiast SMTP) – wywoływana przez API, bez biblioteki.

## Grafiki i zdjęcia

- `public/pimpek.svg` (kundelek) – część projektu, licencja MIT.
- `public/widescope-logo.jpg` – logo WideScope Sp. z o.o., **nie jest objęte licencją MIT**.
- Zdjęcia psów w trybie demo (`scripts/demo-photos/`) i na zrzutach ekranu (`public/jak/`) – Wikimedia Commons, domena publiczna lub CC0: [CREDITS.md](scripts/demo-photos/CREDITS.md).
- Fonty: brak – aplikacja używa fontów systemowych.

## Biblioteki (pogrubione = używane bezpośrednio)

| Pakiet | Wersja | Licencja | Źródło |
|---|---|---|---|
| **express** | 5.3.0 | MIT | [link](https://github.com/expressjs/express) |
| **express-rate-limit** | 8.7.5 | MIT | [link](https://github.com/express-rate-limit/express-rate-limit) |
| **helmet** | 8.3.1 | MIT | [link](https://github.com/helmetjs/helmet) |
| **multer** | 2.5.0 | MIT | [link](https://github.com/expressjs/multer) |
| **nodemailer** | 10.6.5 | MIT-0 | [link](https://github.com/nodemailer/nodemailer) |
| **qrcode** | 1.5.4 | MIT | [link](https://github.com/soldair/node-qrcode) |
| **sharp** | 0.35.6 | Apache-2.0 | [link](https://github.com/lovell/sharp) |
| @img/colour | 1.1.0 | MIT | [link](https://github.com/lovell/colour) |
| accepts | 2.0.0 | MIT | [link](https://github.com/jshttp/accepts) |
| ansi-regex | 5.0.1 | MIT | [link](https://github.com/chalk/ansi-regex) |
| ansi-styles | 4.3.0 | MIT | [link](https://github.com/chalk/ansi-styles) |
| append-field | 1.0.0 | MIT | [link](http://github.com/LinusU/node-append-field) |
| body-parser | 2.4.0 | MIT | [link](https://github.com/expressjs/body-parser) |
| busboy | 1.6.0 | MIT | [link](http://github.com/mscdex/busboy) |
| bytes | 3.1.2 | MIT | [link](https://github.com/visionmedia/bytes.js) |
| call-bind-apply-helpers | 1.0.2 | MIT | [link](https://github.com/ljharb/call-bind-apply-helpers) |
| call-bound | 1.0.4 | MIT | [link](https://github.com/ljharb/call-bound) |
| camelcase | 5.3.1 | MIT | [link](https://github.com/sindresorhus/camelcase) |
| cliui | 6.0.0 | ISC | [link](http://github.com/yargs/cliui) |
| color-convert | 2.0.1 | MIT | [link](https://github.com/Qix-/color-convert) |
| color-name | 1.1.4 | MIT | git@github.com:colorjs/color-name |
| content-disposition | 2.0.1 | MIT | [link](https://github.com/jshttp/content-disposition) |
| content-type | 2.1.0 | MIT | [link](https://github.com/jshttp/content-type) |
| cookie | 0.7.2 | MIT | [link](https://github.com/jshttp/cookie) |
| cookie-signature | 1.2.2 | MIT | [link](https://github.com/visionmedia/node-cookie-signature) |
| debug | 4.4.3 | MIT | [link](https://github.com/debug-js/debug) |
| decamelize | 1.2.0 | MIT | [link](https://github.com/sindresorhus/decamelize) |
| depd | 2.0.0 | MIT | [link](https://github.com/dougwilson/nodejs-depd) |
| detect-libc | 2.1.2 | Apache-2.0 | [link](https://github.com/lovell/detect-libc) |
| dijkstrajs | 1.0.3 | MIT | [link](https://github.com/tcort/dijkstrajs) |
| dunder-proto | 1.0.1 | MIT | [link](https://github.com/es-shims/dunder-proto) |
| ee-first | 1.1.1 | MIT | [link](https://github.com/jonathanong/ee-first) |
| emoji-regex | 8.0.0 | MIT | [link](https://github.com/mathiasbynens/emoji-regex) |
| encodeurl | 2.0.3 | MIT | [link](https://github.com/pillarjs/encodeurl) |
| es-define-property | 1.0.1 | MIT | [link](https://github.com/ljharb/es-define-property) |
| es-errors | 1.3.0 | MIT | [link](https://github.com/ljharb/es-errors) |
| es-object-atoms | 1.1.2 | MIT | [link](https://github.com/ljharb/es-object-atoms) |
| escape-html | 1.0.3 | MIT | [link](https://github.com/component/escape-html) |
| etag | 1.8.1 | MIT | [link](https://github.com/jshttp/etag) |
| finalhandler | 2.1.1 | MIT | [link](https://github.com/pillarjs/finalhandler) |
| find-up | 4.1.0 | MIT | [link](https://github.com/sindresorhus/find-up) |
| forwarded | 0.2.0 | MIT | [link](https://github.com/jshttp/forwarded) |
| fresh | 2.0.0 | MIT | [link](https://github.com/jshttp/fresh) |
| function-bind | 1.1.2 | MIT | [link](https://github.com/Raynos/function-bind) |
| get-caller-file | 2.0.5 | ISC | [link](https://github.com/stefanpenner/get-caller-file) |
| get-intrinsic | 1.3.0 | MIT | [link](https://github.com/ljharb/get-intrinsic) |
| get-proto | 1.0.1 | MIT | [link](https://github.com/ljharb/get-proto) |
| gopd | 1.2.0 | MIT | [link](https://github.com/ljharb/gopd) |
| has-symbols | 1.1.0 | MIT | [link](https://github.com/inspect-js/has-symbols) |
| hasown | 2.0.4 | MIT | [link](https://github.com/inspect-js/hasOwn) |
| http-errors | 2.0.1 | MIT | [link](https://github.com/jshttp/http-errors) |
| iconv-lite | 0.7.3 | MIT | [link](https://github.com/pillarjs/iconv-lite) |
| inherits | 2.0.4 | ISC | [link](https://github.com/isaacs/inherits) |
| ip-address | 10.7.7 | MIT | [link](https://github.com/beaugunderson/ip-address) |
| ipaddr.js | 1.9.1 | MIT | [link](https://github.com/whitequark/ipaddr.js) |
| is-fullwidth-code-point | 3.0.0 | MIT | [link](https://github.com/sindresorhus/is-fullwidth-code-point) |
| is-promise | 4.0.0 | MIT | [link](https://github.com/then/is-promise) |
| locate-path | 5.0.0 | MIT | [link](https://github.com/sindresorhus/locate-path) |
| math-intrinsics | 1.1.0 | MIT | [link](https://github.com/es-shims/math-intrinsics) |
| media-typer | 1.1.1 | MIT | [link](https://github.com/jshttp/media-typer) |
| media-typer | 0.3.0 | MIT | [link](https://github.com/jshttp/media-typer) |
| merge-descriptors | 2.0.0 | MIT | [link](https://github.com/sindresorhus/merge-descriptors) |
| mime-db | 1.54.0 | MIT | [link](https://github.com/jshttp/mime-db) |
| mime-db | 1.52.0 | MIT | [link](https://github.com/jshttp/mime-db) |
| mime-types | 3.0.2 | MIT | [link](https://github.com/jshttp/mime-types) |
| mime-types | 2.1.35 | MIT | [link](https://github.com/jshttp/mime-types) |
| ms | 2.1.3 | MIT | [link](https://github.com/vercel/ms) |
| negotiator | 1.1.0 | MIT | [link](https://github.com/jshttp/negotiator) |
| object-inspect | 1.14.0 | MIT | ssh://github.com/inspect-js/object-inspect |
| on-finished | 2.4.2 | MIT | [link](https://github.com/jshttp/on-finished) |
| once | 1.4.0 | ISC | [link](https://github.com/isaacs/once) |
| p-limit | 2.3.0 | MIT | [link](https://github.com/sindresorhus/p-limit) |
| p-locate | 4.1.0 | MIT | [link](https://github.com/sindresorhus/p-locate) |
| p-try | 2.2.0 | MIT | [link](https://github.com/sindresorhus/p-try) |
| parseurl | 1.3.3 | MIT | [link](https://github.com/pillarjs/parseurl) |
| path-exists | 4.0.0 | MIT | [link](https://github.com/sindresorhus/path-exists) |
| path-to-regexp | 8.4.2 | MIT | [link](https://github.com/pillarjs/path-to-regexp) |
| pngjs | 5.0.0 | MIT | [link](https://github.com/lukeapage/pngjs) |
| proxy-addr | 2.0.8 | MIT | [link](https://github.com/jshttp/proxy-addr) |
| qs | 6.17.1 | BSD-3-Clause | [link](https://github.com/ljharb/qs) |
| range-parser | 1.3.0 | MIT | [link](https://github.com/jshttp/range-parser) |
| raw-body | 3.0.2 | MIT | [link](https://github.com/stream-utils/raw-body) |
| require-directory | 2.1.1 | MIT | [link](https://github.com/troygoode/node-require-directory) |
| require-main-filename | 2.0.0 | ISC | ssh://git@github.com/yargs/require-main-filename |
| router | 2.3.0 | MIT | [link](https://github.com/pillarjs/router) |
| safer-buffer | 2.1.2 | MIT | [link](https://github.com/ChALkeR/safer-buffer) |
| semver | 7.8.6 | ISC | [link](https://github.com/npm/node-semver) |
| send | 1.2.1 | MIT | [link](https://github.com/pillarjs/send) |
| serve-static | 2.2.1 | MIT | [link](https://github.com/expressjs/serve-static) |
| set-blocking | 2.0.0 | ISC | [link](https://github.com/yargs/set-blocking) |
| setprototypeof | 1.2.0 | ISC | [link](https://github.com/wesleytodd/setprototypeof) |
| side-channel | 1.1.1 | MIT | [link](https://github.com/ljharb/side-channel) |
| side-channel-list | 1.0.1 | MIT | [link](https://github.com/ljharb/side-channel-list) |
| side-channel-map | 1.0.1 | MIT | [link](https://github.com/ljharb/side-channel-map) |
| side-channel-weakmap | 1.0.2 | MIT | [link](https://github.com/ljharb/side-channel-weakmap) |
| statuses | 2.0.2 | MIT | [link](https://github.com/jshttp/statuses) |
| streamsearch | 1.1.0 | MIT | [link](http://github.com/mscdex/streamsearch) |
| string-width | 4.2.3 | MIT | [link](https://github.com/sindresorhus/string-width) |
| strip-ansi | 6.0.1 | MIT | [link](https://github.com/chalk/strip-ansi) |
| toidentifier | 1.0.1 | MIT | [link](https://github.com/component/toidentifier) |
| type-is | 1.6.18 | MIT | [link](https://github.com/jshttp/type-is) |
| type-is | 2.1.0 | MIT | [link](https://github.com/jshttp/type-is) |
| unpipe | 1.0.0 | MIT | [link](https://github.com/stream-utils/unpipe) |
| vary | 1.1.2 | MIT | [link](https://github.com/jshttp/vary) |
| which-module | 2.0.1 | ISC | [link](https://github.com/nexdrew/which-module) |
| wrap-ansi | 6.2.0 | MIT | [link](https://github.com/chalk/wrap-ansi) |
| wrappy | 1.0.2 | ISC | [link](https://github.com/npm/wrappy) |
| y18n | 4.0.3 | ISC | git@github.com:yargs/y18n |
| yargs | 15.4.1 | MIT | [link](https://github.com/yargs/yargs) |
| yargs-parser | 18.1.3 | ISC | [link](https://github.com/yargs/yargs-parser) |

## Warianty opcjonalne (zależne od systemu)

| Pakiet | Wersja | Licencja | Źródło |
|---|---|---|---|
| @emnapi/runtime | 1.11.3 | MIT | [link](https://www.npmjs.com/package/@emnapi/runtime) |
| @img/sharp-darwin-arm64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-darwin-arm64) |
| @img/sharp-darwin-x64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-darwin-x64) |
| @img/sharp-freebsd-wasm32 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-freebsd-wasm32) |
| @img/sharp-libvips-darwin-arm64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-darwin-arm64) |
| @img/sharp-libvips-darwin-x64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-darwin-x64) |
| @img/sharp-libvips-linux-arm | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linux-arm) |
| @img/sharp-libvips-linux-arm64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linux-arm64) |
| @img/sharp-libvips-linux-ppc64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linux-ppc64) |
| @img/sharp-libvips-linux-riscv64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linux-riscv64) |
| @img/sharp-libvips-linux-s390x | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linux-s390x) |
| @img/sharp-libvips-linux-x64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linux-x64) |
| @img/sharp-libvips-linuxmusl-arm64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linuxmusl-arm64) |
| @img/sharp-libvips-linuxmusl-x64 | 1.3.5 | LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-libvips-linuxmusl-x64) |
| @img/sharp-linux-arm | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linux-arm) |
| @img/sharp-linux-arm64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linux-arm64) |
| @img/sharp-linux-ppc64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linux-ppc64) |
| @img/sharp-linux-riscv64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linux-riscv64) |
| @img/sharp-linux-s390x | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linux-s390x) |
| @img/sharp-linux-x64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linux-x64) |
| @img/sharp-linuxmusl-arm64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linuxmusl-arm64) |
| @img/sharp-linuxmusl-x64 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-linuxmusl-x64) |
| @img/sharp-wasm32 | 0.35.6 | Apache-2.0 AND LGPL-3.0-or-later AND MIT | [link](https://www.npmjs.com/package/@img/sharp-wasm32) |
| @img/sharp-webcontainers-wasm32 | 0.35.6 | Apache-2.0 | [link](https://www.npmjs.com/package/@img/sharp-webcontainers-wasm32) |
| @img/sharp-win32-arm64 | 0.35.6 | Apache-2.0 AND LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-win32-arm64) |
| @img/sharp-win32-ia32 | 0.35.6 | Apache-2.0 AND LGPL-3.0-or-later | [link](https://www.npmjs.com/package/@img/sharp-win32-ia32) |
| @img/sharp-win32-x64 | 0.35.6 | Apache-2.0 AND LGPL-3.0-or-later | [link](https://github.com/lovell/sharp) |
| tslib | 2.9.1 | 0BSD | [link](https://www.npmjs.com/package/tslib) |

---
Wykaz wygenerowany z `package-lock.json` (wersja 1.2.1).
