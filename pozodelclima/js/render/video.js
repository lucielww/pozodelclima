// Reproducción de los fragmentos de video del campo.
// El video va mudo, en loop y con playsinline: nunca compite con el audio
// donado. Solo se reproduce mientras está visible; al ocultar la pestaña o
// abrir la lente se pausa. No crea controles en el collage.

const VIDEO_SELECTOR = 'video.piece__video';

let observer = null;
let visibilityHandler = null;
let pagehideHandler = null;
let gestureHandler = null;
let videos = new Set();
let suspended = false;
let reducedMotion = false;

function canPlay(video) {
  return !reducedMotion
    && !suspended
    && !document.hidden
    && video.isConnected
    && video.dataset.visible === '1';
}

function apply(video) {
  if (canPlay(video)) {
    video.preload = 'auto';
    const started = video.play();
    if (started?.catch) started.catch(() => {});
  } else {
    video.pause();
  }
}

// Crea el elemento sin depender de controles nativos. Un error de URL firmada
// se reintenta una vez; el renovador de /supabase/pieces.js actualiza piece.src.
export function createVideoPiece(piece) {
  const video = document.createElement('video');

  video.className = 'piece__video';
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('muted', '');
  video.setAttribute('loop', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.setAttribute('aria-hidden', 'true');
  video.setAttribute('disablepictureinpicture', '');
  video.setAttribute('controlslist', 'nodownload noplaybackrate');
  video.tabIndex = -1;
  video.disablePictureInPicture = true;

  if (piece.width) video.width = piece.width;
  if (piece.height) video.height = piece.height;

  video.addEventListener('loadeddata', () => {
    video.classList.add('is-ready');
  }, { once: true });

  let retried = false;
  video.addEventListener('error', () => {
    if (retried || !piece.src || video.dataset.released === '1' || !video.isConnected) return;
    retried = true;
    window.setTimeout(() => {
      if (video.dataset.released === '1' || !video.isConnected) return;
      video.src = piece.src;
      video.load();
    }, 200);
  });

  video.src = piece.src;
  video.load();

  return video;
}

export function mountVideoField(stage, options = {}) {
  unmountVideoField();

  videos = new Set(stage.querySelectorAll(VIDEO_SELECTOR));
  if (videos.size === 0) return;

  reducedMotion = Boolean(options.reduced);

  if (typeof IntersectionObserver === 'function') {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target;
        video.dataset.visible = entry.isIntersecting ? '1' : '0';
        apply(video);
      }
    }, { threshold: 0.12 });

    for (const video of videos) {
      video.dataset.visible = '0';
      observer.observe(video);
    }
  } else {
    // Navegadores sin IntersectionObserver: se reproducen todos mientras la
    // pestaña esté visible. El collage ya está dentro del viewport.
    for (const video of videos) {
      video.dataset.visible = '1';
      apply(video);
    }
  }

  visibilityHandler = () => {
    for (const video of videos) apply(video);
  };
  document.addEventListener('visibilitychange', visibilityHandler);

  // En iOS y en navegadores que bloquean el autoplay, el primer gesto vuelve a
  // intentar la reproducción. El video sigue mudo y sin controles.
  if (!gestureHandler) {
    gestureHandler = () => {
      document.removeEventListener('pointerdown', gestureHandler);
      document.removeEventListener('keydown', gestureHandler);
      gestureHandler = null;
      for (const video of videos) apply(video);
    };
    document.addEventListener('pointerdown', gestureHandler, { passive: true });
    document.addEventListener('keydown', gestureHandler);
  }

  if (!pagehideHandler) {
    pagehideHandler = () => {
      for (const video of videos) video.pause();
    };
    window.addEventListener('pagehide', pagehideHandler);
  }
}

export function unmountVideoField() {
  if (observer) {
    observer.disconnect();
    observer = null;
  }

  if (visibilityHandler) {
    document.removeEventListener('visibilitychange', visibilityHandler);
    visibilityHandler = null;
  }

  if (gestureHandler) {
    document.removeEventListener('pointerdown', gestureHandler);
    document.removeEventListener('keydown', gestureHandler);
    gestureHandler = null;
  }

  for (const video of videos) {
    video.pause();
    video.dataset.released = '1';
    try {
      video.removeAttribute('src');
      video.load();
    } catch {
      // El elemento ya estaba desconectado.
    }
  }

  videos.clear();
  reducedMotion = false;
}

// La lente tapa el campo: los videos de atrás se pausan sin perder su estado.
export function suspendVideos() {
  suspended = true;
  for (const video of videos) video.pause();
}

export function resumeVideos() {
  suspended = false;
  for (const video of videos) apply(video);
}
