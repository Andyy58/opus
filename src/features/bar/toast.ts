// The bar's short notice (a piece change, the hidden tune): shown for a moment, read out by screen readers
// through the element's role="status".

/** How long a notice stays, ms. */
const TOAST_MS = 3600;

export type Announce = (text: string) => void;

export function createToast(el: HTMLElement | null): Announce {
  let timer = 0;
  return (text) => {
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(timer);
    timer = window.setTimeout(() => el.classList.remove('show'), TOAST_MS);
  };
}
