// Punkt wejścia dla hostingu z Phusion Passenger (np. MyDevil), który uruchamia plik app.js.
// Passenger startuje aplikację bez flagi --env-file, więc plik .env wczytujemy tutaj.
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

require('./server');
