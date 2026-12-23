// Pop-ups and the phone's keyboard (PH11). A phone's keyboard covers the lower
// part of the page without making it shorter, so a sheet fixed to the bottom
// ends up behind it. This keeps two values on the page's root, the top and the
// height of the part still visible, and the pop-ups' styles sit inside them.
const TOP = '--visible-top';
const HEIGHT = '--visible-height';

/** Follows the visible part of the screen; returns the function that stops. */
export function followVisibleArea(): () => void {
  const area = window.visualViewport;
  if (!area) return () => {};
  const root = document.documentElement.style;
  const clear = () => {
    root.removeProperty(TOP);
    root.removeProperty(HEIGHT);
  };
  let height = 0;
  const update = () => {
    // Zoomed in by hand: the pop-up keeps its place on the page.
    if (area.scale > 1.01) return clear();
    root.setProperty(TOP, `${area.offsetTop}px`);
    root.setProperty(HEIGHT, `${area.height}px`);
    if (area.height === height) return;
    height = area.height;
    // The keyboard came or went: keep the field being typed in within the pop-up's view.
    const field = document.activeElement;
    if (field?.matches('input, select, textarea') && field.closest('[role="dialog"]')) {
      requestAnimationFrame(() => field.scrollIntoView?.({ block: 'nearest' }));
    }
  };
  update();
  area.addEventListener('resize', update);
  area.addEventListener('scroll', update);
  return () => {
    area.removeEventListener('resize', update);
    area.removeEventListener('scroll', update);
    clear();
  };
}
