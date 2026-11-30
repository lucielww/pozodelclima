// Recorte orgánico a partir del contenido de la imagen.
// Se analiza una versión chica de la pieza (bordes + saturación) y se traza un
// contorno alrededor de la zona con más materia. Después cada pieza recibe un
// perfil propio: tamaño, proporción, cantidad de vértices, giro y muescas.
// El resultado es una silueta de papel cortado, distinta en cada fragmento.
// Si la lectura falla, se usa una forma sembrada por la pieza.

import { makeRng, range } from '../seed/prng.js';

const SIZE = 40;
const PROFILE_POINTS = 12;
const STEPS = 24;
const CACHE_LIMIT = 120;
const TAU = Math.PI * 2;

const cache = new Map();

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('no se pudo leer la imagen'));
    image.src = src;
  });
}

async function readPixels(src) {
  if (!src) return null;

  let source;

  if (String(src).startsWith('data:')) {
    // Las URLs `data:` no pasan por `connect-src`; se dibujan directo.
    source = await loadImage(src);
  } else {
    const response = await fetch(src, { mode: 'cors', credentials: 'omit' });
    if (!response.ok) return null;

    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) return null;

    source = await createImageBitmap(blob);
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(source, 0, 0, SIZE, SIZE);
    return context.getImageData(0, 0, SIZE, SIZE).data;
  } finally {
    source.close?.();
  }
}

// Mapa de materia: los bordes y el color saturado pesan más que las zonas
// planas, así el contorno rodea la forma principal en vez de la caja.
function buildSaliency(data) {
  const total = SIZE * SIZE;
  const lum = new Float32Array(total);
  const sat = new Float32Array(total);

  for (let i = 0; i < total; i += 1) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    sat[i] = max > 0.03 ? (max - min) / max : 0;
  }

  const edge = new Float32Array(total);
  const at = (x, y) => lum[y * SIZE + x];

  for (let y = 1; y < SIZE - 1; y += 1) {
    for (let x = 1; x < SIZE - 1; x += 1) {
      const gx = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)
        + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
      const gy = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)
        + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
      edge[y * SIZE + x] = Math.min(1, Math.hypot(gx, gy) / 3.2);
    }
  }

  const sal = new Float32Array(total);
  let max = 0;

  for (let i = 0; i < total; i += 1) {
    sal[i] = edge[i] * 0.74 + sat[i] * 0.26;
    if (sal[i] > max) max = sal[i];
  }

  if (max < 0.02) return null;

  for (let i = 0; i < total; i += 1) sal[i] /= max;

  return sal;
}

function sample(sal, x, y) {
  const px = clamp(x, 0, 0.999) * SIZE - 0.5;
  const py = clamp(y, 0, 0.999) * SIZE - 0.5;
  const x0 = Math.floor(px);
  const y0 = Math.floor(py);
  const x1 = Math.min(SIZE - 1, x0 + 1);
  const y1 = Math.min(SIZE - 1, y0 + 1);
  const fx = px - x0;
  const fy = py - y0;

  const top = sal[y0 * SIZE + x0] * (1 - fx) + sal[y0 * SIZE + x1] * fx;
  const bottom = sal[y1 * SIZE + x0] * (1 - fx) + sal[y1 * SIZE + x1] * fx;
  return top * (1 - fy) + bottom * fy;
}

function quantile(sal, amount) {
  const values = Array.from(sal).sort((a, b) => a - b);
  return values[Math.floor(values.length * amount)] ?? 0;
}

function centroid(sal) {
  let weight = 0;
  let x = 0;
  let y = 0;

  for (let row = 0; row < SIZE; row += 1) {
    for (let column = 0; column < SIZE; column += 1) {
      const value = sal[row * SIZE + column];
      weight += value;
      x += value * ((column + 0.5) / SIZE);
      y += value * ((row + 0.5) / SIZE);
    }
  }

  if (weight < 0.001) return { x: 0.5, y: 0.5 };
  return { x: x / weight, y: y / weight };
}

// Recorre los radios desde el centro y guarda hasta dónde hay materia.
function traceContour(sal, center, threshold) {
  const radii = new Array(PROFILE_POINTS).fill(0);
  const maxR = 0.52;

  for (let point = 0; point < PROFILE_POINTS; point += 1) {
    const angle = (point / PROFILE_POINTS) * TAU;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let last = 0;

    for (let step = 1; step <= STEPS; step += 1) {
      const radius = (maxR * step) / STEPS;
      const x = center.x + cos * radius;
      const y = center.y + sin * radius;
      if (x < 0.015 || x > 0.985 || y < 0.015 || y > 0.985) break;
      if (sample(sal, x, y) >= threshold) last = radius;
    }

    radii[point] = last;
  }

  return radii;
}

// Cada pieza recibe un perfil distinto. La semilla es su id, así la forma es
// estable entre repintados pero no se repite entre fragmentos.
function profileFor(piece) {
  const rng = makeRng(`pozo-shape-${piece?.id ?? piece?.src ?? 'pieza'}`);

  return {
    scale: range(rng, 0.90, 1.12),
    centerX: range(rng, -0.04, 0.04),
    centerY: range(rng, -0.04, 0.04),
    aspectX: range(rng, 0.90, 1.10),
    aspectY: range(rng, 0.90, 1.10),
    twist: range(rng, -0.24, 0.24),
    // Menos vértices: los lados son más largos y el corte se lee de un golpe.
    vertices: 6 + Math.floor(rng() * 5),
    jitter: range(rng, 0.025, 0.055),
    tears: Math.floor(rng() * 3),
    spikes: Math.floor(rng() * 2),
    lobe: rng() < 0.32,
    blur: range(rng, 0.85, 1.20),
  };
}

// Radios sueltos para la forma de respaldo: entrantes y salientes desparejos.
function seededBlob(piece, target) {
  const rng = makeRng(`pozo-blob-${piece?.id ?? piece?.src ?? 'pieza'}`);
  return Array.from({ length: PROFILE_POINTS }, () => clamp(
    target * range(rng, 0.78, 1.14),
    target * 0.56,
    target * 1.24,
  ));
}

// Interpola el perfil de radios en una vuelta completa.
function radiusAt(radii, turn) {
  const count = radii.length;
  const position = (((turn % 1) + 1) % 1) * count;
  const index = Math.floor(position);
  const fraction = position - index;
  const next = (index + 1) % count;
  return radii[index] * (1 - fraction) + radii[next] * fraction;
}

function contourFor(analysis, piece, placement, profile) {
  const atLeft = placement.x <= 0.02;
  const atRight = placement.x + placement.w >= 0.98;
  const atTop = placement.y <= 0.02;
  const atBottom = placement.y + placement.h >= 0.98;
  const atEdge = atLeft || atRight || atTop || atBottom;

  // La forma ocupa más del marco que antes. Sigue siendo irregular, pero
  // cubre el centro y deja menos materia negra entre parches.
  const target = (atEdge ? 0.66 : 0.61) * profile.scale;
  let cx = 0.5;
  let cy = 0.5;
  let radii = null;

  if (analysis) {
    const center = centroid(analysis.sal);
    cx = clamp(center.x, 0.38, 0.62);
    cy = clamp(center.y, 0.38, 0.62);

    const threshold = Math.max(0.12, quantile(analysis.sal, 0.56) * 0.9);
    radii = traceContour(analysis.sal, { x: cx, y: cy }, threshold);

    const empty = radii.filter((radius) => radius < 0.05).length;
    if (empty > radii.length * 0.4) radii = null;
  }

  if (!radii) {
    radii = seededBlob(piece, target);
  } else {
    radii = radii.map((radius) => Math.max(radius, target * 0.52));
    const mean = radii.reduce((sum, radius) => sum + radius, 0) / radii.length;
    const scale = target / (mean || target);
    radii = radii.map((radius) => clamp(
      radius * scale,
      target * 0.56,
      target * 1.24,
    ));
  }

  // El centro también cambia por pieza: unas formas se cargan a un lado.
  cx += profile.centerX;
  cy += profile.centerY;

  // Las piezas que tocan el marco corren su centro hacia afuera: la forma
  // sigue cubriendo el borde del campo en vez de dejar una franja oscura.
  if (atLeft) cx -= 0.11;
  if (atRight) cx += 0.11;
  if (atTop) cy -= 0.11;
  if (atBottom) cy += 0.11;

  return {
    cx: clamp(cx, 0.12, 0.88),
    cy: clamp(cy, 0.12, 0.88),
    radii,
    target,
  };
}

function closedPath(points) {
  const [first, ...rest] = points;
  let path = `M ${first[0].toFixed(2)} ${first[1].toFixed(2)}`;

  for (const point of rest) {
    path += ` L ${point[0].toFixed(2)} ${point[1].toFixed(2)}`;
  }

  return `${path} Z`;
}

function maskUrl(path, blur) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">'
    + '<defs><filter id="b" x="-25%" y="-25%" width="150%" height="150%">'
    + `<feGaussianBlur stdDeviation="${blur.toFixed(2)}"/></filter></defs>`
    + `<path d="${path}" fill="#fff" fill-rule="nonzero" filter="url(#b)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function buildMask(analysis, piece, placement) {
  const profile = profileFor(piece);
  const shape = contourFor(analysis, piece, placement, profile);
  const rng = makeRng(`pozo-cut-${piece?.id ?? piece?.src ?? 'pieza'}`);
  const count = profile.vertices;
  const step = 1 / count;
  const angles = [];
  const radii = [];

  // Vértices en ángulos desparejos: los lados no miden todos lo mismo.
  for (let index = 0; index < count; index += 1) {
    const turn = index * step + range(rng, -0.34, 0.34) * step;
    angles.push(turn * TAU + profile.twist);
    radii.push(
      radiusAt(shape.radii, turn)
        * range(rng, 1 - profile.jitter, 1 + profile.jitter),
    );
  }

  // Muescas: cortes rectos que entran hacia el centro, sin abrir un boquete.
  for (let index = 0; index < profile.tears; index += 1) {
    const at = Math.floor(rng() * count);
    radii[at] *= range(rng, 0.72, 0.90);
  }

  // Salientes: alguna punta que sobresale del resto.
  for (let index = 0; index < profile.spikes; index += 1) {
    const at = Math.floor(rng() * count);
    radii[at] *= range(rng, 1.05, 1.16);
  }

  const points = radii.map((radius, index) => [
    (shape.cx + Math.cos(angles[index]) * radius * profile.aspectX) * 100,
    (shape.cy + Math.sin(angles[index]) * radius * profile.aspectY) * 100,
  ]);

  let path = closedPath(points);

  // La mitad de las piezas suma un segundo lóbulo: la silueta se vuelve
  // riñón, mancuerna o piedra partida en vez de una figura sola.
  if (profile.lobe) {
    const direction = range(rng, 0, TAU);
    const distance = shape.target * range(rng, 0.32, 0.68);
    const lx = shape.cx + Math.cos(direction) * distance;
    const ly = shape.cy + Math.sin(direction) * distance;
    const radius = shape.target * range(rng, 0.34, 0.56);
    const corners = 5 + Math.floor(rng() * 4);
    const lobePoints = [];

    for (let index = 0; index < corners; index += 1) {
      const angle = (index / corners) * TAU + range(rng, -0.3, 0.3) * (TAU / corners);
      const length = radius * range(rng, 0.78, 1.22);
      lobePoints.push([
        (lx + Math.cos(angle) * length) * 100,
        (ly + Math.sin(angle) * length) * 100,
      ]);
    }

    path += ` ${closedPath(lobePoints)}`;
  }

  return maskUrl(path, profile.blur);
}

function analyze(piece) {
  const key = piece?.id ?? piece?.src ?? 'pieza';
  if (cache.has(key)) return cache.get(key);

  const job = readPixels(piece?.src)
    .then((pixels) => (pixels ? { sal: buildSaliency(pixels) } : null))
    .catch(() => null);

  cache.set(key, job);

  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }

  return job;
}

// Aplica la máscara cuando el análisis termina. El marco puede haber sido
// reemplazado por un repintado: se comprueba que siga en el documento.
export function applyOrganicMask(frame, piece, placement) {
  if (!frame || !piece || piece.kind === 'audio') return;
  if (!placement || !placement.patch) return;

  const organicClass = frame.classList.contains('proto-piece__frame')
    ? 'proto-piece__frame--organic'
    : 'piece__frame--organic';

  const apply = (analysis) => {
    if (!frame.isConnected) return;
    frame.style.setProperty('--mask-organic', buildMask(analysis, piece, placement));
    frame.classList.add(organicClass);
  };

  // Los videos no se pueden leer sin descargarlos dos veces: reciben una forma
  // sembrada por la pieza, igual de irregular y sin costo extra. Se aplica en
  // un microtask porque el marco todavía no está conectado al campo.
  if (piece.kind === 'video') {
    Promise.resolve().then(() => apply(null));
    return;
  }

  analyze(piece)
    .then(apply)
    .catch(() => apply(null));
}
