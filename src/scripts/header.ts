export {};

const root = document.documentElement;
const header = document.querySelector<HTMLElement>('#site-header')!;
const nav = document.querySelector<HTMLElement>('#site-nav')!;
const menu = document.querySelector<HTMLButtonElement>('#menu-trigger')!;
const theme = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
const progress = document.querySelector<HTMLElement>('#reading-progress');
const darkPreference = matchMedia('(prefers-color-scheme: dark)');
const narrow = matchMedia('(max-width: 1000px)');

function readTheme() {
  try {
    const stored = localStorage.getItem('letzi-theme');
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {}
  return darkPreference.matches ? 'dark' : 'light';
}

function setTheme(value: 'light' | 'dark') {
  root.dataset.theme = value;
  theme.setAttribute('aria-label', value === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}
setTheme(readTheme());
darkPreference.addEventListener('change', () => setTheme(readTheme()));
theme.addEventListener('click', () => {
  const value = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(value);
  try { localStorage.setItem('letzi-theme', value); } catch {}
});

function setMenu(open: boolean, restoreFocus = false) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  if (restoreFocus && menu.offsetWidth) menu.focus({ preventScroll: true });
}

menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', (event) => {
  if (!event.defaultPrevented && event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false, nav.contains(document.activeElement));
  }
});
document.addEventListener('click', (event) => {
  if (event.target instanceof Node && !header.contains(event.target) && nav.classList.contains('open')) {
    setMenu(false, nav.contains(document.activeElement));
  }
});
narrow.addEventListener('change', () => setMenu(false, nav.contains(document.activeElement)));

let compact = false;
function measureVisible() {
  root.style.setProperty('--header-current-height', `${header.offsetHeight}px`);
}
function measureExpanded() {
  header.classList.remove('compact');
  root.style.setProperty('--header-full-height', `${header.offsetHeight}px`);
  header.classList.toggle('compact', compact);
  measureVisible();
}

function updateScroll() {
  const y = Math.max(0, window.scrollY);
  // Hysteresis prevents re-expansion near the collapse threshold.
  const next = compact ? y > 80 : y >= 220;
  if (next !== compact) {
    compact = next;
    header.classList.toggle('compact', compact);
    if (nav.classList.contains('open') || !narrow.matches) {
      setMenu(false, compact && nav.contains(document.activeElement));
      if (!compact && !narrow.matches && document.activeElement === menu) {
        nav.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
      }
    }
    measureVisible();
  }
  if (progress) {
    const range = root.scrollHeight - innerHeight;
    progress.style.width = `${range > 0 ? Math.min(100, 100 * y / range) : 0}%`;
  }
}

let frame = 0;
let needsMeasure = false;
function schedule(measure: boolean) {
  needsMeasure ||= measure;
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (needsMeasure) measureExpanded();
    needsMeasure = false;
    updateScroll();
  });
}
addEventListener('scroll', () => schedule(false), { passive: true });
addEventListener('resize', () => schedule(true));
addEventListener('pageshow', () => schedule(true));
measureExpanded();
updateScroll();
