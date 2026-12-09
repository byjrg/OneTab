# OneTab 1.9

<img src="src/assets/favicons/onetab.svg" width="96" alt="OneTab logo">

Página de nueva pestaña con estilo One UI para Brave en Android: tus enlaces rápidos sobre un fondo azul fijo,
claro u oscuro, con fuentes de Google Fonts.

**OneTab es un fork no oficial de [Bonjourr](https://github.com/victrme/Bonjourr)**, de Victor Azevedo y Tahoe Beetschen.
Todo el mérito del proyecto original es suyo. Si te gusta, puedes apoyarlos en https://ko-fi.com/bonjourr.
Se distribuye con la misma licencia, GNU GPL v3.0 (ver [LICENSE.md](LICENSE.md)). Los cambios respecto a Bonjourr
están en [FORK.md](FORK.md) y el README original en [README.bonjourr.md](README.bonjourr.md).

## Instalar

Descarga [`dist/OneTab.crx`](https://github.com/byjrg/OneTab/raw/main/dist/OneTab.crx) y ábrelo en Brave,
o descomprime [`dist/OneTab.zip`](https://github.com/byjrg/OneTab/raw/main/dist/OneTab.zip) y cárgalo con
"Load unpacked" en `brave://extensions` (modo desarrollador).

## Actualizaciones

La extensión busca actualizaciones en `updates.xml`, en la rama `main` de este repositorio, y descarga
`dist/OneTab.crx`. Solo funciona con la versión instalada desde el `.crx`: con
"Load unpacked" no hay actualizaciones automáticas.

## Publicar una versión nueva

1. Sube el número de versión en `src/manifests/chrome.json` (`"version"`) y en `src/scripts/defaults.ts` (`FORK_VERSION`).
   Tiene que ser mayor que el anterior (1.4 → 1.5).
2. Compila: `deno task build` o `deno run --allow-all tasks/build.ts chrome prod`. El resultado queda en `release/chrome`.
3. Firma `release/chrome` como `OneTab.crx` **siempre con la misma clave privada** (`.pem`). Si cambia la clave,
   cambia el ID de la extensión y deja de actualizarse.
4. Sustituye `dist/OneTab.crx` y `dist/OneTab.zip` por los nuevos.
5. Cambia `version='…'` en `updates.xml` al número nuevo y súbelo todo a `main` en el mismo commit.
6. Opcional: crea una release en GitHub (por ejemplo `v1.5`) con los mismos archivos.

La clave privada no debe subirse nunca al repositorio (`.gitignore` ya la excluye).
