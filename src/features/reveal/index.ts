// Elements marked data-reveal ease in the first time they enter the viewport (the transition is in
// styles/base.css, which also leaves them in place for reduced motion and when scripts cannot run).
export function initReveal(root: ParentNode = document): void {
  const elements = root.querySelectorAll<HTMLElement>('[data-reveal]');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );
  for (const el of elements) observer.observe(el);
}
