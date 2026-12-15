# OneTab 4.0

<img src="src/assets/onetab.svg" width="96" alt="Logotipo de OneTab">

Página de nueva pestaña con estilo One UI para navegadores Chromium en Android que admiten extensiones, como Brave. Muestra tus enlaces favoritos, a un toque, sobre un fondo azul fijo, en claro o en oscuro. También funciona en Chromium de escritorio.

Se distribuye con la licencia GNU GPL v3.0 (ver [LICENSE.md](LICENSE.md)).

## Instalar

1. Descarga [`dist/OneTab.crx`](https://github.com/byjrg/OneTab/raw/main/dist/OneTab.crx).
2. En el navegador, abre la página de extensiones (`brave://extensions` en Brave, `chrome://extensions` en los demás), activa el **Modo de desarrollador** y abre el archivo.

Se actualiza sola desde este repositorio. Si tenías la 1.x, tus enlaces, carpetas y grupos se traen automáticamente la primera vez.

## Cómo se usa

- **La pantalla solo tiene tus enlaces.** No hay botones encima.
- **Añadir la web que estás viendo:** toca el botón de la extensión (en Brave para Android, en el menú ⋮ → Extensiones → OneTab) y pulsa «Añadir esta web». El nombre y el icono ya vienen puestos; puedes cambiar el nombre y elegir el grupo.
- **Opciones:** en ese mismo menú están:
  - Añadir, Organizar y Abrir OneTab;
  - fondo del sistema, claro u oscuro;
  - cuatro colores de acento;
  - forma de los iconos (One UI, iOS o Pixel);
  - iconos de las webs centrados o rellenando todo el botón (los pequeños se rellenan con sus propios colores difuminados para no verse borrosos);
  - fuente;
  - enlaces por fila, varias páginas, grupos, nombres visibles y abrir en pestaña nueva;
  - copia de seguridad.
- **Organizar:** mantén pulsado un enlace 1 segundo. Una vez dentro:
  - arrastra para mover;
  - suelta un enlace sobre otro para crear una carpeta;
  - toca uno para editarlo;
  - quítalo con «−», con cinco segundos para deshacer.
- **Carpetas:** se abren en el centro, con el fondo difuminado, y se cierran al tocar fuera.
- **Grupos** opcionales para ordenar los enlaces por temas, con su propio modo organizar.
- **Panel de edición** con nombre, dirección (con botón para pegar el enlace que hayas copiado), grupo e icono. El icono puede ser:
  - el de la web;
  - unas letras con el color que elijas;
  - un emoji, con fondo suave o de color;
  - una imagen tuya, por ejemplo de la galería.
- **Fuentes:** la del sistema, nueve incluidas que funcionan sin conexión, y cualquier otra de Google Fonts, que se descarga una sola vez.
- **Copia automática:** OneTab guarda tus enlaces antes de cada cambio (como mucho una vez cada 10 minutos) y conserva las 3 últimas versiones. En el menú, «Versiones anteriores» enseña qué tenía cada una y la restaura con dos toques. También se guarda una versión antes de importar un archivo.
- **Copia en archivo:** exporta e importa un archivo JSON. El menú solo te lo recuerda cuando hace falta: si nunca has exportado o si has hecho bastantes cambios desde la última copia.
- **Animaciones** suaves al abrir, al cambiar de pantalla y en cada acción. Se desactivan si el sistema pide reducir el movimiento.

## Privacidad

- No hay cuentas, analítica ni servidores propios. Todo se guarda en el navegador (`chrome.storage.local`).
- Permisos: `storage` y `tabs`. El segundo hace falta para abrir OneTab en las pestañas nuevas de los navegadores Chromium para Android, que no permiten cambiar la página de nueva pestaña de otra forma.
- Conexiones externas:
  - favicons: servicio de Google (`google.com/s2/favicons`); si no lo tiene, el servicio de iconos de [Bonjourr](https://bonjourr.fr) y, por último, la propia web. Cada icono se guarda dentro de la extensión cuando el servidor lo permite;
  - fuentes que escribas a mano: Google Fonts.
- Si eliges iconos de letras, emoji o imagen, OneTab no se conecta a nada.
- El botón «Pegar» lee lo que has copiado solo cuando lo pulsas.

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

1. Cambia el número en `wxt.config.ts`, `updates.xml`, `package.json` y el pie del menú (`Settings.svelte`). Las versiones tienen un solo decimal: 2.0, 2.1…
2. Firma la carpeta compilada con la clave de siempre para que el ID de la extensión no cambie:
   ```sh
   npx crx3 -p OneTab-key.pem -o dist/OneTab.crx output/chrome-mv3
   ```
3. Actualiza el título de este README con la versión nueva.

La clave privada (`*.pem`) nunca se sube al repositorio.
