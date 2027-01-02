import type { MindMap, MindMapImage, MindMapLine, MindMapSheet, MindMapTopic } from '../lib/xmind-model';

const svgNS = 'http://www.w3.org/2000/svg';
const gapX = 44;
const gapY = 14;
const margin = 48;
const readableScale = 0.75;
const fit = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const searchable = (value: string) => value.normalize('NFKC').toLocaleLowerCase();

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

type TopicRow = { node: MindMapTopic; ancestors: string[] };
type Box = { x: number; y: number; width: number; height: number };

function flatten(node: MindMapTopic, ancestors: string[] = []): TopicRow[] {
  return [{ node, ancestors }, ...node.children.flatMap((child) => flatten(child, [...ancestors, node.id]))];
}

class XmindReader extends HTMLElement {
  #loaded = false;
  #observer?: IntersectionObserver;

  connectedCallback() {
    if (this.#loaded) return;
    if (!('IntersectionObserver' in window)) {
      void this.#load();
      return;
    }
    this.#observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        this.#observer?.disconnect();
        void this.#load();
      }
    }, { rootMargin: '200px' });
    this.#observer.observe(this);
  }

  disconnectedCallback() { this.#observer?.disconnect(); }

  async #load() {
    if (this.#loaded) return;
    this.#loaded = true;
    const status = element('p', 'xmind-status', 'Loading XMind…');
    status.setAttribute('role', 'status');
    this.append(status);
    try {
      const src = new URL(this.dataset.source ?? '', location.origin);
      if (src.origin !== location.origin || !src.pathname.startsWith('/xmind-data/')) throw new Error('Invalid source');
      const response = await fetch(src, { mode: 'same-origin' });
      if (!response.ok) throw new Error('Unavailable XMind');
      const data = await response.json() as MindMap | { error: 'password-protected' } | null;
      if (data && 'error' in data) {
        status.textContent = 'This XMind file is password-protected. Open the original in XMind to view it.';
        return;
      }
      if (!data?.sheets?.length) throw new Error('Unavailable XMind');
      startReader(this, data, status);
    } catch {
      status.textContent = 'XMind preview unavailable. The original file is available above.';
    }
  }
}

function startReader(host: HTMLElement, map: MindMap, status: HTMLElement) {
  const toolbar = element('div', 'xmind-tools');
  const viewport = element('div', 'xmind-viewport');
  const stage = element('div', 'xmind-stage');
  const canvas = element('div', 'xmind-canvas');
  const edges = document.createElementNS(svgNS, 'svg');
  edges.classList.add('xmind-edges');
  edges.setAttribute('aria-hidden', 'true');
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', host.dataset.title || 'XMind canvas');
  const notes = element('section', 'xmind-notes');
  notes.setAttribute('aria-label', 'Topic notes');
  const noteTitle = element('strong');
  const noteBody = element('div');
  notes.hidden = true;
  notes.append(noteTitle, noteBody);
  const sheetMenu = element('select');
  sheetMenu.setAttribute('aria-label', 'XMind sheet');
  map.sheets.forEach(({ title }, i) => {
    const option = element('option', '', title);
    option.value = String(i);
    sheetMenu.append(option);
  });
  const query = element('input');
  query.type = 'search';
  query.placeholder = 'Search topics';
  query.setAttribute('aria-label', 'Search XMind topics');
  const search = element('form', 'xmind-search');
  search.setAttribute('role', 'search');
  search.setAttribute('aria-label', 'XMind');
  function button(parent: HTMLElement, label: string, action: () => void, accessibleName = label) {
    const control = element('button', '', label);
    control.type = 'button';
    control.setAttribute('aria-label', accessibleName);
    control.addEventListener('click', action);
    parent.append(control);
    return control;
  }
  const imageDialog = element('dialog', 'xmind-image-dialog');
  imageDialog.setAttribute('aria-label', 'XMind image preview');
  const imageTools = element('div', 'xmind-image-tools');
  const actualSize = button(imageTools, 'Actual size', () => {
    const actual = imageDialog.classList.toggle('is-actual-size');
    actualSize.textContent = actual ? 'Fit image' : 'Actual size';
  });
  button(imageTools, 'Close', () => imageDialog.close());
  const imageView = element('div', 'xmind-image-view');
  const originalImage = element('img');
  imageView.append(originalImage);
  imageDialog.append(imageTools, imageView);
  imageDialog.addEventListener('close', () => originalImage.removeAttribute('src'));
  function previewImage(image: MindMapImage, alt: string) {
    imageDialog.classList.remove('is-actual-size');
    actualSize.textContent = 'Actual size';
    originalImage.src = image.src;
    originalImage.alt = alt;
    imageDialog.showModal();
    imageView.scrollTo(0, 0);
  }
  search.append(query);
  const previous = button(search, '‹', () => selectResult(-1), 'Previous XMind result');
  const next = button(search, '›', () => selectResult(1), 'Next XMind result');
  const results = element('output', 'xmind-result-count');
  search.append(results);
  toolbar.append(sheetMenu, search);
  button(toolbar, 'Expand All', () => setAllExpanded(true));
  button(toolbar, 'Collapse All', () => setAllExpanded(false));
  button(toolbar, 'Fit to View', () => fitToView('fit'));
  button(toolbar, '−', () => zoomBy(1 / 1.25), 'Zoom out');
  button(toolbar, '+', () => zoomBy(1.25), 'Zoom in');
  button(toolbar, 'Reset Zoom', () => setZoom(1));
  const zoom = element('output', 'xmind-zoom', '100%');
  zoom.setAttribute('aria-label', 'Zoom level');
  toolbar.append(zoom);
  const fullscreen = button(toolbar, 'Full screen', () => { void toggleFullscreen(); });
  fullscreen.hidden = !document.fullscreenEnabled;
  canvas.append(edges);
  stage.append(canvas);
  viewport.append(stage);
  host.append(toolbar, viewport, notes, imageDialog);
  if (map.thumbnail && /^data:image\/(?:png|jpeg|gif|webp);base64,/u.test(map.thumbnail)) {
    const preview = element('details', 'xmind-original');
    const image = element('img');
    image.alt = host.dataset.title || 'XMind';
    image.loading = 'lazy';
    image.src = map.thumbnail;
    preview.append(element('summary', '', 'Original preview'), image);
    host.append(preview);
  }
  status.textContent = map.omittedImages
    ? 'Some embedded images are unavailable in this preview (' + map.omittedImages + ').' : '';
  status.hidden = !status.textContent;

  const sheetRows = map.sheets.map(({ root }) => flatten(root));
  const folded = map.sheets.map(() => new Set<string>());
  let sheetIndex = 0;
  let resultIndex = -1;
  let matches: { sheet: number; row: TopicRow }[] = [];
  let currentId: string | undefined;
  let scale = 1;
  let zoomMode: 'initial' | 'fit' | 'manual' = 'initial';
  let bounds = { width: 1, height: 1 };
  let cards = new Map<string, HTMLElement>();

  function resizeStage() {
    canvas.style.width = bounds.width + 'px';
    canvas.style.height = bounds.height + 'px';
    canvas.style.transform = 'scale(' + scale + ')';
    stage.style.width = Math.ceil(bounds.width * scale) + 'px';
    stage.style.height = Math.ceil(bounds.height * scale) + 'px';
    stage.style.marginBlockStart = Math.max(0, Math.floor((viewport.clientHeight - stage.offsetHeight) / 2)) + 'px';
    zoom.textContent = Math.round(scale * 1000) / 10 + '%';
  }

  function fitScale() {
    return Math.min(1, Math.max(1, viewport.clientWidth - 2) / bounds.width,
      Math.max(1, viewport.clientHeight - 2) / bounds.height);
  }

  function setZoom(value: number, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
    const mapX = (viewport.scrollLeft + x - stage.offsetLeft) / scale;
    const mapY = (viewport.scrollTop + y - stage.offsetTop) / scale;
    zoomMode = 'manual';
    scale = fit(value, Math.min(0.25, fitScale()), 2.5);
    resizeStage();
    viewport.scrollTo(stage.offsetLeft + mapX * scale - x, stage.offsetTop + mapY * scale - y);
  }

  function fitToView(mode: 'initial' | 'fit') {
    zoomMode = mode;
    const exact = fitScale();
    scale = mode === 'initial' ? Math.max(readableScale, exact) : exact;
    resizeStage();
    if (scale > exact) centerTopic(map.sheets[sheetIndex].root.id);
    else viewport.scrollTo(0, 0);
  }

  function zoomBy(factor: number) { setZoom(scale * factor); }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === host) await document.exitFullscreen();
      else await host.requestFullscreen();
    } catch {
      results.textContent = 'Full screen unavailable';
    }
  }

  host.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement === host ? 'Exit full screen' : 'Full screen';
    fullscreen.textContent = label;
    fullscreen.setAttribute('aria-label', label);
  });

  function showNotes(node?: MindMapTopic) {
    notes.hidden = !node?.notes;
    noteTitle.textContent = node?.title ?? '';
    noteBody.textContent = node?.notes ?? '';
  }

  function centerTopic(id: string, focus = false) {
    const card = cards.get(id);
    if (!card) return;
    const view = viewport.getBoundingClientRect();
    const node = card.getBoundingClientRect();
    viewport.scrollBy(node.left + node.width / 2 - view.left - view.width / 2,
      node.top + node.height / 2 - view.top - view.height / 2);
    if (focus) card.focus({ preventScroll: true });
  }

  function render(preserve?: { id: string; left: number; top: number }) {
    const sheet = map.sheets[sheetIndex];
    const collapsed = folded[sheetIndex];
    cards = new Map();
    canvas.replaceChildren(edges);
    edges.replaceChildren();
    const openChildren = (node: MindMapTopic) => collapsed.has(node.id) ? [] : node.children;
    const matchingIds = new Set(matches.filter((match) => match.sheet === sheetIndex).map(({ row }) => row.node.id));
    function addCard(node: MindMapTopic) {
      const card = element('div', 'xmind-node');
      card.tabIndex = -1;
      card.dataset.topic = node.id;
      if (node.fill) card.style.setProperty('--node-fill', node.fill);
      if (node.border) card.style.setProperty('--node-border', node.border);
      if (node.color && node.fill) card.style.setProperty('--node-ink', node.color);
      else if (node.fill) {
        const raw = node.fill.slice(1);
        const hex = raw.length === 3 ? [...raw].map((v) => v + v).join('') : raw;
        const [r, g, b] = (hex.match(/../gu) ?? []).map((v) => {
          const srgb = Number.parseInt(v, 16) / 255;
          return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
        });
        if (0.2126 * r + 0.7152 * g + 0.0722 * b < 0.179) card.style.setProperty('--node-ink', '#fff');
        else card.style.setProperty('--node-ink', '#202020');
      }
      if (node.id === sheet.root.id) card.classList.add('xmind-root');
      if (node.detached) card.classList.add('xmind-detached');
      if (matchingIds.has(node.id)) card.classList.add('xmind-match');
      if (node.id === currentId) card.classList.add('xmind-selected');
      const line = element('div', 'xmind-node-heading');
      const resource = node.image ? map.images[node.image] : undefined;
      const topicLabel = node.title || (resource ? 'image topic' : 'topic');
      if (node.title) line.append(element('span', '', node.title));
      if (node.children.length) {
        const expanded = !collapsed.has(node.id);
        const toggle = button(line, expanded ? '−' : '+', () => {
          const { top, left } = card.getBoundingClientRect();
          if (expanded) collapsed.add(node.id);
          else collapsed.delete(node.id);
          render({ id: node.id, left, top });
          cards.get(node.id)?.querySelector('button')?.focus({ preventScroll: true });
        }, (expanded ? 'Collapse ' : 'Expand ') + topicLabel);
        toggle.className = 'xmind-fold';
        toggle.setAttribute('aria-expanded', String(expanded));
      }
      if (node.notes) button(line, 'Notes', () => showNotes(node), 'Notes for ' + topicLabel);
      if (line.childElementCount) card.append(line);
      if (resource && /^data:image\/(?:png|jpeg|gif|webp);base64,/u.test(resource.src)) {
        const alt = node.title || 'XMind topic image';
        const trigger = button(card, '', () => previewImage(resource, alt), 'Enlarge image: ' + alt);
        trigger.className = 'xmind-image-trigger';
        trigger.setAttribute('aria-haspopup', 'dialog');
        if (!line.childElementCount) card.classList.add('xmind-image-only');
        const image = element('img');
        image.src = resource.src;
        image.alt = alt;
        image.width = resource.width;
        image.height = resource.height;
        image.style.inlineSize = resource.width * Math.min(1, 304 / resource.width, 360 / resource.height) + 'px';
        image.loading = 'lazy';
        image.draggable = false;
        trigger.append(image);
      }
      canvas.append(card);
      cards.set(node.id, card);
      openChildren(node).forEach(addCard);
    }
    addCard(sheet.root);
    const { boxes, width, height } = layout(sheet, cards, openChildren);
    for (const [id, { x, y }] of boxes) {
      const card = cards.get(id)!;
      card.style.left = x + 'px';
      card.style.top = y + 'px';
    }
    bounds = { width, height };
    edges.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    function connect(node: MindMapTopic) {
      for (const child of openChildren(node)) {
        if (!child.detached) lineBetween(edges, boxes.get(node.id)!, boxes.get(child.id)!, child.line);
        connect(child);
      }
    }
    connect(sheet.root);
    for (const relation of sheet.relationships) {
      const from = boxes.get(relation.from);
      const to = boxes.get(relation.to);
      if (from && to) lineBetween(edges, from, to, relation.line, true, relation.title);
    }
    resizeStage();
    if (preserve) {
      const rect = cards.get(preserve.id)!.getBoundingClientRect();
      viewport.scrollBy(rect.left - preserve.left, rect.top - preserve.top);
    }
  }

  function setSheet(index: number) {
    sheetIndex = index;
    sheetMenu.value = String(index);
    folded[index].clear();
    currentId = undefined;
    showNotes();
    scale = 1;
    render();
    fitToView('initial');
  }

  function setAllExpanded(expanded: boolean) {
    const { root } = map.sheets[sheetIndex];
    folded[sheetIndex].clear();
    if (!expanded) {
      for (const { node } of sheetRows[sheetIndex]) {
        if (node.children.length) folded[sheetIndex].add(node.id);
      }
    }
    render();
    if (zoomMode === 'manual') centerTopic(root.id);
    else fitToView(zoomMode);
  }

  function selectResult(direction: number) {
    if (!matches.length) return;
    resultIndex = (resultIndex + direction + matches.length) % matches.length;
    const match = matches[resultIndex];
    if (sheetIndex !== match.sheet) setSheet(match.sheet);
    match.row.ancestors.forEach((id) => folded[match.sheet].delete(id));
    currentId = match.row.node.id;
    render();
    centerTopic(currentId);
    showNotes(match.row.node);
    results.textContent = (resultIndex + 1) + ' / ' + matches.length;
  }

  function updateSearch() {
    const needle = searchable(query.value.trim());
    matches = needle ? sheetRows.flatMap((rows, sheet) => rows
      .filter(({ node }) => searchable(node.title + '\n' + (node.notes ?? '')).includes(needle))
      .map((row) => ({ sheet, row }))) : [];
    previous.disabled = next.disabled = !matches.length;
    resultIndex = -1;
    currentId = undefined;
    if (matches.length) selectResult(1);
    else {
      showNotes();
      render();
      results.textContent = needle ? 'No matching topics' : '';
    }
  }

  query.addEventListener('input', updateSearch);
  search.addEventListener('submit', (event) => { event.preventDefault(); selectResult(1); });
  sheetMenu.addEventListener('change', () => setSheet(Number(sheetMenu.value)));
  viewport.addEventListener('wheel', (event) => {
    if (!event.deltaY || event.shiftKey) return;
    event.preventDefault();
    const rect = viewport.getBoundingClientRect();
    setZoom(scale * (event.deltaY < 0 ? 1.12 : 1 / 1.12),
      event.clientX - rect.left - viewport.clientLeft, event.clientY - rect.top - viewport.clientTop);
  }, { passive: false });
  enablePan(viewport, () => { zoomMode = 'manual'; });
  previous.disabled = next.disabled = true;
  setSheet(0);
  const resize = new ResizeObserver(() => {
    if (zoomMode === 'manual') resizeStage();
    else fitToView(zoomMode);
  });
  resize.observe(viewport, { box: 'border-box' });
}

function layout(sheet: MindMapSheet, cards: Map<string, HTMLElement>, children: (node: MindMapTopic) => MindMapTopic[]) {
  const boxes = new Map<string, Box>();
  const levels = new Map<string, number>();
  const sizes = new Map(Array.from(cards, ([id, card]) =>
    [id, { width: card.offsetWidth, height: card.offsetHeight }] as const));
  const widths = [sizes.get(sheet.root.id)!.width];
  function height(node: MindMapTopic, depth: number): number {
    const branches = children(node);
    const size = sizes.get(node.id)!;
    widths[depth] = Math.max(widths[depth] ?? 0, size.width);
    const span = branches.reduce((sum, child) => sum + height(child, depth + 1) + gapY, -gapY);
    const value = Math.max(size.height, span);
    levels.set(node.id, value);
    return value;
  }
  const nodes = children(sheet.root);
  const left = sheet.direction === 'left' ? nodes : sheet.direction === 'both' ? nodes.slice(Math.ceil(nodes.length / 2)) : [];
  const right = sheet.direction === 'left' ? [] : nodes.slice(0, nodes.length - left.length);
  function branchHeight(nodes: MindMapTopic[]) { return nodes.reduce((sum, node) => sum + height(node, 1) + gapY, -gapY); }
  const rootCard = sizes.get(sheet.root.id)!;
  const leftHeight = branchHeight(left);
  const rightHeight = branchHeight(right);
  const offsets = [0];
  for (let depth = 1; depth < widths.length; depth++) offsets.push(offsets[depth - 1] + widths[depth - 1] + gapX);
  const center = Math.max(rootCard.height, leftHeight, rightHeight) / 2 + margin;
  let minX = 0;
  let maxX = rootCard.width;
  let maxY = center + rootCard.height / 2;
  function place(node: MindMapTopic, depth: number, side: number, y: number) {
    const { width, height } = sizes.get(node.id)!;
    const x = side < 0 ? rootCard.width - offsets[depth] - width : offsets[depth];
    boxes.set(node.id, { x, y: y - height / 2, width, height });
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x + width);
    maxY = Math.max(maxY, y + height / 2);
  }
  function placeBranches(nodes: MindMapTopic[], depth: number, side: number, center: number, span: number) {
    let top = center - span / 2;
    for (const node of nodes) {
      const height = levels.get(node.id)!;
      const y = top + height / 2;
      const branches = children(node);
      place(node, depth, side, y);
      const childSpan = branches.reduce((sum, child) => sum + levels.get(child.id)! + gapY, -gapY);
      placeBranches(branches, depth + 1, side, y, childSpan);
      top += height + gapY;
    }
  }
  place(sheet.root, 0, 0, center);
  placeBranches(left, 1, -1, center, leftHeight);
  placeBranches(right, 1, 1, center, rightHeight);
  for (const box of boxes.values()) box.x += margin - minX;
  return { boxes, width: maxX - minX + 2 * margin, height: maxY + margin };
}

function lineBetween(svg: SVGSVGElement, from: Box, to: Box, line: MindMapLine = {}, relation = false, title?: string) {
  const sameColumn = from.x < to.x + to.width && to.x < from.x + from.width;
  const leftward = !sameColumn && to.x < from.x;
  const x1 = from.x + (leftward ? 0 : from.width);
  const x2 = to.x + (sameColumn || leftward ? to.width : 0);
  const y1 = from.y + from.height / 2;
  const y2 = to.y + to.height / 2;
  const bend = sameColumn ? Math.max(x1, x2) + 42 : (x1 + x2) / 2;
  const path = document.createElementNS(svgNS, 'path');
  const shape = sameColumn ? 'curve' : line.shape;
  let connection;
  if (shape === 'straight' || y1 === y2 && !sameColumn) connection = ['L', x2, y2];
  else if (shape === 'elbow') connection = ['H', bend, 'V', y2, 'H', x2];
  else if (shape === 'rounded-elbow') {
    const radius = Math.min(10, Math.abs(y2 - y1) / 2, Math.abs(x2 - x1) / 2);
    const dx = Math.sign(x2 - x1) * radius;
    const dy = Math.sign(y2 - y1) * radius;
    connection = ['H', bend - dx, 'Q', bend, y1, bend, y1 + dy,
      'V', y2 - dy, 'Q', bend, y2, bend + dx, y2, 'H', x2];
  } else connection = ['C', bend, y1, bend, y2, x2, y2];
  path.setAttribute('d', ['M', x1, y1, ...connection].join(' '));
  path.setAttribute('class', relation ? 'xmind-relationship' : 'xmind-branch');
  if (line.color) path.style.stroke = line.color;
  if (line.width !== undefined) path.style.strokeWidth = String(line.width);
  if (line.pattern) path.style.strokeDasharray = { solid: 'none', dash: '6 4', dot: '1 3', 'dash-dot': '6 3 1 3' }[line.pattern];
  svg.append(path);
  if (relation && title) {
    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('x', String((x1 + 2 * bend + x2) / 4));
    label.setAttribute('y', String((y1 + y2) / 2 - 5));
    label.textContent = title;
    svg.append(label);
  }
}

function enablePan(viewport: HTMLElement, onPan: () => void) {
  let drag: { id: number; x: number; y: number; left: number; top: number } | undefined;
  viewport.addEventListener('pointerdown', (event) => {
    if (event.button || !event.isPrimary || !(event.target instanceof Element) || event.target.closest('button')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  });
  viewport.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    onPan();
    viewport.scrollTo(drag.left + drag.x - event.clientX, drag.top + drag.y - event.clientY);
  });
  viewport.addEventListener('lostpointercapture', () => {
    drag = undefined;
    viewport.classList.remove('is-dragging');
  });
}

if (!customElements.get('letzi-xmind')) customElements.define('letzi-xmind', XmindReader);
