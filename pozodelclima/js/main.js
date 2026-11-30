// Punto de entrada.
// Flujo: aprobadas -> ubicación -> clima -> selección -> patchwork -> audio ->
// lente -> donación. La portada se retiró: se entra directo al pozo. Sin seed
// visual: la materia viene solo de las piezas aprobadas. El clima es invisible:
// solo se lee en ?debug=1. Una donación nunca altera la composición en curso.

import { CONFIG } from './config.js';
import { createSeedAudio } from './seed/audio.js';
import { fetchWeather } from './weather/open-meteo.js';
import { neutralProfile, profileFromMock, profileFromWeather } from './weather/profile.js';
import { selectPieces, selectAudio } from './composition/select.js';
import { layoutPieces } from './composition/layout.js';
import { renderGallery } from './render/gallery.js';
import { initSvgFilters } from './render/svg-filters.js';
import {
  initClimateStage,
  paintClimateStage,
  resolveClimate,
} from './render/climate.js';
import { createAudioEngine } from './audio/engine.js';
import { requestLocation } from './ui/location.js';
import { initLens } from './ui/lens.js';
import { initDonate } from './ui/donate.js';
import { initDebug } from './ui/debug.js';
import {
  fetchApprovedPieces,
  getApprovedHashes,
  mergePieces,
  startSignedUrlRefresh,
} from './supabase/pieces.js';
import { isSupabaseConfigured } from './supabase/client.js';
import { getOwnIds } from './storage/local.js';
import { state } from './state.js';

const params = new URLSearchParams(window.location.search);
const debug = CONFIG.debug || params.get('debug') === '1';
const mockProfile = profileFromMock(params.get('mock'));

state.debug = debug;

if (!isSupabaseConfigured()) {
  if (debug) console.info('[pozo] Supabase sin configurar: la obra usa solo el seed.');
}

const stage = document.querySelector('#stage');
const bootStatus = document.querySelector('#boot-status');

if (!stage) {
  throw new Error('Falta el campo de fragmentos en el documento.');
}

initSvgFilters();
initClimateStage(stage);

function createSessionId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function localDateKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

let compositionMeta = null;
let audioState = null;
const updateDebug = debug ? initDebug() : null;

// Control de sonido: visible solo cuando hay capas activas.
const muteButton = document.createElement('button');
muteButton.type = 'button';
muteButton.className = 'mute';
muteButton.hidden = true;
muteButton.setAttribute('aria-pressed', 'false');
muteButton.setAttribute('aria-label', 'silenciar audio');
muteButton.setAttribute('title', 'silenciar audio');
muteButton.textContent = '◍';
document.body.append(muteButton);

const fieldControls = [muteButton].filter(Boolean);

const audio = createAudioEngine({ onChange: () => refreshAudioUi() });

// Sin portada no hay gesto de entrada. El primer toque o tecla habilita el
// audio en iOS y en los navegadores que bloquean la reproducción automática.
let audioUnlocked = false;

function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;
  audio.unlock();
}

document.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
document.addEventListener('keydown', unlockAudio, { once: true });

function refreshAudioUi() {
  audioState = audio.getState();
  muteButton.hidden = audioState.layers.length === 0;

  const muted = audioState.muted;
  muteButton.textContent = muted ? '◌' : '◍';
  muteButton.setAttribute('aria-pressed', String(muted));
  muteButton.setAttribute('aria-label', muted ? 'activar audio' : 'silenciar audio');
  muteButton.setAttribute('title', muted ? 'activar audio' : 'silenciar audio');

  if (updateDebug && state.profile) {
    updateDebug(state, compositionMeta, audioState);
  }
}

muteButton.addEventListener('click', () => {
  audio.toggleMute();
});

// En debug, el nivel y el estado se leen mientras los fades avanzan.
if (updateDebug) {
  window.setInterval(() => {
    if (!state.entered || document.visibilityState === 'hidden') return;
    refreshAudioUi();
  }, 800);
}

// Sin seed visual: el campo se compone solo con las piezas aprobadas.
// El seed de audio queda como respaldo sonoro invisible.
function limit(promise, ms, fallback) {
  let timer = 0;
  return Promise.race([
    promise.finally(() => window.clearTimeout(timer)),
    new Promise((resolve) => {
      timer = window.setTimeout(() => resolve(fallback), ms);
    }),
  ]);
}

const audioSeed = limit(createSeedAudio(), 12000, []).catch((error) => {
  if (debug) console.warn('No se pudo generar el seed de audio:', error);
  return [];
});

// La lectura compartida corre en paralelo con el seed de audio. Si Supabase no
// está configurado o falla, el pozo queda con el audio de respaldo y sin
// imágenes: el campo muestra su estado vacío.
const approvedReady = fetchApprovedPieces().catch((error) => {
  if (debug) console.warn('No se pudieron leer las piezas aprobadas:', error);
  return { pieces: [], status: null };
});

const matterReady = Promise.all([audioSeed, approvedReady])
  .then(([seedAudios, remote]) => {
    const ownIds = getOwnIds();
    const own = new Set(ownIds);
    const approved = (remote.pieces ?? []).filter((piece) => piece && !own.has(piece.id));
    const approvedAudio = approved.filter((piece) => piece.kind === 'audio');

    state.audioSeed = [...seedAudios, ...approvedAudio];
    state.pieces = mergePieces(seedAudios, approved, ownIds);
    state.remotePieces = remote.pieces ?? [];
    state.approvedPieces = approved;
    state.remoteStatus = remote.status ?? null;
    state.ownIds = ownIds;
    state.ready = true;

    return state.pieces;
  });

matterReady.then(() => {
  if (!isSupabaseConfigured() || state.approvedPieces.length === 0) return;

  startSignedUrlRefresh((pieces, info) => {
    // El panel de debug refleja la firma nueva sin recomponer el campo.
    state.remoteStatus = info;
    if (!debug) return;
    console.info(`[pozo] URLs firmadas renovadas: ${info.refreshed}/${pieces.length}.`);
  });
});

initLens({ stage, getState: () => state, audio });

const donation = initDonate({
  stage,
  state,
  getKnownHashes: getApprovedHashes,
  extraInert: fieldControls,
  onChange: () => {
    if (updateDebug) updateDebug(state, compositionMeta, audioState);
  },
});

function paint() {
  // El campo es un poco más alto que la ventana: la materia sigue un tramo
  // más abajo y la página se puede recorrer sin perder la composición.
  const height = Math.max(
    window.innerHeight,
    Math.round(window.innerHeight * 1.26),
  );

  stage.style.height = `${height}px`;

  const width = stage.clientWidth || window.innerWidth;
  const climate = resolveClimate(state.profile);
  state.climate = climate;

  const placements = layoutPieces(state.selected, {
    width,
    height,
    profile: state.profile,
    seed: `${state.compositionSeed}|layout`,
  });

  state.placements = placements;

  paintClimateStage(stage, climate);

  renderGallery(stage, placements, {
    debug,
    profile: state.profile,
    seed: state.compositionSeed,
    climate,
  });

  if (updateDebug) updateDebug(state, compositionMeta, audioState);
}

async function enterPozo() {
  let location = {
    lat: CONFIG.defaultCity.lat,
    lon: CONFIG.defaultCity.lon,
    source: 'default',
  };
  let weather = null;

  if (mockProfile) {
    state.weatherSource = 'mock';
    state.locationSource = 'mock';
  } else {
    location = await requestLocation();
    state.locationSource = location.source;
    state.weatherSource = 'consultando';

    weather = await fetchWeather(location);
    state.weatherSource = weather ? 'open-meteo' : 'neutral';
  }

  // La materia del seed puede seguir generándose mientras se elige ubicación.
  await matterReady;

  state.mock = mockProfile?.mock ?? null;
  state.profile = mockProfile ?? (weather ? profileFromWeather(weather) : neutralProfile());
  state.sessionId = createSessionId();
  state.compositionSeed = `${state.profile.seedBase}|${localDateKey()}|${state.sessionId}`;

  const mobile = window.innerWidth < 720;
  // Menos fragmentos, más grandes. El clima pesa en el color de cada uno, así
  // que no hace falta llenar el campo con piezas que no pertenecen al tono.
  const visualCount = mobile ? 4 : 6;
  const climate = resolveClimate(state.profile);

  const selection = selectPieces(state.pieces, state.profile, {
    seed: `${state.compositionSeed}|select`,
    mobile,
    fixedCount: visualCount,
    maxCount: visualCount,
    climate,
  });

  const audioSelection = selectAudio(state.audioSeed, state.profile, {
    seed: `${state.compositionSeed}|audio`,
  });

  // El audio no se dibuja en el campo: son capas invisibles. Solo los visuales
  // forman el patchwork.
  state.selected = selection.items;
  state.selectionMeta = selection.meta;
  state.audioSelected = audioSelection.items;
  state.audioMeta = audioSelection.meta;
  compositionMeta = selection.meta;
  state.entered = true;

  paint();
  if (bootStatus) bootStatus.hidden = true;
  audio.start(audioSelection.items, state.profile).catch(() => {
    // Un fallo de audio no impide ver el campo.
  });
  donation.show();
}

// Entrada directa: no hay portada ni botón. La ubicación es el único paso
// previo porque define el clima; si se omite, entra con la ciudad por defecto.
enterPozo().catch((error) => {
  console.error(error);
  if (bootStatus) bootStatus.textContent = 'no se pudo abrir el pozo. recargá la página.';
});

let resizeTimer = 0;

window.addEventListener('resize', () => {
  if (!state.entered) return;

  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    // Misma selección, nuevas posiciones. La composición no se rehace.
    paint();
  }, 180);
}, { passive: true });

// Los audios del seed viven en object URLs. Se liberan al salir de la página
// (salvo que el navegador la conserve en el historial).
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  for (const piece of state.audioSeed ?? []) {
    if (piece.source === 'seed' && String(piece.src).startsWith('blob:')) {
      URL.revokeObjectURL(piece.src);
    }
  }
});
