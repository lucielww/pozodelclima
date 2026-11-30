# ESTADO — POZO DEL CLIMA

Última actualización: **25 de noviembre de 2026**.

Este archivo registra el avance real del proyecto para poder retomarlo en otra
máquina o en otra sesión. El plan congelado es `PLAN.md`: si algo no coincide,
manda el plan. Acá solo se anota qué está hecho, cómo se verificó y qué sigue.

---

## 1. Retomar en otra PC

1. Copiar la carpeta completa del proyecto. No hay build, `node_modules`,
   variables de entorno ni base de datos local: son solo archivos estáticos
   (el audio de respaldo se genera en el navegador; las imágenes vienen de
   Supabase).
2. Servir la carpeta por HTTP (abrir `index.html` con doble click **no**
   funciona: los módulos ES requieren `http://` o `https://`).
3. Abrir `http://localhost:8000` (o `http://127.0.0.1:8000`) y comprobar la
   entrada directa: el panel de ubicación aparece sobre el campo, sin portada
   ni botón de entrada.
4. Leer la sección «Siguiente paso» y ejecutar **solo** el paso indicado.

No hace falta instalar nada para los Pasos 1 a 3. Para los Pasos 4 a 7 alcanza
con un proyecto de Supabase configurado en `js/config.js` y, para el deploy, una
cuenta de Netlify: no hay CLI, build ni npm. El mismo proyecto se usa para leer
aprobadas y recibir donaciones (ver «Configuración externa pendiente»).

### Cómo servir localmente

Cualquiera de estas opciones sirve la raíz del proyecto:

```text
python -m http.server 8000
npx --yes serve -l 8000 .
php -S localhost:8000
```

En Windows sin Python ni Node:

```text
powershell -NoProfile -ExecutionPolicy Bypass -File serve.ps1
```

`serve.ps1` es una herramienta de desarrollo incluida en el repo. No forma
parte de la obra ni se necesita en producción. Se detiene con `Ctrl+C`.

### URLs de verificación

| URL | Qué muestra |
|---|---|
| `/` | Portada |
| `/?debug=1` | Campo + panel de debug con perfil, fuente y selección |
| `/?mock=rain` | Composición con un clima simulado (sin panel) |
| `/?debug=1&mock=storm` | Lo anterior + datos internos |

Mocks disponibles: `clear`, `cloud`, `rain`, `storm`, `fog`, `snow`, `night`,
`heat`. Sin `debug=1` no aparece ningún panel ni etiqueta de desarrollo.

---

## 2. Estado por paso

| Paso | Estado |
|---|---|
| 1 — Esqueleto, umbral y seed procedural | Completado |
| 2 — Clima invisible, selección y dispersión | **Completado y verificado (18/11/2026)** |
| 3 — Audio donado | **Completado y verificado (18/11/2026)** |
| 4 — Supabase: lectura compartida | **Completado y verificado en vivo (19/11/2026)** |
| 5 — Donación, análisis y aprobación | **Completado y verificado en vivo (20/11/2026)** |
| 6 — Pulido, accesibilidad y despliegue | **Completado y publicado (Netlify, 22/11/2026)** |
| 7 — Video | **Implementado y verificado en local (22/11/2026); falta ejecutar el SQL de Storage para la prueba real de subida** |
| Revisión visual — campo fusionado | **Implementado y verificado en local (24/11/2026); pendiente de publicar** |
| Entrada directa e interfaz | **Implementado y verificado en local (25/11/2026); pendiente de publicar** |

---

## 2 bis. Campo fusionado (patchwork asimétrico)

La dispersión por ángulo se reemplazó por un patchwork que se lee como una sola
imagen. El plano se parte con una partición binaria irregular: no hay filas ni
columnas. Cada parche se agranda, se rota y se superpone con los vecinos. Sus
cuatro bordes se desvanecen con anchos distintos mediante degradés de opacidad
intersectados, y cada pieza elige un recorte ampliado, con giro interno, punto de
foco y desplazamiento de color propios. Los parches ya no mezclan color entre
sí: todos usan `normal`. Una mezcla como `soft-light` sobre el fondo negro
convertía el parche en una mancha oscura; la fusión queda en la máscara, que
conserva más opacidad en los bordes para no abrir huecos negros.

En escritorio entran hasta **8 parches visuales** y en móvil hasta **5**, según
la materia aprobada disponible. El audio no se dibuja: son capas invisibles
(1–2 pistas) que solo se controlan con el botón de mute. La selección 80/20
sigue decidiendo qué materia aparece, pero la cantidad de parches ya no depende
de la densidad climática. Cada parche conserva un centro
nítido; el desenfoque queda acotado a 0,9 px y el resto de la fusión lo hace la
máscara. El borde difuso no recibe el toque: un área central transparente
(`.piece__hit`) es la que abre la lente, así el borde deja pasar el clic al
parche vecino. La deriva por pieza se apagó para no abrir las costuras; el
movimiento queda en el video y en el glitch.

---

## 2 ter. Entrada directa, sin seed y sin gráficos de audio (25/11/2026)

La portada y el overlay «acerca de» se retiraron. `index.html` ya no tiene
`#entry` ni `#about`, y se borraron `js/ui/entry.js` y `js/ui/about.js` junto con
sus estilos. Al abrir la página, el panel de ubicación aparece directamente
sobre el campo; al elegir ubicación (o seguir sin ella), el pozo se compone y se
muestra. Un estado discreto («el pozo se está llenando…») cubre la espera de las
piezas y del clima, y desaparece al pintar.

El seed visual se retiró por completo: `js/seed/images.js` ya no existe y las
ocho imágenes procedurales de grilla dejaron de generarse. El campo se compone
solo con las piezas `approved` de Supabase. Si no hay ninguna, o si Supabase
falla, se muestra «el pozo está quieto»; el seed de audio sigue como respaldo
sonoro. Los audios tampoco se dibujan: no hay orbes, envolventes ni lente de
audio. Suenan como capas invisibles y solo se controlan con el botón de mute.

Sin portada no hay gesto de entrada para el audio: el primer `pointerdown` o
`keydown` de la página llama a `audio.unlock()`, así el contexto queda habilitado
antes de que arranquen las capas. El mismo gesto reintenta la reproducción de los
videos en iOS. El panel de ubicación conserva el foco inicial, el ciclo de `Tab`
y el doble comportamiento de `Esc`.

Textos del panel: «ubicación» / «¿de dónde mirás?» / «El clima de tu lugar va a
fermentar la materia. Se usa una sola vez y no se guarda.» y los botones «usar
mi ubicación», «elegir ciudad» y «seguir sin ubicación» (ya no nombra Buenos
Aires en el botón; el default sigue siendo esa ciudad).

El acento lima `#c6ff4a` pasó a verde musgo `#8a9a5b` en `--acid`, en los
degradados y bordes que lo repetían a mano y en el favicon de `index.html` y
`contacto.html`. Afecta botones primarios, foco, mute, donación y lente; la
materia del campo no cambia.

El patchwork también dejó de usar mezclas de color entre parches: todos van en
`normal`. Un parche con `soft-light` sobre el fondo negro se convertía en una
mancha casi opaca. Además, la máscara de fusión conserva más opacidad en el
borde (0.4 y 0.82 en los stops intermedios), así que las costuras ya no abren
zonas negras donde no se veía el archivo.

| Prueba | Resultado |
|---|---|
| Apertura directa | Sin `#entry` ni `#about`; el panel de ubicación abre solo con el foco en «usar mi ubicación» |
| Texto de ubicación | Kicker, título, intro y tres botones con el texto pedido; el panel entra en 390 px sin desborde |
| Campo sin seed | Solo piezas aprobadas: 4 parches (3 imágenes + 1 video), 0 `data:` del seed visual; sin overflow en escritorio ni en 390×844 |
| Audio invisible | 0 elementos `.piece--audio` y 0 envolventes; el motor sigue con 2 capas y el botón de mute |
| Oscuridad | Todos los parches en `normal`; `--bright` ≥ 0.5; sin manchas negras por mezcla ni por máscara |
| Teclado y lente | `Tab` llega a las piezas, `Enter` abre la lente, `Esc` cierra y devuelve el foco |
| Donación | «Donar materia» y el aviso en tres párrafos siguen abriendo y cerrando |
| Color | `--acid` = `#8a9a5b`; botón primario `rgb(138, 154, 91)` |
| Sin materia | `layoutPieces([])` no rompe y el campo muestra «el pozo está quieto» |
| Consola | Sin errores de JavaScript en la entrada directa ni en móvil |

Queda pendiente publicar el paquete nuevo. `PLAN.md` sigue congelado y conserva
la portada, el «acerca de» y el seed como plan original; este cambio los
reemplaza por decisión del usuario.

---

## 3. Qué está implementado (Pasos 1 a 7)

### Flujo actual

Portada retirada: el campo abre directo y el panel de ubicación aparece encima →
consulta a Open-Meteo (una sola vez) → perfil climático interno → llegada de las
piezas aprobadas de Supabase (sin seed visual) → selección 80/20 de imágenes y
videos → selección de 1–2 audios por afinidad sonora → patchwork asimétrico →
fermentación → campo fijo durante la visita. El audio se reproduce en loop con
fades largos y sin representación visual; el clima modula filtro,
`playbackRate`, bitcrush y paneo. La lente abre una pieza visual sin reordenar
nada; si es video, se reproduce mudo con controles nativos.

Los videos son opcionales y escasos: como máximo 2 por composición, siempre
mudos y en loop, y solo se reproducen mientras están dentro del viewport y la
pestaña está visible. El audio original del archivo nunca se reproduce: no
compite con las capas sonoras donadas. El collage no muestra controles; el toque
o `Enter` abre la lente, que sí permite pausar o recorrer el video.

Las piezas compartidas usan URLs firmadas de una hora, cacheadas en memoria y
renovadas antes de vencer. Si Supabase no está configurado, está pausado o
falla, el campo queda vacío con «el pozo está quieto» (y el audio de respaldo
sigue sonando); el debug muestra el motivo.

Al aparecer el campo se muestra también un botón discreto de donación. Abre un
overlay con el aviso en tres párrafos, el checkbox obligatorio, la elección de
archivo y el envío. La imagen se decodifica, se recompone a WebP de 1600 px y se analiza en
el navegador; el audio se decodifica para validar duración y se analiza en un
worker sin transcodificarlo; el video se valida por su pista, se busca un
fotograma temprano, se dibuja en canvas y se analiza con el mismo pipeline de
color, sin recomprimir el archivo. Después se calcula SHA-256, se aplica la cuota
local de 3 donaciones por 24 h, se sube el blob a `pozo` y se inserta la fila
`pending`. El comprobante muestra solo el ID. La donación no toca la
composición en curso: si se aprueba, puede aparecer en una próxima entrada y el
ID propio la filtra en este navegador.

### Archivos y responsabilidades

```text
index.html                 Campo, panel de ubicación y estado de carga
css/base.css               Variables, reset, tipografía, reduced motion
css/ui.css                 Botones, ubicación, carga, lente, mute, debug
css/collage.css            Campo, parches fusionados, glitch, deriva

js/main.js                 Orquestación de la entrada, el pintado y el audio
js/config.js               Título, ciudad default, Supabase, flags
js/state.js                Estado mínimo compartido

js/seed/prng.js            xmur3 + mulberry32 (determinismo)
js/seed/audio.js           3 texturas de audio de 12 s renderizadas offline
js/analysis/color.js       Media HSL, brillo, saturación, k-means 3–5 colores
js/analysis/fft.js         FFT radix-2, ventana de Hann, magnitudes
js/analysis/audio.js       RMS, centroide, planitud, ZCR y envolvente
js/analysis/audio-worker.js  Features de audio fuera del hilo principal
js/analysis/file.js        Firma binaria, recompresión WebP, decodificación, worker
js/analysis/video.js       Pista, duración, fotograma póster y análisis de color

js/weather/open-meteo.js   Forecast + geocoding, timeout, redondeo a 2 dec.
js/weather/profile.js      WMO → estado interno → perfil (hue, densidad, etc.)

js/audio/engine.js         Buffers en loop, fades, filtro, crush, paneo, mute

js/supabase/client.js      Cliente perezoso; SDK ESM por CDN con versión fija
js/supabase/pieces.js      Aprobadas, firmas en lote, caché, renovación y merge
js/storage/local.js        Donaciones propias, cuota móvil de 24 h y huérfanas

js/upload/process.js       Validación, análisis, hash y rechazo de duplicados
js/upload/donate.js        Subida a Storage, insert `pending` y comprobante

js/composition/select.js   Selección 80/20 de imágenes/videos y 1–2 audios afines
js/composition/layout.js   Patchwork asimétrico: partición del plano, parches
                           agrandados, rotados, con foco y desvanecidos por lado
js/composition/decay.js    Variables CSS de fermentación; refuerzo de los parches

js/render/gallery.js       DOM del campo, recortes, debug
js/render/svg-filters.js   Filtros SVG de fermentación y grano
js/render/glitch.js        Franjas de glitch por pieza
js/render/video.js         Video mudo en loop, visible y pausado fuera de vista

js/ui/location.js          Geolocalización, búsqueda de ciudad, default
js/ui/lens.js              Lente de imagen y video (click/Enter, Esc, foco)
js/ui/donate.js            Overlay de donación, cuota, envío y comprobante
js/ui/notice.js            Aviso de donación en tres párrafos y nota de metadatos
js/ui/debug.js             Panel de `?debug=1`

contacto.html              Netlify Form de contacto y bajas (con honeypot)
js/contact.js              Envío del formulario sin script inline (CSP)
css/donate.css             Overlay de donación y página de contacto
netlify.toml               Publicación estática, CSP, cabeceras y caché

LICENSE                    CC0 1.0
PLAN.md                    Plan congelado por pasos
ESTADO.md                  Este archivo
serve.ps1                  Servidor estático de desarrollo (Windows)

supabase/schema.sql        Tabla `pieces`, checks, índices, RLS y trigger
supabase/storage.sql       Bucket privado `pozo`, firmas y políticas
```

El deploy está definido en `netlify.toml` (raíz sin build, CSP y cabeceras);
el detalle y el paquete listo para subir están en la sección 8.

---

## 4. Verificación en navegador

### Pasos 1 a 4 (18 y 19/11/2026)

Navegador: Chromium del entorno de desarrollo, servidor estático local.

| Prueba | Resultado |
|---|---|
| Portada en escritorio (1296×894) | Sin scroll, sin errores de consola |
| Entrar y ver el campo | 8 imágenes del seed + 1–2 audios, portada oculta |
| Geolocalización denegada | Aparece búsqueda de ciudad + mensaje + default |
| Búsqueda de ciudad (Córdoba) | Geocoding y forecast reales; perfil `open-meteo · city` |
| Open-Meteo caído (endpoint inválido) | Perfil `neutral`; el campo sigue funcionando |
| Los 8 `?mock=` | Cambian perfil, densidad, dispersión, fermentación y audio |
| Selección 80/20 con el seed | 6 afinidad + 2 contraste; distancias en debug |
| Lente de imagen | Abre con click y con Enter; cierra con Esc; foco vuelve |
| Lente de audio | Orbe + waveform; la capa suena sola; al cerrar vuelve la mezcla |
| Resize | Misma selección y mismas posiciones |
| Dos entradas seguidas | Selección/orden distintos; estable dentro de la visita |
| Móvil (iframe 390×844) | 5–7 imágenes + 2 audios, sin scroll, tap funciona |
| `?debug=1` / `?mock=` sin panel | Solo aparecen con query param |
| Portada tras la corrección | Título en una línea; los slices quedan superpuestos (opacidad 0 fuera del glitch) |
| Cierre de ubicación, lente y acerca de | Foco devuelto antes de ocultar; sin warnings de `aria-hidden` |
| `serve.ps1` | Responde en `localhost` y en `127.0.0.1`; rechaza rutas fuera de la carpeta |
| Lighthouse (portada) | Accesibilidad 100, buenas prácticas 100, SEO 100 |
| Audio del seed | 3 texturas de 12 s; WAV RIFF 44.1 kHz mono 16 bits, decodificado con RMS > 0 |
| Features de audio | RMS, centroide, planitud, ZCR y envolvente normalizada por tramo |
| Capas por mock | 2 capas en clear/cloud/rain/fog/snow/night/heat; 1 en storm |
| Modulación por clima | rate 0.89–1.10; filtro 1670–3909 Hz; crush solo con decay > 0.45 |
| Fade de entrada | Nivel RMS medido: 0.00 al entrar, 0.02–0.03 a los 9 s |
| Mute | Nivel cae a 0; `aria-pressed` y etiqueta cambian |
| Pestaña oculta (evento simulado) | Contexto `pausado` y animaciones `paused`; al volver, `activo` |
| Consola | Sin errores en los 8 mocks, la lente de audio y el mute |
| Supabase sin configurar | Modo seed; aviso único en consola; debug `sin configurar · 0 aprobadas` |
| Merge seed + aprobadas (simulado) | IDs propios excluidos, duplicados descartados; la imagen remota se selecciona y renderiza |
| Fetch + firmas (API simulada) | Consulta `status=eq.approved`; 2 URLs en un solo lote; caché reutilizada en la segunda lectura |
| Renovación de firmas (reloj adelantado) | 2 URLs renovadas y `src` actualizado; al detener, no hay más firmas |
| Supabase caído / sin respuesta | Corte a los 5 s, estado `error`, sin excepción; la obra sigue con seed |
| Render de pieza remota | Imagen aprobada visible y decodificada; waveform de audio en el campo |
| Fila no aprobada devuelta por error | El cliente descarta `pending`, `rejected` y tipos desconocidos, y no firma sus rutas |
| Entrada completa con API simulada | 8 aprobadas de prueba; 7 remotas seleccionadas y marcadas `red`; debug `ok`; sin errores JS |
| Debug de Supabase | Estado, aprobadas, URLs, SDK y propias en el panel |
| Supabase real: conexión | Proyecto `ajgwlejmyrlfsgniwzhe` responde; `sdk listo`; debug `ok · 1 aprobada · 1 con url` |
| Pieza aprobada real | Imagen webp de 3024×4032 (860 KB): URL firmada con HTTP 200 y render en el campo con `no-referrer` |
| Firma de ruta no aprobada | La función de política devuelve `false`; `createSignedUrls` falla con «object does not exist or you do not have access» |
| Update/delete con anon | `42501 permission denied for table pieces` en ambas operaciones |
| Renovación real de URL | Reloj adelantado: 1 URL renovada, `src` actualizado y nuevo vencimiento correcto |
| Listado de Storage | Solo aparece el objeto aprobado (1); el resto del bucket no se expone |

Las pruebas de red se hicieron primero con `window.fetch` interceptado
(respuestas simuladas de PostgREST y Storage) y con el reloj adelantado para
forzar la renovación. El **19/11/2026** se conectó el proyecto real y se repitió
la verificación contra Supabase: la pieza aprobada se firma y se renderiza, las
filas no aprobadas no se leen, la anon key no puede actualizar ni borrar y la
renovación de URLs funciona. Las dos comprobaciones que quedaban para el Paso 5
(objeto `pending` real y borrado de Storage) se completaron con las donaciones
de prueba: ver «Paso 5» más abajo.

No se pudo automatizar el caso «permiso de geolocalización **concedido**»
(el navegador de prueba no concede el permiso). Sí se verificó el flujo
denegado y el de búsqueda de ciudad con clima real. Conviene probar el caso
concedido a mano en Chrome/Safari/iOS.

### Paso 5 (20/11/2026)

Navegador: Chromium del entorno de desarrollo, servidor estático local y el
proyecto real `ajgwlejmyrlfsgniwzhe`.

| Prueba | Resultado |
|---|---|
| Checkbox sin aceptar | El botón de envío queda deshabilitado; al aceptar, se habilita |
| Imagen válida (PNG 1200×800 de 188.039 B) | WebP 1200×800 de 14.934 B; análisis k-means; SHA-256 `8421ff4d…`; `POST pieces` 201; comprobante; registro local; cuota 1/3 |
| Audio válido (WAV 3 s, 258 KB) | Subido byte a byte; features en worker (RMS 0,259; centroide 445,4 Hz; planitud 0,0006); `POST pieces` 201; comprobante; cuota 2/3 |
| Archivo `.txt` | «Ese formato no se puede donar…»; sin subida ni fila |
| PNG de 8 MB + 1 KB | «El archivo supera el límite…»; sin subida |
| WAV de 95 s | «El audio dura más de 90 segundos.»; sin subida |
| Duplicado exacto del audio | El servidor responde 409 (`23505`); «Ese archivo ya está en el pozo.»; sin segunda fila; queda un objeto huérfano registrado |
| Cuota sembrada en 3/3 | Entrada bloqueada, archivo y checkbox deshabilitados, mensaje claro; al borrar `localStorage` vuelve a 0/3 |
| Comprobante | ID visible y copiable; no aparece el nombre del archivo |
| Nombre del archivo | No está en el texto visible; el input mide ≤1 px y el resumen solo muestra el tamaño |
| Composición actual | Mismos IDs seleccionados antes y después de abrir y cerrar el overlay |
| Exclusión de propias | Marcando la imagen aprobada como propia, `approvedPieces` queda vacío, el pool no la contiene y debug muestra `propias 3` |
| Pendientes con la anon key | `select` de `pending` devuelve `[]`; firmar el objeto pendiente real devuelve 404; borrar con anon devuelve 403 |
| Contacto | Código, motivo, mensaje, email opcional y honeypot; en local avisa que no envía nada y no manda consultas |
| Lighthouse | Portada, contacto y overlay de donación: accesibilidad, buenas prácticas y SEO 100 |
| Consola | Sin errores de JavaScript; el único error de red es el 409 esperado de la prueba de duplicado |
| Aprobación manual | Verificada: las filas del 20/11 quedaron `approved` y se leen con anon; la exclusión del ID propio también se comprobó en vivo |

Evidencia de las filas creadas: el `POST` a `rest/v1/pieces` devolvió 201 para
la imagen y para el audio, con `status: "pending"` y el `sha256` calculado en el
navegador. La anon key no puede leerlas, así que su contenido solo se comprueba
en el dashboard.

### Paso 7 (22/11/2026)

Navegador: Chromium del entorno de desarrollo, servidor estático local. Los
clips se generaron en el mismo navegador con `MediaRecorder` (WebM VP8 y MP4
H.264) y se procesaron por el flujo real de donación, sin tocar Supabase.

| Prueba | Resultado |
|---|---|
| Firma binaria | WebM (EBML) y MP4 (`ftyp` genérico) → `video`; M4A (`ftyp M4A`) → `audio`; texto → `null` |
| WebM de 320×240 / 1,3 s | `kind: video`, MIME `video/webm`, extensión `webm`, duración 1.306 ms, media HSL y paleta de 4 colores; SHA-256 calculado; el nombre del archivo no aparece en el resultado |
| MP4 de 320×240 / 1,0 s | Mismo análisis por el camino MP4: `kind: video`, MIME `video/mp4`, extensión `mp4`, duración 1.014 ms, media HSL válida |
| Límite de duración | Con `maxSeconds: 0.5` sobre un clip de 1,3 s, el análisis falla con `code: duration` |
| Límite de tamaño | Un MP4 de 21 MB falla antes de decodificar con `code: size`; no se sube ni se calcula hash |
| Selección | Con 8 imágenes del seed y 3 videos de prueba, entran 10 piezas y exactamente 2 videos; el resto sigue siendo visual |
| Render en el campo | `<video>` mudo, en loop y `playsinline`; `readyState 4`, reproducción activa con la pieza visible; etiqueta accesible «abrir fragmento en movimiento 5 de 10» |
| Lente de video | Se abre con controles nativos, arranca muda y en loop; el video del campo queda pausado mientras la lente está abierta |
| Cierre de la lente | El `src` del video ampliado se libera, la lente se oculta y el video del campo reanuda |
| Movimiento reducido | El video del campo queda pausado (cuadro disponible), 0 glitches; la lente también arranca pausada y ofrece los controles para reproducir a mano |
| Audio donado | El video nunca se desmutea ni se conecta al motor de audio; las capas sonoras siguen sonando aparte |
| Consola | Sin errores en el análisis, el render, la lente y el cierre |

La subida real de un video a Storage **no se pudo completar**: el bucket `pozo`
del proyecto todavía tiene el límite de 12 MB y solo admite MIME de imagen y
audio. El SQL actualizado está en `supabase/storage.sql` (20 MB y
`video/mp4`/`video/webm`), pero hay que ejecutarlo desde el dashboard o con una
clave de servicio. Hasta entonces, la donación de video falla en el paso de
subida con el mensaje genérico de conexión y no crea fila.

### Revisión del campo fusionado (24–25/11/2026)

Navegador: Chromium del entorno de desarrollo, servidor estático local. La
prueba visual aislada (`_preview-fusion.*`) se usó para comparar variantes y se
retiró al cerrar el cambio.

| Prueba | Resultado |
|---|---|
| Escritorio | 8 parches visuales + 2 audios; las 8 máscaras de cuatro degradés están activas y el `clip-path` queda en `none`; opacidad 1; blur de imagen ≤ 0,9 px; sin errores de consola |
| Composición | Partición irregular sin filas ni columnas; parches de tamaños, ángulos y desvanecidos distintos; cada pieza entra una sola vez y el reparto evita tonos casi iguales entre vecinos |
| Lente de imagen | Abre desde el área central del parche, cierra con `Esc` y devuelve el foco; la imagen ampliada conserva su `src` |
| Lente de audio | Abre el orbe y la envolvente; al cerrar vuelve la mezcla y el foco |
| Toque en el borde difuso | El borde no captura: el clic pasa al parche vecino o al campo, porque el `figure` tiene `pointer-events: none` y solo el área central (`.piece__hit`) recibe el toque |
| Móvil (iframe 390×844) | 5 parches + 2 audios, 7 piezas; los 5 parches tienen área de toque; sin overflow de la obra. El único error fue el script inline del wrapper de prueba, bloqueado por la CSP del proyecto |
| Movimiento | La deriva por parche está apagada para no abrir las costuras; video, glitch y lente siguen funcionando. Con `prefers-reduced-motion` no hay animación de campo |
| Aprobación | El usuario revisó la captura del campo fusionado y respondió «está mejor así»; no se hicieron más cambios visuales después de esa aprobación |

El paquete de deploy `pozodelclima-netlify-2026-11-25-sin-seed.zip` (40 archivos,
81.389 B, SHA-256
`65E945B1F458977027ED1234026B6CDAD0F634E016BFF5539E0729489EB5B9F2`) reemplaza al
paquete «directo»: quita la portada y «acerca de», elimina el seed visual, deja
el audio sin gráficos y corrige las zonas oscuras del patchwork. Se sirvió en
local en el puerto 8001: entró con 4 parches aprobados, 0 piezas de audio
visibles y sin errores de consola. La página publicada en Netlify sigue con la
versión del Paso 7 hasta subir este paquete. La deuda de Storage para video sigue
igual. El respaldo es `pozodelclima-2026-11-25-sin-seed.zip` (con este documento;
su hash cambia cada vez que se actualiza `ESTADO.md`).

---

## 5. Cambios hechos en esta sesión

- `index.html`, `css/ui.css`: el título de portada se anunciaba tres veces a
  lectores de pantalla porque las capas de glitch usaban
  `content: attr(data-text)`. Se pasó a dos `<span>` con `aria-hidden="true"`
  dentro del `h1`. La primera pasada dejó el HTML nuevo pero el CSS viejo: los
  spans se veían como tres títulos apilados. Se completó el cambio con reglas
  `.title__slice` (posición absoluta, `clip-path` y las animaciones existentes)
  y se eliminaron los pseudo-elementos. Ahora el título ocupa una línea.
- `js/ui/location.js`, `js/ui/lens.js`, `js/ui/about.js`: el foco se devuelve
  **antes** de ocultar el overlay y poner `aria-hidden`. Antes Chromium
  bloqueaba el `aria-hidden` del panel de ubicación («Blocked aria-hidden on an
  element because its descendant retained focus», con foco en
  `#location-skip`).
- `serve.ps1`: el chequeo de ruta ahora compara con el separador final (no
  acepta una carpeta hermana con el mismo prefijo) y el listener atiende
  también `http://127.0.0.1:8000` además de `localhost`.
- **Paso 3 — audio donado:**
  - `js/seed/audio.js`: 3 texturas deterministas de 12 s renderizadas con
    `OfflineAudioContext` (drone, granos y grilla de clicks), codificadas a WAV
    PCM y entregadas como `blob:` igual que una donación.
  - `js/analysis/fft.js` y `js/analysis/audio.js`: FFT radix-2, ventana de Hann,
    RMS, pico, centroide, planitud, ZCR y envolvente por tramos. El color de
    cada audio sale del espectro.
  - `js/audio/engine.js`: grafo buffer → gain (fade) → filtro → waveshaper
    opcional → paneo → master → analizador → salida. `playbackRate` 0.85–1.15,
    filtro y crush derivados del perfil, mute, solo de lente y pausa al ocultar
    la pestaña.
  - `js/composition/select.js`: selección de 1–2 audios por afinidad
    (centroide, planitud y, con poco peso, RMS). `layout.js`, `gallery.js`,
    `lens.js`, `entry.js`, `main.js`, `state.js` y `debug.js` incorporan el
    audio, la lente sonora y los datos internos.
  - `css/collage.css` y `css/ui.css`: waveforms de campo, orbe y envolvente de
    la lente, botón de sonido y pausa de animaciones con la pestaña oculta.
  - Error detectado y corregido durante la verificación: al hacer opcional el
    waveshaper, el nodo de paneo quedó sin conectar al master y todo sonaba en
    silencio aunque las capas existieran. Se vio con el nivel RMS del analizador
    en debug; se agregó `pan.connect(master)` y se volvió a medir.
- **Paso 4 — Supabase (lectura compartida):**
  - `supabase/schema.sql`: tabla `pieces` con `kind`, `status`, ruta, MIME,
    bytes, dimensiones, duración, `sha256` único, `features` JSONB, fechas y
    checks. Índices para aprobadas y rutas. Trigger que completa `approved_at`.
    RLS: `anon` solo lee aprobadas y solo inserta pendientes; sin update ni
    delete. El tipo `video` se integró en el Paso 7 (ver más abajo).
  - `supabase/storage.sql`: bucket privado `pozo` (12 MB y MIME de imagen y
    audio en ese momento; el Paso 7 lo lleva a 20 MB y agrega video), política
    de subida anónima con nombre `uuid.ext` y lectura solo de objetos aprobados
    mediante `pozo_is_approved_object()` (`security definer`).
  - `js/supabase/client.js`: importa `@supabase/supabase-js@2.119.1` desde
    jsDelivr con versión exacta; sin sesiones persistidas; si el CDN o la
    configuración fallan, devuelve `null` y no rompe la entrada.
  - `js/supabase/pieces.js`: consulta solo `status = approved`, firma URLs en
    lote (1 h), las cachea en memoria, renueva antes de vencer (cada 5 min y al
    volver a la pestaña) y normaliza las features de la base. También une seed +
    aprobadas, descarta duplicados y excluye los IDs propios.
  - `js/storage/local.js`: registro `pozo.donations` y exclusión de los IDs
    propios (el Paso 5 lo completó con cuota y huérfanas).
  - `js/config.js`, `js/main.js`, `js/state.js` y `js/ui/debug.js`: configuración
    del proyecto, carga en paralelo con el seed, merge antes de seleccionar,
    estado remoto y líneas de debug (estado, aprobadas, URLs, SDK, propias).
  - `js/render/gallery.js`: las imágenes remotas usan `referrerPolicy` sin
    referente y reintentan una vez si una URL firmada vence durante la visita.
  - Verificación simulada: consulta y firmas con `fetch` interceptado, caché de
    URLs, renovación con reloj adelantado, timeout de 5 s, merge con IDs propios,
    render de una imagen remota y de una waveform. Los 8 mocks siguen igual y
    sin errores de consola. La prueba contra el proyecto real llegó el 19/11
    (fila de arriba).
- **Paso 5 — donación, análisis y aprobación:**
  - `js/analysis/file.js` y `js/analysis/audio-worker.js`: firma binaria de
    JPEG/PNG/WebP/MP3/OGG/WAV/M4A (no por extensión), decodificación con
    `createImageBitmap` y orientación EXIF, recompresión a WebP de 1600 px al
    0,82 sobre fondo de materia, análisis de color y features de audio en un
    worker con los canales transferidos. Si el worker falla, cae al hilo
    principal; el audio no se transcodifica.
  - `js/upload/process.js`: límites de 8 MB y 12 MB, 80 megapíxeles, 90 s de
    audio, timeouts, SHA-256 con `crypto.subtle` y rechazo temprano de hashes
    aprobados. Los mensajes son claros y no incluyen el nombre del archivo.
  - `js/upload/donate.js`: genera el UUID en el navegador, sube el blob a
    `pozo` con `upsert: false`, inserta la fila `pending` **sin** `.select()`
    (anon no puede leerla) y guarda `{ id, path, at }`. Si falla el insert,
    registra la ruta en `pozo.orphans` para limpieza manual; el 409 del
    duplicado se traduce a un mensaje específico.
  - `js/storage/local.js`: registro de donaciones, cuota móvil de 3 por 24 h y
    lista de huérfanas; tolera `localStorage` roto o lleno sin romper el flujo.
  - `js/ui/donate.js` y `js/ui/notice.js`: overlay con aviso de siete puntos,
    nota de metadatos, checkbox obligatorio, estado `aria-live`, trampa de foco,
    cierre con Esc, comprobante copiable y enlace a la página de contacto. El
    botón recién aparece al entrar, para no competir con la portada.
  - `js/supabase/pieces.js`: `getApprovedHashes()` expone los hashes de las
    aprobadas cargadas en la visita para el rechazo temprano.
  - `js/config.js`, `js/main.js`, `js/state.js` y `js/ui/debug.js`: límites de
    donación, inicialización del overlay, estado de la donación, cuota, hash,
    ID y huérfanas en el panel de debug. La donación no dispara `paint()` ni
    toca `state.selected`.
  - `contacto.html` y `css/donate.css`: formulario de Netlify con código,
    motivo, mensaje, email opcional y honeypot; en local muestra el aviso y no
    envía nada. La página comparte la estética del pozo.
  - Sin errores de aplicación detectados en la verificación. El único incidente
    fue un script de prueba mal formado en la consola del navegador, ajeno al
    código de la obra.
- **Paso 7 — video opcional (con aprobación del usuario):**
  - `js/analysis/video.js`: crea un `<video>` mudo fuera del DOM, valida la
    pista y la duración, resuelve la duración de WebM de `MediaRecorder`, busca
    un fotograma temprano y lo dibuja en un canvas de hasta 720 px para
    analizarlo con `analyzeCanvas` (mismo pipeline HSL/k-means que las
    imágenes). Si el contenedor MP4 no tiene pista de video, lanza
    `code = 'notvideo'` para reintentar como M4A.
  - `js/analysis/file.js`: firma binaria de WebM (EBML) y MP4 (`ftyp`), con
    M4A separado por marca. `isVideoMime()` y los MIME de video quedaron
    integrados a la detección por contenido.
  - `js/upload/process.js`: límite de 20 MB y 30 s, MIME `video/mp4` y
    `video/webm`, extensión `.mp4`/`.webm`, clamp de dimensiones a 8000 px y
    mensajes de tipo, tamaño y duración que incluyen video.
  - `js/upload/donate.js`, `js/supabase/pieces.js`, `js/composition/select.js`:
    la fila `pending` guarda dimensiones y duración del video; la lectura
    aprobada normaliza sus features como las de una imagen; la selección 80/20
    acepta videos con un tope de 2 por composición (`CONFIG.composition.maxVideos`).
  - `js/render/video.js`: `<video>` sin controles, mudo, en loop y
    `playsinline`; se reproduce solo con `IntersectionObserver`, se pausa al
    ocultar la pestaña o abrir la lente y se reanuda al cerrarla. Reintenta una
    vez si una URL firmada vence. En movimiento reducido queda en pausa.
  - `js/render/gallery.js`, `js/render/glitch.js`, `css/collage.css`: la pieza
    de video reutiliza el marco, los filtros de fermentación, el glitch por
    franjas y la etiqueta ordinal; no muestra controles ni metadatos.
  - `js/ui/lens.js`, `css/ui.css`: la lente suma un `<video>` con controles
    nativos, mudo y en loop; al abrir pausa el campo y al cerrar libera el `src`
    y devuelve el foco. La trampa de foco incluye el video con controles.
  - `js/ui/donate.js`, `js/ui/notice.js`, `js/config.js`, `js/ui/debug.js`: la
    aceptación de archivos, los límites visibles, la nota de metadatos y el
    panel de debug mencionan video; el aviso aclara que el video se reproduce
    sin sonido y que no se recomprime.
  - `supabase/storage.sql` y `supabase/schema.sql`: bucket de 20 MB con MIME de
    video y política de subida que acepta `.mp4`/`.webm`; comentarios del schema
    actualizados. **El bucket real todavía no tiene estos cambios.**
  - Ajustes detectados durante la QA: el `preload` del video del campo quedó en
    `auto` para que el primer cuadro esté disponible aun sin reproducción (caso
    de movimiento reducido); la suspensión de la lente ahora sobrevive a un
    re-render por resize; las dimensiones del video se limitan a 8000 px para no
    chocar con el check del schema. El único bloqueo de la QA fue del arnés
    (temporizadores acelerados en una pestaña sin foco), no de la obra.

El clima sigue siendo invisible: el audio no muestra nombres ni estados, solo
materia sonora. No hay sonidos de lluvia, viento ni truenos. Las piezas
compartidas tampoco muestran autor, título, nombre de archivo ni metadatos: solo
entran al pozo si están aprobadas. El flujo de donación tampoco muestra el
nombre original ni los metadatos del archivo.

---

## 6. Comportamiento que no se debe romper

- El clima nunca se nombra ni se muestra en la UI. Solo en `?debug=1`.
- No hay autoría, créditos, títulos por pieza, nombres de archivo ni metadatos
  visibles.
- La composición se genera una vez por entrada y queda fija durante la visita.
  No hay «revolver», polling ni recomposición a mitad de visita.
- Una donación nunca altera la composición actual. Solo puede entrar en una
  próxima visita, después de la aprobación manual.
- Las piezas propias guardadas en `pozo.donations` se excluyen de la selección.
- El comprobante es el único identificador de una donación: no hay nombre,
  autoría, título ni metadatos visibles.
- Los videos se reproducen mudos y en loop, sin audio propio, y solo mientras
  están visibles; al abrir la lente, ocultar la pestaña o pedir movimiento
  reducido se pausan. Nunca se conectan al motor de audio donado.
- Como máximo entran 2 videos por composición. El resto del campo sigue siendo
  imagen.
- El audio no tiene representación visual: no hay orbes, envolventes ni lente de
  audio. Solo suena y se silencia con el botón de mute.
- Si el clima falla, la obra sigue con perfil neutro. Si Supabase falla o no hay
  piezas aprobadas, el campo muestra «el pozo está quieto» y el audio de
  respaldo sigue disponible.
- Sin scroll: el campo ocupa el viewport.
- Licencia CC0 para obra, donaciones y código.
- Sin frameworks, sin build, sin npm y sin servidor propio.

---

## 7. Deuda conocida y límites

- En móvil el campo muestra hasta 5 parches visuales; la partición irregular
  cubre el viewport sin la concentración en bordes de la dispersión anterior.
  Verificado con un viewport real de 390×844 en Chrome. Con menos aprobadas, el
  patchwork usa las que haya y reparte el plano entre ellas.
- `js/ui/location.js` da de baja su listener de `document` al resolver y el
  primer `Esc` limpia la búsqueda de ciudad; el segundo entra con Buenos Aires.
  Verificado en vivo.
- El seed de audio renderiza 3 archivos de 12 s al cargar (~1,2 s y ~3 MB de
  WAV en memoria). Se genera antes de pintar; hay un límite de 12 s para que un
  navegador sin salida de audio no bloquee la carga. Si molesta en móvil,
  conviene renderizar solo 1–2 texturas o hacerlo perezoso.
- Los `blob:` de audio del seed se revocan al salir de la página (salvo que el
  navegador la conserve en el historial).
- Con solo 3 texturas, dos capas pueden ser casi la misma familia (drone +
  granos). La variedad real llega con los audios aprobados del Paso 4/5.
- La pausa al ocultar la pestaña se verificó simulando `visibilitychange`; el
  paso a segundo plano real del sistema operativo queda para la prueba manual.
- No se pudo escuchar la mezcla en este entorno (sin salida de audio): se midió
  el nivel RMS del analizador y se verificó que la ganancia sube desde 0 sin
  saltos. Falta la escucha crítica en Chrome, Safari e iOS.
- El arranque de audio en iOS depende del primer gesto (`pointerdown` o
  `keydown`); no se probó en un dispositivo real.
- El analizador del motor se usa para el nivel de debug; todavía no modula la
  visualización (el orbe es CSS).
- Las dos pruebas opcionales del Paso 4 quedaron cerradas con la donación real:
  firmar un objeto `pending` devuelve 404 y borrar con anon devuelve 403. El
  listado de Storage muestra solo los objetos aprobados: sus nombres son
  públicos por diseño, pero conviene tenerlo presente.
- El usuario confirmó la limpieza de las filas y objetos de prueba del Paso 5.
  La lectura anónima posterior (22/11/2026) devuelve 5 filas aprobadas:
  `a32c4ceb-eb52-47fb-85b2-23cb7fe75dbc` (imagen de 3024×4032),
  `64d3e2b5-194b-476e-b728-e4d9a805c279` (imagen WebP de 14.934 B),
  `569b872f-6faf-4fdd-b1ee-8d31b39acd1b` (audio WAV de 264.644 B),
  `b5cd53dc-5877-4dae-8ae3-746e140b4ccd` y
  `5dc4d0d2-c260-41db-a48f-e57d28aa354a` (imágenes del 21/11). Son material de
  prueba: revisarlas y borrar del dashboard las que no deban quedar en la obra,
  junto con sus objetos de Storage. También queda el objeto huérfano
  `c196408a-4776-41cc-b2f3-5a4f40a75614.wav`, subido por la prueba de duplicado:
  no tiene fila y anon no puede borrarlo. Después de verificar se vaciaron
  `pozo.donations` y `pozo.orphans` en el navegador de prueba.
- El duplicado se detecta contra los hashes aprobados. Si el archivo repetido
  todavía está `pending`, el rechazo llega por el índice único del servidor
  (409) después de subir el objeto: queda huérfano y se limpia a mano. Se acepta
  por ahora (riesgo previsto en el plan); si molesta, guardar también los hashes
  de las donaciones locales.
- El navegador registra un error de red 409 en consola al probar un duplicado.
  Es el log del request rechazado, no una excepción de la aplicación.
- La cuota es local y evitable con incógnito o borrando `localStorage`; está
  aceptado y documentado. El servidor no limita por visitante.
- Los audios y videos se suben sin transcodificar: pueden conservar metadatos.
  En el video también se conserva la pista de audio original, aunque la obra
  nunca la reproduce (el elemento está siempre mudo). El aviso lo dice y no se
  promete limpieza. Las imágenes pierden EXIF y GPS al recomprimirse a WebP.
- La aprobación manual de filas `pending` ya se comprobó: las dos filas del
  20/11 figuran como `approved` y se leen con anon. La exclusión del ID propio
  también se verificó en vivo.
- La lectura compartida se espera antes de pintar (timeout de 5 s). Si Supabase
  está pausado, el estado de carga puede tardar ese tiempo de más. Si molesta,
  mover la consulta a un segundo plano y componer solo con lo que llegó.
- Las features de una fila pueden venir vacías si el admin inserta una prueba a
  mano. La pieza igual aparece, pero con perfil de audio incompleto: el flujo de
  donación ya calcula las features, pero una fila manual no. Conviene
  completarlas al aprobar.
- Se piden como máximo 60 aprobadas y se firman en lotes de 100. El caché de
  URLs no se purga: con muchas piezas conviene limitarlo o usar un Map por
  visita.
- El SDK se carga por CDN con versión fijada, pero un `import()` dinámico no
  permite `integrity`: si jsDelivr cambia o cae, se vuelve al seed de audio y el
  campo queda vacío. El CSP ya permite ese origen.
- El cliente descarta filas `pending`/`rejected` aunque la API las devuelva, pero
  RLS sigue siendo la defensa real: una URL firmada de un pendiente debe fallar
  igual. Revisar las políticas antes de publicar.
- Con muchas donaciones, 1–2 capas de audio hacen que la mayoría de los audios
  aprobados nunca suene en una visita. Es parte del diseño, pero conviene
  verificarlo con un pool grande.
- La renovación de URLs actualiza `piece.src`; el próximo `paint()` o un error
  de imagen lo aprovecha. Una imagen ya cargada no se recarga hasta el resize o
  la próxima entrada.
- El bucket real `pozo` todavía no acepta `video`: mantiene el límite de 12 MB
  y solo los MIME de imagen y audio. Hay que ejecutar `supabase/storage.sql`
  desde el dashboard (o con una clave de servicio) para habilitar 20 MB y
  `video/mp4`/`video/webm`; sin eso, la subida real de video falla. El análisis,
  la fila `pending`, el render y la lente ya están implementados y probados en
  local.
- El video no se recomprime ni se le quita la pista de audio: se sube tal cual y
  se reproduce mudo. Un archivo de 20 MB tarda en descargarse; son como máximo 2
  por composición y el `preload` es `auto` para que el primer cuadro exista
  también con movimiento reducido. Si el peso molesta en móvil, conviene bajar
  el límite o usar pósteres de menor resolución.
- El póster se analiza con un solo fotograma temprano (10 % de la duración, con
  tope de 2 s). Un video con cambio fuerte de color puede quedar representado
  por ese instante; alcanza para el pipeline actual, pero no describe el clip
  completo.
- El resize vuelve a montar los videos (nuevo `paint()`), así que la
  reproducción vuelve al inicio. No cambia la selección ni la composición.
- El deploy en Netlify y el envío real del formulario quedaron confirmados por
  el usuario el 22/11/2026. La CSP, las cabeceras y `netlify.toml` siguen
  probados en local; el host de Supabase está fijado a mano, así que hay que
  revisarlo si cambia el proyecto.
- La superposición del collage hace que Lighthouse marque `target-size` en
  algunas composiciones (accesibilidad 0.96 en lugar de 100). Es intencional:
  el fragmento visible de arriba recibe el toque y el teclado recorre todos los
  fragmentos con un nombre ordinal. Corregirlo exigiría separar las piezas y
  romper el lenguaje visual.
- La QA final solo se completó en Chrome/Chromium (live y headless). Firefox,
  Safari, iOS Safari y Android Chrome no están disponibles en este entorno: hay
  que probar en dispositivos reales antes de publicar. Los filtros SVG
  (`feTurbulence` + `feDisplacementMap`), el grano a pantalla completa y la
  reproducción de MP4/WebM en iOS son los puntos de mayor riesgo.
- El glitch y la deriva se apagan con `prefers-reduced-motion`; se verificó con
  `--force-prefers-reduced-motion` en Chrome headless (0 glitches, animación
  `none`), no con la preferencia del sistema operativo de un dispositivo real.
- El grano SVG de pantalla completa se oculta en móvil, pero falta medir su
  costo real en un teléfono de gama baja; si molesta, bajarlo a un PNG repetido
  o quitarlo.
- La pieza aprobada de prueba ya no se puede borrar con anon. Queda visible en
  el campo hasta que se limpie el proyecto en el dashboard.

---

## 8. Paso 6 — pulido, rendimiento, accesibilidad y despliegue

El **Paso 6 quedó implementado, verificado y publicado**. El usuario confirmó el
22/11/2026 el deploy en Netlify, el envío real del formulario de contacto, la
prueba en varios navegadores y la limpieza de filas y objetos de prueba en
Supabase.

Lo que se agregó:

- `js/render/svg-filters.js`: filtros de fermentación con `feTurbulence` y
  `feDisplacementMap`, más un grano SVG de pantalla completa. Se aplican a un
  máximo de 5 piezas (3 en móvil), nunca a todas, y el grano se oculta en móvil.
- `js/render/glitch.js`: franjas de glitch con la misma imagen como fondo
  (sin clonar archivos), dos bandas por pieza, máximo 6 piezas y apagado total
  con `prefers-reduced-motion`.
- `js/composition/decay.js` y `js/render/gallery.js`: la fermentación ahora
  decide tinte, pixelado, glitch, intensidad y duración; las piezas entran con
  una transición de revelado escalonada.
- `css/collage.css`, `css/ui.css`, `css/donate.css`, `css/base.css`: glitch,
  grano, revelado, foco visible, controles simbólicos (`?`, `+`, `◍`/`◌`),
  áreas seguras (`env(safe-area-inset-*)`), sin scroll, `overscroll-behavior` y
  reglas de movimiento reducido.
- `js/audio/engine.js`: mute persistente en `sessionStorage`, tope de 6 buffers
  decodificados y pausa al ocultar la pestaña (ya existente).
- `js/ui/location.js`: el listener de `document` se da de baja al resolver y el
  primer `Esc` limpia la búsqueda de ciudad.
- `js/main.js`: timeout de 12 s para el seed de audio, liberación de object URLs
  al salir, controles del campo y arranque de los filtros SVG.
- `contacto.html` + `js/contact.js`: el script inline pasó a un módulo propio
  para que la CSP no necesite `unsafe-inline` en `script-src`.
- `netlify.toml`: publicación de la raíz sin build, CSP, `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`,
  `Cross-Origin-Opener-Policy` y caché de HTML/CSS/JS.
- `serve.ps1`: las mismas cabeceras en local (con `frame-ancestors 'self'` y sin
  `upgrade-insecure-requests`) para poder probar la CSP sin deploy.

Verificación en vivo (Chrome y Edge, 20–22/11/2026):

- La portada entra, el campo se compone con las piezas del seed y las aprobadas
  disponibles (9–14 piezas en las pruebas), sin overflow ni scroll.
- Filtros SVG, glitches y grano presentes y dosificados; consola sin errores ni
  warnings.
- `?` abre «acerca de» con foco atrapado, `Esc` cierra y devuelve el foco;
  `+` abre el aviso de 7 puntos; la lente atrapa el foco y devuelve el foco;
  los controles externos quedan `inert` mientras hay un diálogo.
- El mute cambia a `◌`, guarda `pozo.muted=1` y sobrevive a una recarga.
- Con `--force-prefers-reduced-motion`: `reduced:true`, 0 glitches, animación
  `none`, la fermentación estática se conserva.
- Viewport real de 390×844: 5 piezas (60 % del pool), sin overflow, título y
  botones dentro del ancho, controles en las esquinas seguras.
- La CSP local permite el SDK de jsDelivr, Supabase, Open-Meteo y el worker de
  audio; no hay violaciones en consola.
- Rendimiento: no hay bucle `requestAnimationFrame` ni canvas de pantalla
  completa. Las animaciones son CSS y el navegador las detiene en segundo plano;
  el audio se pausa con `visibilitychange`. El DPR no multiplica el costo porque
  el seed se rasteriza una vez a 1000 px y se muestra como `<img>`, sin recrear
  el canvas a `devicePixelRatio`.
- Los 8 `?mock=` (`clear`, `cloud`, `rain`, `storm`, `fog`, `snow`, `night`,
  `heat`) abren el campo sin errores de consola, sin overflow y con 10–14
  piezas.
- Fallos simulados: con Supabase mapeado a `127.0.0.1` el campo sigue con el
  seed y el debug marca `error · 0 aprobadas`; con Open-Meteo caído el perfil
  cae a `neutral`; con geolocalización denegada aparece la búsqueda de ciudad y
  «seguir sin ubicación» entra con Buenos Aires y Open-Meteo real.
- Edge headless (Chromium) renderiza el campo y el modo de movimiento reducido
  sin overflow ni recortes visibles. Es la segunda implementación de navegador
  probada, no Safari.
- El paquete de deploy `pozodelclima-netlify-2026-11-22.zip` (41 archivos,
  78.106 B) se sirvió en local en el puerto 8001 y se verificó: campo con 14
  piezas en la prueba (12 imágenes y 2 audios, incluidas las 5 aprobadas),
  formulario de contacto detectado y sin errores de consola. Ese paquete es el
  que se publicó como v1.
- El paquete actualizado `pozodelclima-netlify-2026-11-22-paso7.zip` (43
  archivos, 83.865 B, SHA-256 `1F542EE7DD8E066B2F915BDA0F586AA5D2117F9DF14F2B859CB0CD6D8132E20C`)
  agrega `analysis/video.js` y `render/video.js`; está generado fuera del
  proyecto y pendiente de publicar.
- Lighthouse: 100 en buenas prácticas y SEO en portada, contacto y overlay;
  accesibilidad 100 en composiciones sin solapamiento y 0.96 cuando dos
  fragmentos se superponen. `target-size` marca la superposición intencional
  del collage; el fragmento visible de arriba es el que recibe el toque y el
  teclado recorre todos con nombres ordinales («abrir fragmento 3 de 11»).
  Se documenta como excepción esencial del lenguaje visual, no como fallo de
  navegación.

Cierre confirmado (22/11/2026):

- deploy en Netlify con el paquete de la v1 y envío real del formulario de
  contacto;
- prueba en varios navegadores y limpieza de las filas y objetos de prueba del
  Paso 5 en Supabase.

Pendiente antes de una próxima publicación:

- ejecutar el SQL de Storage y probar la subida real de video (sección 7);
- completar la QA de video en Firefox, Safari, iOS Safari y Android Chrome;
- revisar la CSP en el dominio final (el host de Supabase está fijado a mano) y
  las filas aprobadas que queden en el proyecto.

---

## 9. Configuración externa pendiente

- **Open-Meteo**: ya en uso, sin clave. No se guardan coordenadas.
- **Supabase (Pasos 4, 5 y 7)**: proyecto `ajgwlejmyrlfsgniwzhe` en uso, con
  `supabase/schema.sql` ejecutado y la URL + clave pública en `js/config.js`.
  Bucket privado `pozo` con subida anónima `uuid.ext`, lectura solo de aprobadas
  y sin update/delete para anon. Nunca `service_role` en el cliente. El schema ya
  acepta `video`; el bucket real sigue en 12 MB y sin MIME de video, así que hay
  que volver a ejecutar `supabase/storage.sql` (20 MB y `video/mp4`/`video/webm`)
  desde el dashboard. Si falta configuración o Supabase está pausado, el campo
  queda vacío con «el pozo está quieto», sigue el audio de respaldo y la
  donación avisa que no está disponible.
- **Netlify (Paso 6)**: la v1 está desplegada y el formulario real fue probado y
  confirmado por el usuario el 22/11/2026. `netlify.toml` publica la raíz sin
  build, con CSP y cabeceras de seguridad. El paquete más reciente es
  `pozodelclima-netlify-2026-11-25-sin-seed.zip` (40 archivos) y reemplaza al
  «directo» (`pozodelclima-netlify-2026-11-25-directo.zip`): está listo para
  arrastrarlo a Netlify cuando se quiera publicar la entrada directa, el acento
  verde musgo, el campo fusionado y la materia solo aprobada. No hay token de
  Netlify en este entorno. Las claves públicas viven en `js/config.js`; no hay
  variables de entorno.
- **Turnstile**: plan B documentado contra spam, no se implementa en la v1.

---

## 10. Registro de sesiones

- **2026-11-18** — Revisión del estado heredado tras una sesión interrumpida
  durante el Paso 2. Se verificó en navegador que el Paso 2 estaba completo;
  se corrigió el título duplicado en accesibilidad y se agregó esta bitácora.
  Próximo: aprobar y ejecutar el Paso 3.
- **2026-11-18** — Segunda revisión, ya en otra PC. Se levantó el proyecto con
  `serve.ps1` y se probaron los 8 mocks, Open-Meteo real, la lente, el panel de
  ubicación, el «acerca de» y Lighthouse (100/100/100), sin errores de consola.
  Se corrigieron tres cosas: el título triplicado en la portada (el CSS había
  quedado atrás), el orden del foco al cerrar overlays (warning de Chromium) y
  dos detalles de `serve.ps1`. Ver sección 5. El Paso 2 queda verificado de
  nuevo; el Paso 3 sigue pendiente de aprobación. Se guardó un respaldo del
  estado verificado en `C:\Users\outlet\Downloads\pozodelclima-paso2-2026-11-18.zip`
  (fuera de la carpeta del proyecto; la máquina no tenía git instalado).
- **2026-11-18** — Tercera sesión. El usuario aprobó el Paso 3. Se implementó el
  audio donado completo (seed offline, FFT y features, motor con fades, mute,
  pausa al ocultar, lente sonora, waveforms y debug). Se verificaron los 8
  mocks, el mute, el nivel RMS de las capas, la lente y el cierre con foco, sin
  errores de consola. Se corrigió un bug de conexión del paneo que dejaba todo
  en silencio. Próximo: aprobar el Paso 4. Respaldo del estado verificado en
  `C:\Users\outlet\Downloads\pozodelclima-paso3-2026-11-18.zip` (29 archivos,
  fuera de la carpeta del proyecto).
- **2026-11-18** — Cuarta sesión. El usuario aprobó el Paso 4. Se implementó la
  lectura compartida: SQL de tabla, RLS y Storage; cliente perezoso por CDN;
  consulta de aprobadas; URLs firmadas en lote con caché y renovación; merge con
  exclusión de IDs propios; debug y reintento de imágenes. Se verificó con la
  API interceptada (consulta, firmas, caché, renovación, timeout, merge,
  descarte de filas no aprobadas y render) y los 8 mocks siguen sin errores. No
  hay credenciales en esta máquina:
  falta crear el proyecto Supabase y hacer la prueba en vivo. Respaldo en
  `C:\Users\outlet\Downloads\pozodelclima-paso4-2026-11-18.zip`
  (fuera de la carpeta del proyecto).
- **2026-11-19** — Quinta sesión. Con la URL y la clave pública del proyecto
  `ajgwlejmyrlfsgniwzhe` se completó la verificación en vivo del Paso 4: 1 imagen
  aprobada firmada, descargada (HTTP 200) y renderizada; consulta solo de
  aprobadas; `update`/`delete` rechazados con `42501`; firma de una ruta no
  aprobada rechazada; renovación real de URL con reloj adelantado. Sin errores
  de consola. Se corrigió la documentación sobre el listado de Storage (los
  objetos aprobados sí se pueden listar) y se anotaron dos pruebas opcionales
  para el Paso 5. El Paso 4 queda cerrado; el Paso 5 sigue pendiente de
  aprobación. Respaldo verificado en
  `C:\Users\outlet\Downloads\pozodelclima-paso4-2026-11-19.zip`.
- **2026-11-19/20** — Sexta sesión. El usuario aprobó el Paso 5. Se implementó el
  flujo completo de donación (detección por contenido, recompresión WebP,
  features de audio en worker, SHA-256, cuota, subida, fila `pending`,
  comprobante, exclusión de propias y página de contacto) y se verificó en vivo
  contra Supabase con una imagen y un audio reales: ambos `POST` devolvieron 201
  y quedaron pendientes; se probaron los rechazos por tipo, tamaño, duración,
  duplicado y cuota; la anon key no pudo leer, firmar ni borrar los pendientes;
  el nombre del archivo no aparece; la composición no cambió; la exclusión del
  ID propio se comprobó con la imagen aprobada de prueba; Lighthouse dio
  100/100/100 en portada, contacto y overlay. No se detectaron errores de la
  aplicación. Quedan en Supabase las filas y objetos de prueba para borrar
  (sección 7) y la aprobación manual de una fila `pending` como comprobación
  final opcional. Se vaciaron `pozo.donations` y `pozo.orphans` del navegador.
  Próximo: aprobar el Paso 6. Respaldo en
  `C:\Users\outlet\Downloads\pozodelclima-paso5-2026-11-20.zip`
  (fuera de la carpeta del proyecto).
- **2026-11-20** — Séptima sesión. El usuario aprobó el Paso 6. Se implementó el
  lenguaje visual final (filtros SVG de fermentación, glitch por franjas,
  grano, revelado escalonado y transición de portada), los controles simbólicos
  accesibles, el mute persistente, el primer `Esc` en la búsqueda de ciudad, el
  límite de audio del seed, la liberación de object URLs, `js/contact.js` para
  evitar script inline y `netlify.toml` con CSP y cabeceras. Se probó en local
  con la CSP activa: sin errores de consola, worker permitido, Open-Meteo real y
  Supabase real. Lighthouse 100/100/100 en contacto y overlay; en el campo,
  100 en buenas prácticas y SEO y 0.96 de accesibilidad cuando el collage
  superpone dos fragmentos (`target-size`), con nombres ordinales por pieza.
  Se verificó móvil real de 390×844 (5 piezas, sin overflow) y movimiento reducido
  con Chrome headless (0 glitches, sin deriva). Queda pendiente el deploy en
  Netlify, la prueba real del formulario y la QA en Firefox/Safari/iOS/Android;
  también la limpieza de filas y objetos de prueba. Respaldo en
  `C:\Users\outlet\Downloads\pozodelclima-paso6-2026-11-20.zip`
  (fuera de la carpeta del proyecto).
- **2026-11-22** — Octava sesión. Se cerró la QA local posible del Paso 6: los
  8 `?mock=` abren el campo sin errores de consola ni overflow; Supabase caído,
  Open-Meteo caído y geolocalización denegada caen al seed, al perfil neutro o a
  la ciudad por defecto sin romper la entrada; Edge headless renderiza campo y
  movimiento reducido. Se generó y probó el paquete de deploy
  `pozodelclima-netlify-2026-11-22.zip` (41 archivos, sin documentación interna)
  en un servidor local aparte: campo con 14 piezas y formulario detectado. Se
  consultaron las filas aprobadas: hay 5, varias de prueba, para revisar antes
  de publicar. Sigue pendiente el deploy real en Netlify, el envío real del
  formulario y la QA en Firefox/Safari/iOS/Android. Respaldo del proyecto en
  `C:\Users\outlet\Downloads\pozodelclima-paso6-2026-11-22.zip`.
- **2026-11-22** — Novena sesión. El usuario confirmó el deploy en Netlify, el
  formulario real, la QA en varios navegadores y la limpieza de filas/objetos de
  prueba: el Paso 6 queda cerrado. Aprobó el Paso 7 y se implementó el video
  opcional completo: detección WebM/MP4, análisis de un fotograma póster,
  límites de 20 MB y 30 s, selección con tope de 2, `<video>` mudo en loop solo
  visible, pausa al abrir la lente o pasar a segundo plano, lente con controles,
  avisos y debug. Se verificó con WebM VP8 y MP4 H.264 generados en el navegador:
  análisis, selección, reproducción, lente, cierre, movimiento reducido y
  límites de tamaño/duración, sin errores de consola. No se pudo probar la
  subida real porque el bucket sigue en 12 MB y sin MIME de video; hay que
  ejecutar `supabase/storage.sql` en el dashboard. Se generó el paquete de deploy
  `pozodelclima-netlify-2026-11-22-paso7.zip` (43 archivos, 83.865 B, SHA-256
  `1F542EE7DD8E066B2F915BDA0F586AA5D2117F9DF14F2B859CB0CD6D8132E20C`) y el
  respaldo `pozodelclima-paso7-2026-11-22.zip` (48 archivos, con este estado),
  ambos fuera de la carpeta del proyecto.
- **2026-11-24/25** — Décima sesión. El usuario pidió que el campo se leyera como
  una sola imagen fusionada, tipo patchwork asimétrico, y aprobó la prueba
  visual. Se reemplazó la dispersión por una partición binaria irregular con 8
  parches en escritorio y 5 en móvil, máscaras de opacidad por lado, recortes
  ampliados con giro y foco propios, blends de color y un área de toque central
  que deja pasar el clic por el borde difuso. Se ajustó la selección para fijar
  la cantidad de parches sin perder el 80/20, se reforzó la fermentación de los
  parches y se apagó la deriva por pieza. Se verificó en Chromium: 8 + 2 piezas,
  lente de imagen y audio, teclado y devolución del foco, sin errores; móvil
  390×844 con 5 + 2. El usuario respondió «está mejor así». Después pidió
  reemplazar el texto de donación: el título quedó «Donar materia», el aviso
  pasó a tres párrafos (CC0 y baja, material propio, metadatos) y se quitó la
  lista numerada; se verificó en escritorio y en móvil 390×844, sin overflow ni
  errores de consola. Se generó y probó el paquete
  `pozodelclima-netlify-2026-11-24-patchwork.zip` (43 archivos, 87.034 B) con
  ese texto y el respaldo `pozodelclima-2026-11-24-patchwork.zip`; los dos
  quedan fuera de la carpeta del proyecto. Se borraron las pruebas visuales
  temporales; la copia suelta `pozodelclima.zip` de la raíz sigue ahí, pero no
  es el respaldo de esta sesión. Queda pendiente publicar el paquete nuevo y,
  todavía, ejecutar `supabase/storage.sql` para habilitar la subida real de
  video.
- **2026-11-25** — Undécima sesión. El usuario pidió simplificar la entrada:
  quitar la portada y el overlay «acerca de», entrar directo al pozo, actualizar
  el texto de ubicación y cambiar el lima por verde musgo. Se eliminaron
  `#entry`, `#about`, `js/ui/entry.js`, `js/ui/about.js` y sus estilos; quedó un
  `h1` visualmente oculto y el estado de carga «el pozo se está llenando…». El
  panel de ubicación abre primero, con el copy nuevo y los botones «usar mi
  ubicación», «elegir ciudad» y «seguir sin ubicación». El audio se desbloquea
  con el primer `pointerdown`/`keydown`. `--acid` pasó a `#8a9a5b` junto con los
  RGBA y favicons que repetían el lima.

  Después preguntó por qué seguían apareciendo las imágenes procedurales del
  seed y pidió sacarlas. Se eliminó `js/seed/images.js` y el seed visual completo:
  el campo se compone solo con las aprobadas de Supabase (en la base había 3
  imágenes, 1 video y 2 audios aprobados; el resto de las subidas no estaba
  `approved`). También pidió que el audio no muestre su gráfico: los audios ya no
  entran al patchwork, no hay orbes ni envolventes y solo suenan como capas
  invisibles. Además se corrigieron las zonas oscuras: los parches pasaron a
  `mix-blend-mode: normal` (un `soft-light` sobre negro tapaba el archivo) y la
  máscara de fusión conserva más opacidad en los bordes.

  Verificado en Chromium: entrada directa, 4 parches (3 imágenes + 1 video), 0
  piezas de audio visibles, 0 `data:` del seed, lente, teclado, `Esc`, donación,
  móvil 390×844 sin overflow, estado vacío «el pozo está quieto» y Lighthouse
  100/100/100. Se generó y probó el deploy
  `pozodelclima-netlify-2026-11-25-sin-seed.zip` (40 archivos, 81.389 B) y el
  respaldo `pozodelclima-2026-11-25-sin-seed.zip`. Sigue pendiente publicar en
  Netlify y ejecutar `supabase/storage.sql`.
