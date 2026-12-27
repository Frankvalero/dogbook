# DogBook

Web estática en español, publicada con GitHub Pages desde la rama principal. No hay servidor, compilación ni dependencias que instalar: lo que está en el repositorio es lo que se publica.

- `index.html`: portada. Muestra `robot.html` en un iframe y le habla con `postMessage`.
- `estudio.html`: editor 3D completo (WebGL2 propio), bóveda PDM y guía de uso.
- `robot.html`: copia del editor en «modo portada». Se diferencia de `estudio.html` en el bloque CSS «modo portada», el enlace de la marca, la etiqueta `noindex` y el bloque JS final. No carga el agente.
- `agente.js`: agente IA. Usa variables globales del editor (`parts`, `edit`, `clean`, `mkPart`, `modelBox`, `MATS`, `JOINTS`…); si cambias una, revisa este archivo.
- `anthropic-sdk.js`: SDK oficial `@anthropic-ai/sdk` empaquetado con esbuild (`--bundle --minify --format=iife --global-name=AnthropicSDK`). No lo leas ni lo edites.

## Reglas

- Los archivos HTML tienen líneas muy largas: busca con grep y lee solo el tramo que necesites.
- Un cambio en el motor 3D, las piezas, las animaciones o la simulación debe hacerse igual en `estudio.html` y `robot.html`. Lo que es solo de la interfaz del editor va en `estudio.html`.
- Toda edición de piezas pasa por `edit()`, que controla el bloqueo, «Deshacer» y el borrador. Los datos externos pasan por `clean()`.
- Los proyectos de la gente están en `localStorage` (`dogbook_pdm_v2`): no cambies ese formato sin conservar los datos existentes.
- Si añades un tipo de pieza, material o articulación, descríbelo también en las instrucciones `SISTEMA` de `agente.js`.
- Si añades un botón, ponlo en `TABS`, con un icono en `IC`, y actualiza la guía (`openGuide`) si cambia la forma de usar el editor.
- Crea elementos con `el()` y texto, nunca con `innerHTML` y datos.
- Nunca escribas claves de API en el repositorio: es público y todo se publica.
- Textos en español claro, sin prometer que los robots sean funcionales o fabricables.

## Comprobación

`node --check agente.js`. Para un HTML, extrae el `<script>` a un archivo temporal y pásale `node --check`. Di en tu respuesta qué no has podido probar en un navegador.
