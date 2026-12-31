export {};

const layout = document.querySelector<HTMLElement>('#reader-layout')!;
const sidebar = layout.querySelector<HTMLDetailsElement>('.chapter-sidebar details');
const separator = layout.querySelector<HTMLElement>('#chapter-resize');
const header = document.querySelector<HTMLElement>('#site-header')!;
const focus = layout.querySelector<HTMLButtonElement>('[data-focus]');
const copy = layout.querySelector<HTMLButtonElement>('[data-copy-link]');
const narrow = matchMedia('(max-width: 1000px)');

layout.querySelector('[data-print]')?.addEventListener('click', () => window.print());
focus?.addEventListener('click', () => {
  const active = layout.classList.toggle('focus');
  focus.setAttribute('aria-pressed', String(active));
  focus.querySelector('span')!.textContent = active ? 'Exit focus' : 'Focus';
});
let copyReset = 0;
copy?.addEventListener('click', async () => {
  const label = copy.querySelector('span')!;
  try {
    await navigator.clipboard.writeText(location.href);
    label.textContent = 'Copied';
  } catch {
    label.textContent = 'Copy unavailable';
  }
  clearTimeout(copyReset);
  copyReset = window.setTimeout(() => { label.textContent = 'Copy link'; }, 1600);
});

function readWidth() {
  try { return Number(localStorage.getItem('letzi-side')) || 240; } catch { return 240; }
}
let width = readWidth();
function setWidth(value: number) {
  width = Math.max(180, Math.min(400, Math.round(value)));
  layout.style.setProperty('--side', `${width}px`);
  separator?.setAttribute('aria-valuenow', String(width));
}
function saveWidth() {
  try { localStorage.setItem('letzi-side', String(width)); } catch {}
}
setWidth(width);
if (separator) {
  let drag: { id: number; x: number; width: number } | undefined;
  separator.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, width };
    separator.setPointerCapture(event.pointerId);
  });
  separator.addEventListener('pointermove', (event) => {
    if (drag?.id === event.pointerId) setWidth(drag.width + event.clientX - drag.x);
  });
  separator.addEventListener('lostpointercapture', () => {
    drag = undefined;
    saveWidth();
  });
  separator.addEventListener('keydown', (event) => {
    const sizes: Record<string, number> = { ArrowLeft: width - 10, ArrowRight: width + 10, Home: 180, End: 400 };
    if (!Object.hasOwn(sizes, event.key)) return;
    event.preventDefault();
    setWidth(sizes[event.key]);
    saveWidth();
  });
}

const outline = [...layout.querySelectorAll<HTMLAnchorElement>('[data-heading]')].flatMap((link) => {
  const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
  return heading ? [{ link, heading }] : [];
});

for (const { link, heading } of outline) {
  link.addEventListener('click', (event) => {
    if (!narrow.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (sidebar) sidebar.open = false;
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView();
  });
}

for (const heading of layout.querySelectorAll<HTMLElement>('.prose :is(h2,h3)[id]')) {
  const anchor = document.createElement('a');
  anchor.className = 'anchor';
  anchor.href = `#${encodeURIComponent(heading.id)}`;
  anchor.setAttribute('aria-label', `Link to ${heading.textContent}`);
  anchor.innerHTML = '<svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M9 1H14V3H16V8H14V10H11V8H13V3H9V5H7V3H9Z M4 6H7V8H4V13H9V10H11V14H9V16H3V14H1V9H3V6Z M6 8H8V6H10V8H8V10H6Z"/></svg>';
  heading.append(anchor);
}

let frame = 0;
function updateOutline() {
  frame = 0;
  const offset = header.offsetHeight + 36;
  const current = outline.findLast(({ heading }) => heading.getBoundingClientRect().top <= offset);
  for (const item of outline) {
    if (item === current) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}
function scheduleOutline() {
  if (!frame) frame = requestAnimationFrame(updateOutline);
}
if (outline.length) {
  addEventListener('scroll', scheduleOutline, { passive: true });
  addEventListener('resize', scheduleOutline);
  updateOutline();
}
