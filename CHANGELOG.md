# Registro de cambios

## 5.9

- Destello, causa raíz: la apariencia ya no se aplica hasta leer los datos guardados. Al montar con los ajustes de fábrica se pintaba el fondo Clásico encima del arranque. Misma guarda para la fuente, barra del navegador con tu color desde el primer fotograma y modo Sistema resuelto al arrancar.

## 5.8

- Destello, segunda parte: la transición de fondo se arma tras el primer pintado; al abrir ya no anima desde el azul inicial hasta tu fondo.

## 5.7

- Arreglo del destello: el fondo guardado también se aplica a la variable que pinta el body, que era la que tapaba el arranque con el azul del Clásico.

## 5.6

- Nueve fondos sólidos nuevos de paletas de X: Periwinkle, Ignición, Mantequilla, Oliva, Petróleo, Ciruela, Herbes, Acuático y Coral, cada uno con su acento y su mitad de noche. Quince en total.
- Sin destello al abrir: el fondo y el acento guardados se pintan antes del primer fotograma.

## 5.5

- Fondos de pantalla solo sólidos: fuera los degradados y las mallas. Quien tuviera uno puesto cae en el sólido más cercano al actualizar, y la tarjeta vuelve a ser opaca.

## 5.4

- Fondos de malla nuevos en Apariencia, junto a sólidos y degradados: Aurora, Coral, Océano y Noche, manchas de luz suaves y estáticas con su mitad de noche.
- Con fondos en degradado o malla, la tarjeta deja pasar un 12 % del fondo con desenfoque detrás: se tiñe del fondo sin que la lectura se resienta.

## 5.3

- Pulido de movimiento: al fijar un enlace en el dock, su icono vuela desde la rejilla hasta su hueco abajo, y al quitarlo vuelve volando a su sitio. Al cambiar de fondo de pantalla o de tema, el degradado se funde en lugar de saltar de golpe. Todo respeta «menos movimiento» del sistema.
- El dock se puede reordenar: en Organizar aparece su fila arriba y se arrastran los imprescindibles en horizontal a su sitio.
- Nuevo ajuste opcional «Rejilla abajo»: ancla los enlaces cerca del pulgar en lugar de pegados arriba.
- Título de grupo a elegir en Ajustes → Grupos: «Barra» (la barrita de acento de siempre), «Banda» (banda tintada con el acento a todo el ancho) o «Línea» (línea que nace en el acento y se desvanece hacia la derecha).
- Iconos con placa también cuando el favicon viene transparente o blanco sobre transparente, no solo cuando es pequeño: fondo suave con su color dominante, oscuro si el dibujo es casi blanco, para que no flote ni desaparezca sobre la tarjeta. Solo en iconos que se pueden leer; el resto sigue como siempre.
- Cuatro fondos en degradado nuevos, Bruma, Coral, Menta y Ultravioleta, y grano fino estático sobre los degradados para que no se vean planos.

## 5.2

- Nuevo ajuste opcional «Dock de imprescindibles», apagado de serie: hasta cinco enlaces o carpetas fijados con pulsación larga («Fijar en el dock») viven en una barra de cristal flotante abajo, siempre visible en inicio y también con páginas. El fijado sale de la rejilla y vuelve a su grupo al quitarlo o al apagar el dock.
- Fuera la línea azul que a veces rodeaba el menú contextual y demás paneles: era el anillo de foco del contenedor al abrirse; ahora solo lo pintan los controles al navegar con teclado.
- Con Grupos activado, los grupos viven ahora en una sola tarjeta con cabeceras reforzadas (título en negrita con barrita de acento) en lugar de una tarjeta por grupo: entra una fila más sin scroll y cada grupo se localiza igual de bien.

## 5.1

- Fuera CrystalOS: queda un solo estilo, el Clásico, con su tarjeta sólida de siempre. En su lugar, fondos de pantalla predefinidos en Apariencia, sólidos (Clásico, Arena, Rosa, Salvia, Lavanda y Humo) o en degradado (Azul, Océano, Aurora, Atardecer, Bosque, Sakura, Ámbar, Granate y Grafito), cada uno con su mitad de día y su mitad de noche según el tema. Sin foto propia. Quien usaba CrystalOS conserva su degradado como fondo al actualizar. El color de acento se ajusta solo al fondo elegido, con su variante de noche; en Color se puede forzar uno de los cuatro de siempre.
- Los iconos guardados ya no se borran de golpe una vez por semana: cada copia se renueva por detrás cuando cumple una semana y solo se sustituye si la descarga sale bien, así ningún icono se ve refrescar. Las webs sin icono se siguen reintentando cada semana. La renovación se hace desde la misma fuente que funcionó, un icono que no se puede copiar no se reintenta hasta la semana siguiente y «Iconos sin Google» también se respeta al buscar una versión más grande.

## 5.0

- Una sola familia visual en los paneles flotantes: menú contextual, hoja de edición, diálogos, aviso de deshacer y barra de organizar comparten material cristal flotante con márgenes, radios de token, cabecera y fondo oscurecido; la hoja de edición ya no va pegada a los bordes. Antes el menú era cristal y la hoja sólido pálido, y se notaba al pasar de uno a otra.
- Las fuentes recuperan su fuerza: se cargan los tres pesos de la fuente elegida, así los títulos y etiquetas usan la negrita de verdad en lugar de la sintética del navegador.
- La tipografía escala con el tamaño de fuente del navegador o del sistema (equivalente a Dynamic Type): los tokens de texto van en rem.
- Texto secundario con contraste suficiente sobre el cristal de CrystalOS, de día y de noche.
- Nuevo ajuste «Iconos sin Google»: busca el icono en la propia web sin pasar por el servicio de Google.
- El pomo del interruptor se mueve con muelle.
- Salto a 5.0 por el acumulado desde la 4.2: gestos y objetivos tipo HIG (4.3), guardado robusto y publicación en un comando (4.4), CrystalOS con paletas (4.5) y un único material flotante en toda la interfaz.

## 4.5

- Nuevo estilo CrystalOS en Apariencia, junto al Clásico de siempre, que sigue siendo el de serie: cristal translúcido mate sobre un degradado, sin brillos ni refracción. Cinco paletas por parejas día/noche (Azul, Océano, Aurora, Atardecer y Bosque); el selector Sistema/Claro/Oscuro elige qué mitad se ve y la paleta se recuerda aunque vuelvas a Clásico.
- En CrystalOS el color de acento sale de la paleta y la fila Color solo aparece en Clásico, donde tu acento elegido se conserva intacto.
- El cristal vive solo en la pantalla principal: ajustes, hojas y menús siguen con superficies sólidas. Con «menos transparencia» del sistema, la tarjeta se vuelve opaca como el resto del cristal flotante.

## 4.4

- Robustez, sin cambios en la interfaz: guardar ya no puede fallar en silencio. Al ocultar o cerrar la página se guarda al momento, sin esperar al temporizador, y si el guardado falla (por ejemplo, por cuota llena) aparece un aviso y queda pendiente de reintento.
- Lo guardado y los archivos de copia se sanean al entrar: ids duplicados, carpetas huérfanas o de un solo enlace, ajustes fuera de rango e iconos desproporcionados se reparan o se descartan en lugar de romper la rejilla. Al añadir enlaces desde una copia, los ids se regeneran para no chocar con los que ya hubiera.
- Publicar una versión es un solo comando (`npm run release`): tipos, pruebas, subida del número en todos los sitios, compilación, firma y verificación. El pie del menú lee la versión del manifiesto.

## 4.3

- Interfaz ajustada a las Human Interface Guidelines de Apple sin cambiar la identidad azul ni One UI: objetivos táctiles de 44 px, interruptor de 51×31 con toda la fila tocable, segmentados en cápsula y opciones excluyentes con semántica de radio y flechas de teclado.
- La pulsación larga baja a 0,55 segundos y abre un menú contextual (Abrir, Editar, Organizar, Eliminar) en lugar de entrar directamente en organizar.
- La hoja de edición se arrastra desde el asa para cerrarla y pide confirmación si hay cambios sin guardar; las carpetas crecen desde su icono y los paneles atrapan el foco y lo devuelven al cerrar.
- La pestaña aparece sin coreografía de iconos, con una sola capa de desenfoque; puntos de página iguales y tocables; cristal flotante solo en controles sobre el contenido (menú, aviso de deshacer y barra de organizar).
- Tokens de espacio, radio, tipografía y movimiento; forma iOS con curvatura continua; contraste de textos secundarios y acentos corregido; más contraste, menos transparencia y movimiento reducido respetados.
- Arranque más ligero: organizar, editar, importar, bienvenida y fuentes se cargan bajo demanda; el JavaScript inicial de la pestaña baja de unos 128 KB a unos 93 KB y su CSS de unos 28 KB a unos 16 KB.
- Iconos: la búsqueda de versiones más grandes y la copia local esperan a que la pestaña esté libre (máximo tres a la vez) y las copias guardadas tienen un presupuesto total de 2,5 MB.
- La fuente elegida se precarga en el siguiente arranque para que el texto no cambie de fuente a mitad de pintado. El logo tiene una única fuente (`public/icon/onetab.svg`) y `dist/OneTab.zip` deja de versionarse; el `.crx` se queda porque de él dependen la instalación y la actualización automática.

## 4.2

- Se quita el aviso para exportar una copia. El registro que usaba se borra.

## 4.1

- Se quita la copia automática y la pantalla «Versiones anteriores». Las versiones que hubiera guardado la 4.0 se borran. Se mantiene el aviso para exportar una copia.

## 4.0

- **Añadir esta web:** al tocar el botón de la extensión mientras ves una web, el menú muestra arriba una tarjeta para añadirla con un toque, con el nombre y el icono ya puestos. Puedes cambiar el nombre y elegir el grupo. Si ya la tienes, lo indica.
- **Pegar enlace:** en el panel de añadir, botón «Pegar» junto a la dirección para usar el enlace que hayas copiado.
- **Iconos de emoji:** además de los de la web, letras e imagen, ahora un icono puede ser un emoji sobre un fondo suave o de color.
- **Copia automática:** OneTab guarda tus enlaces antes de cada cambio (como mucho una vez cada 10 minutos) y conserva las 3 últimas versiones. Nueva pantalla «Versiones anteriores» en el menú, con fecha, resumen y diferencias con lo que tienes ahora; se restaura con dos toques y lo que había queda guardado como otra versión. También se guarda una versión antes de importar.
- **Aviso de copia:** el menú recuerda exportar un archivo solo cuando hace falta: si nunca lo has hecho o si llevas 15 cambios desde la última copia.
- La exportación usa solo el formato de OneTab. Los archivos anteriores se siguen pudiendo importar.

## 3.9

- Animación de entrada de los iconos más rápida: cada icono tarda menos en aparecer y hay menos espera entre uno y otro (también en las carpetas).

## 3.8

- Relleno inteligente: la base de los iconos pequeños es ahora un tono pastel sacado del color medio del propio icono, algo más intenso que el fondo, para que los iconos claros no se fundan con el recuadro. Si no se pueden leer los colores del icono, se usa una base algo más oscura que el recuadro en lugar de blanca.

## 3.7

- Los selectores de opciones (Sistema / Claro / Oscuro, Centrados / Rellenar, grosor de la fuente, tipo de icono) tienen animación: la pastilla de la opción elegida se desliza hasta la nueva.

## 3.6

- Iconos más nítidos: si el icono de una web es pequeño (menos de 96 px), OneTab busca una vez si otra fuente (el servicio de Bonjourr o la propia web) lo tiene más grande y se queda con el mejor.
- Relleno inteligente: con «Rellenar», los iconos que siguen siendo pequeños ya no se estiran hasta verse borrosos. Detrás se pone el propio icono ampliado y difuminado, en tonos suaves, y delante el icono nítido a un tamaño que no se emborrona.
- Arreglado: si la pestaña se cerraba a mitad de buscar un icono, la búsqueda se daba por hecha y no se repetía.

## 3.5

- Nueva opción «Iconos de las webs» en Apariencia: «Centrados» (como hasta ahora) o «Rellenar», que amplía el favicon hasta cubrir todo el botón manteniendo su forma (One UI, iOS o Pixel).
- Carpetas sin borde: con la forma One UI el borde se recortaba de forma desigual. El fondo teñido es algo más intenso para que se siga distinguiendo.

## 3.4

- La pestaña muestra el logo de OneTab como icono, en varios tamaños (SVG y PNG de 16 a 192 px) para que Android elija el que necesita.

## 3.3

- La pestaña se llama «OneTab» en lugar de «Nueva pestaña».

## 3.2

- El menú de la extensión sigue el modo claro u oscuro. Con el fondo en «Sistema» usa el modo que detectó la pestaña de OneTab (en el menú el navegador no lo recibe bien por sí solo) y, si aún no hay ninguno, el oscuro.

## 3.1

- La pulsación larga para entrar en el modo organizar pasa de 2 segundos a 1 segundo.

## 3.0

- La pantalla de OneTab solo muestra los enlaces: se quitan la barra inferior (Opciones, Editar, Añadir, el tiempo y la búsqueda) y los tres puntos.
- Las opciones pasan al botón de la extensión: un menú con Añadir, Organizar y Abrir OneTab, y todos los ajustes. Los cambios se ven al momento en las pestañas abiertas.
- Importar desde el menú abre OneTab con un panel para elegir el archivo (el menú se cerraría al abrir el selector).
- El modo organizar se abre manteniendo pulsado un enlace o una carpeta 2 segundos; el icono se encoge poco a poco mientras tanto y el móvil vibra al entrar. El menú del navegador para enlaces ya no aparece a mitad de la pulsación.
- Vuelve el fondo difuminado al abrir una carpeta (y los demás paneles): ahora se difumina la propia pantalla, que funciona también en el móvil.
- Animaciones suaves: los iconos y los recuadros aparecen escalonados, las pantallas entran con un fundido, los «−» del modo organizar aparecen con un pequeño salto y el contenido de las carpetas se despliega.
- Se quitan el tiempo y la búsqueda de Google, que vivían en la barra inferior.

## 2.7

- Arreglado: en el modo organizar, al tocar un enlace en una pantalla táctil, el panel de editar no llegaba a abrirse. Los iconos no eran botones de verdad y el navegador desviaba el toque al «−» o al fondo del panel recién abierto. Ahora cada icono es un botón, el panel se abre con el toque completo y el fondo ignora el mismo toque que lo abrió.
- El botón de editar (lápiz) pasa a estar junto al de Opciones, a la izquierda; «Añadir enlace» queda a la derecha.
- Las animaciones de entrada de los paneles son ahora solo CSS, más ligeras.

## 2.6

- Con la barra oculta, los tres puntos de Opciones son horizontales y van dentro del recuadro de enlaces (en el primer grupo, si hay grupos), arriba a la derecha.
- Con la barra oculta, el recuadro de enlaces queda simétrico: mismo margen arriba y abajo y mismo relleno interior.

## 2.5

- El botón de Opciones pasa a la izquierda de la barra inferior y la otra pastilla (Añadir y Editar, el tiempo o la búsqueda) a la derecha.
- Nueva opción «Ocultar la barra»: quita las pastillas de abajo y deja unos tres puntos arriba a la derecha para abrir Opciones. Añadir y Editar aparecen entonces arriba de Opciones.
- Nuevo icono de carpeta al estilo One UI: miniaturas de los iconos reales de los enlaces sobre un fondo teñido del color de acento, que se distingue del fondo.
- OneTab se presenta como extensión para navegadores Chromium en Android.

## 2.4

- Favicons: si Google no tiene el icono, se usa el servicio de iconos de Bonjourr (el mismo que la 1.x), que guarda los iconos en caché y no hace esperar al refrescar. Después se prueba la propia web.
- Quitado DuckDuckGo: cuando no tenía el icono devolvía una flecha gris genérica.
- Nuevo icono de «sin icono» con el estilo de OneTab (interrogación sobre el color del tema) para las webs sin favicon.
- Los iconos que ya funcionaron se pintan en cuanto empiezan a cargar, sin esperar.

## 2.3

- Los iconos se guardan dentro de la extensión la primera vez que cargan (cuando la web lo permite), así que en las pestañas siguientes salen al instante, sin esperar a internet y también sin conexión.
- Los iconos guardados se renuevan una vez por semana y al editar el enlace.

## 2.2

- Favicons: si Google no tiene el icono de una web, se prueba el icono de la propia web (apple-touch-icon y favicon.ico) y después DuckDuckGo. Solo se usan letras si ninguno funciona.
- Se recuerda qué fuente funciona en cada web, así que los iconos aparecen a la primera en las siguientes pestañas.
- Las webs sin icono se vuelven a comprobar una vez por semana, y al editar un enlace se busca su icono de nuevo.

## 2.1

- Arreglado: la pestaña nueva se redirigía varias veces y OneTab se cargaba dos o tres veces seguidas, con parpadeo.
- Arreglado: los iconos mostraban un destello de colores (las letras de reserva) mientras cargaban los favicons. Ahora se ve el fondo blanco hasta que aparece el icono, y solo se pasa a letras si no carga.
- Los favicons que ya han cargado se muestran al instante al volver a inicio.
- Al abrir se usa directamente el último tema, sin destello claro en modo oscuro.

## 2.0

OneTab rehecho desde cero con TypeScript, Svelte 5 y WXT, siguiendo el diseño Material 3 / One UI.

- Pantalla de bienvenida para el primer uso: crear el primer enlace o importar ajustes.
- Carpetas: se crean soltando un enlace sobre otro; se abren en el centro y se cierran al tocar fuera.
- Modo organizar: arrastrar para mover, tocar para editar y quitar con cinco segundos para deshacer.
- Grupos opcionales con su propio modo organizar (mover entre grupos, ordenar, renombrar y crear).
- Panel de edición con campo Grupo y tres tipos de icono: de la web, letras o imagen.
- Opciones nuevas: color de acento, forma de los iconos, enlaces por fila, varias páginas y abrir en pestaña nueva.
- Barra inferior opcional con fecha, hora y tiempo (Open-Meteo) o con búsqueda de Google.
- Selector de fuentes: nueve incluidas sin conexión y cualquier otra de Google Fonts, descargada una sola vez.
- Importa archivos de Bonjourr y de OneTab 1.x. Al actualizar desde la 1.x, los enlaces se traen solos.
- Nuevo logotipo, centrado y con el nombre de la app.
- Mucho más ligera: unos 130 KB de código frente a la base de Bonjourr.

## 1.x

Fork de Bonjourr adaptado a navegadores Chromium en Android. Su historial está en la rama `main`.
