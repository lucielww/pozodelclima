// Lente: abre una pieza sin los efectos del campo.
// La foto o el video se muestran tal cual: sin filtros, tinte ni capas.
// No reordena el campo ni cambia la selección. Esc cierra y el foco vuelve.
// Si la pieza es audio, suena sola y las demás capas bajan; al cerrar, vuelve la mezcla.

import { createWaveSvg } from '../render/gallery.js';
import { resumeVideos, suspendVideos } from '../render/video.js';

const FOCUSABLE = 'button, video[controls], [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function initLens({ stage, getState, audio }) {
  const reduced = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lens = document.createElement('section');
  lens.className = 'lens';
  lens.hidden = true;
  lens.setAttribute('role', 'dialog');
  lens.setAttribute('aria-modal', 'true');
  lens.setAttribute('aria-label', 'fragmento ampliado');
  lens.setAttribute('aria-hidden', 'true');

  lens.innerHTML = `
    <div class="lens__backdrop" data-lens-close></div>
    <div class="lens__panel">
      <button class="lens__close" type="button" data-lens-close aria-label="cerrar fragmento">×</button>
      <div class="lens__frame">
        <img class="lens__image" alt="" decoding="sync" draggable="false">
        <video class="lens__video" controls loop muted playsinline preload="auto" aria-label="reproducción del fragmento" hidden></video>
        <div class="lens__audio" hidden>
          <div class="lens__orb"></div>
          <div class="lens__wave-wrap"></div>
        </div>
      </div>
    </div>
  `;

  document.body.append(lens);

  const frame = lens.querySelector('.lens__frame');
  const image = lens.querySelector('.lens__image');
  const video = lens.querySelector('.lens__video');
  const audioBox = lens.querySelector('.lens__audio');
  const waveWrap = lens.querySelector('.lens__wave-wrap');
  const closeButton = lens.querySelector('.lens__close');
  let lastFocus = null;
  let openAudioId = null;
  let outsideInert = [];

  function outsideControls() {
    return [
      document.querySelector('.mute'),
      document.querySelector('.donate-trigger'),
    ].filter(Boolean);
  }

  function setOutsideInert(on) {
    if (on) {
      outsideInert = outsideControls();
      for (const node of outsideInert) node.inert = true;
    } else {
      for (const node of outsideInert) node.inert = false;
      outsideInert = [];
    }
  }

  function close() {
    if (lens.hidden) return;

    if (openAudioId !== null) {
      audio?.releaseSolo();
      openAudioId = null;
    }

    video.pause();
    video.removeAttribute('src');
    video.load();
    video.hidden = true;
    resumeVideos();

    // Primero se devuelve el foco; después se oculta y se marca aria-hidden.
    stage.inert = false;
    setOutsideInert(false);

    if (lastFocus instanceof HTMLElement && lastFocus.isConnected) {
      lastFocus.focus({ preventScroll: true });
    }

    if (lens.contains(document.activeElement)) {
      document.activeElement.blur();
    }

    lens.hidden = true;
    lens.setAttribute('aria-hidden', 'true');
  }

  function open(pieceId) {
    const state = getState();
    const index = state.placements.findIndex((placement) => placement.piece.id === pieceId);
    if (index < 0) return;

    const placement = state.placements[index];
    const piece = placement.piece;
    const isAudio = piece.kind === 'audio';
    const isVideo = piece.kind === 'video';

    lastFocus = document.activeElement;
    suspendVideos();

    if (!isAudio && openAudioId !== null) {
      audio?.releaseSolo();
      openAudioId = null;
    }

    frame.classList.toggle('lens__frame--audio', isAudio);
    frame.classList.toggle('lens__frame--video', isVideo);
    image.hidden = isAudio || isVideo;
    audioBox.hidden = !isAudio;
    video.hidden = !isVideo;
    lens.setAttribute(
      'aria-label',
      isAudio
        ? 'fragmento sonoro ampliado'
        : isVideo
          ? 'fragmento en movimiento ampliado'
          : 'fragmento ampliado',
    );

    if (isVideo) {
      image.removeAttribute('src');
      image.removeAttribute('width');
      image.removeAttribute('height');
      waveWrap.replaceChildren();
      video.muted = true;
      video.src = piece.src;
      video.width = piece.width;
      video.height = piece.height;
      video.load();
      if (!reduced) video.play().catch(() => {});
    } else {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.hidden = true;

      if (isAudio) {
        image.removeAttribute('src');
        image.removeAttribute('width');
        image.removeAttribute('height');
        waveWrap.replaceChildren(createWaveSvg(piece.features?.waveform ?? [], 'lens__wave'));
        audio?.solo(piece.id);
        openAudioId = piece.id;
      } else {
        waveWrap.replaceChildren();
        image.src = piece.src;
        image.width = piece.width;
        image.height = piece.height;
        openAudioId = null;
      }
    }

    // Solo se conserva el color de la pieza para el marco y el audio.
    // La materia ampliada no lleva filtros ni capas del campo.
    frame.style.setProperty('--piece-hue', String(placement.hue));

    lens.hidden = false;
    lens.setAttribute('aria-hidden', 'false');
    stage.inert = true;
    setOutsideInert(true);
    closeButton.focus({ preventScroll: true });
  }

  stage.addEventListener('click', (event) => {
    const piece = event.target.closest('.piece');
    if (!piece) return;
    open(piece.dataset.id);
  });

  stage.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    const piece = event.target.closest('.piece');
    if (!piece) return;

    event.preventDefault();
    open(piece.dataset.id);
  });

  lens.addEventListener('click', (event) => {
    if (event.target.closest('[data-lens-close]')) close();
  });

  document.addEventListener('keydown', (event) => {
    if (lens.hidden) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== 'Tab') return;

    const focusable = Array.from(lens.querySelectorAll(FOCUSABLE)).filter((node) => {
      return !node.hidden && !node.disabled && node.offsetParent !== null;
    });

    if (focusable.length === 0) {
      event.preventDefault();
      closeButton.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (!lens.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  return { open, close };
}
