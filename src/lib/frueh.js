/*
  Das einzige Skript, das direkt im <head> steht (Basis.astro). Es liegt hier als Text,
  weil astro.config.mjs daraus die Prüfsumme für die Content-Security-Policy rechnet:
  Text und Prüfsumme können so nie auseinanderlaufen.
*/
export const FRUEH = `
// Zugangs-Tor: in dieser Sitzung schon freigeschaltet? Dann sofort ausblenden
// (kein Aufblitzen). sessionStorage statt localStorage: Die Freischaltung gilt nur
// für den aktuellen Besuch (Tab/Sitzung).
try {
  if (sessionStorage.getItem('tor') === 'auf') document.documentElement.dataset.tor = 'auf';
} catch (e) {}
// Beim Öffnen nie direkt ins Vollbild: steht noch #lb-... in der Adresse (neu geladen,
// Tab wiederhergestellt, Link kopiert), sähe man zuerst nur eine weisse Fläche.
if (location.hash.indexOf('#lb-') === 0) {
  history.replaceState(null, '', location.pathname + location.search);
}
// Seite immer zuoberst öffnen, auch aus dem bfcache.
try {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
} catch (e) {}
addEventListener('pageshow', function () {
  window.scrollTo(0, 0);
});
`;
