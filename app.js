/* Home and Simulation share one type size and drawing rhythm. */
const SETTINGS = { maxCoverage: 0.68, drawDuration: 1500, fontSize: 12 };
const stage = document.querySelector('#stage');
const svg = document.querySelector('#drawing');
const status = document.querySelector('#status');
const NS = 'http://www.w3.org/2000/svg';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let serial = 0;
let pairCount = 0;
let ready = false;
const copy = [...new Set(window.PLOPDROBE_COPY)];
let measuredCopy = [];
let recentPhrases = [];
function measureCopy() {
  const probe = element('text', { class: 'orbit-type', 'font-size': SETTINGS.fontSize, visibility: 'hidden' });
  svg.append(probe);
  measuredCopy = copy.map(phrase => {
    probe.textContent = phrase;
    return { phrase, width: probe.getComputedTextLength() };
  }).sort((a, b) => a.width - b.width);
  probe.remove();
}
function choosePhrase(length, room) {
  const limit = Math.min(length * SETTINGS.maxCoverage, room);
  const eligible = measuredCopy.filter(item => item.width <= limit);
  if (!eligible.length) return null;
  const balanced = eligible.filter(item => item.width >= length * .32);
  const pool = balanced.length ? balanced : eligible;
  const fresh = pool.filter(item => !recentPhrases.includes(item.phrase));
  const choices = fresh.length ? fresh : pool;
  return choices[Math.floor(Math.random() * choices.length)];
}
function element(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}
function ellipsePath(rx, ry, start, reverse = false) {
  const x = rx * Math.cos(start), y = ry * Math.sin(start);
  const sweep = reverse ? 0 : 1;
  return `M ${x} ${y} A ${rx} ${ry} 0 1 ${sweep} ${-x} ${-y} A ${rx} ${ry} 0 1 ${sweep} ${x} ${y}`;
}
// Fold both sets of letter bounds onto the left half of a per-surface grid.
// The baselines mirror one another, but individual italic flourishes do not.
const layouts = new WeakMap();
const orbits = new WeakMap();
const cell = 4;
function createLayout(surface, width, height) {
  const cols = Math.ceil(width / 2 / cell);
  const occupied = new Uint8Array(cols * Math.ceil(height / cell));
  const edge = SETTINGS.fontSize + cell;
  const pad = SETTINGS.fontSize * .75;
  const top = surface === svg ? document.querySelector('.site-header').getBoundingClientRect().bottom : 0;
  const bottom = surface === svg ? height : height - document.querySelector('.simulation-footer').offsetHeight - 18;
  function occupy(x, y, right, end) {
    const first = Math.max(0, Math.floor(x / cell));
    const last = Math.min(cols, Math.floor(right / cell) + 1);
    for (let row = Math.max(0, Math.floor(y / cell)); row <= Math.floor(end / cell); row++) {
      occupied.fill(1, row * cols + first, row * cols + last);
    }
  }
  // Strokes can run behind the navigation. Keep mirrored lettering clear of its controls.
  if (surface !== svg) {
    const bounds = surface.getBoundingClientRect();
    for (const control of document.querySelectorAll('.site-header nav, .site-header .logo, .shop-bar button')) {
      const rect = control.getBoundingClientRect();
      const left = Math.min(rect.left - bounds.left, bounds.right - rect.right);
      occupy(left - cell, rect.top - bounds.top - cell, left + rect.width + cell, rect.bottom - bounds.top + cell);
    }
  }
  function clearBox(x, y, right, bottom) {
    const leftCol = Math.floor(x / cell), rightCol = Math.floor(right / cell);
    for (let row = Math.floor(y / cell); row <= Math.floor(bottom / cell); row++) {
      for (let col = leftCol; col <= rightCol; col++) {
        if (occupied[row * cols + col]) return false;
      }
    }
    return true;
  }
  return {
    width, height,
    free(x, y) {
      return x >= edge && x <= width / 2 - edge && y >= top + edge && y <= bottom - edge &&
        clearBox(x - pad, y - pad, x + pad, y + pad);
    },
    // Verify the rendered glyphs before committing either side, including
    // letters that are still fading in. A rejected trial leaves no trace.
    reserve(parent) {
      const bounds = surface.getBoundingClientRect(), boxes = [];
      for (const [side, group] of Array.from(parent.children).entries()) {
        for (const span of group.querySelectorAll('tspan')) {
          if (!span.textContent.trim()) continue;
          const r = span.getBoundingClientRect();
          const x = (side ? bounds.right - r.right : r.left - bounds.left) - 1;
          const y = r.top - bounds.top - 1;
          const right = x + r.width + 2, end = y + r.height + 2;
          if (x < 0 || right >= width / 2 || y < top || end >= bottom || !clearBox(x, y, right, end)) return false;
          boxes.push([x, y, right, end]);
        }
      }
      for (const box of boxes) occupy(...box);
      return true;
    }
  };
}

// Sample in drawing order. Starting just after a blocked point keeps a clear
// arc that crosses the ellipse's seam intact. Lines can still cross freely.
function fitLabel(layout, orbit) {
  const { rx, ry, rotation, start } = orbit;
  const cx = orbit.x * layout.width, cy = orbit.y * layout.height;
  const angle = rotation * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  const n = Math.ceil(2 * Math.PI * Math.max(rx, ry) / cell);
  const points = [];
  let blocked = -1;
  for (let i = 0; i < n; i++) {
    const a = start + i * 2 * Math.PI / n;
    const u = rx * Math.cos(a), v = ry * Math.sin(a);
    const x = cx + u * cos - v * sin, y = cy + u * sin + v * cos;
    const free = layout.free(x, y);
    if (!free) blocked = i;
    points.push({ x, y, a, free });
  }
  let length = 0, from = 0, best = 0, room = 0, run = 0;
  for (let i = 0; i < n; i++) {
    const p = points[(blocked + 1 + i) % n], prev = points[(blocked + i + n) % n];
    const distance = Math.hypot(p.x - prev.x, p.y - prev.y);
    length += distance;
    if (!p.free || !prev.free || i === 0) { from = i; run = 0; }
    else run += distance;
    if (run > room) { room = run; best = from; }
  }
  const label = orbit.label || choosePhrase(length, room - 2 * cell);
  if (!label || label.width + 2 * cell > room) return null;
  const first = (blocked + 1 + best) % n;
  const offset = blocked < 0 ? 0 : (room - label.width) / 2;
  orbit.label = label;
  let distance = 0;
  for (let i = 0; i < n; i++) {
    const p = points[(first + i) % n], next = points[(first + i + 1) % n];
    if (distance >= offset) return p.a;
    distance += Math.hypot(next.x - p.x, next.y - p.y);
  }
  return null;
}

function layoutFor(surface) {
  const { width, height } = surface.getBoundingClientRect();
  if (!width || !height) return null;
  const previous = layouts.get(surface);
  if (surface.childElementCount && previous?.width === width && previous.height === height) return previous;
  const layout = createLayout(surface, width, height);
  layouts.set(surface, layout);
  // Reflow in creation order. Existing strokes and letter animations stay intact.
  for (const parent of surface.children) {
    const orbit = orbits.get(parent);
    const start = orbit.label ? fitLabel(layout, orbit) : null;
    const labels = parent.querySelectorAll('text');
    for (const text of labels) text.style.removeProperty('visibility');
    for (const [side, group] of Array.from(parent.children).entries()) {
      const x = (side ? 1 - orbit.x : orbit.x) * width;
      group.setAttribute('transform', `translate(${x} ${orbit.y * height}) rotate(${side ? -orbit.rotation : orbit.rotation})`);
      if (start === null) continue;
      const a = side ? Math.PI - start : start;
      group.querySelector('.orbit-line').setAttribute('d', ellipsePath(orbit.rx, orbit.ry, a, side));
      if (side) {
        const curve = group.querySelector('defs path');
        curve.setAttribute('d', ellipsePath(orbit.rx, orbit.ry, a));
        const offset = curve.getTotalLength() - labels[side].getComputedTextLength();
        labels[side].querySelector('textPath').setAttribute('startOffset', Math.max(0, offset));
      }
    }
    if (start === null || !layout.reserve(parent)) {
      for (const text of labels) text.style.visibility = 'hidden';
    }
  }
  return layout;
}

function makeOrbit(parent, cx, cy, rx, ry, rotation, start, phrase, mirrored) {
  const group = element('g', { transform: `translate(${cx} ${cy}) rotate(${rotation})` });
  parent.append(group);
  const id = `orbit-${++serial}`;
  const startAngle = mirrored ? Math.PI - start : start;
  const path = element('path', { id, d: ellipsePath(rx, ry, startAngle, mirrored), class: 'orbit-line' });
  group.append(path);
  const length = path.getTotalLength();
  if (!reducedMotion.matches) path.animate([
    { strokeDasharray: `${length} ${length}`, strokeDashoffset: length },
    { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0 }
  ], { duration: SETTINGS.drawDuration, easing: 'cubic-bezier(.25,.1,.25,1)', fill: 'both' });
  if (!phrase) return;
  const textCurveId = mirrored ? `${id}-type` : id;
  if (mirrored) {
    // Keep the line's mirrored drawing direction, but read both phrases clockwise.
    // A clockwise baseline puts the readable letterforms outside either ellipse.
    const defs = element('defs');
    defs.append(element('path', { id: textCurveId, d: ellipsePath(rx, ry, startAngle) }));
    group.append(defs);
  }
  const text = element('text', { class: 'orbit-type', dy: 0, 'dominant-baseline': 'alphabetic' });
  const textPath = element('textPath', { href: `#${textCurveId}`, startOffset: 0 });
  text.append(textPath);
  group.append(text);
  // Reflect the whole occupied arc, not only the first character's starting point.
  // Font size stays fixed; choosePhrase has already selected a complete phrase that fits.
  Array.from(phrase).forEach(character => {
    const span = element('tspan');
    span.textContent = character;
    textPath.append(span);
  });
  const textLength = text.getComputedTextLength();
  if (mirrored) {
    // The right phrase ends at the reflected left starting point. Both phrases
    // still read clockwise outside the outline, occupying reflected arc segments.
    const curveLength = group.querySelector('defs path').getTotalLength();
    textPath.setAttribute('startOffset', Math.max(0, curveLength - textLength));
  }
  const spans = Array.from(textPath.children);
  const delays = spans.map((_, i) => {
    const count = mirrored ? i + 1 : i;
    const advance = count ? text.getSubStringLength(0, count) : 0;
    const distance = mirrored ? textLength - advance : advance;
    return 120 + Math.max(0, distance) / textLength * 1300;
  });
  // Reveal the right phrase from its last letter so the drawing fronts mirror.
  spans.forEach((span, i) => { span.style.animationDelay = `${delays[i]}ms`; });
}
// One drawing engine for home clicks and simulation releases.
function drawMirroredInk(surface, x, y, count, exactPosition = false) {
  if (!ready) return null;
  const layout = layoutFor(surface);
  if (!layout) return null;
  const { width, height } = layout;
  const scale = Math.min(width / 1100, height / 800, 1.2);
  const sizes = [42, 62, 88, 120, 165, 215];
  const shapes = [[1, 1], [1.6, .65], [.65, 1.5], [1.3, .85], [.85, 1.3], [1.8, .65]];
  const firstSize = exactPosition ? Math.floor(Math.random() * sizes.length) : count;
  // Try a different ellipse if the current one cannot fit even the shortest phrase.
  const attempts = sizes.length * 3;
  for (let attempt = 0; attempt <= attempts; attempt++) {
    const size = sizes[(firstSize + attempt) % sizes.length];
    const base = Math.max(38, size * Math.max(.65, scale) * (.9 + Math.random() * .2));
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    const rx = base * shape[0], ry = base * shape[1];
    const rotation = (Math.random() - .5) * 100;
    const anchor = Math.min(x, width - x);
    const left = exactPosition ? anchor : Math.min(anchor, Math.max(0, width / 2 - rx * .7));
    const orbit = { x: left / width, y: y / height, rx, ry, rotation, start: (Math.random() - .5) * Math.PI };
    // In a saturated area keep the drawing and its sound, leaving the arc bare.
    const start = attempt === attempts ? orbit.start : fitLabel(layout, orbit);
    if (start === null) continue;
    const phrase = orbit.label?.phrase || '';
    const parent = element('g', { class: 'orbit-pair', 'data-copy': phrase, 'font-size': SETTINGS.fontSize });
    surface.append(parent);
    makeOrbit(parent, left, y, rx, ry, rotation, start, phrase, false);
    makeOrbit(parent, width - left, y, rx, ry, -rotation, start, phrase, true);
    if (phrase && !layout.reserve(parent)) {
      parent.remove();
      continue;
    }
    orbits.set(parent, orbit);
    if (phrase) {
      recentPhrases.push(phrase);
      if (recentPhrases.length > 10) recentPhrases.shift();
    }
    return phrase;
  }
  return null;
}
window.drawPlopInk = (surface, x, y, count = 0) => drawMirroredInk(surface, x, y, count, true);
function draw(x, y) {
  const phrase = drawMirroredInk(svg, x, y, pairCount);
  if (phrase === null) return;
  window.playPlopTone?.();
  pairCount++;
  document.body.classList.add('has-drawing');
  status.textContent = (phrase.replaceAll(' ·', '') || 'Mirrored circles') + ' — ' + pairCount;
}
stage.addEventListener('click', e => {
  const rect = stage.getBoundingClientRect();
  draw(e.clientX - rect.left, e.clientY - rect.top);
});
stage.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    draw(stage.clientWidth * .22, stage.clientHeight * (.18 + Math.random() * .52));
  }
  if (e.key === 'Escape') clear();
});
function clear() {
  svg.replaceChildren();
  pairCount = 0;
  recentPhrases = [];
  document.body.classList.remove('has-drawing');
  status.textContent = 'A new beginning.';
  stage.focus({ preventScroll: true });
}

const inkObserver = new ResizeObserver(entries => {
  for (const { target } of entries) layoutFor(target);
});
inkObserver.observe(svg);
inkObserver.observe(document.querySelector('#simulation-ink'));
function enableDrawing() { measureCopy(); ready = true; }
document.fonts.load(`italic ${SETTINGS.fontSize}px "Financiere"`).then(enableDrawing, enableDrawing);

// Navigation stays outside the drawing surface, so menu clicks never create circles.
const panel = document.querySelector('#info-panel');
const panels = {
  collections: ['Collections', 'Collections are not available yet.']
};
// Full-page navigation is managed by shop.js; Collections keeps its temporary dialog.
document.querySelectorAll('[data-panel]').forEach(button => button.addEventListener('click', () => {
  const [title, body] = panels[button.dataset.panel];
  document.querySelector('#panel-title').textContent = title;
  document.querySelector('#panel-body').textContent = body;
  panel.showModal();
}));
panel.querySelector('.panel-close').addEventListener('click', () => panel.close());
panel.addEventListener('click', event => { if (event.target === panel) { const r = panel.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close(); } });
