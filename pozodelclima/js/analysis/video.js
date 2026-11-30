// Análisis de video donado.
// Extrae un fotograma con canvas y lo analiza con el mismo pipeline de color
// que las imágenes. No reproduce el video, no transcribe su audio y no guarda
// el nombre ni los metadatos del archivo.

import { analyzeCanvas } from './color.js';

const VIDEO_MIMES = new Set(['video/mp4', 'video/webm']);
const POSTER_MAX_SIDE = 720;

function fail(code, detail = '') {
  const error = new Error(detail || code);
  error.code = code;
  throw error;
}

export function isVideoMime(mime) {
  return VIDEO_MIMES.has(mime);
}

function waitForEvent(target, events, timeoutMs, code) {
  return new Promise((resolve, reject) => {
    let timer = 0;

    const cleanup = () => {
      if (timer) window.clearTimeout(timer);
      timer = 0;
      for (const event of events) target.removeEventListener(event, onReady);
      target.removeEventListener('error', onError);
    };

    const onReady = () => {
      cleanup();
      resolve();
    };

    const onError = () => {
      cleanup();
      reject(Object.assign(new Error('media'), { code }));
    };

    for (const event of events) target.addEventListener(event, onReady);
    target.addEventListener('error', onError);

    timer = window.setTimeout(() => {
      cleanup();
      reject(Object.assign(new Error('timeout'), { code }));
    }, Math.max(1000, timeoutMs));
  });
}

// Algunos WebM generados por MediaRecorder declaran duración infinita hasta
// que se busca un instante lejano. El video igual se valida por su pista.
async function resolveDuration(video, timeoutMs) {
  if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;

  const changed = waitForEvent(
    video,
    ['durationchange', 'loadedmetadata'],
    Math.min(timeoutMs, 6000),
    'decode',
  ).catch(() => null);

  try {
    video.currentTime = 1e7;
  } catch {
    // Si el navegador no acepta la búsqueda, se espera el cambio de duración.
  }

  await changed;
  return video.duration;
}

async function drawPoster(video, width, height, duration) {
  // Un fotograma temprano ya tiene materia; se evita el borde negro del inicio
  // y el final del archivo, donde algunos códecs todavía no tienen imagen.
  const target = Math.min(
    Math.max(0.05, duration * 0.1),
    Math.max(0, duration - 0.05),
    2,
  );

  if (target > 0.01 && Math.abs(video.currentTime - target) > 0.01) {
    const seeked = waitForEvent(video, ['seeked'], 12000, 'decode');
    try {
      video.currentTime = target;
    } catch {
      fail('decode');
    }
    await seeked;
  }

  // En navegadores con requestVideoFrameCallback se espera el cuadro real,
  // no solo el evento de búsqueda. El límite evita colgar la donación.
  if (typeof video.requestVideoFrameCallback === 'function') {
    await new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve();
      };
      const timer = window.setTimeout(finish, 800);

      try {
        video.requestVideoFrameCallback(finish);
      } catch {
        finish();
      }
    });
  }

  const scale = Math.min(1, POSTER_MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const ctx = canvas.getContext('2d');
  if (!ctx) fail('decode');

  // Mismo fondo que el análisis de imágenes y de audio.
  ctx.fillStyle = '#080807';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  return analyzeCanvas(canvas, { k: 4 });
}

// Devuelve dimensiones, duración y features de color del fotograma póster.
// Si el contenedor no tiene pista de video, falla con `code = 'notvideo'` para
// que el flujo pueda reintentar como audio (un M4A también empieza con ftyp).
export async function processVideo(blob, options = {}) {
  const timeoutMs = Math.max(3000, Number(options.timeoutMs ?? 25000));
  const maxSeconds = Math.max(1, Number(options.maxSeconds ?? 30));
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.src = url;

  try {
    if (video.readyState < 1) {
      await waitForEvent(video, ['loadedmetadata'], timeoutMs, 'decode');
    }

    const duration = await resolveDuration(video, timeoutMs);
    const width = Math.round(video.videoWidth);
    const height = Math.round(video.videoHeight);

    if (!width || !height) fail('notvideo');
    if (!Number.isFinite(duration) || duration <= 0) fail('decode');
    if (duration > maxSeconds + 0.25) fail('duration');

    if (video.readyState < 2) {
      await waitForEvent(video, ['loadeddata', 'canplay'], timeoutMs, 'decode');
    }

    const features = await drawPoster(video, width, height, duration);

    return {
      width,
      height,
      durationMs: Math.max(1, Math.min(Math.round(maxSeconds * 1000), Math.round(duration * 1000))),
      features,
    };
  } finally {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
