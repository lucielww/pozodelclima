// Render del campo de fragmentos.
// Las posiciones ya vienen calculadas por composition/layout.js.
// El render solo aplica geometría, fermentación y datos de debug.

import { buildDecay } from '../composition/decay.js';
import { makeRng, range } from '../seed/prng.js';
import {
  applyClimateVars,
  mountClimateLayers,
  planClimate,
  pruneClimaFilters,
} from './climate.js';
import { FERMENT_LIMIT, pickFerment } from './svg-filters.js';
import { applyOrganicMask } from './organic.js';
import { createVideoPiece, mountVideoField, unmountVideoField } from './video.js';

const BLEND_MODES = ['normal', 'screen', 'normal', 'hard-light', 'normal', 'lighten'];

// Recortes irregulares: ningún fragmento es un rectángulo limpio.
const CLIP_SHAPES = [
  'polygon(4% 0%, 100% 6%, 94% 100%, 0% 92%)',
  'polygon(0% 8%, 92% 0%, 100% 88%, 8% 100%)',
  'polygon(6% 0%, 100% 0%, 88% 94%, 0% 100%)',
  'polygon(0% 0%, 94% 4%, 100% 100%, 10% 96%)',
  'polygon(10% 0%, 100% 10%, 90% 100%, 0% 90%)',
  'polygon(0% 4%, 100% 0%, 96% 96%, 4% 100%)',
];

// Envolvente simétrica a partir de la forma de onda del audio.
export function waveformPath(waveform, { width = 100, height = 100, spread = 0.42 } = {}) {
  const values = Array.isArray(waveform) ? waveform : [];
  if (values.length < 2) return '';

  const middle = height / 2;
  const amplitude = height * spread;
  const step = width / (values.length - 1);
  const top = [];
  const bottom = [];

  values.forEach((value, index) => {
    const x = (index * step).toFixed(2);
    const amount = Math.max(0, Math.min(1, Number(value) || 0));
    top.push(`${x} ${(middle - amount * amplitude).toFixed(2)}`);
    bottom.unshift(`${x} ${(middle + amount * amplitude).toFixed(2)}`);
  });

  return `M ${top.join(' L ')} L ${bottom.join(' L ')} Z`;
}

// SVG reutilizable para el campo y la lente.
export function createWaveSvg(waveform, className) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add(className);

  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', waveformPath(waveform));
  path.setAttribute('class', `${className}-path`);
  svg.append(path);

  return svg;
}

export function renderGallery(stage, placements, options = {}) {
  const profile = options.profile;
  const seed = options.seed ?? profile?.seedBase ?? 'pozo';
  const debug = Boolean(options.debug);
  const climate = options.climate ?? null;
  const reduced = typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fermentLimit = typeof window !== 'undefined' && window.innerWidth < 720
    ? 3
    : FERMENT_LIMIT;
  const fermentBudget = { used: 0 };
  const climateBudget = {
    bloom: 3,
    double: 3,
    chroma: 3,
    translucent: 3,
    motion: 2,
    frost: 2,
    glow: 3,
    cracks: 3,
  };

  unmountVideoField();
  stage.replaceChildren();
  stage.dataset.debug = debug ? '1' : '0';
  stage.dataset.pieces = String(placements.length);

  if (placements.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'stage__empty';
    empty.textContent = 'el pozo está quieto';
    stage.append(empty);
    pruneClimaFilters();
    return;
  }

  // Lecho de color: una capa de fondos difusos construida con los tonos de las
  // piezas elegidas. Evita que las juntas del patchwork caigan en negro puro.
  mountBed(stage, placements, climate);

  // Las piezas entran fermentando. El repintado por resize no reinicia la
  // animación porque el campo conserva la clase.
  stage.classList.remove('is-revealing');
  void stage.offsetWidth;
  stage.classList.add('is-revealing');

  placements.forEach((placement, index) => {
    const piece = placement.piece;
    const isAudio = piece.kind === 'audio';
    const isVideo = piece.kind === 'video';
    const isImage = !isAudio && !isVideo;
    const decay = buildDecay(profile, placement, index, seed, {
      patch: Boolean(placement.patch),
    });
    const rng = makeRng(`pozo-piece-${seed}-${piece.id}-${index}`);
    const filterRng = makeRng(`pozo-ferment-${seed}-${piece.id}-${index}`);

    const figure = document.createElement('figure');
    const classes = ['piece'];
    if (isAudio) classes.push('piece--audio');
    if (isVideo) classes.push('piece--video');
    if (placement.patch) classes.push('piece--patch');
    figure.className = classes.join(' ');
    figure.dataset.id = piece.id;
    figure.dataset.kind = piece.kind ?? 'image';
    figure.dataset.group = placement.group ?? 'afinidad';
    figure.dataset.distance = String(placement.distance ?? 0);
    figure.tabIndex = 0;
    figure.setAttribute('role', 'button');
    // El ordinal permite distinguir los fragmentos con lector de pantalla sin
    // revelar título, autor ni metadatos.
    const label = isAudio
      ? 'abrir fragmento sonoro'
      : isVideo
        ? 'abrir fragmento en movimiento'
        : 'abrir fragmento';
    figure.setAttribute(
      'aria-label',
      `${label} ${index + 1} de ${placements.length}`,
    );
    figure.setAttribute('aria-haspopup', 'dialog');

    const frame = document.createElement('div');
    frame.className = placement.patch
      ? 'piece__frame piece__frame--patch'
      : 'piece__frame';

    if (isAudio) {
      frame.append(createWaveSvg(piece.features?.waveform ?? [], 'piece__wave'));
    } else if (isVideo) {
      frame.append(createVideoPiece(piece));
    } else {
      const image = document.createElement('img');
      image.className = 'piece__image';
      image.src = piece.src;
      image.width = piece.width;
      image.height = piece.height;
      image.alt = '';
      image.decoding = 'sync';
      image.draggable = false;
      image.referrerPolicy = 'no-referrer';

      // Una URL firmada puede vencer en una visita larga. Se reintenta una vez
      // cuando el renovador ya actualizó `piece.src`.
      let retried = false;
      image.addEventListener('error', () => {
        if (retried || !piece.src) return;
        retried = true;
        window.setTimeout(() => {
          image.src = piece.src;
        }, 200);
      });

      frame.append(image);
    }

    figure.append(frame);

    // Recorte que sigue la forma de la imagen. Se calcula en segundo plano:
    // hasta que llega, el marco usa su elipse; después la reemplaza.
    applyOrganicMask(frame, piece, placement);

    // Exposición múltiple: copias translúcidas de la misma materia, corridas
    // y giradas, que se suman con `screen`. Es lo que da la sensación de
    // varias tomas sobre el mismo negativo.
    if (isImage) {
      mountEchoes(frame, {
        placement,
        piece,
        seed,
        index,
      });
    }

    // El clima se lee en la materia: un filtro base para toda imagen y, en
    // algunas piezas, una o dos capas. Los videos reciben solo el filtro base.
    const clima = climate && !isAudio
      ? planClimate({
        climate: climate.climate,
        params: climate.params,
        seed,
        index,
        piece,
        budget: isImage ? climateBudget : null,
        svg: isImage,
      })
      : null;

    if (clima) {
      if (isImage) mountClimateLayers(frame, clima.layers);
      applyClimateVars(figure, clima);
    }

    // El recorte visible no coincide con la caja: un área central transparente
    // recibe el toque. Así el borde difuso deja pasar el clic al parche vecino.
    if (placement.patch) {
      const hit = document.createElement('span');
      hit.className = 'piece__hit';
      hit.setAttribute('aria-hidden', 'true');
      figure.append(hit);
    }

    if (debug) {
      const features = piece.features ?? {};
      const readout = document.createElement('span');
      readout.className = 'piece__debug';

      if (isAudio) {
        readout.textContent = `${piece.id} · audio · C ${Number(features.centroidNorm ?? 0).toFixed(2)} · F ${Number(features.flatness ?? 0).toFixed(2)} · RMS ${Number(features.rms ?? 0).toFixed(2)}`;
      } else if (isVideo) {
        readout.textContent = `${piece.id} · video ${(Number(piece.durationMs ?? 0) / 1000).toFixed(1)}s · d ${Number(placement.distance ?? 0).toFixed(3)} · ${placement.group ?? '—'} · H ${Math.round(features.mean?.h ?? 0)}`;
      } else {
        readout.textContent = `${piece.id} · d ${Number(placement.distance ?? 0).toFixed(3)} · ${placement.group ?? '—'} · H ${Math.round(features.mean?.h ?? 0)}`;
      }

      figure.append(readout);
    }

    setPieceStyle(figure, {
      placement,
      decay,
      index,
      rng,
      clima,
    });

    // La fermentación SVG se dosifica: pocas piezas, nunca todas.
    if (fermentBudget.used < fermentLimit) {
      const ferment = pickFerment(filterRng);
      if (ferment) {
        figure.style.setProperty('--ferment', `url(#${ferment})`);
        figure.dataset.ferment = ferment;
        fermentBudget.used += 1;
      }
    }

    stage.append(figure);
  });

  mountVideoField(stage, { reduced });

  pruneClimaFilters();

  window.clearTimeout(stage.__revealTimer);
  stage.__revealTimer = window.setTimeout(() => {
    stage.classList.remove('is-revealing');
  }, 2300);
}

// Fondos amplios y difusos con los colores dominantes de las piezas. No son
// fotos nuevas ni copias visibles: funcionan como sedimento cromático detrás
// del patchwork, para que ninguna junta quede sobre negro.
function mountBed(stage, placements, climate) {
  const bed = document.createElement('div');
  bed.className = 'stage__bed';
  bed.setAttribute('aria-hidden', 'true');

  const visuals = placements.filter((placement) => (
    placement?.patch
    && placement.piece
    && placement.piece.kind !== 'audio'
  ));
  const gradients = [];
  const wanted = Math.min(4, visuals.length);

  for (let index = 0; index < wanted; index += 1) {
    const at = Math.floor((index * visuals.length) / wanted);
    const placement = visuals[at];
    const features = placement?.piece?.features ?? {};
    const color = features.dominant
      ?? features.palette?.[0]
      ?? features.mean;

    if (!color || !Number.isFinite(Number(color.h))) continue;

    const hue = ((Number(color.h) % 360) + 360) % 360;
    const saturation = Math.min(0.78, Math.max(0.12, Number(color.s ?? 0.4)));
    const lightness = Math.min(
      0.58,
      Math.max(0.20, 0.17 + Number(color.l ?? 0.4) * 0.56),
    );
    const x = Math.min(92, Math.max(8, (placement.x + placement.w / 2) * 100));
    const y = Math.min(92, Math.max(8, (placement.y + placement.h / 2) * 100));

    gradients.push(
      `radial-gradient(ellipse 72% 66% at ${x.toFixed(1)}% ${y.toFixed(1)}%, `
      + `hsla(${hue.toFixed(1)}, ${(saturation * 100).toFixed(0)}%, ${(lightness * 100).toFixed(0)}%, 0.42), transparent 72%)`,
    );
  }

  const accent = climate?.climate?.accent;
  if (accent) {
    gradients.push(
      `radial-gradient(ellipse 86% 74% at 50% 42%, color-mix(in srgb, ${accent} 16%, transparent), transparent 78%)`,
    );
  }

  if (gradients.length > 0) bed.style.backgroundImage = gradients.join(', ');

  stage.append(bed);
}

function setPieceStyle(element, { placement, decay, index, rng, clima }) {
  const isAudio = placement.piece?.kind === 'audio';
  const isVideo = placement.piece?.kind === 'video';
  const patch = Boolean(placement.patch);

  if (!isAudio && !isVideo) {
    element.style.setProperty('--clima-src', `url("${placement.piece.src}")`);
  }

  element.style.setProperty('--x', `${(placement.x * 100).toFixed(3)}%`);
  element.style.setProperty('--y', `${(placement.y * 100).toFixed(3)}%`);
  element.style.setProperty('--w', `${(placement.w * 100).toFixed(3)}%`);
  element.style.setProperty('--h', `${(placement.h * 100).toFixed(3)}%`);
  element.style.setProperty('--rot', `${placement.rotation}deg`);
  element.style.setProperty(
    '--clip',
    patch || isAudio ? 'none' : CLIP_SHAPES[placement.clipIndex % CLIP_SHAPES.length],
  );
  element.style.setProperty(
    '--blend',
    placement.blend ?? BLEND_MODES[placement.blendIndex % BLEND_MODES.length],
  );
  element.style.setProperty('--opacity', String(decay.opacity));
  element.style.setProperty('--sat', String(decay.saturation));
  element.style.setProperty('--con', String(decay.contrast));
  element.style.setProperty('--bright', String(decay.brightness));
  element.style.setProperty('--blur', `${decay.blur}px`);
  element.style.setProperty('--tint', decay.tint);
  element.style.setProperty('--piece-hue', String(placement.hue));
  element.style.setProperty('--piece-sat', `${Math.round((placement.saturation ?? 0.5) * 100)}%`);
  element.style.setProperty('--piece-light', `${Math.round((placement.brightness ?? 0.5) * 100)}%`);
  element.style.setProperty('--delay', `${range(rng, -8, 0).toFixed(2)}s`);
  element.style.setProperty('--duration', `${range(rng, 18, 34).toFixed(2)}s`);
  element.style.setProperty('--reveal-delay', `${Math.min(index * 0.06, 0.9).toFixed(2)}s`);
  element.style.setProperty('--drift-x', `${placement.driftX}px`);
  element.style.setProperty('--drift-y', `${placement.driftY}px`);

  if (patch) {
    const feather = placement.feather ?? {};
    element.style.setProperty('--fl', `${((feather.left ?? 0.25) * 100).toFixed(2)}%`);
    element.style.setProperty('--fr', `${((feather.right ?? 0.25) * 100).toFixed(2)}%`);
    element.style.setProperty('--ft', `${((feather.top ?? 0.25) * 100).toFixed(2)}%`);
    element.style.setProperty('--fb', `${((feather.bottom ?? 0.25) * 100).toFixed(2)}%`);
    element.style.setProperty('--zoom', String(placement.zoom ?? 1));
    element.style.setProperty('--irot', `${placement.innerRotation ?? 0}deg`);
    element.style.setProperty('--focus-x', `${placement.focusX ?? 50}%`);
    element.style.setProperty('--focus-y', `${placement.focusY ?? 50}%`);
    element.style.setProperty('--hue-shift', `${placement.hueShift ?? 0}deg`);

    // El recorte no es un rectángulo: una elipse descentrada redondea las
    // esquinas y el desvanecido de cada lado sigue haciendo el trabajo fino.
    // En los bordes del campo la elipse se agranda para no abrir una franja.
    const atEdge = placement.x <= 0.02
      || placement.x + placement.w >= 0.98
      || placement.y <= 0.02
      || placement.y + placement.h >= 0.98;
    element.style.setProperty(
      '--mask-rx',
      `${range(rng, atEdge ? 108 : 94, atEdge ? 124 : 110).toFixed(1)}%`,
    );
    element.style.setProperty(
      '--mask-ry',
      `${range(rng, atEdge ? 108 : 94, atEdge ? 124 : 110).toFixed(1)}%`,
    );
    element.style.setProperty('--mask-cx', `${range(rng, 45, 55).toFixed(1)}%`);
    element.style.setProperty('--mask-cy', `${range(rng, 45, 55).toFixed(1)}%`);
    element.style.setProperty(
      '--mask-t',
      `${range(rng, atEdge ? 68 : 61, atEdge ? 76 : 71).toFixed(1)}%`,
    );
  }

  element.style.zIndex = String(placement.z ?? index + 1);
}

// Copias translúcidas de la misma imagen: los parches llevan dos y, a veces,
// una tercera más tenue. Usan las mismas variables que las capas de clima para
// conservar el encuadre del parche; solo cambia el corrimiento, la escala y el
// giro. Sumadas con `screen`, dan la lectura de varias tomas sobre el mismo
// negativo sin tapar la imagen original.
function mountEchoes(frame, { placement, piece, seed, index }) {
  const rng = makeRng(`pozo-echo-${seed}-${piece.id}-${index}`);
  const count = placement.patch
    ? 2 + (rng() < 0.4 ? 1 : 0)
    : 1;
  const opacity = [[0.22, 0.30], [0.12, 0.18], [0.07, 0.11]];
  const offset = [[4, 7], [8, 12], [12, 16]];
  const scale = [[0.96, 1.06], [0.93, 1.10], [0.90, 1.14]];
  const turn = [3.5, 6.5, 9];
  const hue = [22, 36, 50];
  const blur = [[0.2, 0.7], [0.5, 1.1], [0.8, 1.5]];

  for (let copy = 0; copy < count; copy += 1) {
    const layer = document.createElement('div');
    layer.className = 'piece__clima piece__clima--echo';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.setProperty(
      '--clima-opacity',
      String(range(rng, opacity[copy][0], opacity[copy][1])),
    );
    layer.style.setProperty(
      '--clima-dx',
      `${range(rng, -offset[copy][1], offset[copy][1]).toFixed(1)}%`,
    );
    layer.style.setProperty(
      '--clima-dy',
      `${range(rng, -offset[copy][1], offset[copy][1]).toFixed(1)}%`,
    );
    layer.style.setProperty(
      '--clima-ds',
      String(Number(range(rng, scale[copy][0], scale[copy][1]).toFixed(3))),
    );
    layer.style.setProperty(
      '--clima-dr',
      `${range(rng, -turn[copy], turn[copy]).toFixed(1)}deg`,
    );
    layer.style.setProperty(
      '--clima-dh',
      `${range(rng, -hue[copy], hue[copy]).toFixed(0)}deg`,
    );
    layer.style.setProperty(
      '--clima-blur',
      `${range(rng, blur[copy][0], blur[copy][1]).toFixed(1)}px`,
    );
    frame.append(layer);
  }
}
