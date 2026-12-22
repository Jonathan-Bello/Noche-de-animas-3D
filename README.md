# Noche de Ánimas 3D

Juego asimétrico de deducción en el navegador: hasta 4 investigadores contra 1 ánima del folclor mexicano.

## Versión 2

El juego abre en la **campaña** con las **reglas esenciales**: encontrar el cuarto del ánima, reunir 3 evidencias, apostar y salir. Las reglas de la v1.8 siguen en el menú, en «Reglas: Completas». El diseño vigente está en [docs/GDD-v2.md](docs/GDD-v2.md).

## Cómo se juega en línea sin servidor propio

- **GitHub Pages** solo entrega los archivos; el juego corre en el navegador de cada jugador.
- **Quien crea la sala es el anfitrión:** su navegador corre la partida y reparte el estado.
- **WebRTC** conecta a los jugadores directamente (datos y voz).
- **PeerJS** (servicio público gratuito) solo los presenta al inicio con el código de la sala.

## Privacidad de la voz

Las «frases robadas» que usa la casona se guardan solo en la memoria de la pestaña de cada jugador y se borran al cerrarla. Nunca se suben a ningún servidor.

## Contenido

- `juego/`: la demo 3D (se genera; no se edita a mano).
- `src/`: el código fuente.
  - `logic2.js`: reglas y bots, sin gráficos.
  - `rules3.js`: reglas v1.1 (22 ánimas, casona con dado de 100, luces, salida, fotos, dinero).
  - `nucleo-rules.js`: reglas esenciales, premios por cuarto y derrota de la campaña.
  - `campana3d.js`: menú, llaves y puertas tapiadas de la campaña.
  - `acustica3d.js`: eco, muros que apagan el sonido y voz en los sucesos.
  - `ambiente3d.js`: luz, polvo y texturas de la casona.
  - `net.js`: sala en línea, sincronización y voz.
  - `chars3d.js` y `game3d.js`: modelos, render e interfaz.
  - `casona3d.js`: lo que se ve y se oye de las reglas nuevas (sucesos, libreta, tragamonedas).
  - `shell2.html`: la página.
- `prueba-voz/`: prueba de sala, micrófono, voz por cercanía, radio y teléfono.
- `test/`: pruebas locales (`fakepeer.js` simula PeerJS entre pestañas).

## Cómo armar la demo

```
python3 src/build.py
```

Genera `juego/index.html` a partir de `src/`.

## Casona y decoración V13

- [Croquis amueblado interactivo](arte/decoracion-v13/index.html): distribución real, reservas de puertas y programa por habitación.
- [Plan de decoración y permisos del ánima/casa](docs/decoracion-v13.md).
- [Catálogo de 30 familias decorativas](arte/decoracion-v13/catalogo.json): diferencia lo construido y lo propuesto.

El compilador comprueba puertas, apoyos de camas y superposiciones de muebles antes de generar la demo. Las pruebas principales están documentadas en el plan.

## Entrega V14

[Cocina, comedor y despensas](arte/decoracion-v14/index.html) · [Taller visual](editor/index.html) · [Instrumentos 3D](arte/instrumentos-v14/index.html) · [Guía y preparación de campaña](docs/decoracion-v14.md).

Para mover decoración visualmente y guardar en la copia local del juego: doble clic en `Abrir editor.cmd` (requiere Python y Node), o `python tools/editor_server.py --open`. En la página pública se puede editar y exportar el plano.

## Recámaras V15

[Galería y croquis](arte/decoracion-v15/index.html) · [Componentes y verificaciones](docs/decoracion-v15.md). Se agregan 44 piezas editables en las seis recámaras, con ventanas y pasos libres.

## Decoración V16

[Galería de costura, aperos, botica y otros cuartos](arte/decoracion-v16/index.html) · [Componentes e interacciones](docs/decoracion-v16.md). Se completan los 17 espacios restantes con 109 piezas nuevas, incluyendo dieciséis objetos arrojables.

## Herramientas V17

[Taller editable de las siete herramientas](arte/instrumentos-v17/index.html) · [Referencias visuales](arte/instrumentos-v17/referencias.html) · [Especificación y uso](docs/instrumentos-v17.md). Se renuevan modelos, indicadores y paneles con 88 piezas identificables. El taller modifica medidas, transformaciones, colores y agarres; guarda en el proyecto local o exporta JSON y PNG 2048. La UV conserva sus pruebas en superficies y la cámara muestra la silueta solo en la tele de la base.

## Consumibles y malditos V18

[Taller de objetos](arte/objetos-v18/index.html) · [Referencias](arte/objetos-v18/referencias.html) · [Uso y componentes](docs/objetos-v18.md). Se renuevan diez consumibles, la cámara instantánea y siete malditos, con 399 piezas editables. Sus estados siguen los usos, cartas, deseos, alfileres, velas y rollo reales; se mantienen los efectos y costos del juego.

## Muebles y decoración V19

[Decorar la casona en 3D](editor/index.html) · [Cómo usar el editor](docs/editor-v19.md) · [Editar los modelos de muebles](arte/muebles-v19/index.html) · [Referencias](arte/muebles-v19/referencias.html).

Se renuevan libreros, mesas, camas y roperos conservando apoyos, escondites, libros arrojables y cajones. El editor incorpora catálogo visual, arrastre, giros, cuadrícula y colocación validada. Para aplicar cambios a la partida local, abre `Abrir editor.cmd`; en la página pública puedes decorar y descargar el plano.

## V20 · Editor público compartido

[Editar la casona en línea](https://jonathan-bello.github.io/Noche-de-animas-3D/editor/?v=editor-v20) · [Guía de salas y publicación](docs/editor-online-v20.md). Salas por invitación, publicación validada en GitHub, errores descriptivos en español y traslación completa de escaleras con navegación sincronizada.

## V21 · Muebles desde el catálogo y escaleras corregidas

El [editor público](https://jonathan-bello.github.io/Noche-de-animas-3D/editor/?v=editor-v21) permite arrastrar muebles y adornos desde el catálogo, copiar/pegar entre cuartos y duplicar con IDs independientes. Los avisos flotan sin desplazar el inspector. Los barandales se reconstruyen con uniones continuas y la escalera de servicio usa su ancho físico, incluyendo navegación y visión. [Guía actualizada](docs/editor-online-v20.md).
