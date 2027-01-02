import { matchesQuery } from '../lib/query';

const catalog = document.querySelector<HTMLElement>('[data-catalog]')!;
const query = catalog.querySelector<HTMLInputElement>('[data-query]')!;
const sort = catalog.querySelector<HTMLSelectElement>('[data-sort]')!;
const clear = catalog.querySelector<HTMLButtonElement>('[data-clear]')!;
const count = catalog.querySelector<HTMLElement>('[data-count]')!;
const tagCount = catalog.querySelector<HTMLElement>('[data-tag-count]');
const chips = catalog.querySelector<HTMLElement>('[data-chips]')!;
const empty = catalog.querySelector<HTMLElement>('[data-empty]')!;
const tagMenu = catalog.querySelector<HTMLDetailsElement>('.tag-filter');
const checkboxes = [...catalog.querySelectorAll<HTMLInputElement>('[data-tag-label]')];
const groups = [...catalog.querySelectorAll<HTMLElement>('[data-group]')];
const rows = [...catalog.querySelectorAll<HTMLElement>('[data-row]')];
const rowLists = [...catalog.querySelectorAll<HTMLElement>('[data-rows]')].map((list) => ({
  list, rows: [...list.querySelectorAll<HTMLElement>('[data-row]')],
}));
const collator = new Intl.Collator('en');
const rowTags = new Map(rows.map((row) => [row, new Set<string>(JSON.parse(row.dataset.tags!))]));

function sortRows() {
  for (const { list, rows: original } of rowLists) {
    const sorted = [...original].sort((a, b) => sort.value === 'title'
      ? collator.compare(a.dataset.title!, b.dataset.title!)
      : b.dataset.date!.localeCompare(a.dataset.date!) || collator.compare(a.dataset.title!, b.dataset.title!));
    list.append(...sorted);
  }
}

function filterRows() {
  const checked = checkboxes.filter((checkbox) => checkbox.checked);
  let visible = 0;
  for (const row of rows) {
    row.hidden = !matchesQuery(row.dataset.text!, query.value) ||
      !checked.every((checkbox) => rowTags.get(row)!.has(checkbox.value));
    if (!row.hidden) visible++;
  }
  for (const group of groups) group.hidden = !group.querySelector('[data-row]:not([hidden])');
  empty.hidden = visible > 0;
  count.textContent = `${visible} ${visible === 1 ? 'item' : 'items'}`;
  if (tagCount) tagCount.textContent = checked.length ? `(${checked.length})` : '';
  clear.hidden = !checked.length && !query.value.trim();

  chips.replaceChildren(...checked.map((checkbox, index) => {
    const button = document.createElement('button');
    button.className = 'tag';
    button.type = 'button';
    button.textContent = `${checkbox.dataset.tagLabel} ×`;
    button.setAttribute('aria-label', `Remove ${checkbox.dataset.tagLabel} filter`);
    button.addEventListener('click', () => {
      checkbox.checked = false;
      filterRows();
      const remaining = chips.querySelectorAll('button');
      (remaining[Math.min(index, remaining.length - 1)] ?? tagMenu?.querySelector('summary') ?? query).focus();
    });
    return button;
  }));
}

query.addEventListener('input', filterRows);
sort.addEventListener('change', sortRows);
checkboxes.forEach((checkbox) => checkbox.addEventListener('change', filterRows));
function resetFilters() {
  query.value = '';
  checkboxes.forEach((checkbox) => { checkbox.checked = false; });
  filterRows();
}

clear.addEventListener('click', () => {
  resetFilters();
  query.focus();
});

for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-catalog-topic][href^="#"]')) {
  link.addEventListener('click', (event) => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) return;

    event.preventDefault();
    if (target.closest('[hidden]')) resetFilters();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    });
  });
}
tagMenu?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && tagMenu.open) {
    event.preventDefault();
    tagMenu.open = false;
    tagMenu.querySelector('summary')?.focus();
  }
});
document.addEventListener('click', (event) => {
  if (tagMenu?.open && event.target instanceof Node && !tagMenu.contains(event.target)) tagMenu.open = false;
});
if (sort.value !== 'updated') sortRows();
filterRows();
