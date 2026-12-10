# OneTab 2.7

<img src="src/assets/onetab.svg" width="96" alt="Logotipo de OneTab">

Página de nueva pestaña con estilo One UI para navegadores Chromium en Android que admiten extensiones, como Brave: tus enlaces favoritos a un toque, sobre un fondo azul fijo, en claro o en oscuro. También funciona en Chromium de escritorio.

La 2.0 está hecha desde cero. Toma como referencia [Bonjourr](https://github.com/victrme/Bonjourr), de Victor Azevedo y Tahoe Beetschen, del que partía la 1.x. Se distribuye con la misma licencia, GNU GPL v3.0 (ver [LICENSE.md](LICENSE.md)).

## Instalar

1. Descarga [`dist/OneTab.crx`](https://github.com/byjrg/OneTab/raw/onetab-2/dist/OneTab.crx).
2. En el navegador, abre la página de extensiones (`brave://extensions` en Brave, `chrome://extensions` en los demás), activa el **Modo de desarrollador** y abre el archivo.

Si ya tenías la 1.x, se actualiza sola en cuanto la 2.0 pase a la rama principal. Tus enlaces, carpetas y grupos se traen automáticamente la primera vez.

## Qué hace

- **Enlaces y carpetas.** Al soltar un enlace sobre otro se crea una carpeta. Las carpetas se abren en el centro de la pantalla y se cierran al tocar fuera.
- **Modo organizar** (botón del lápiz). Permite:
  - arrastrar los enlaces para moverlos;
  - tocar uno para editarlo;
  - quitarlo con «−», con cinco segundos para deshacer.
- **Grupos** opcionales para ordenar los enlaces por temas, con su propio modo organizar.
- **Panel de edición** con nombre, dirección, grupo e icono. El icono puede ser:
  - el de la web;
  - unas letras con el color que elijas;
  - una imagen tuya.
- **Opciones:**
  - fondo del sistema, claro u oscuro;
  - cuatro colores de acento;
  - forma de los iconos (One UI, iOS o Pixel);
  - enlaces por fila;
  - varias páginas;
  - nombres visibles;
  - abrir en pestaña nueva.
- **Barra inferior** con el botón de Opciones a la izquierda. Se puede ocultar entera: entonces Opciones se abre con los tres puntos de la esquina del recuadro de enlaces.
- **Barra inferior sin botones** (opcional). Se cambia por la fecha, la hora y el tiempo, o por la búsqueda de Google. Añadir y Editar pasan entonces a la parte superior de Opciones.
- **El tiempo.** Muestra mañana, tarde y noche de hoy y los cuatro días siguientes. Sin conexión enseña los últimos datos guardados.
- **Fuentes.** La del sistema más nueve incluidas, que funcionan sin conexión, y cualquier otra de Google Fonts, que se descarga una sola vez.
- **Copia de seguridad.** Exporta e importa un archivo JSON. Lee también los archivos de Bonjourr y de OneTab 1.x.

## Privacidad

- No hay cuentas, analítica ni servidores propios. Todo se guarda en el navegador (`chrome.storage.local`).
- Permisos: `storage` y `tabs`. El segundo hace falta para abrir OneTab en las pestañas nuevas de los navegadores Chromium para Android, que no permiten cambiar la página de nueva pestaña de otra forma.
- Conexiones externas, solo cuando se usan:
  - favicons: servicio de Google (`google.com/s2/favicons`); si no lo tiene, el servicio de iconos de Bonjourr (el que usaba la 1.x) y, por último, la propia web. Cada icono se guarda dentro de la extensión cuando el servidor lo permite;
  - el tiempo: [Open-Meteo](https://open-meteo.com), sin clave;
  - fuentes que escribas a mano: Google Fonts.
- Si eliges iconos de letras o de imagen y no activas el tiempo, OneTab no se conecta a nada.

## Desarrollo

Hecho con TypeScript, [Svelte 5](https://svelte.dev) y [WXT](https://wxt.dev).

```sh
npm install
npm run dev      # abre un navegador con la extensión y recarga al guardar
npm run check    # tipos
npm test         # pruebas
npm run build    # extensión lista en output/chrome-mv3
```

Para publicar una versión:

1. Cambia el número en `wxt.config.ts` y en `updates.xml`. Las versiones tienen un solo decimal: 2.0, 2.1…
2. Firma la carpeta compilada con la clave de siempre para que el ID de la extensión no cambie:
   ```sh
   npx crx3 -p OneTab-key.pem -o dist/OneTab.crx output/chrome-mv3
   ```
3. Actualiza el título de este README con la versión nueva.

La clave privada (`*.pem`) nunca se sube al repositorio.
