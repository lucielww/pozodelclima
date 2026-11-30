// Adaptador entre el clima real y la materia del campo.
// El perfil de Open-Meteo se convierte en una de las seis identidades y en un
// conjunto de capas por pieza. No cambia la selección ni el flujo publicado:
// solo agrega materia sobre la imagen y un filtro base.

import {
  CLIMATES,
  EFFECTS,
  classifyClimate,
  modulateParams,
  presetParams,
} from '../climate/identities.js';
import {
  displacementFilter,
  initClimaFilters,
  pruneClimaFilters,
} from '../climate/svg-filters.js';
import { getClimaTextures } from '../climate/textures.js';
import { hashString, makeRng, range } from '../seed/prng.js';

const MAX_LAYERS = 2;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Una sola identidad por visita: la que mejor coincide con temperatura y
// humedad. La intensidad, en cambio, es continua: el mismo clima se lee más
// seco o más húmedo según los valores reales.
export function resolveClimate(profile) {
  const temperature = Number(profile?.weather?.temperature ?? 16);
  const humidity = Number(profile?.weather?.humidity ?? 60);
  const detection = classifyClimate(temperature, humidity);
  const climate = CLIMATES.find((item) => item.id === detection.dominant) ?? CLIMATES[4];
  const params = modulateParams(
    climate,
    presetParams(climate),
    temperature,
    humidity,
    0.85,
  );

  return {
    id: climate.id,
    name: climate.name,
    climate,
    params,
    detection,
    temperature,
    humidity,
  };
}

export function describeClimate(resolved) {
  if (!resolved) return '—';

  const active = EFFECTS
    .filter((effect) => (resolved.params?.[effect.key] ?? 0) > 0.22)
    .sort((a, b) => (resolved.params[b.key] ?? 0) - (resolved.params[a.key] ?? 0))
    .slice(0, 4)
    .map((effect) => effect.label.toLowerCase());

  return active.length > 0 ? active.join(' · ') : 'sin efectos';
}

// Filtro base compartido por todas las piezas. La saturación, el contraste y
// el brillo se suman a la fermentación existente mediante variables CSS; acá
// solo se elige, como mucho, un filtro SVG por pieza.
function baseFilter(params, stableSeed, { svg = true } = {}) {
  const candidates = [];

  if (svg && params.organicWarp > 0.2) {
    const id = displacementFilter({
      scale: 4 + params.organicWarp * 16,
      frequency: 0.006,
      octaves: 3,
      seed: (stableSeed + 11) % 97,
    });
    candidates.push({ weight: params.organicWarp * 1.2, value: `url(#${id})` });
  }

  if (svg && params.refraction > 0.14) {
    const id = displacementFilter({
      scale: 1.5 + params.refraction * 9,
      frequency: 0.012,
      octaves: 2,
      seed: (stableSeed + 29) % 97,
    });
    candidates.push({ weight: params.refraction, value: `url(#${id})` });
  }

  if (svg && params.erosion > 0.24) {
    const id = displacementFilter({
      scale: 0.8 + params.erosion * 3.5,
      frequency: 0.05,
      octaves: 1,
      seed: (stableSeed + 47) % 97,
    });
    candidates.push({ weight: params.erosion * 0.7, value: `url(#${id})` });
  }

  if (svg && params.posterize > 0.32) {
    const levels = params.posterize > 0.7 ? 4 : params.posterize > 0.5 ? 6 : 8;
    candidates.push({ weight: params.posterize * 0.85, value: `url(#clima-posterize-${levels})` });
  }

  if (svg && params.sharpness > 0.28) {
    const kind = params.sharpness > 0.65 ? 'strong' : 'soft';
    candidates.push({ weight: params.sharpness * 1.05, value: `url(#clima-sharpen-${kind})` });
  }

  let filter = '';

  if (candidates.length > 0) {
    const total = candidates.reduce((sum, candidate) => sum + candidate.weight, 0);
    let target = ((stableSeed % 100) / 100) * total;

    for (const candidate of candidates) {
      target -= candidate.weight;
      if (target <= 0) {
        filter = candidate.value;
        break;
      }
    }

    if (!filter) filter = candidates[candidates.length - 1].value;
  }

  return {
    filter,
    sat: Number(clamp(
      1 + (params.saturation - 0.35) * 0.6 - params.desaturation * 0.45,
      0.35,
      1.6,
    ).toFixed(3)),
    con: Number(clamp(1 + (params.contrast - 0.3) * 0.5, 0.8, 1.5).toFixed(3)),
    bright: Number(clamp(
      1 + params.exposure * 0.06 - params.haze * 0.05,
      0.82,
      1.14,
    ).toFixed(3)),
    blur: Number(clamp(
      params.diffusion * 1.6 + params.haze * 0.9 + params.frost * 0.35,
      0,
      1.8,
    ).toFixed(2)),
    hue: Number((params.blueCast * -14 + params.saturation * 2.5).toFixed(1)),
  };
}

function planLayers({ params, climate, seed, index, piece, budget }) {
  const rng = makeRng(`pozo-clima-${seed}-${climate.id}-${piece.id}-${index}`);
  const candidates = [];

  const add = (key, intensity, chance, make) => {
    if (intensity <= 0.05) return;
    candidates.push({
      key,
      intensity,
      chance,
      make,
      jitter: range(rng, 0.75, 1.2),
    });
  };

  add('bloom', params.bloom, 0.48 + params.bloom * 0.42, () => {
    if (budget.bloom <= 0) return null;
    budget.bloom -= 1;
    return [{
      kind: 'bloom',
      vars: {
        '--clima-opacity': String(clamp(params.bloom * range(rng, 0.22, 0.34), 0, 0.4)),
        '--clima-blur': `${(2 + params.bloom * 7).toFixed(1)}px`,
        '--clima-scale': String(Number((1 + params.bloom * 0.05).toFixed(3))),
      },
    }];
  });

  add('doubleExposure', params.doubleExposure, 0.42 + params.doubleExposure * 0.46, () => {
    if (budget.double <= 0) return null;
    budget.double -= 1;
    return [{
      kind: 'double',
      vars: {
        '--clima-opacity': String(clamp(params.doubleExposure * range(rng, 0.18, 0.3), 0, 0.34)),
        '--clima-dx': `${range(rng, -8, 8).toFixed(1)}%`,
        '--clima-dy': `${range(rng, -8, 8).toFixed(1)}%`,
        '--clima-ds': String(Number(range(rng, 0.94, 1.12).toFixed(3))),
        '--clima-dr': `${range(rng, -6, 6).toFixed(1)}deg`,
        '--clima-dh': `${range(rng, -30, 30).toFixed(0)}deg`,
      },
    }];
  });

  add('multiplicity', params.multiplicity, 0.44 + params.multiplicity * 0.44, () => {
    if (budget.double <= 0) return null;
    budget.double -= 1;
    const count = 1 + Math.round(params.multiplicity);

    return Array.from({ length: count }, (_, copy) => ({
      kind: 'double',
      vars: {
        '--clima-opacity': String(clamp(
          params.multiplicity * (0.22 - copy * 0.06),
          0.05,
          0.26,
        )),
        '--clima-dx': `${range(rng, -12, 12).toFixed(1)}%`,
        '--clima-dy': `${range(rng, -12, 12).toFixed(1)}%`,
        '--clima-ds': String(Number(range(rng, 0.9, 1.16).toFixed(3))),
        '--clima-dr': `${range(rng, -10, 10).toFixed(1)}deg`,
        '--clima-dh': `${range(rng, -42, 42).toFixed(0)}deg`,
      },
    }));
  });

  add('chromatic', Math.max(params.chromatic, params.channelShift), 0.42 + params.chromatic * 0.44, () => {
    if (budget.chroma <= 0) return null;
    budget.chroma -= 1;
    const shift = 0.4 + params.chromatic * 3 + params.channelShift * 1.4;
    return [
      {
        kind: 'chroma-r',
        vars: {
          '--clima-shift': `${shift.toFixed(1)}px`,
          '--clima-opacity': String(clamp(0.2 + params.chromatic * 0.26, 0.16, 0.5)),
        },
      },
      {
        kind: 'chroma-gb',
        vars: {
          '--clima-shift': `${(-shift).toFixed(1)}px`,
          '--clima-opacity': String(clamp(0.18 + params.chromatic * 0.22, 0.14, 0.46)),
        },
      },
    ];
  });

  add('translucency', params.translucency, 0.44 + params.translucency * 0.44, () => {
    if (budget.translucent <= 0) return null;
    budget.translucent -= 1;
    return [{
      kind: 'translucent',
      vars: {
        '--clima-opacity': String(clamp(params.translucency * range(rng, 0.16, 0.26), 0, 0.3)),
        '--clima-blur': `${(1 + params.translucency * 3.5).toFixed(1)}px`,
      },
    }];
  });

  add('motionBlur', params.motionBlur, 0.42 + params.motionBlur * 0.44, () => {
    if (budget.motion <= 0) return null;
    budget.motion -= 1;
    const kind = params.motionBlur > 0.55 ? 'strong' : 'soft';
    return [{
      kind: 'motion',
      vars: {
        '--clima-opacity': String(clamp(params.motionBlur * range(rng, 0.16, 0.26), 0, 0.3)),
        '--clima-filter': `url(#clima-motion-${kind})`,
      },
    }];
  });

  add('frost', params.frost, 0.5 + params.frost * 0.42, () => {
    if (budget.frost <= 0) return null;
    budget.frost -= 1;
    return [{
      kind: 'frost',
      vars: {
        '--clima-opacity': String(clamp(params.frost * 0.32, 0, 0.36)),
        '--clima-frost-blur': `${(params.frost * 3.5).toFixed(1)}px`,
      },
    }];
  });

  add('exposure', params.exposure, 0.42 + params.exposure * 0.42, () => {
    if (budget.glow <= 0) return null;
    budget.glow -= 1;
    return [{
      kind: 'glow',
      vars: {
        '--clima-opacity': String(clamp(params.exposure * range(rng, 0.16, 0.28), 0, 0.32)),
        '--clima-gx': `${range(rng, 14, 86).toFixed(0)}%`,
        '--clima-gy': `${range(rng, 14, 86).toFixed(0)}%`,
        '--clima-gsize': `${range(rng, 24, 56).toFixed(0)}%`,
      },
    }];
  });

  add('erosion', params.erosion, 0.46 + params.erosion * 0.42, () => {
    if (budget.cracks <= 0) return null;
    budget.cracks -= 1;
    return [{
      kind: 'cracks',
      vars: {
        '--clima-opacity': String(clamp(params.erosion * range(rng, 0.24, 0.44), 0, 0.48)),
        '--clima-crack-size': `${range(rng, 170, 330).toFixed(0)}px`,
      },
    }];
  });

  const primary = new Set(climate.primary ?? []);
  const priority = (candidate) => candidate.intensity
    * (primary.has(candidate.key) ? 1.35 : 1)
    * candidate.jitter;

  candidates.sort((a, b) => priority(b) - priority(a));

  const layers = [];
  let used = 0;

  for (const candidate of candidates) {
    if (used >= MAX_LAYERS) break;
    if (rng() > clamp(candidate.chance, 0, 0.92)) continue;

    const specs = candidate.make();
    if (!specs || specs.length === 0) continue;
    if (used + specs.length > MAX_LAYERS) continue;

    used += specs.length;
    layers.push(...specs);
  }

  // El velo frío también cuenta para el tope de dos capas por pieza.
  if (params.blueCast > 0.05 && used < MAX_LAYERS) {
    layers.push({
      kind: 'cast',
      vars: {
        '--clima-opacity': String(clamp(params.blueCast * 0.24, 0, 0.28)),
      },
    });
  }

  return layers;
}

// Plan completo de una pieza: filtro base + capas. `svg: false` se usa en
// videos, donde el desplazamiento sería costoso y no aporta legibilidad.
export function planClimate({
  climate,
  params,
  seed,
  index,
  piece,
  budget = null,
  svg = true,
}) {
  const stableSeed = hashString(`${seed}-${climate.id}-${piece.id}`)() % 97;
  const base = baseFilter(params, stableSeed, { svg });
  const layers = budget ? planLayers({ params, climate, seed, index, piece, budget }) : [];

  return { ...base, layers };
}

export function mountClimateLayers(frame, layers) {
  for (const spec of layers) {
    const layer = document.createElement('div');
    layer.className = `piece__clima piece__clima--${spec.kind}`;
    layer.setAttribute('aria-hidden', 'true');

    for (const [key, value] of Object.entries(spec.vars)) {
      layer.style.setProperty(key, value);
    }

    frame.append(layer);
  }
}

export function applyClimateVars(element, plan) {
  element.style.setProperty('--clima-filter', plan.filter || 'saturate(1)');
  element.style.setProperty('--clima-sat', String(plan.sat));
  element.style.setProperty('--clima-con', String(plan.con));
  element.style.setProperty('--clima-bright', String(plan.bright));
  element.style.setProperty('--clima-hue', `${plan.hue}deg`);
  element.style.setProperty('--clima-blur', `${plan.blur}px`);
}

// Instala los defs y la atmósfera de clima una sola vez. Las texturas se
// generan en canvas y quedan como data URLs sobre el campo.
export function initClimateStage(stage) {
  initClimaFilters();

  const textures = getClimaTextures();
  stage.style.setProperty('--clima-cracks', `url("${textures.cracks}")`);
  stage.style.setProperty('--clima-frost', `url("${textures.frost}")`);

  const haze = document.createElement('div');
  haze.className = 'stage-clima-haze';
  haze.setAttribute('aria-hidden', 'true');
  document.body.append(haze);

  return haze;
}

export function paintClimateStage(stage, resolved) {
  if (!stage || !resolved) return;

  stage.dataset.clima = resolved.id;
  document.body.dataset.clima = resolved.id;

  const grain = clamp(0.08 + resolved.params.grain * 0.14, 0.06, 0.24);
  document.documentElement.style.setProperty('--clima-grain-opacity', String(grain));

  const haze = document.querySelector('.stage-clima-haze');
  if (haze) {
    haze.style.setProperty(
      '--clima-haze-opacity',
      String(clamp(resolved.params.haze * 0.16, 0, 0.18)),
    );
    haze.dataset.on = resolved.params.haze > 0.06 ? '1' : '0';
  }
}

export { pruneClimaFilters };
