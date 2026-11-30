// Configuración pública de la obra.
// La anon key de Supabase es pública por diseño: la seguridad real vive en RLS.
// No guardar acá ninguna clave privada ni service_role.

export const CONFIG = {
  title: 'POZO DEL CLIMA',

  // Fallback cuando el visitante no comparte ubicación.
  defaultCity: {
    name: 'Buenos Aires',
    lat: -34.60,
    lon: -58.38,
  },

  // Paso 4. Si `url` o `anonKey` quedan vacías, la obra funciona solo con el
  // seed (modo de respaldo, sin errores visibles).
  // La anon key es pública: nunca pegar acá la service_role.
  // Antes de usarlo, ejecutar supabase/schema.sql y supabase/storage.sql.
  supabase: {
    url: 'https://ajgwlejmyrlfsgniwzhe.supabase.co',
    anonKey: 'sb_publishable_d-V6p3EXKOq-orlYqimvtQ_UpPexaTg',
    bucket: 'pozo',
    signedUrlSeconds: 3600,
    approvedLimit: 60,
    timeoutMs: 5000,
  },

  // Paso 5. Límites de donación y cuota local.
  donation: {
    dailyQuota: 3,
    windowMs: 24 * 60 * 60 * 1000,
    imageMaxBytes: 8 * 1024 * 1024,
    audioMaxBytes: 12 * 1024 * 1024,
    audioMaxSeconds: 90,
    videoMaxBytes: 20 * 1024 * 1024,
    videoMaxSeconds: 30,
    imageMaxSide: 1600,
    imageQuality: 0.82,
    analysisTimeoutMs: 25000,
    uploadTimeoutMs: 30000,
    databaseTimeoutMs: 8000,
  },

  weather: {
    endpoint: 'https://api.open-meteo.com/v1/forecast',
    geocodingEndpoint: 'https://geocoding-api.open-meteo.com/v1/search',
    timeoutMs: 9000,
    geocodingTimeoutMs: 7000,
    geocodingCount: 5,
    language: 'es',
  },

  composition: {
    minCount: 6,
    maxCount: 18,
    hardCap: 24,
    mobileFactor: 0.6,
    affinityRatio: 0.9,
    maxVideos: 2,
  },

  // Se usa en el Paso 5 para el formulario de contacto.
  contactPath: 'contacto.html',

  debug: false,
};
