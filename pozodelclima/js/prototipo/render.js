// Render experimental del collage.
// Reutiliza la partición irregular de composition/layout.js y agrega una capa
// de efectos por pieza. No modifica el render publicado.

import { layoutPieces } from '../composition/layout.js';
import { applyOrganicMask } from '../render/organic.js';
import { hashString, makeRng, range } from '../seed/prng.js';
import { displacementFilter, prunePrototypeFilters } from './svg-filters.js';
import { getTextures } from './textures.js';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function layoutFor(climate, params, shared) {
  if (shared) {
    return { seedBase: 'shared', turbulence: 0.34, density: 0.52, expansion: 0.5 };
  }

  return {
    seedBase: climate.id,
    turbulence: clamp(
      0.18 + params.refraction * 0.35 + params.organicWarp * 0.5 + params.multiplicity * 0.2,
      0,
      1,
    ),
    density: clamp(0.42 + params.multiplicity * 0.2 + params.doubleExposure * 0.1, 0, 1),
    expansion: clamp(0.4 + params.bloom * 0.2 + params.translucency * 0.1, 0, 1),
  };
}

function buildFilter({ params, stableSeed }) {
  const saturation = clamp(1 + (params.saturation - 0.35) * 0.9 - params.desaturation * 0.55, 0.3, 1.8);
  const contrast = clamp(1 + (params.contrast - 0.3) * 0.65, 0.75, 1.6);
  const brightness = clamp(1 + params.exposure * 0.08 - params.haze * 0.05, 0.78, 1.16);
  const blur = clamp(params.diffusion * 1.9 + params.haze * 1.1 + params.frost * 0.4, 0, 2.2);
  const hue = params.blueCast * -16 + params.saturation * 3;

  const candidates = [];

  if (params.organicWarp > 0.18) {
    const id = displacementFilter({
      scale: 5 + params.organicWarp * 22,
      frequency: 0.006,
      octaves: 3,
      seed: (stableSeed + 11) % 97,
    });
    candidates.push({ weight: params.organicWarp * 1.2, value: `url(#${id})` });
  }

  if (params.refraction > 0.12) {
    const id = displacementFilter({
      scale: 2 + params.refraction * 13,
      frequency: 0.012,
      octaves: 2,
      seed: (stableSeed + 29) % 97,
    });
    candidates.push({ weight: params.refraction, value: `url(#${id})` });
  }

  if (params.erosion > 0.22) {
    const id = displacementFilter({
      scale: 1 + params.erosion * 5,
      frequency: 0.05,
      octaves: 1,
      seed: (stableSeed + 47) % 97,
    });
    candidates.push({ weight: params.erosion * 0.75, value: `url(#${id})` });
  }

  if (params.posterize > 0.3) {
    const levels = params.posterize > 0.7 ? 4 : params.posterize > 0.5 ? 6 : 8;
    candidates.push({ weight: params.posterize * 0.9, value: `url(#clima-posterize-${levels})` });
  }

  if (params.sharpness > 0.25) {
    const kind = params.sharpness > 0.65 ? 'strong' : 'soft';
    candidates.push({ weight: params.sharpness * 1.1, value: `url(#clima-sharpen-${kind})` });
  }

  let svg = '';

  if (candidates.length > 0) {
    const total = candidates.reduce((sum, candidate) => sum + candidate.weight, 0);
    let target = (stableSeed % 100) / 100 * total;

    for (const candidate of candidates) {
      target -= candidate.weight;
      if (target <= 0) {
        svg = candidate.value;
        break;
      }
    }

    if (!svg) svg = candidates[candidates.length - 1].value;
  }

  const parts = [];
  if (svg) parts.push(svg);
  parts.push(
    `saturate(${saturation.toFixed(3)})`,
    `contrast(${contrast.toFixed(3)})`,
    `brightness(${brightness.toFixed(3)})`,
    `hue-rotate(${hue.toFixed(1)}deg)`,
  );

  if (blur > 0.05) parts.push(`blur(${blur.toFixed(2)}px)`);

  return { filter: parts.join(' '), applied: candidates.length > 0 ? svg : '' };
}

function addLayer(frame, className, properties) {
  const layer = document.createElement('div');
  layer.className = `proto-layer ${className}`;
  layer.setAttribute('aria-hidden', 'true');

  for (const [key, value] of Object.entries(properties)) {
    layer.style.setProperty(key, value);
  }

  frame.append(layer);
  return layer;
}

function createPiece(placement, index, context) {
  const { climate, params, seed, budgets, quality, labels, reduced } = context;
  const piece = placement.piece;
  const rng = makeRng(`proto-piece-${seed}-${climate.id}-${piece.id}-${index}`);
  const figure = document.createElement('figure');
  const applied = [];

  figure.className = 'proto-piece';
  figure.dataset.id = piece.id;
  figure.dataset.kind = 'image';
  figure.style.setProperty('--x', `${(placement.x * 100).toFixed(3)}%`);
  figure.style.setProperty('--y', `${(placement.y * 100).toFixed(3)}%`);
  figure.style.setProperty('--w', `${(placement.w * 100).toFixed(3)}%`);
  figure.style.setProperty('--h', `${(placement.h * 100).toFixed(3)}%`);
  figure.style.setProperty('--rot', `${placement.rotation}deg`);
  figure.style.zIndex = String(placement.z ?? index + 1);
  figure.style.setProperty('--src', `url("${piece.src}")`);
  figure.style.setProperty('--opacity', String(clamp(0.88 + params.translucency * 0.06, 0.8, 1)));
  figure.style.setProperty('--blend', 'normal');

  const frame = document.createElement('div');
  frame.className = 'proto-piece__frame';
  const feather = placement.feather ?? {};
  frame.style.setProperty('--fl', `${((feather.left ?? 0.25) * 100).toFixed(2)}%`);
  frame.style.setProperty('--fr', `${((feather.right ?? 0.25) * 100).toFixed(2)}%`);
  frame.style.setProperty('--ft', `${((feather.top ?? 0.25) * 100).toFixed(2)}%`);
  frame.style.setProperty('--fb', `${((feather.bottom ?? 0.25) * 100).toFixed(2)}%`);

  const media = document.createElement('div');
  media.className = 'proto-piece__media';
  media.style.setProperty('--zoom', String(placement.zoom ?? 1));
  media.style.setProperty('--irot', `${placement.innerRotation ?? 0}deg`);
  media.style.setProperty('--focus-x', `${placement.focusX ?? 50}%`);
  media.style.setProperty('--focus-y', `${placement.focusY ?? 50}%`);

  const image = document.createElement('img');
  image.className = 'proto-piece__base';
  image.src = piece.src;
  image.alt = '';
  image.draggable = false;
  image.decoding = 'async';

  const filter = buildFilter({
    params,
    stableSeed: hashString(`${seed}-${climate.id}-${piece.id}`)() % 97,
  });
  image.style.setProperty('--filter', filter.filter);
  if (filter.applied) applied.push('base:svg');
  if (reduced) image.classList.add('is-static');

  media.append(image);
  frame.append(media);
  applyOrganicMask(frame, piece, placement);

  const add = (key, intensity, chance, apply) => {
    if (intensity <= 0.04) return;
    candidates.push({ key, intensity, chance, apply, jitter: range(rng, 0.7, 1.25) });
  };
  const candidates = [];

  add('bloom', params.bloom, 0.4 + params.bloom * 0.5, () => {
    if (budgets.bloom <= 0) return false;
    budgets.bloom -= 1;
    addLayer(frame, 'proto-layer--bloom', {
      '--bloom-opacity': String(clamp(params.bloom * 0.35 * range(rng, 0.75, 1.2), 0, 0.5)),
      '--bloom-blur': `${(2 + params.bloom * 8).toFixed(1)}px`,
      '--bloom-scale': String(1 + params.bloom * 0.05),
    });
    applied.push('bloom');
    return true;
  });

  add('doubleExposure', params.doubleExposure, 0.35 + params.doubleExposure * 0.5, () => {
    if (budgets.double <= 0) return false;
    budgets.double -= 1;
    addLayer(frame, 'proto-layer--double', {
      '--double-opacity': String(clamp(params.doubleExposure * range(rng, 0.22, 0.4), 0, 0.45)),
      '--dx': `${range(rng, -10, 10).toFixed(1)}%`,
      '--dy': `${range(rng, -10, 10).toFixed(1)}%`,
      '--ds': String(range(rng, 0.92, 1.14)),
      '--dr': `${range(rng, -7, 7).toFixed(1)}deg`,
      '--dh': `${range(rng, -34, 34).toFixed(0)}deg`,
    });
    applied.push('doble');
    return true;
  });

  add('multiplicity', params.multiplicity, 0.4 + params.multiplicity * 0.5, () => {
    if (budgets.double <= 0) return false;
    budgets.double -= 1;
    const count = 1 + Math.round(params.multiplicity * 2);

    for (let copy = 0; copy < count; copy += 1) {
      addLayer(frame, 'proto-layer--double proto-layer--multiplicity', {
        '--double-opacity': String(clamp(params.multiplicity * (0.2 - copy * 0.04), 0.04, 0.28)),
        '--dx': `${range(rng, -15, 15).toFixed(1)}%`,
        '--dy': `${range(rng, -15, 15).toFixed(1)}%`,
        '--ds': String(range(rng, 0.88, 1.2)),
        '--dr': `${range(rng, -12, 12).toFixed(1)}deg`,
        '--dh': `${range(rng, -50, 50).toFixed(0)}deg`,
      });
    }

    applied.push('multiplicidad');
    return true;
  });

  add('chromatic', Math.max(params.chromatic, params.channelShift), 0.4 + params.chromatic * 0.45, () => {
    if (budgets.chroma <= 0) return false;
    budgets.chroma -= 1;
    const shift = 0.5 + params.chromatic * 4 + params.channelShift * 2;
    addLayer(frame, 'proto-layer--chroma-r', {
      '--chroma-shift': `${shift.toFixed(1)}px`,
      '--chroma-opacity': String(clamp(0.24 + params.chromatic * 0.32, 0.2, 0.6)),
    });
    addLayer(frame, 'proto-layer--chroma-gb', {
      '--chroma-shift': `${(-shift).toFixed(1)}px`,
      '--chroma-opacity': String(clamp(0.2 + params.chromatic * 0.28, 0.18, 0.55)),
    });
    applied.push('cromática');
    return true;
  });

  add('translucency', params.translucency, 0.4 + params.translucency * 0.5, () => {
    if (budgets.translucent <= 0) return false;
    budgets.translucent -= 1;
    addLayer(frame, 'proto-layer--translucent', {
      '--trans-opacity': String(clamp(params.translucency * range(rng, 0.18, 0.28), 0, 0.32)),
      '--trans-blur': `${(1 + params.translucency * 4).toFixed(1)}px`,
    });
    applied.push('translúcida');
    return true;
  });

  add('motionBlur', params.motionBlur, 0.4 + params.motionBlur * 0.5, () => {
    if (budgets.motion <= 0) return false;
    budgets.motion -= 1;
    const kind = params.motionBlur > 0.55 ? 'strong' : 'soft';
    addLayer(frame, 'proto-layer--motion', {
      '--motion-opacity': String(clamp(params.motionBlur * range(rng, 0.2, 0.34), 0, 0.4)),
      '--motion-filter': `url(#clima-motion-${kind})`,
    });
    applied.push('movimiento');
    return true;
  });

  add('frost', params.frost, 0.5 + params.frost * 0.45, () => {
    if (budgets.frost <= 0) return false;
    budgets.frost -= 1;
    addLayer(frame, 'proto-layer--frost', {
      '--frost-opacity': String(clamp(params.frost * 0.35, 0, 0.4)),
      '--frost-blur': `${(params.frost * 4).toFixed(1)}px`,
    });
    applied.push('escarcha');
    return true;
  });

  add('exposure', params.exposure, 0.4 + params.exposure * 0.45, () => {
    if (budgets.glow <= 0) return false;
    budgets.glow -= 1;
    addLayer(frame, 'proto-layer--glow', {
      '--glow-opacity': String(clamp(params.exposure * range(rng, 0.2, 0.34), 0, 0.4)),
      '--gx': `${range(rng, 12, 88).toFixed(0)}%`,
      '--gy': `${range(rng, 12, 88).toFixed(0)}%`,
      '--gsize': `${range(rng, 22, 58).toFixed(0)}%`,
    });
    applied.push('luz');
    return true;
  });

  add('erosion', params.erosion, 0.45 + params.erosion * 0.45, () => {
    if (budgets.cracks <= 0) return false;
    budgets.cracks -= 1;
    addLayer(frame, 'proto-layer--cracks', {
      '--crack-opacity': String(clamp(params.erosion * range(rng, 0.3, 0.55), 0, 0.6)),
      '--crack-size': `${range(rng, 160, 340).toFixed(0)}px`,
    });
    applied.push('grietas');
    return true;
  });

  if (params.blueCast > 0.05) {
    addLayer(frame, 'proto-layer--cast', {
      '--cast-opacity': String(clamp(params.blueCast * 0.3, 0, 0.35)),
    });
    applied.push('azul');
  }

  const primary = new Set(climate.primary ?? []);
  const priority = (candidate) => candidate.intensity
    * (primary.has(candidate.key) ? 1.3 : 1)
    * candidate.jitter;

  candidates.sort((a, b) => priority(b) - priority(a));

  const maxLayers = quality === 'low' ? 2 : 3;
  let used = 0;

  for (const candidate of candidates) {
    if (used >= maxLayers) break;
    if (rng() > clamp(candidate.chance, 0, 0.95)) continue;
    if (candidate.apply()) used += 1;
  }

  figure.append(frame);
  figure.dataset.effects = applied.join(',');

  if (labels) {
    const debug = document.createElement('span');
    debug.className = 'proto-piece__debug';
    debug.textContent = applied.length > 0 ? applied.join(' · ') : 'base';
    figure.append(debug);
  }

  return figure;
}

function createAtmosphere({ params, quality }) {
  const atmosphere = document.createElement('div');
  atmosphere.className = 'proto-scene__atmosphere';
  atmosphere.setAttribute('aria-hidden', 'true');

  if (params.grain > 0.05) {
    const grain = document.createElement('div');
    grain.className = 'proto-scene__grain';
    grain.style.setProperty('--grain-opacity', String(clamp(params.grain * 0.22, 0, 0.25)));
    atmosphere.append(grain);
  }

  if (params.haze > 0.05) {
    const haze = document.createElement('div');
    haze.className = 'proto-scene__haze';
    haze.style.setProperty('--haze-opacity', String(clamp(params.haze * 0.16, 0, 0.2)));
    haze.style.setProperty('--haze-blur', `${(params.haze * 2).toFixed(1)}px`);
    if (quality === 'low') haze.style.setProperty('--haze-blur', '0px');
    atmosphere.append(haze);
  }

  return atmosphere;
}

export function renderScene(container, options) {
  const {
    climate,
    params,
    pieces,
    seed,
    sameComposition = true,
    reduced = false,
    quality = 'high',
    labels = false,
  } = options;

  container.replaceChildren();

  const scene = document.createElement('div');
  scene.className = 'proto-scene';
  scene.dataset.climate = climate.id;
  scene.style.setProperty('--accent', climate.accent);

  const textures = getTextures();
  scene.style.setProperty('--grain', `url("${textures.grain}")`);
  scene.style.setProperty('--cracks', `url("${textures.cracks}")`);
  scene.style.setProperty('--frost', `url("${textures.frost}")`);

  const layout = layoutFor(climate, params, sameComposition);
  const sourcePieces = quality === 'low' ? (pieces ?? []).slice(0, 6) : (pieces ?? []);
  const items = sourcePieces.map((piece, index) => ({
    piece,
    group: index % 4 === 3 ? 'contraste' : 'afinidad',
    distance: 0.2,
  }));

  const placements = layoutPieces(items, {
    width: 1200,
    height: 900,
    profile: layout,
    seed: `proto-${seed}-${sameComposition ? 'shared' : climate.id}`,
  }).map((placement) => ({
    ...placement,
    // El prototipo muestra más imagen que el campo publicado: así se comparan
    // los efectos sin que un único fragmento tape toda la escena.
    zoom: 1 + (Number(placement.zoom ?? 1) - 1) * 0.58,
    innerRotation: Number(placement.innerRotation ?? 0) * 0.7,
  }));

  const budgets = {
    bloom: quality === 'low' ? 2 : 3,
    double: quality === 'low' ? 2 : 3,
    chroma: quality === 'low' ? 1 : 3,
    translucent: quality === 'low' ? 2 : 4,
    motion: quality === 'low' ? 1 : 2,
    frost: quality === 'low' ? 1 : 2,
    glow: quality === 'low' ? 2 : 3,
    cracks: quality === 'low' ? 2 : 4,
  };

  placements.forEach((placement, index) => {
    scene.append(createPiece(placement, index, {
      climate,
      params,
      seed,
      budgets,
      quality,
      labels,
      reduced,
    }));
  });

  scene.append(createAtmosphere({ params, quality }));
  container.append(scene);
  prunePrototypeFilters();
}
