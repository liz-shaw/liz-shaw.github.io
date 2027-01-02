export {};

const layout = document.querySelector<HTMLElement>('#reader-layout')!;
const separator = layout.querySelector<HTMLElement>('#chapter-resize');
const header = document.querySelector<HTMLElement>('#site-header')!;
const focus = layout.querySelector<HTMLButtonElement>('[data-focus]');
const copy = layout.querySelector<HTMLButtonElement>('[data-copy-link]');
const compactOutline = matchMedia('(width < 1001px)');
const wideCanvas = layout.classList.contains('xmind-reader-layout');

layout.querySelector('[data-print]')?.addEventListener('click', () => window.print());
focus?.addEventListener('click', () => {
  const active = layout.classList.toggle('focus');
  focus.setAttribute('aria-pressed', String(active));
  const panel = separator ? 'chapters' : 'outline';
  focus.querySelector('span')!.textContent = wideCanvas ? (active ? 'Show ' : 'Hide ') + panel
    : active ? 'Exit focus' : 'Focus';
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

const minWidth = Number(separator?.getAttribute('aria-valuemin') ?? 200);
const maxWidth = Number(separator?.getAttribute('aria-valuemax') ?? 220);
const initialWidth = Number(separator?.getAttribute('aria-valuenow') ?? 216);
const widthKey = wideCanvas ? 'letzi-xmind-side' : 'letzi-side';
function readWidth() {
  try { return Number(localStorage.getItem(widthKey)) || initialWidth; } catch { return initialWidth; }
}
let width = readWidth();
function setWidth(value: number) {
  width = Math.max(minWidth, Math.min(maxWidth, Math.round(value)));
  layout.style.setProperty('--side', `${width}px`);
  separator?.setAttribute('aria-valuenow', String(width));
}
function saveWidth() {
  try { localStorage.setItem(widthKey, String(width)); } catch {}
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
    const sizes: Record<string, number> = { ArrowLeft: width - 4, ArrowRight: width + 4, Home: minWidth, End: maxWidth };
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
    if (!compactOutline.matches || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (location.hash === link.hash) heading.scrollIntoView();
    }));
  });
}

for (const heading of layout.querySelectorAll<HTMLElement>('.prose :is(h2,h3,h4)[id]')) {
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

const imageDialog = document.querySelector<HTMLDialogElement>('.image-dialog');
const enlarged = imageDialog?.querySelector('img');
const images = layout.querySelectorAll<HTMLImageElement>('.reader .prose img[src]');

function onlyMedia(node: Node): boolean {
  if (node.nodeType === Node.TEXT_NODE) return /^[\s\u200b]*$/u.test(node.textContent ?? '');
  if (!(node instanceof HTMLElement)) return node.nodeType === Node.COMMENT_NODE;
  if (node.matches('img, br, source')) return true;
  return node.matches('p, a, span, em, strong, picture') && [...node.childNodes].every(onlyMedia);
}

for (const block of layout.querySelectorAll<HTMLElement>('.reader .prose :is(p, li):has(img[src])')) {
  if ([...block.childNodes].every(onlyMedia)) block.classList.add('standalone-media');
}

if (imageDialog && enlarged && typeof imageDialog.showModal === 'function') {
  for (const image of images) {
    if (image.closest('a, button')) continue;
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'image-zoom';
    trigger.setAttribute('aria-label', image.alt ? `Enlarge image: ${image.alt}` : 'Enlarge image');
    trigger.setAttribute('aria-haspopup', 'dialog');
    image.replaceWith(trigger);
    trigger.append(image);
    trigger.addEventListener('click', () => {
      enlarged.src = image.currentSrc || image.src;
      enlarged.alt = image.alt;
      imageDialog.showModal();
    });
  }
  imageDialog.addEventListener('click', (event) => {
    if (event.target === imageDialog) imageDialog.close();
  });
  imageDialog.addEventListener('close', () => enlarged.removeAttribute('src'));
}
