/* global document, localStorage, window */
// Sets light or dark before the page first draws, so a dark page never flashes
// white (UX26). The same rule as `resolveTheme` in src/ui/theme.ts, which takes
// over once the app loads; a file of its own because the security policy allows
// no inline scripts.
(function () {
  var choice = null;
  try {
    choice = localStorage.getItem('rp.theme');
  } catch {
    // Private windows can refuse storage; the device's setting is used.
  }
  var dark =
    choice === 'dark' ||
    (choice !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
