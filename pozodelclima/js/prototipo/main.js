// Entrada del prototipo experimental.
// Seis climas, misma materia, parámetros independientes y exportación de ajustes.

import {
  CLIMATES,
  EFFECTS,
  EFFECT_GROUPS,
  classifyClimate,
  cloneParams,
  modulateParams,
  presetParams,
} from './climates.js';
import { initPrototypeFilters } from './svg-filters.js';
import { createSamplePieces, piecesFromFiles } from './samples.js';
import { renderScene } from './render.js';

const grid = document.querySelector('#proto-grid');
const drawer = document.querySelector('#proto-drawer');
const drawerTitle = document.querySelector('#proto-drawer-title');
const drawerSensation = document.querySelector('#proto-drawer-sensation');
const drawerControls = document.querySelector('#proto-drawer-controls');
const drawerExport = document.querySelector('#proto-export-out');
const statusLine = document.querySelector('#proto-status');
const fileInput = document.querySelector('#proto-files');
const seedInput = document.querySelector('#proto-seed');
const sharedInput = document.querySelector('#proto-shared');
const modulateInput = document.querySelector('#proto-modulate');
const labelsInput = document.querySelector('#proto-labels');

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const state = {
  seed: 'pozo-01',
  pieces: [],
  shared: true,
  modulate: true,
  labels: false,
  selectedId: null,
  reduced: motionQuery.matches,
  quality: window.innerWidth < 900 ? 'low' : 'high',
  climates: new Map(),
  panels: new Map(),
  pending: new Map(),
};

function climateById(id) {
  return CLIMATES.find((climate) => climate.id === id);
}

function initClimates() {
  for (const climate of CLIMATES) {
    state.climates.set(climate.id, {
      temperature: climate.base.temperature,
      humidity: climate.base.humidity,
      influence: 0.7,
      params: presetParams(climate),
    });
  }
}

function effectiveParams(id) {
  const entry = state.climates.get(id);
  const climate = climateById(id);

  if (!state.modulate) return entry.params;

  return modulateParams(climate, entry.params, entry.temperature, entry.humidity, entry.influence);
}

function setStatus(text, isError = false) {
  if (!statusLine) return;
  statusLine.textContent = text;
  statusLine.dataset.error = isError ? '1' : '0';
}

function scheduleRender(id) {
  if (state.pending.has(id)) return;

  const handle = window.requestAnimationFrame(() => {
    state.pending.delete(id);
    renderPanel(id);
  });

  state.pending.set(id, handle);
}

function renderPanel(id) {
  const panel = state.panels.get(id);
  if (!panel) return;

  const climate = climateById(id);
  const entry = state.climates.get(id);
  const params = effectiveParams(id);
  const canvas = panel.querySelector('.proto-panel__canvas');

  renderScene(canvas, {
    climate,
    params,
    pieces: state.pieces,
    seed: state.seed,
    sameComposition: state.shared,
    reduced: state.reduced,
    quality: state.quality,
    labels: state.labels,
  });

  panel.querySelector('.proto-panel__weather').textContent = `${Math.round(entry.temperature)}°C · ${Math.round(entry.humidity)}%`;

  const detection = classifyClimate(entry.temperature, entry.humidity);
  const badge = panel.querySelector('.proto-panel__badge');
  const match = detection.dominant === id;
  badge.hidden = !match;
  badge.textContent = match ? 'coincide' : '';

  const active = EFFECTS
    .filter((effect) => (params[effect.key] ?? 0) > 0.12)
    .sort((a, b) => (params[b.key] ?? 0) - (params[a.key] ?? 0))
    .slice(0, 4)
    .map((effect) => effect.label.toLowerCase());

  panel.querySelector('.proto-panel__effects').textContent = active.length > 0
    ? active.join(' · ')
    : 'sin efectos';

  if (state.selectedId === id) {
    updateDrawerReadout();
  }
}

function createPanel(climate) {
  const panel = document.createElement('article');
  panel.className = 'proto-panel';
  panel.dataset.id = climate.id;
  panel.style.setProperty('--accent', climate.accent);

  panel.innerHTML = `
    <header class="proto-panel__head">
      <div class="proto-panel__identity">
        <h2 class="proto-panel__name">${climate.name}</h2>
        <p class="proto-panel__sensation">${climate.sensation}</p>
      </div>
      <div class="proto-panel__meta">
        <span class="proto-panel__weather"></span>
        <span class="proto-panel__badge" hidden>coincide</span>
      </div>
    </header>
    <div class="proto-panel__canvas"></div>
    <footer class="proto-panel__foot">
      <span class="proto-panel__effects"></span>
      <button type="button" class="proto-panel__edit">ajustar</button>
    </footer>
  `;

  panel.addEventListener('click', (event) => {
    if (event.target.closest('.proto-panel__edit') || event.target.closest('.proto-panel__canvas')) {
      selectClimate(climate.id);
    }
  });

  return panel;
}

function renderAll() {
  grid.replaceChildren();
  state.panels.clear();

  for (const climate of CLIMATES) {
    const panel = createPanel(climate);
    state.panels.set(climate.id, panel);
    grid.append(panel);
  }

  for (const climate of CLIMATES) {
    renderPanel(climate.id);
  }

  updateSelection();

  if (state.selectedId) {
    buildDrawer(state.selectedId);
  }
}

function updateSelection() {
  for (const [id, panel] of state.panels) {
    panel.classList.toggle('is-selected', id === state.selectedId);
  }
}

function selectClimate(id) {
  state.selectedId = id;
  updateSelection();
  buildDrawer(id);
  drawer.dataset.open = '1';
  document.body.classList.add('has-drawer');
}

function closeDrawer() {
  drawer.dataset.open = '0';
  document.body.classList.remove('has-drawer');
}

function createSlider({ label, hint, value, min, max, step, format, onInput }) {
  const row = document.createElement('label');
  row.className = 'proto-control';

  const head = document.createElement('span');
  head.className = 'proto-control__head';

  const name = document.createElement('span');
  name.className = 'proto-control__label';
  name.textContent = label;

  const output = document.createElement('output');
  output.className = 'proto-control__value';
  output.textContent = format(value);

  head.append(name, output);

  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(value);
  input.addEventListener('input', () => {
    const next = Number(input.value);
    output.textContent = format(next);
    onInput(next);
  });

  row.append(head, input);

  if (hint) {
    const note = document.createElement('span');
    note.className = 'proto-control__hint';
    note.textContent = hint;
    row.append(note);
  }

  return row;
}

function buildDrawer(id) {
  const climate = climateById(id);
  const entry = state.climates.get(id);

  drawerTitle.textContent = climate.name;
  drawerSensation.textContent = climate.sensation;
  drawerExport.hidden = true;
  drawerExport.textContent = '';
  drawerControls.replaceChildren();

  const weatherSection = document.createElement('section');
  weatherSection.className = 'proto-drawer__section';

  const weatherTitle = document.createElement('h3');
  weatherTitle.className = 'proto-drawer__subtitle';
  weatherTitle.textContent = 'clima real';
  weatherSection.append(weatherTitle);

  weatherSection.append(
    createSlider({
      label: 'temperatura',
      value: entry.temperature,
      min: -10,
      max: 45,
      step: 1,
      format: (value) => `${Math.round(value)}°C`,
      onInput: (value) => {
        entry.temperature = value;
        updateDrawerReadout();
        scheduleRender(id);
      },
    }),
    createSlider({
      label: 'humedad',
      value: entry.humidity,
      min: 0,
      max: 100,
      step: 1,
      format: (value) => `${Math.round(value)}%`,
      onInput: (value) => {
        entry.humidity = value;
        updateDrawerReadout();
        scheduleRender(id);
      },
    }),
    createSlider({
      label: 'influencia del clima',
      hint: '0 deja el preset fijo; 1 lo modula por completo.',
      value: entry.influence,
      min: 0,
      max: 1,
      step: 0.05,
      format: (value) => `${Math.round(value * 100)}%`,
      onInput: (value) => {
        entry.influence = value;
        updateDrawerReadout();
        scheduleRender(id);
      },
    }),
  );

  const weatherActions = document.createElement('div');
  weatherActions.className = 'proto-drawer__inline';

  const applyAll = document.createElement('button');
  applyAll.type = 'button';
  applyAll.className = 'proto-button proto-button--small';
  applyAll.textContent = 'aplicar clima a los seis';
  applyAll.addEventListener('click', () => {
    for (const [otherId, other] of state.climates) {
      if (otherId === id) continue;
      other.temperature = entry.temperature;
      other.humidity = entry.humidity;
      other.influence = entry.influence;
      scheduleRender(otherId);
    }
    setStatus(`clima ${Math.round(entry.temperature)}°C / ${Math.round(entry.humidity)}% aplicado a los seis.`);
  });

  weatherActions.append(applyAll);
  weatherSection.append(weatherActions);

  const readout = document.createElement('p');
  readout.className = 'proto-drawer__readout';
  readout.id = 'proto-drawer-readout';
  weatherSection.append(readout);

  drawerControls.append(weatherSection);

  const effectsTitle = document.createElement('h3');
  effectsTitle.className = 'proto-drawer__subtitle';
  effectsTitle.textContent = 'efectos';
  drawerControls.append(effectsTitle);

  for (const group of EFFECT_GROUPS) {
    const effects = EFFECTS.filter((effect) => effect.group === group.id);
    if (effects.length === 0) continue;

    const details = document.createElement('details');
    details.className = 'proto-group';
    details.open = effects.some((effect) => climate.primary.includes(effect.key));

    const summary = document.createElement('summary');
    summary.className = 'proto-group__summary';
    summary.textContent = group.label;
    details.append(summary);

    for (const effect of effects) {
      const primary = climate.primary.includes(effect.key);
      details.append(createSlider({
        label: `${effect.label}${primary ? ' ·' : ''}`,
        hint: effect.hint,
        value: entry.params[effect.key] ?? 0,
        min: 0,
        max: 1,
        step: 0.01,
        format: (value) => `${Math.round(value * 100)}%`,
        onInput: (value) => {
          entry.params[effect.key] = value;
          scheduleRender(id);
        },
      }));
    }

    drawerControls.append(details);
  }

  const actions = document.createElement('div');
  actions.className = 'proto-drawer__actions';

  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'proto-button';
  reset.textContent = 'restablecer este clima';
  reset.addEventListener('click', () => {
    entry.temperature = climate.base.temperature;
    entry.humidity = climate.base.humidity;
    entry.influence = 0.7;
    entry.params = presetParams(climate);
    buildDrawer(id);
    scheduleRender(id);
    setStatus(`${climate.name}: preset restablecido.`);
  });

  const exportButton = document.createElement('button');
  exportButton.type = 'button';
  exportButton.className = 'proto-button';
  exportButton.textContent = 'exportar ajustes';
  exportButton.addEventListener('click', exportSettings);

  actions.append(reset, exportButton);
  drawerControls.append(actions);

  updateDrawerReadout();
}

function updateDrawerReadout() {
  if (!state.selectedId) return;
  const id = state.selectedId;
  const entry = state.climates.get(id);
  const readout = document.querySelector('#proto-drawer-readout');
  if (!readout) return;

  const detection = classifyClimate(entry.temperature, entry.humidity);
  const dominant = climateById(detection.dominant);
  const weight = Math.round((detection.weights[id] ?? 0) * 100);

  readout.textContent = `clima detectado: ${dominant.name.toLowerCase()} · coincidencia con este prototipo: ${weight}%`;
}

function exportSettings() {
  const payload = {
    seed: state.seed,
    sameComposition: state.shared,
    modulateByWeather: state.modulate,
    sourcePieces: state.pieces.length,
    climates: CLIMATES.map((climate) => {
      const entry = state.climates.get(climate.id);
      return {
        id: climate.id,
        name: climate.name,
        temperature: entry.temperature,
        humidity: entry.humidity,
        influence: entry.influence,
        params: cloneParams(entry.params),
      };
    }),
  };

  const text = JSON.stringify(payload, null, 2);
  drawerExport.hidden = false;
  drawerExport.textContent = text;

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => setStatus('ajustes copiados al portapapeles.'))
      .catch(() => setStatus('ajustes listos abajo; copiá el texto manualmente.'));
  } else {
    setStatus('ajustes listos abajo.');
  }
}

async function loadSamples() {
  setStatus('generando materia de muestra…');
  try {
    const pieces = createSamplePieces();
    state.pieces = pieces;
    renderAll();
    setStatus(`${pieces.length} imágenes de muestra · semilla ${state.seed}`);
  } catch (error) {
    console.error(error);
    setStatus('no se pudo generar la materia de muestra.', true);
  }
}

async function loadFiles(files) {
  if (!files || files.length === 0) return;
  setStatus('procesando imágenes…');

  try {
    const pieces = await piecesFromFiles(files);
    if (pieces.length === 0) {
      setStatus('no se pudo leer ninguna imagen válida.', true);
      return;
    }

    state.pieces = pieces;
    renderAll();
    setStatus(`${pieces.length} imágenes cargadas · semilla ${state.seed}`);
  } catch (error) {
    console.error(error);
    setStatus('no se pudieron procesar las imágenes.', true);
  }
}

function reshuffle() {
  const next = Math.random().toString(36).slice(2, 8);
  state.seed = next;
  seedInput.value = next;
  renderAll();
  setStatus(`nueva semilla: ${next}`);
}

function bindControls() {
  fileInput.addEventListener('change', () => {
    loadFiles(fileInput.files);
    fileInput.value = '';
  });

  document.querySelector('#proto-samples').addEventListener('click', loadSamples);

  seedInput.addEventListener('change', () => {
    const value = seedInput.value.trim() || 'pozo-01';
    seedInput.value = value;
    state.seed = value;
    renderAll();
    setStatus(`semilla: ${value}`);
  });

  seedInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      seedInput.blur();
    }
  });

  document.querySelector('#proto-reshuffle').addEventListener('click', reshuffle);

  sharedInput.addEventListener('change', () => {
    state.shared = sharedInput.checked;
    renderAll();
  });

  modulateInput.addEventListener('change', () => {
    state.modulate = modulateInput.checked;
    renderAll();
  });

  labelsInput.addEventListener('change', () => {
    state.labels = labelsInput.checked;
    document.body.dataset.labels = state.labels ? '1' : '0';
    renderAll();
  });

  document.querySelector('#proto-drawer-close').addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDrawer();
  });

  window.addEventListener('dragover', (event) => {
    event.preventDefault();
    document.body.classList.add('is-dragging');
  });

  window.addEventListener('dragleave', (event) => {
    if (event.relatedTarget) return;
    document.body.classList.remove('is-dragging');
  });

  window.addEventListener('drop', (event) => {
    event.preventDefault();
    document.body.classList.remove('is-dragging');
    loadFiles(event.dataTransfer?.files);
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const quality = window.innerWidth < 900 ? 'low' : 'high';
      if (quality === state.quality) return;
      state.quality = quality;
      renderAll();
    }, 180);
  });

  const onMotionChange = () => {
    state.reduced = motionQuery.matches;
    renderAll();
  };

  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotionChange);
  } else {
    motionQuery.addListener(onMotionChange);
  }
}

async function boot() {
  initPrototypeFilters();
  initClimates();
  bindControls();
  document.body.dataset.labels = '0';
  await loadSamples();
}

boot();
