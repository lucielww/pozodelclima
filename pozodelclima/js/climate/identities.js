// Identidades visuales por clima.
// Se usan tanto en la obra como en el laboratorio de prototipos.
// Cada clima define un rango de comportamientos; la temperatura y la humedad
// reales modulan el peso de cada familia de efectos.

export const EFFECT_GROUPS = [
  { id: 'matter', label: 'materia' },
  { id: 'light', label: 'luz' },
  { id: 'color', label: 'color' },
  { id: 'texture', label: 'textura' },
  { id: 'optics', label: 'óptica' },
  { id: 'composition', label: 'composición' },
];

export const EFFECTS = [
  { key: 'refraction', label: 'Refracción', group: 'matter', hint: 'vapor, aire caliente' },
  { key: 'diffusion', label: 'Difusión', group: 'matter', hint: 'bordes que se ablandan' },
  { key: 'translucency', label: 'Translucidez', group: 'matter', hint: 'capas que se filtran' },
  { key: 'frost', label: 'Vidrio empañado', group: 'matter', hint: 'escarcha, opacidad' },
  { key: 'organicWarp', label: 'Deformación orgánica', group: 'matter', hint: 'formas que proliferan' },
  { key: 'bloom', label: 'Bloom / halo', group: 'light', hint: 'luz que se derrama' },
  { key: 'exposure', label: 'Sobreexposición', group: 'light', hint: 'manchas de luz' },
  { key: 'haze', label: 'Bruma', group: 'light', hint: 'velo atmosférico' },
  { key: 'saturation', label: 'Saturación', group: 'color', hint: 'intensidad del color' },
  { key: 'contrast', label: 'Contraste', group: 'color', hint: 'luces y sombras' },
  { key: 'posterize', label: 'Posterización', group: 'color', hint: 'planos de luz' },
  { key: 'desaturation', label: 'Desaturación', group: 'color', hint: 'color que se retira' },
  { key: 'blueCast', label: 'Dominante azul', group: 'color', hint: 'temperatura fría' },
  { key: 'grain', label: 'Grano', group: 'texture', hint: 'ruido fotográfico' },
  { key: 'erosion', label: 'Erosión / grietas', group: 'texture', hint: 'materia agrietada' },
  { key: 'sharpness', label: 'Nitidez', group: 'optics', hint: 'bordes definidos' },
  { key: 'chromatic', label: 'Aberración cromática', group: 'optics', hint: 'desplazamiento RGB' },
  { key: 'channelShift', label: 'Desplazamiento de canales', group: 'optics', hint: 'canales separados' },
  { key: 'motionBlur', label: 'Blur de movimiento', group: 'optics', hint: 'barrido direccional' },
  { key: 'doubleExposure', label: 'Doble exposición', group: 'composition', hint: 'formas superpuestas' },
  { key: 'multiplicity', label: 'Multiplicidad', group: 'composition', hint: 'repetición de la forma' },
];

export const EFFECT_KEYS = EFFECTS.map((effect) => effect.key);

export function emptyParams() {
  return Object.fromEntries(EFFECT_KEYS.map((key) => [key, 0]));
}

export function cloneParams(params) {
  return Object.fromEntries(EFFECT_KEYS.map((key) => [key, Number(params?.[key] ?? 0)]));
}

export const CLIMATES = [
  {
    id: 'hot-humid',
    name: 'Calor húmedo',
    short: 'cálido húmedo',
    sensation: 'densidad, expansión, límites que se pierden',
    accent: '#ff9a6a',
    color: { hues: [14, 28, 356], saturation: 0.58, lightness: 0.46 },
    base: { temperature: 30, humidity: 80 },
    primary: ['refraction', 'bloom', 'diffusion', 'translucency', 'saturation', 'haze'],
    params: {
      refraction: 0.85,
      diffusion: 0.65,
      translucency: 0.70,
      frost: 0,
      organicWarp: 0.25,
      bloom: 0.80,
      exposure: 0.40,
      haze: 0.45,
      saturation: 0.75,
      contrast: 0.25,
      posterize: 0.05,
      desaturation: 0,
      blueCast: 0,
      grain: 0.12,
      erosion: 0.05,
      sharpness: 0.05,
      chromatic: 0.15,
      channelShift: 0.10,
      motionBlur: 0.05,
      doubleExposure: 0.30,
      multiplicity: 0.25,
    },
  },
  {
    id: 'hot-dry',
    name: 'Calor seco',
    short: 'cálido seco',
    sensation: 'sequedad, desgaste, exposición y fragmentación',
    accent: '#ffb347',
    color: { hues: [36, 28, 48], saturation: 0.50, lightness: 0.48 },
    base: { temperature: 34, humidity: 24 },
    primary: ['grain', 'erosion', 'contrast', 'exposure', 'posterize'],
    params: {
      refraction: 0.20,
      diffusion: 0.10,
      translucency: 0.05,
      frost: 0,
      organicWarp: 0.10,
      bloom: 0.15,
      exposure: 0.80,
      haze: 0.05,
      saturation: 0.55,
      contrast: 0.80,
      posterize: 0.65,
      desaturation: 0.10,
      blueCast: 0,
      grain: 0.85,
      erosion: 0.80,
      sharpness: 0.30,
      chromatic: 0.10,
      channelShift: 0.05,
      motionBlur: 0,
      doubleExposure: 0.05,
      multiplicity: 0.10,
    },
  },
  {
    id: 'cold-dry',
    name: 'Frío seco',
    short: 'frío seco',
    sensation: 'rigidez, nitidez, distancia y frialdad',
    accent: '#9bc7ff',
    color: { hues: [212, 224, 198], saturation: 0.30, lightness: 0.56 },
    base: { temperature: 2, humidity: 34 },
    primary: ['sharpness', 'desaturation', 'blueCast', 'chromatic', 'contrast', 'grain'],
    params: {
      refraction: 0.08,
      diffusion: 0.02,
      translucency: 0.02,
      frost: 0.05,
      organicWarp: 0.05,
      bloom: 0.08,
      exposure: 0.10,
      haze: 0.05,
      saturation: 0.15,
      contrast: 0.80,
      posterize: 0.10,
      desaturation: 0.65,
      blueCast: 0.75,
      grain: 0.35,
      erosion: 0.20,
      sharpness: 0.85,
      chromatic: 0.55,
      channelShift: 0.35,
      motionBlur: 0,
      doubleExposure: 0,
      multiplicity: 0,
    },
  },
  {
    id: 'cold-humid',
    name: 'Frío húmedo',
    short: 'frío húmedo',
    sensation: 'suspensión, opacidad y disolución de los límites',
    accent: '#8fd8d0',
    color: { hues: [174, 190, 158], saturation: 0.30, lightness: 0.50 },
    base: { temperature: 4, humidity: 88 },
    primary: ['frost', 'haze', 'translucency', 'diffusion', 'desaturation', 'channelShift'],
    params: {
      refraction: 0.20,
      diffusion: 0.50,
      translucency: 0.70,
      frost: 0.85,
      organicWarp: 0.10,
      bloom: 0.20,
      exposure: 0.15,
      haze: 0.80,
      saturation: 0.20,
      contrast: 0.15,
      posterize: 0.05,
      desaturation: 0.55,
      blueCast: 0.45,
      grain: 0.15,
      erosion: 0.05,
      sharpness: 0.10,
      chromatic: 0.20,
      channelShift: 0.35,
      motionBlur: 0,
      doubleExposure: 0.15,
      multiplicity: 0.10,
    },
  },
  {
    id: 'temperate',
    name: 'Templado',
    short: 'templado',
    sensation: 'equilibrio, estabilidad y transición',
    accent: '#c9b98d',
    color: { hues: [40, 76, 24], saturation: 0.32, lightness: 0.49 },
    base: { temperature: 18, humidity: 55 },
    primary: ['grain', 'saturation', 'contrast', 'diffusion', 'exposure'],
    params: {
      refraction: 0.10,
      diffusion: 0.15,
      translucency: 0.15,
      frost: 0,
      organicWarp: 0.05,
      bloom: 0.15,
      exposure: 0.15,
      haze: 0.20,
      saturation: 0.35,
      contrast: 0.30,
      posterize: 0.05,
      desaturation: 0.35,
      blueCast: 0.05,
      grain: 0.40,
      erosion: 0.10,
      sharpness: 0.25,
      chromatic: 0.10,
      channelShift: 0.05,
      motionBlur: 0,
      doubleExposure: 0.05,
      multiplicity: 0.05,
    },
  },
  {
    id: 'tropical',
    name: 'Tropical',
    short: 'tropical',
    sensation: 'exuberancia, multiplicidad y exceso visual',
    accent: '#b6f36b',
    color: { hues: [92, 128, 320], saturation: 0.58, lightness: 0.45 },
    base: { temperature: 32, humidity: 86 },
    primary: ['saturation', 'doubleExposure', 'multiplicity', 'motionBlur', 'chromatic', 'organicWarp'],
    params: {
      refraction: 0.35,
      diffusion: 0.25,
      translucency: 0.35,
      frost: 0,
      organicWarp: 0.80,
      bloom: 0.50,
      exposure: 0.40,
      haze: 0.25,
      saturation: 0.95,
      contrast: 0.45,
      posterize: 0.10,
      desaturation: 0,
      blueCast: 0,
      grain: 0.15,
      erosion: 0.10,
      sharpness: 0.20,
      chromatic: 0.80,
      channelShift: 0.50,
      motionBlur: 0.65,
      doubleExposure: 0.80,
      multiplicity: 0.85,
    },
  },
];

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Ajuste de los presets para que ninguna identidad se contamine con efectos
// de la familia opuesta. Los valores siguen siendo editables en el panel.
const PRESET_TUNING = {
  'hot-humid': {
    erosion: 0,
    grain: 0.08,
    sharpness: 0.02,
    posterize: 0.02,
    chromatic: 0.10,
    motionBlur: 0,
    multiplicity: 0.15,
    doubleExposure: 0.25,
  },
  'hot-dry': {
    refraction: 0.10,
    diffusion: 0.05,
    translucency: 0,
    organicWarp: 0.05,
    bloom: 0.02,
    haze: 0.02,
    desaturation: 0.05,
    chromatic: 0.05,
    channelShift: 0,
    doubleExposure: 0,
    multiplicity: 0,
    sharpness: 0.35,
  },
  'cold-dry': {
    refraction: 0.02,
    diffusion: 0,
    translucency: 0,
    frost: 0,
    organicWarp: 0.02,
    bloom: 0,
    exposure: 0,
    haze: 0.02,
    posterize: 0,
    erosion: 0,
  },
  'cold-humid': {
    refraction: 0.15,
    organicWarp: 0.05,
    bloom: 0.15,
    exposure: 0.10,
    posterize: 0.02,
    grain: 0.10,
    erosion: 0,
    chromatic: 0.15,
    doubleExposure: 0.05,
    multiplicity: 0,
  },
  temperate: {
    refraction: 0.08,
    diffusion: 0.18,
    translucency: 0.12,
    organicWarp: 0.02,
    bloom: 0.12,
    exposure: 0.18,
    posterize: 0.02,
    erosion: 0.02,
    saturation: 0.55,
    desaturation: 0.05,
    haze: 0.10,
    grain: 0.50,
    contrast: 0.48,
    exposure: 0.22,
    sharpness: 0.22,
    chromatic: 0.05,
    channelShift: 0.02,
    doubleExposure: 0.02,
    multiplicity: 0,
  },
  tropical: {
    diffusion: 0.20,
    translucency: 0.30,
    haze: 0.20,
    grain: 0.10,
    erosion: 0.02,
    sharpness: 0.15,
  },
};

export function presetParams(climate) {
  const params = cloneParams(climate?.params);
  return Object.assign(params, PRESET_TUNING[climate?.id] ?? {});
}

// Lectura continua del clima. No reemplaza la clasificación WMO de la obra:
// es una segunda lectura, orientada a la materialidad visual del prototipo.
export function weatherIndices(temperature, humidity) {
  const t = Number(temperature);
  const h = Number(humidity);
  const heat = clamp((t - 6) / 30, 0, 1);
  const cold = clamp((20 - t) / 26, 0, 1);
  const wet = clamp((h - 30) / 65, 0, 1);
  const dry = 1 - wet;
  const tropical = clamp((t - 22) / 12, 0, 1) * clamp((h - 62) / 32, 0, 1);
  const temperate = Math.exp(-(((t - 17) / 7) ** 2)) * Math.exp(-(((h - 55) / 28) ** 2));

  return { heat, cold, wet, dry, tropical, temperate };
}

export function classifyClimate(temperature, humidity) {
  const indices = weatherIndices(temperature, humidity);
  const raw = {
    'hot-humid': indices.heat * indices.wet * (1 - indices.tropical * 0.35),
    'hot-dry': indices.heat * indices.dry,
    'cold-dry': indices.cold * indices.dry,
    'cold-humid': indices.cold * indices.wet,
    temperate: indices.temperate,
    tropical: indices.tropical * 1.15,
  };
  const total = Object.values(raw).reduce((sum, value) => sum + value, 0) || 1;
  const weights = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, value / total]),
  );
  const [dominant] = Object.entries(weights).sort((a, b) => b[1] - a[1])[0];
  return { indices, weights, dominant };
}

// Cada clima responde a su propia combinación de calor, frío, humedad y sequedad.
// El factor 0.35 mantiene una presencia mínima aun cuando el clima real no
// coincide; la influencia elegida decide cuánto pesa esa modulación.
function responseFor(climateId, indices) {
  const { heat, cold, wet, dry, tropical, temperate } = indices;
  const match = {
    'hot-humid': heat * wet,
    'hot-dry': heat * dry,
    'cold-dry': cold * dry,
    'cold-humid': cold * wet,
    temperate,
    tropical,
  }[climateId] ?? 0;

  const warm = 0.25 + 0.75 * heat;
  const cool = 0.25 + 0.75 * cold;
  const humid = 0.25 + 0.75 * wet;
  const arid = 0.25 + 0.75 * dry;
  const base = 0.35 + 0.8 * match;

  switch (climateId) {
    case 'hot-humid':
      return {
        matter: base,
        light: base,
        color: 0.3 + 0.7 * warm,
        texture: 0.3 + 0.7 * arid,
        optics: 0.3 + 0.7 * humid,
        composition: 0.3 + 0.7 * match,
      };
    case 'hot-dry':
      return {
        matter: 0.25 + 0.75 * arid,
        light: 0.3 + 0.7 * warm * arid,
        color: 0.3 + 0.7 * warm,
        texture: base,
        optics: 0.25 + 0.75 * arid,
        composition: 0.25 + 0.75 * match,
      };
    case 'cold-dry':
      return {
        matter: 0.25 + 0.75 * arid,
        light: 0.25 + 0.75 * cool,
        color: 0.3 + 0.7 * cool,
        texture: base,
        optics: 0.3 + 0.7 * match,
        composition: 0.2 + 0.8 * match,
      };
    case 'cold-humid':
      return {
        matter: 0.3 + 0.7 * humid,
        light: 0.25 + 0.75 * cool * humid,
        color: 0.25 + 0.75 * cool,
        texture: 0.3 + 0.7 * humid,
        optics: 0.3 + 0.7 * humid,
        composition: 0.2 + 0.8 * match,
      };
    case 'temperate':
      return {
        matter: 0.3 + 0.6 * match,
        light: 0.3 + 0.6 * match,
        color: 0.35 + 0.5 * match,
        texture: 0.3 + 0.6 * match,
        optics: 0.3 + 0.6 * match,
        composition: 0.3 + 0.5 * match,
      };
    case 'tropical':
      return {
        matter: 0.35 + 0.75 * match,
        light: 0.35 + 0.75 * match,
        color: 0.4 + 0.6 * match,
        texture: 0.3 + 0.5 * match,
        optics: 0.4 + 0.6 * match,
        composition: 0.35 + 0.75 * match,
      };
    default:
      return { matter: 1, light: 1, color: 1, texture: 1, optics: 1, composition: 1 };
  }
}

export function modulateParams(climate, params, temperature, humidity, influence = 0.7) {
  const indices = weatherIndices(temperature, humidity);
  const response = responseFor(climate.id, indices);
  const amount = clamp(Number(influence), 0, 1);
  const result = {};

  for (const effect of EFFECTS) {
    const base = clamp(Number(params?.[effect.key] ?? 0), 0, 1);
    const factor = response[effect.group] ?? 1;
    result[effect.key] = clamp(base * (1 - amount + amount * factor), 0, 1);
  }

  return result;
}

export function effectLabel(key) {
  return EFFECTS.find((effect) => effect.key === key)?.label ?? key;
}
