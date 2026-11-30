// Texturas procedurales de las identidades climáticas: grano, grietas y
// escarcha. Se generan una sola vez en canvas y se reutilizan como data URLs.

import { makeRng, range } from '../seed/prng.js';

let cache = null;

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function noiseTexture() {
  const size = 160;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const rng = makeRng('clima-noise-texture');

  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.round(range(rng, 70, 190));
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }

  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

function crackTexture() {
  const size = 512;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const rng = makeRng('clima-crack-texture');

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < 110; i += 1) {
    let x = rng() * size;
    let y = rng() * size;
    let angle = rng() * Math.PI * 2;
    const segments = 3 + Math.floor(rng() * 9);

    ctx.beginPath();
    ctx.moveTo(x, y);

    for (let s = 0; s < segments; s += 1) {
      angle += (rng() - 0.5) * 0.9;
      const length = 3 + rng() * 11;
      x += Math.cos(angle) * length;
      y += Math.sin(angle) * length;
      ctx.lineTo(x, y);

      if (rng() < 0.16) {
        const branchAngle = angle + (rng() < 0.5 ? -1 : 1) * range(rng, 0.4, 1.1);
        const branchLength = 3 + rng() * 9;
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(branchAngle) * branchLength, y + Math.sin(branchAngle) * branchLength);
        ctx.moveTo(x, y);
      }
    }

    ctx.strokeStyle = `rgba(18, 12, 8, ${range(rng, 0.16, 0.42).toFixed(3)})`;
    ctx.lineWidth = range(rng, 0.5, 1.8);
    ctx.stroke();
  }

  for (let i = 0; i < 520; i += 1) {
    ctx.fillStyle = `rgba(20, 14, 10, ${range(rng, 0.02, 0.2).toFixed(3)})`;
    const speck = range(rng, 0.7, 2.6);
    ctx.fillRect(rng() * size, rng() * size, speck, speck);
  }

  return canvas.toDataURL('image/png');
}

function frostTexture() {
  const size = 512;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const rng = makeRng('clima-frost-texture');

  for (let i = 0; i < 44; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const radius = range(rng, 18, 90);
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(224, 242, 255, ${range(rng, 0.04, 0.15).toFixed(3)})`);
    gradient.addColorStop(1, 'rgba(224, 242, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  for (let i = 0; i < 180; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const angle = rng() * Math.PI * 2;
    const length = range(rng, 4, 22);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.strokeStyle = `rgba(238, 250, 255, ${range(rng, 0.1, 0.34).toFixed(3)})`;
    ctx.lineWidth = range(rng, 0.4, 1.1);
    ctx.stroke();
  }

  return canvas.toDataURL('image/png');
}

export function getClimaTextures() {
  if (cache) return cache;

  cache = {
    grain: noiseTexture(),
    cracks: crackTexture(),
    frost: frostTexture(),
  };

  return cache;
}
