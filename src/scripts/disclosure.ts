export {};

const narrow = matchMedia('(max-width: 1000px)');
for (const details of document.querySelectorAll<HTMLDetailsElement>('[data-responsive-disclosure]')) {
  const sync = () => { details.open = !narrow.matches; };
  sync();
  narrow.addEventListener('change', sync);
}
