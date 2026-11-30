// Patchwork asimétrico del campo.
// El plano se parte en celdas irregulares; cada celda se agranda, se rota y
// se superpone con sus vecinas. No hay grilla ni filas.
// El clima solo ajusta turbulencia, densidad y escala: nunca se muestra.

import { makeRng, range } from '../seed/prng.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function hueDistance(a, b) {
  const delta = Math.abs((((a - b) % 360) + 360) % 360);
  return Math.min(delta, 360 - delta) / 180;
}

function toneOf(piece) {
  const features = piece?.features ?? {};
  return {
    hue: ((Number(features.mean?.h ?? 200) + 360) % 360),
    brightness: clamp(Number(features.brightness ?? 0.45), 0, 1),
    saturation: clamp(Number(features.saturation ?? 0.5), 0, 1),
  };
}

function toneDistance(a, b) {
  const dh = hueDistance(a.hue, b.hue);
  const db = Math.abs(a.brightness - b.brightness);
  const ds = Math.abs(a.saturation - b.saturation);
  return dh * 0.62 + db * 0.55 + ds * 0.22;
}

// Partición binaria del plano en píxeles: cada corte parte la celda más
// grande por su lado más largo. Las proporciones nunca son exactas.
function splitCells(count, width, height, rng, { mobile }) {
  if (count <= 0) return [];

  const cells = [{ x: 0, y: 0, w: width, h: height }];
  const pool = mobile ? 3 : 4;
  const ratioMin = mobile ? 0.34 : 0.31;
  const ratioMax = mobile ? 0.66 : 0.69;

  while (cells.length < count) {
    cells.sort((a, b) => b.w * b.h - a.w * a.h);

    const index = Math.floor(rng() * Math.min(pool, cells.length));
    const cell = cells.splice(index, 1)[0];

    // 78/22 para favorecer el lado largo, con algo de azar.
    const vertical = cell.w > cell.h * 1.08
      ? rng() < 0.78
      : cell.h > cell.w * 1.08
        ? rng() < 0.22
        : rng() < 0.5;

    const ratio = range(rng, ratioMin, ratioMax);

    if (vertical) {
      const leftWidth = cell.w * ratio;
      cells.push(
        { x: cell.x, y: cell.y, w: leftWidth, h: cell.h },
        { x: cell.x + leftWidth, y: cell.y, w: cell.w - leftWidth, h: cell.h },
      );
    } else {
      const topHeight = cell.h * ratio;
      cells.push(
        { x: cell.x, y: cell.y, w: cell.w, h: topHeight },
        { x: cell.x, y: cell.y + topHeight, w: cell.w, h: cell.h - topHeight },
      );
    }
  }

  return cells;
}

function touches(a, b) {
  const epsilon = 1.5;
  const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  const vertical = Math.abs(a.x + a.w - b.x) < epsilon
    || Math.abs(b.x + b.w - a.x) < epsilon;
  const horizontal = Math.abs(a.y + a.h - b.y) < epsilon
    || Math.abs(b.y + b.h - a.y) < epsilon;

  return (vertical && overlapY > epsilon) || (horizontal && overlapX > epsilon);
}

// Reparte las piezas evitando que dos vecinas compartan casi el mismo tono.
// Se llena en orden aleatorio: cada celda elige, entre las libres, la que más
// se diferencia de las vecinas ya resueltas.
function assignCells(cells, visuals, rng) {
  const tones = visuals.map((item) => toneOf(item.piece));
  const order = shuffle(cells.map((_, index) => index), rng);
  const used = new Set();
  const assignment = new Array(cells.length).fill(-1);

  for (const cellIndex of order) {
    const neighbors = [];

    for (let other = 0; other < cells.length; other += 1) {
      if (other === cellIndex) continue;
      if (assignment[other] < 0) continue;
      if (touches(cells[cellIndex], cells[other])) {
        neighbors.push(assignment[other]);
      }
    }

    let best = -1;
    let bestScore = -Infinity;

    for (let visualIndex = 0; visualIndex < visuals.length; visualIndex += 1) {
      if (used.has(visualIndex)) continue;

      let score = rng() * 0.06;

      if (neighbors.length > 0) {
        let nearest = Infinity;
        for (const neighbor of neighbors) {
          nearest = Math.min(nearest, toneDistance(tones[visualIndex], tones[neighbor]));
        }
        score += nearest;
      } else {
        // La primera celda no tiene con qué compararse: entra una pieza media.
        score += 0.55;
      }

      if (score > bestScore) {
        bestScore = score;
        best = visualIndex;
      }
    }

    if (best < 0) break;

    assignment[cellIndex] = best;
    used.add(best);
  }

  return assignment;
}

// El audio no es un parche más: es un acento que flota sobre el campo.
// Se apoya en las celdas más chicas para no tapar un centro nítido grande.
function placeAudio(audios, cells, context) {
  const { width, height, mobile, minSide, profile, rng, placements } = context;

  if (audios.length === 0) return;

  const sorted = [...cells].sort((a, b) => a.w * a.h - b.w * b.h);
  const pool = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)));
  const anchor = Math.floor(rng() * pool.length);

  audios.forEach((entry, index) => {
    const item = entry.item;
    const piece = item.piece;
    const cell = cells.length > 0
      ? pool[(anchor + index * Math.max(1, Math.floor(pool.length / 2))) % pool.length]
      : { x: 0, y: 0, w: width, h: height };

    const tone = toneOf(piece);
    const size = cells.length > 0
      ? clamp(
        Math.min(cell.w, cell.h) * range(rng, 0.56, 0.72),
        mobile ? 74 : 96,
        mobile ? 138 : 186,
      )
      : minSide * 0.24;

    const pieceRng = makeRng(`pozo-audio-${profile?.seedBase ?? 'pozo'}-${piece?.id ?? index}-${index}`);

    const centerX = cell.x + cell.w / 2 + range(pieceRng, -0.08, 0.08) * cell.w;
    const centerY = cell.y + cell.h / 2 + range(pieceRng, -0.08, 0.08) * cell.h;

    placements.push({
      piece,
      group: item.group,
      distance: item.distance,
      x: Number(((centerX - size / 2) / width).toFixed(5)),
      y: Number(((centerY - size / 2) / height).toFixed(5)),
      w: Number((size / width).toFixed(5)),
      h: Number((size / height).toFixed(5)),
      rotation: Number(range(pieceRng, -4, 4).toFixed(2)),
      z: 90 + index,
      clipIndex: Math.floor(pieceRng() * 6),
      blend: 'normal',
      driftX: Number(range(pieceRng, -2.5, 2.5).toFixed(2)),
      driftY: Number(range(pieceRng, -3.5, 3.5).toFixed(2)),
      hue: Number(tone.hue.toFixed(1)),
      brightness: Number(tone.brightness.toFixed(3)),
      saturation: Number(tone.saturation.toFixed(3)),
      depth: Number(clamp(0.3 + tone.brightness * 0.4, 0, 1).toFixed(3)),
      angle: Number(Math.atan2(centerY - height / 2, centerX - width / 2).toFixed(4)),
      radius: Number((Math.hypot(centerX - width / 2, centerY - height / 2) / minSide).toFixed(4)),
      patch: false,
      feather: { left: 0, right: 0, top: 0, bottom: 0 },
      zoom: 1,
      innerRotation: 0,
      focusX: 50,
      focusY: 50,
      hueShift: 0,
    });
  });
}

export function layoutPieces(items, options = {}) {
  const profile = options.profile;
  const width = Math.max(1, options.width ?? window.innerWidth);
  const height = Math.max(1, options.height ?? window.innerHeight);
  const seed = options.seed ?? profile?.seedBase ?? 'pozo-layout';
  const mobile = width < 720;
  const minSide = Math.min(width, height);

  const turbulence = clamp(profile?.turbulence ?? 0.35, 0, 1);
  const density = clamp(profile?.density ?? 0.5, 0, 1);
  const expansion = clamp(profile?.expansion ?? 0.5, 0, 1);

  const rng = makeRng(`pozo-patch-${seed}`);
  const visuals = [];
  const audios = [];

  (items ?? []).forEach((item, index) => {
    if (!item?.piece) return;
    if (item.piece.kind === 'audio') {
      audios.push({ item, index });
    } else {
      visuals.push({ item, index });
    }
  });

  const cells = splitCells(visuals.length, width, height, rng, { mobile });
  const assignment = assignCells(cells, visuals, rng);

  // Las celdas más grandes quedan detrás; las chicas se leen arriba.
  const areaOrder = cells
    .map((cell, index) => ({ index, area: cell.w * cell.h }))
    .sort((a, b) => b.area - a.area);
  const areaRank = new Map(areaOrder.map((entry, rank) => [entry.index, rank]));

  // Los parches se funden por máscara, no por mezcla de color: un modo como
  // `soft-light` sobre el fondo negro convertía el parche entero en una mancha
  // oscura. Todos usan `normal` y el clima se lee en el tinte y el filtro.
  const blends = ['normal'];
  const placements = [];

  // Menos celdas necesitan más solape: cada parche se agranda hasta cubrir
  // las juntas vecinas y no dejar sectores negros entre recortes.
  const growBase = 1.58 + density * 0.16 + expansion * 0.06;
  const jitter = 0.06 + turbulence * 0.07;
  const rotationRange = 9.5 + turbulence * 4;
  const minPatch = minSide * (mobile ? 0.38 : 0.30);

  cells.forEach((cell, cellIndex) => {
    const visual = visuals[assignment[cellIndex]];
    if (!visual) return;

    const item = visual.item;
    const piece = item.piece;
    const tone = toneOf(piece);
    const pieceRng = makeRng(`pozo-patch-piece-${seed}-${piece?.id ?? visual.index}-${visual.index}`);

    const edges = {
      left: cell.x <= 0.5,
      right: cell.x + cell.w >= width - 0.5,
      top: cell.y <= 0.5,
      bottom: cell.y + cell.h >= height - 0.5,
    };

    const growX = range(pieceRng, growBase + 0.02, growBase + 0.34);
    const growY = range(pieceRng, growBase + 0.02, growBase + 0.34);
    let patchWidth = Math.max(cell.w * growX, minPatch);
    let patchHeight = Math.max(cell.h * growY, minPatch);

    patchWidth = Math.min(patchWidth, width * 1.16);
    patchHeight = Math.min(patchHeight, height * 1.16);

    let centerX = cell.x + cell.w / 2 + range(pieceRng, -jitter, jitter) * cell.w;
    let centerY = cell.y + cell.h / 2 + range(pieceRng, -jitter, jitter) * cell.h;

    // Las piezas del borde se corren un poco hacia afuera para que el campo
    // llegue hasta el marco sin dejar una franja vacía.
    const bias = mobile ? 0.075 : 0.055;
    if (edges.left) centerX -= cell.w * bias;
    if (edges.right) centerX += cell.w * bias;
    if (edges.top) centerY -= cell.h * bias;
    if (edges.bottom) centerY += cell.h * bias;

    // Cuatro desvanecidos independientes: el parche nunca es simétrico.
    // Son más cortos que antes para que el centro de cada fragmento sea más
    // opaco y las costuras no se abran en negro.
    const featherMin = mobile ? 0.17 : 0.13;
    const featherMax = mobile ? 0.30 : 0.26;
    let left = range(pieceRng, featherMin, featherMax);
    let right = range(pieceRng, featherMin, featherMax);
    let top = range(pieceRng, featherMin, featherMax);
    let bottom = range(pieceRng, featherMin, featherMax);

    if (left + right > 0.62) {
      const scale = 0.62 / (left + right);
      left *= scale;
      right *= scale;
    }

    if (top + bottom > 0.62) {
      const scale = 0.62 / (top + bottom);
      top *= scale;
      bottom *= scale;
    }

    // Del lado del marco, el desvanecido se acorta para no abrir un hueco.
    if (edges.left) left *= 0.5;
    if (edges.right) right *= 0.5;
    if (edges.top) top *= 0.5;
    if (edges.bottom) bottom *= 0.5;

    const zoom = range(pieceRng, mobile ? 1.28 : 1.34, mobile ? 1.82 : 1.98);
    const innerRotation = range(pieceRng, -11, 11);
    const focusX = range(pieceRng, 16, 84);
    const focusY = range(pieceRng, 16, 84);
    const hueShift = range(pieceRng, -24, 24);

    placements.push({
      piece,
      group: item.group,
      distance: item.distance,
      x: Number(((centerX - patchWidth / 2) / width).toFixed(5)),
      y: Number(((centerY - patchHeight / 2) / height).toFixed(5)),
      w: Number((patchWidth / width).toFixed(5)),
      h: Number((patchHeight / height).toFixed(5)),
      rotation: Number(range(pieceRng, -rotationRange, rotationRange).toFixed(2)),
      z: 12 + (areaRank.get(cellIndex) ?? cellIndex) * 4 + Math.round(pieceRng() * 5),
      clipIndex: Math.floor(pieceRng() * 6),
      blend: blends[cellIndex % blends.length],
      driftX: 0,
      driftY: 0,
      hue: Number(tone.hue.toFixed(1)),
      brightness: Number(tone.brightness.toFixed(3)),
      saturation: Number(tone.saturation.toFixed(3)),
      depth: Number(clamp(0.24 + tone.brightness * 0.52 + tone.saturation * 0.2, 0, 1).toFixed(3)),
      angle: Number(Math.atan2(centerY - height / 2, centerX - width / 2).toFixed(4)),
      radius: Number((Math.hypot(centerX - width / 2, centerY - height / 2) / minSide).toFixed(4)),
      patch: true,
      feather: {
        left: Number(left.toFixed(4)),
        right: Number(right.toFixed(4)),
        top: Number(top.toFixed(4)),
        bottom: Number(bottom.toFixed(4)),
      },
      zoom: Number(zoom.toFixed(2)),
      innerRotation: Number(innerRotation.toFixed(2)),
      focusX: Number(focusX.toFixed(1)),
      focusY: Number(focusY.toFixed(1)),
      hueShift: Number(hueShift.toFixed(1)),
    });
  });

  placeAudio(audios, cells, {
    width,
    height,
    mobile,
    minSide,
    profile,
    rng,
    placements,
  });

  return placements;
}
