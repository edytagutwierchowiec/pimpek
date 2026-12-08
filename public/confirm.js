// Pytanie „na pewno?” przed wysłaniem formularza z atrybutem data-confirm (CSP nie dopuszcza skryptów w treści strony).
document.addEventListener('submit', (e) => {
  const message = e.target.dataset && e.target.dataset.confirm;
  if (message && !window.confirm(message)) e.preventDefault();
});
