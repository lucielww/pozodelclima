// Materia de prueba del prototipo.
// Genera seis imágenes variadas para comparar climas sin depender de Supabase
// y convierte archivos subidos por el visitante en piezas analizadas.

import { analyzeCanvas } from '../analysis/color.js';
import { makeRng, range } from '../seed/prng.js';

const WIDTH = 900;
const HEIGHT = 675;
const MAX_UPLOAD_SIDE = 1200;

function canvasOf(width = WIDTH, height = HEIGHT) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function pieceFromCanvas(canvas, id, source = 'sample') {
  const features = analyzeCanvas(canvas, { k: 4 });
  return {
    id,
    kind: 'image',
    src: canvas.toDataURL('image/jpeg', 0.9),
    width: canvas.width,
    height: canvas.height,
    features,
    source,
  };
}

function grain(ctx, width, height, rng, alpha = 0.08) {
  for (let i = 0; i < 1800; i += 1) {
    const value = Math.round(range(rng, 0, 255));
    ctx.fillStyle = `rgba(${value}, ${value}, ${value}, ${range(rng, 0, alpha).toFixed(3)})`;
    const size = range(rng, 0.5, 2.2);
    ctx.fillRect(rng() * width, rng() * height, size, size);
  }
}

function drawFigure() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-figure');

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#241a16');
  sky.addColorStop(0.55, '#5c2c1d');
  sky.addColorStop(1, '#0d0908');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = 'rgba(255, 170, 92, 0.22)';
  ctx.beginPath();
  ctx.arc(720, 140, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c66a3f';
  ctx.beginPath();
  ctx.ellipse(450, 300, 130, 168, -0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e8a06b';
  ctx.beginPath();
  ctx.ellipse(432, 278, 92, 122, -0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2a1510';
  ctx.beginPath();
  ctx.ellipse(430, 240, 110, 70, -0.1, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1a0d0a';
  ctx.beginPath();
  ctx.ellipse(398, 288, 12, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(472, 278, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#7d2f1f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(438, 340, 34, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.fillStyle = '#3a2017';
  ctx.beginPath();
  ctx.moveTo(250, HEIGHT);
  ctx.quadraticCurveTo(300, 430, 450, 410);
  ctx.quadraticCurveTo(610, 430, 680, HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 226, 180, 0.8)';
  ctx.fillRect(690, 390, 120, 210);
  ctx.fillStyle = 'rgba(30, 18, 14, 0.55)';
  ctx.fillRect(710, 418, 80, 10);
  ctx.fillRect(710, 448, 62, 10);
  ctx.fillRect(710, 478, 92, 10);

  grain(ctx, WIDTH, HEIGHT, rng, 0.1);
  return pieceFromCanvas(canvas, 'sample-figure');
}

function drawLandscape() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-landscape');

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT * 0.7);
  sky.addColorStop(0, '#1d4d68');
  sky.addColorStop(0.48, '#7c8b70');
  sky.addColorStop(1, '#e7a15c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = 'rgba(255, 236, 184, 0.92)';
  ctx.beginPath();
  ctx.arc(660, 190, 74, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 212, 140, 0.22)';
  ctx.beginPath();
  ctx.arc(660, 190, 150, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1b2c2c';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(150, 300);
  ctx.lineTo(290, 450);
  ctx.lineTo(420, 340);
  ctx.lineTo(600, 480);
  ctx.lineTo(760, 360);
  ctx.lineTo(900, 470);
  ctx.lineTo(900, 675);
  ctx.lineTo(0, 675);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#101c1c';
  ctx.beginPath();
  ctx.moveTo(0, 540);
  ctx.lineTo(200, 470);
  ctx.lineTo(390, 550);
  ctx.lineTo(610, 480);
  ctx.lineTo(900, 560);
  ctx.lineTo(900, 675);
  ctx.lineTo(0, 675);
  ctx.closePath();
  ctx.fill();

  const water = ctx.createLinearGradient(0, 540, 0, HEIGHT);
  water.addColorStop(0, 'rgba(38, 86, 90, 0.9)');
  water.addColorStop(1, 'rgba(8, 22, 26, 0.95)');
  ctx.fillStyle = water;
  ctx.fillRect(0, 575, WIDTH, HEIGHT - 575);

  ctx.strokeStyle = 'rgba(255, 214, 158, 0.32)';
  ctx.lineWidth = 2;
  for (let y = 595; y < HEIGHT; y += 17) {
    ctx.beginPath();
    ctx.moveTo(420 - (y - 595) * 0.8, y);
    ctx.lineTo(720 + (y - 595) * 0.4, y);
    ctx.stroke();
  }

  grain(ctx, WIDTH, HEIGHT, rng, 0.12);
  return pieceFromCanvas(canvas, 'sample-landscape');
}

function drawText() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-text');

  ctx.fillStyle = '#0b0d09';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = 'rgba(138, 154, 91, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < WIDTH; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y < HEIGHT; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(450, 340);
  ctx.rotate(-0.035);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#d8d1c0';
  ctx.fillRect(-370, -290, 740, 580);
  ctx.restore();

  ctx.save();
  ctx.translate(450, 340);
  ctx.rotate(-0.035);
  ctx.translate(-370, -290);

  ctx.fillStyle = '#1d2b1a';
  ctx.font = '700 34px "Cascadia Mono", monospace';
  ctx.fillText('POZO DEL CLIMA', 42, 58);

  ctx.fillStyle = 'rgba(29, 43, 26, 0.55)';
  ctx.font = '400 14px "Cascadia Mono", monospace';
  ctx.fillText('CUADERNO DE MATERIA · 06', 44, 82);

  ctx.strokeStyle = 'rgba(29, 43, 26, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(42, 100);
  ctx.lineTo(698, 100);
  ctx.stroke();

  const photo = ctx.createLinearGradient(42, 122, 42, 390);
  photo.addColorStop(0, '#36546b');
  photo.addColorStop(0.52, '#c48a5e');
  photo.addColorStop(1, '#18241f');
  ctx.fillStyle = photo;
  ctx.fillRect(42, 122, 400, 268);

  ctx.fillStyle = 'rgba(255, 232, 186, 0.92)';
  ctx.beginPath();
  ctx.arc(320, 192, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1b2c2c';
  ctx.beginPath();
  ctx.moveTo(42, 330);
  ctx.lineTo(140, 230);
  ctx.lineTo(230, 330);
  ctx.lineTo(300, 260);
  ctx.lineTo(442, 360);
  ctx.lineTo(442, 390);
  ctx.lineTo(42, 390);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#101c1c';
  ctx.beginPath();
  ctx.moveTo(42, 358);
  ctx.lineTo(170, 318);
  ctx.lineTo(300, 372);
  ctx.lineTo(442, 336);
  ctx.lineTo(442, 390);
  ctx.lineTo(42, 390);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(29, 43, 26, 0.82)';
  ctx.font = '600 18px "Cascadia Mono", monospace';
  ctx.fillText('EL CLIMA NO SE MUESTRA', 470, 140);
  ctx.fillText('SE LEE EN LA MATERIA', 470, 164);

  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = `rgba(29, 43, 26, ${range(rng, 0.16, 0.42).toFixed(3)})`;
    ctx.fillRect(470, 196 + i * 15, range(rng, 120, 220), 4);
  }

  ctx.fillStyle = 'rgba(255, 92, 53, 0.9)';
  ctx.fillRect(470, 372, 120, 10);
  ctx.fillStyle = 'rgba(108, 243, 224, 0.85)';
  ctx.fillRect(606, 372, 86, 10);

  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = `rgba(29, 43, 26, ${range(rng, 0.1, 0.3).toFixed(3)})`;
    ctx.fillRect(42, 426 + i * 16, range(rng, 300, 650), 4);
  }

  ctx.strokeStyle = 'rgba(29, 43, 26, 0.24)';
  ctx.strokeRect(42, 122, 400, 268);
  ctx.restore();

  grain(ctx, WIDTH, HEIGHT, rng, 0.16);
  return pieceFromCanvas(canvas, 'sample-text');
}

function drawMatter() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-matter');

  ctx.fillStyle = '#07100d';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const colors = ['#ff5c35', '#6cf3e0', '#b6f36b', '#f3c96c', '#d36cff', '#5c9bff'];
  for (let i = 0; i < 26; i += 1) {
    const x = rng() * WIDTH;
    const y = rng() * HEIGHT;
    const radius = range(rng, 50, 230);
    const color = colors[Math.floor(rng() * colors.length)];
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = range(rng, 0.12, 0.4);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  for (let i = 0; i < 14; i += 1) {
    ctx.strokeStyle = colors[Math.floor(rng() * colors.length)];
    ctx.globalAlpha = range(rng, 0.2, 0.65);
    ctx.lineWidth = range(rng, 1, 5);
    ctx.beginPath();
    const cx = rng() * WIDTH;
    const cy = rng() * HEIGHT;
    ctx.arc(cx, cy, range(rng, 30, 190), rng() * Math.PI, rng() * Math.PI + range(rng, 1, 4));
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
  grain(ctx, WIDTH, HEIGHT, rng, 0.1);
  return pieceFromCanvas(canvas, 'sample-matter');
}

function drawArchitecture() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-architecture');

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#6d8ea8');
  sky.addColorStop(1, '#18222a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = '#151b1f';
  ctx.fillRect(60, 170, 250, 505);
  ctx.fillRect(340, 90, 200, 585);
  ctx.fillRect(570, 230, 280, 445);

  ctx.fillStyle = 'rgba(230, 214, 176, 0.78)';
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      if (rng() < 0.28) continue;
      ctx.fillRect(88 + col * 52, 205 + row * 54, 26, 32);
    }
  }

  ctx.fillStyle = 'rgba(190, 225, 245, 0.5)';
  for (let row = 0; row < 10; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      if (rng() < 0.36) continue;
      ctx.fillRect(368 + col * 52, 125 + row * 48, 30, 24);
    }
  }

  ctx.strokeStyle = 'rgba(255, 120, 70, 0.72)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(900, 430);
  ctx.stroke();

  ctx.fillStyle = 'rgba(8, 12, 14, 0.55)';
  ctx.fillRect(0, 590, WIDTH, 85);

  grain(ctx, WIDTH, HEIGHT, rng, 0.1);
  return pieceFromCanvas(canvas, 'sample-architecture');
}

function drawBotanical() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-botanical');

  const background = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  background.addColorStop(0, '#10251a');
  background.addColorStop(0.5, '#204d2c');
  background.addColorStop(1, '#07120c');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 18; i += 1) {
    const x = rng() * WIDTH;
    const y = rng() * HEIGHT;
    const length = range(rng, 80, 260);
    const angle = range(rng, -Math.PI, Math.PI);
    const width = range(rng, 8, 34);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = `rgba(${Math.round(range(rng, 80, 170))}, ${Math.round(range(rng, 170, 245))}, ${Math.round(range(rng, 70, 150))}, ${range(rng, 0.35, 0.8).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(length / 2, 0, length / 2, width, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(230, 255, 210, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(255, 224, 130, 0.82)';
  ctx.beginPath();
  ctx.arc(730, 150, 54, 0, Math.PI * 2);
  ctx.fill();

  grain(ctx, WIDTH, HEIGHT, rng, 0.13);
  return pieceFromCanvas(canvas, 'sample-botanical');
}

function drawWindow() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-window');

  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#a9d7e8');
  sky.addColorStop(0.5, '#5f8ca6');
  sky.addColorStop(1, '#1d2b33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(90, 0);
  ctx.lineTo(330, 0);
  ctx.lineTo(190, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(24, 30, 32, 0.92)';
  ctx.fillRect(0, 0, WIDTH, 34);
  ctx.fillRect(0, HEIGHT - 34, WIDTH, 34);
  ctx.fillRect(0, 0, 34, HEIGHT);
  ctx.fillRect(WIDTH - 34, 0, 34, HEIGHT);
  ctx.fillRect(430, 0, 26, HEIGHT);
  ctx.fillRect(0, 318, WIDTH, 26);

  ctx.fillStyle = 'rgba(240, 250, 255, 0.18)';
  for (let i = 0; i < 120; i += 1) {
    const x = rng() * WIDTH;
    const y = rng() * HEIGHT;
    ctx.fillRect(x, y, range(rng, 0.5, 2), range(rng, 2, 12));
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const x = rng() * WIDTH;
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.bezierCurveTo(x + 20, 180, x - 30, 380, x + 10, HEIGHT - 34);
    ctx.stroke();
  }

  grain(ctx, WIDTH, HEIGHT, rng, 0.1);
  return pieceFromCanvas(canvas, 'sample-window');
}

function drawFabric() {
  const canvas = canvasOf();
  const ctx = canvas.getContext('2d');
  const rng = makeRng('proto-sample-fabric');

  ctx.fillStyle = '#1a1512';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.rotate(-0.18);

  for (let i = -30; i < 40; i += 1) {
    const x = i * 26;
    const gradient = ctx.createLinearGradient(x, -HEIGHT, x, HEIGHT);
    gradient.addColorStop(0, `rgba(${Math.round(range(rng, 120, 210))}, ${Math.round(range(rng, 60, 130))}, ${Math.round(range(rng, 30, 80))}, 0.18)`);
    gradient.addColorStop(0.5, `rgba(${Math.round(range(rng, 180, 245))}, ${Math.round(range(rng, 100, 180))}, ${Math.round(range(rng, 60, 120))}, 0.32)`);
    gradient.addColorStop(1, 'rgba(30, 18, 14, 0.1)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x, -HEIGHT, 14, HEIGHT * 2);
  }

  for (let i = -20; i < 30; i += 1) {
    const y = i * 24;
    ctx.fillStyle = `rgba(20, 12, 10, ${range(rng, 0.08, 0.28).toFixed(3)})`;
    ctx.fillRect(-WIDTH, y, WIDTH * 2, 7);
  }

  for (let i = 0; i < 16; i += 1) {
    const x = rng() * WIDTH;
    const y = rng() * HEIGHT;
    const radius = range(rng, 20, 120);
    const fold = ctx.createRadialGradient(x, y, 0, x, y, radius);
    fold.addColorStop(0, 'rgba(255, 210, 150, 0.18)');
    fold.addColorStop(0.6, 'rgba(80, 30, 20, 0.12)');
    fold.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fold;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  ctx.restore();
  grain(ctx, WIDTH, HEIGHT, rng, 0.14);
  return pieceFromCanvas(canvas, 'sample-fabric');
}

const BUILDERS = [
  drawFigure,
  drawLandscape,
  drawText,
  drawMatter,
  drawArchitecture,
  drawBotanical,
  drawWindow,
  drawFabric,
];

function normalizePieces(pieces) {
  if (pieces.length === 0) return [];

  const normalized = [];
  const count = Math.max(4, Math.min(8, pieces.length));

  for (let index = 0; index < count; index += 1) {
    const piece = pieces[index % pieces.length];
    normalized.push({
      ...piece,
      id: index < pieces.length ? piece.id : `${piece.id}-r${index}`,
    });
  }

  return normalized;
}

export function createSamplePieces() {
  return normalizePieces(BUILDERS.map((build) => build()));
}

async function drawableFromFile(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, release: () => bitmap.close?.() };
    } catch {
      // Se reintenta con <img>.
    }
  }

  const url = URL.createObjectURL(file);
  const image = new Image();

  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }

  return { source: image, release: () => URL.revokeObjectURL(url) };
}

async function pieceFromFile(file, index) {
  const drawable = await drawableFromFile(file);

  try {
    const sourceWidth = drawable.source.width ?? drawable.source.naturalWidth;
    const sourceHeight = drawable.source.height ?? drawable.source.naturalHeight;
    if (!sourceWidth || !sourceHeight) throw new Error('imagen vacía');

    const scale = Math.min(1, MAX_UPLOAD_SIDE / Math.max(sourceWidth, sourceHeight));
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = canvasOf(width, height);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#080807';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(drawable.source, 0, 0, width, height);

    return pieceFromCanvas(canvas, `upload-${Date.now().toString(36)}-${index}`, 'upload');
  } finally {
    drawable.release?.();
  }
}

export async function piecesFromFiles(fileList) {
  const files = Array.from(fileList ?? [])
    .filter((file) => file && String(file.type).startsWith('image/'))
    .slice(0, 8);

  const pieces = [];

  for (const [index, file] of files.entries()) {
    try {
      pieces.push(await pieceFromFile(file, index));
    } catch (error) {
      console.warn('[prototipo] no se pudo leer una imagen:', error);
    }
  }

  return normalizePieces(pieces);
}
