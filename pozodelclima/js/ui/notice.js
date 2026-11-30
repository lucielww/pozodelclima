// Aviso de donación: el texto legal en párrafos.
// Se arma como DOM para que el overlay no dependa de HTML duplicado.

export const NOTICE_PARAGRAPHS = [
  'Al donar aceptás CC0: la pieza es pública, anónima y pasa al dominio público de forma irrevocable. No se puede retirar por cuenta propia, pero podés pedir la baja y se evaluará.',
  'Doná solo material propio o con licencia libre, sin rostros, voces ni datos de terceros.',
];

export const METADATA_NOTE = 'Las imágenes pierden EXIF y GPS. Audios y videos pueden conservar metadatos.';

export function buildNotice() {
  const wrapper = document.createElement('div');

  for (const text of NOTICE_PARAGRAPHS) {
    const paragraph = document.createElement('p');
    paragraph.className = 'donate__notice-text';
    paragraph.textContent = text;
    wrapper.append(paragraph);
  }

  const meta = document.createElement('p');
  meta.className = 'donate__notice-meta';
  meta.textContent = METADATA_NOTE;

  wrapper.append(meta);
  return wrapper;
}
