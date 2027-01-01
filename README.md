# OneTab 5.5

<img src="public/icon/onetab.svg" width="96" alt="Logotipo de OneTab">

Página de nueva pestaña con estilo One UI para navegadores Chromium en Android que admiten extensiones. Muestra tus enlaces favoritos, a un toque, en claro o en oscuro, sobre el fondo de pantalla que elijas: sólidos suaves o degradados predefinidos, cada uno con su mitad de día y su mitad de noche y con su color de acento a juego. También funciona en Chromium de escritorio.

Se distribuye con la licencia GNU GPL v3.0 (ver [LICENSE.md](LICENSE.md)).

## Instalar

1. Descarga [`dist/OneTab.crx`](https://github.com/byjrg/OneTab/raw/main/dist/OneTab.crx).
2. En el navegador, abre su página de extensiones, activa el **Modo de desarrollador** y abre el archivo.

Se actualiza sola desde este repositorio. Si tenías la 1.x, tus enlaces, carpetas y grupos se traen automáticamente la primera vez.

## Cómo se usa

- **La pantalla solo tiene tus enlaces.** No hay botones encima.
- **Añadir la web que estás viendo:** toca el botón de la extensión (en el menú ⋮ → Extensiones → OneTab) y pulsa «Añadir esta web». El nombre y el icono ya vienen puestos; puedes cambiar el nombre y elegir el grupo.
- **Opciones:** en ese mismo menú están:
  - Añadir, Organizar y Abrir OneTab;
  - tema del sistema, claro u oscuro;
  - fondo de pantalla sólido (Clásico, Arena, Rosa, Salvia, Lavanda y Humo) o en degradado (Azul, Océano, Aurora, Atardecer, Bosque, Sakura, Ámbar, Granate y Grafito), sin foto propia; el tema elige la mitad de día o la de noche;
  - color de acento automático según el fondo, o uno de cuatro colores a mano;
  - forma de los iconos (One UI, iOS o Pixel);
  - iconos de las webs centrados o rellenando todo el botón (los pequeños se rellenan con sus propios colores difuminados para no verse borrosos);
  - fuente;
  - enlaces por fila, varias páginas, grupos, nombres visibles, abrir en pestaña nueva e iconos sin pasar por Google;
  - copia de seguridad.
- **Menú de un enlace:** mantén pulsado un enlace o una carpeta para abrirlo, editarlo, organizarlo o eliminarlo.
- **Organizar:** desde ese menú o desde las opciones. Una vez dentro:
  - arrastra para mover;
  - suelta un enlace sobre otro para crear una carpeta;
  - toca uno para editarlo;
  - quítalo con «−», con cinco segundos para deshacer.
- **Carpetas:** crecen desde su icono, con el fondo difuminado, y se cierran al tocar fuera.
- **Grupos** opcionales para ordenar los enlaces por temas en una sola tarjeta con cabeceras, con su propio modo organizar.
- **Dock de imprescindibles** opcional: hasta cinco enlaces o carpetas fijados con pulsación larga, siempre visibles abajo en una barra flotante.
- **Panel de edición** con nombre, dirección (con botón para pegar el enlace que hayas copiado), grupo e icono. El icono puede ser:
  - el de la web;
  - unas letras con el color que elijas;
  - un emoji, con fondo suave o de color;
  - una imagen tuya, por ejemplo de la galería.
- **Fuentes:** la del sistema, nueve incluidas que funcionan sin conexión, y cualquier otra de Google Fonts, que se descarga una sola vez.
- **Copia de seguridad:** exporta e importa un archivo JSON.
- **Animaciones** contenidas: la pestaña aparece al momento y el movimiento se reserva para carpetas, menús y paneles. Se desactivan si el sistema pide reducir el movimiento; también se respetan más contraste y menos transparencia.

## Privacidad

- No hay cuentas, analítica ni servidores propios. Todo se guarda en el navegador (`chrome.storage.local`).
- Permisos: `storage` y `tabs`. El segundo hace falta para abrir OneTab en las pestañas nuevas de los navegadores Chromium para Android, que no permiten cambiar la página de nueva pestaña de otra forma.
- Conexiones externas:
  - favicons: servicio de Google (`google.com/s2/favicons`); si no lo tiene, el servicio de iconos de [Bonjourr](https://bonjourr.fr) y, por último, la propia web. Con el ajuste «Iconos sin Google» se salta el primer paso. Cada icono se guarda dentro de la extensión cuando el servidor lo permite;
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

Para publicar una versión, escribe primero su sección en `CHANGELOG.md` y luego:

```sh
npm run release -- X.Y --key ruta/a/OneTab-key.pem
```

El script pasa tipos y pruebas, sube el número en todos los sitios donde vive (las versiones tienen un solo decimal: 2.0, 2.1…), compila, firma `dist/OneTab.crx` con la clave de siempre para que el ID de la extensión no cambie y verifica la firma y el ID contra `updates.xml`. Después se sube el código, el `.crx` y por último `updates.xml`, en ese orden.

La clave privada (`*.pem`) nunca se sube al repositorio.
