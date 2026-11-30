// Filtros SVG de las identidades climáticas. Se instalan una vez y se
// reutilizan por id. No tocan los filtros de fermentación de la obra.

const NS = 'http://www.w3.org/2000/svg';
const dynamic = new Map();
let defs = null;
let installed = false;

function addFilter(id, { x = '-20%', y = '-20%', width = '140%', height = '140%' } = {}) {
  const filter = document.createElementNS(NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('x', x);
  filter.setAttribute('y', y);
  filter.setAttribute('width', width);
  filter.setAttribute('height', height);
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  defs.append(filter);
  return filter;
}

function addColorMatrix(id, values) {
  const filter = addFilter(id, { x: '0%', y: '0%', width: '100%', height: '100%' });
  const matrix = document.createElementNS(NS, 'feColorMatrix');
  matrix.setAttribute('type', 'matrix');
  matrix.setAttribute('values', values);
  filter.append(matrix);
}

function addSharpen(id, deviation, gain) {
  const filter = addFilter(id, { x: '-10%', y: '-10%', width: '120%', height: '120%' });
  const blur = document.createElementNS(NS, 'feGaussianBlur');
  blur.setAttribute('in', 'SourceGraphic');
  blur.setAttribute('stdDeviation', String(deviation));
  blur.setAttribute('result', 'desenfoque');

  const sharp = document.createElementNS(NS, 'feComposite');
  sharp.setAttribute('in', 'SourceGraphic');
  sharp.setAttribute('in2', 'desenfoque');
  sharp.setAttribute('operator', 'arithmetic');
  sharp.setAttribute('k2', String(gain));
  sharp.setAttribute('k3', String(1 - gain));

  filter.append(blur, sharp);
}

function addPosterize(id, levels) {
  const filter = addFilter(id, { x: '0%', y: '0%', width: '100%', height: '100%' });
  const transfer = document.createElementNS(NS, 'feComponentTransfer');
  const table = Array.from({ length: levels }, (_, index) => (index / (levels - 1)).toFixed(3)).join(' ');

  for (const channel of ['R', 'G', 'B']) {
    const func = document.createElementNS(NS, `feFunc${channel}`);
    func.setAttribute('type', 'discrete');
    func.setAttribute('tableValues', table);
    transfer.append(func);
  }

  filter.append(transfer);
}

function addMotion(id, deviation) {
  const filter = addFilter(id, { x: '-30%', y: '-10%', width: '160%', height: '120%' });
  const blur = document.createElementNS(NS, 'feGaussianBlur');
  blur.setAttribute('in', 'SourceGraphic');
  blur.setAttribute('stdDeviation', deviation);
  filter.append(blur);
}

export function initClimaFilters() {
  if (installed) return;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'clima-filters');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.style.position = 'absolute';
  svg.style.width = '0';
  svg.style.height = '0';
  svg.style.overflow = 'hidden';

  defs = document.createElementNS(NS, 'defs');
  svg.append(defs);
  document.body.append(svg);

  // Separación de canales para la aberración cromática.
  addColorMatrix('clima-channel-r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0');
  addColorMatrix('clima-channel-gb', '0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0');

  addSharpen('clima-sharpen-soft', 1.1, 1.55);
  addSharpen('clima-sharpen-strong', 1.8, 1.95);

  addPosterize('clima-posterize-4', 4);
  addPosterize('clima-posterize-6', 6);
  addPosterize('clima-posterize-8', 8);

  addMotion('clima-motion-soft', '6 0');
  addMotion('clima-motion-strong', '12 0');
  addMotion('clima-motion-diag', '8 2');

  installed = true;
}

// Crea un filtro de desplazamiento a medida. Se cuantiza para compartir ids
// entre piezas y evitar decenas de filtros casi iguales.
export function displacementFilter({
  scale = 8,
  frequency = 0.012,
  octaves = 2,
  seed = 1,
} = {}) {
  initClimaFilters();

  const amount = Math.max(0.5, Math.round(Number(scale) * 2) / 2);
  const freq = Math.max(0.002, Math.round(Number(frequency) * 1000) / 1000);
  const oct = Math.max(1, Math.min(4, Math.round(Number(octaves))));
  const randomSeed = Math.abs(Math.round(Number(seed))) % 997;
  const id = `clima-displace-${String(amount).replace('.', '_')}-${String(freq).replace('.', '_')}-${oct}-${randomSeed}`;

  if (dynamic.has(id)) return id;

  const filter = addFilter(id, { x: '-25%', y: '-25%', width: '150%', height: '150%' });

  const turbulence = document.createElementNS(NS, 'feTurbulence');
  turbulence.setAttribute('type', 'fractalNoise');
  turbulence.setAttribute('baseFrequency', `${freq} ${(freq * 1.17).toFixed(4)}`);
  turbulence.setAttribute('numOctaves', String(oct));
  turbulence.setAttribute('seed', String(randomSeed));
  turbulence.setAttribute('stitchTiles', 'stitch');
  turbulence.setAttribute('result', 'turbulencia');

  const displacement = document.createElementNS(NS, 'feDisplacementMap');
  displacement.setAttribute('in', 'SourceGraphic');
  displacement.setAttribute('in2', 'turbulencia');
  displacement.setAttribute('scale', String(amount));
  displacement.setAttribute('xChannelSelector', 'R');
  displacement.setAttribute('yChannelSelector', 'G');

  filter.append(turbulence, displacement);
  dynamic.set(id, filter);

  return id;
}

// Descarta los filtros dinámicos que ya no usa ninguna pieza visible.
// Se llama al terminar cada render: evita que los repintados acumulen
// definiciones SVG indefinidamente.
export function pruneClimaFilters() {
  if (!installed || dynamic.size === 0) return;

  const used = new Set();

  for (const element of document.querySelectorAll('[style]')) {
    const style = element.getAttribute('style') ?? '';
    const matches = style.match(/url\(#([^)]+)\)/g) ?? [];
    for (const match of matches) used.add(match.slice(5, -1));
  }

  for (const [id, filter] of dynamic) {
    if (used.has(id)) continue;
    filter.remove();
    dynamic.delete(id);
  }
}
