// La obra usa módulos ES: abrir index.html como archivo local (file://)
// hace que el navegador los bloquee. Este aviso evita que la página quede
// quieta en "el pozo se está llenando" sin explicar por qué.
if (window.location.protocol === 'file:') {
  const status = document.querySelector('#boot-status');

  if (status) {
    status.dataset.file = '1';
    status.textContent = 'Abrí el pozo con el servidor local: ejecutá abrir-pozo.bat o entrá a http://localhost:8000/.';
  }
}
