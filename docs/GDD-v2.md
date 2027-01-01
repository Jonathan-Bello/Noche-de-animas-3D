<!-- Copia del documento vivo: https://claude.ai/artifact/XM5z8kBizyrdgyS6PwTtCo · 2026-12-22. Se edita allá y esta copia se regenera. -->

# Noche de Ánimas 3D: GDD versión 2

22 dic 2026

La versión 2 es una campaña de deducción: el equipo vuelve noche tras noche a la misma casona, libera a sus ánimas una por una y con cada una destapia cuartos. Este documento manda sobre el juego 3D. El [GDD de la versión 1](GDD.md) queda como archivo y catálogo de las 22 ánimas, y la [propuesta de noviembre](gdd-v2-propuesta-noviembre.md) queda como fuente de ideas para después.

## Las tres bases

Si una idea no fortalece una de estas tres, no entra todavía.

1. **Deducir.** El equipo gana por saber qué ánima es, no por tener mejor equipo.
2. **Sobrevivir.** Buscar pruebas gasta cordura, y con poca cordura el ánima caza.
3. **Volver.** La casona recuerda lo que pasó: qué cuartos abriste, quién se quedó y qué anotaste.

## Qué cambia frente a la versión 1

La versión 1 era un Phasmophobia mexicano: noches sueltas, dinero y muchos objetos. La versión 2 conserva la investigación y cambia lo que ocurre entre una noche y la siguiente.

| Tema | Versión 1 | Versión 2 |
| --- | --- | --- |
| Partida | Noches sueltas | Campaña de 6 ánimas |
| Casona | Completa desde el inicio | Empieza con 6 espacios abiertos y crece |
| Qué progresa | Dinero | La casona, el ánima que se queda y la libreta |
| Cómo se nombra al ánima | El documento decía altar en una parte y libreta en otra | Siempre en la libreta, y se sale en la camioneta |
| Objetos al empezar | Todos | Té, rosario y copal |
| Guarida | Podía mudarse a media noche | Fija toda la noche |
| Duración de la noche | 10 o 15 minutos, según la sección | 13, 10, 8.5 o 7.5 minutos con 1, 2, 3 o 4 investigadores |
| Se quitó de la base | | Tragamonedas, dinero, objetivos secundarios, fotos, objetos malditos y posesión |

Lo que se quitó no se borró. Sigue en el menú, en «Reglas: Completas (v1.8)», para comparar las dos versiones.

## La noche

Una noche dura 13 minutos en solitario, 10 en pareja, 8.5 con 3 investigadores y 7.5 con 4. Cada cuarto destapado la alarga unos 14 segundos (18 en solitario). Siempre sigue los mismos tres pasos.

1. **Encontrar su cuarto.** El ánima vive en un solo cuarto. Ahí hace frío y se mueven cosas.
2. **Reunir sus 3 evidencias.** Cada herramienta busca una, y cada ánima tiene tres. Las herramientas no mienten.
3. **Apostar y salir.** Se marca el ánima en la libreta y se sube a la camioneta.

El ánima queda libre si al menos una persona sale viva con el nombre correcto.

| Regla | Cómo funciona |
| --- | --- |
| Cordura | Baja a oscuras y con los sustos. El té la recupera. |
| Cacería | Empieza cuando la cordura del equipo es baja. Si te alcanza, mueres. |
| Defensa | Romper la línea de vista y esconderse. El rosario ciega unos segundos y el copal corta el paso. |
| Luz | La instalación aguanta pocos focos a la vez. Uno de más bota los fusibles. |
| La casona | Asusta por su cuenta, y nada de lo que hace cuenta como evidencia. Si pasan de 32 a 50 segundos sin nada, hace un ruido suelto. |
| Alba | Al terminar la noche, la salida se traba 90 segundos y el ánima caza. |

## Las herramientas

Se juega en primera persona. Cada prueba tiene que verse u oírse sin adivinar: si el juego la cuenta, está en pantalla. Ninguna herramienta da una prueba falsa.

| Herramienta | Cómo se ve su prueba | Cuándo sale | Tiempo medido, mediana y 80 % |
| --- | --- | --- | --- |
| Termómetro | El número baja de 0 °C | Solo en su cuarto, cuando ya se enfrió: hacia los 2 minutos y medio de la noche (mediana). Mide mientras se mantiene el clic, también caminando | Depende de cuánto lleve enfriándose |
| EMF | Pitido fuerte y seguido, nivel 5 | A menos de 3 m de donde tocó algo en los últimos 20 s. Cada toque en su cuarto tiene 50 % de ser 5 | 12 s y 35 s |
| Lámpara UV | Mano verde en la puerta, o pisadas verdes que salen de la ceniza | Mano: 75 % cada vez que el ánima mueve una puerta (abre, cierra o azota); dura 30 s. Pisadas: siempre que pise ceniza; duran 60 s. Se ven a menos de 5 m | Primera mano: entre 1 y 1.5 minutos |
| Grabadora | Una voz contesta | 50 % por pregunta, a oscuras, con dos personas o menos en el cuarto y el ánima a 6 m o menos | 11 s y 22 s |
| Espejo | El ánima aparece detrás de ti en el reflejo | Se lleva en la mano y se le da la espalda, a menos de 7 m. Se refleja 4 s de cada 9 a 15 | 23 s |
| Medidor de gas | La aguja sube hasta el rojo, con cuatro pitidos graves, y se queda | En un cuarto con todas las puertas cerradas y el ánima adentro 15 s en total. Con una puerta abierta se vacía en 8 s. Sin azufre, la aguja no se mueve | 55 s si vas cerrando las puertas; 2 minutos si no las atiendes |
| Cámara | Silueta clara en la tele de la base | Cuando el ánima se mueve frente a la cámara | 4 s y 19 s |

Los tiempos de lámpara, espejo y medidor salen de 60 noches simuladas por herramienta desde el inicio de la noche, con ánimas que sí tienen esa prueba y una persona ideal que ya está en el cuarto correcto. Los de EMF, grabadora y cámara son de la medición anterior, de 126 noches. El simulador no es una persona.

**Qué se tomó de Phasmophobia:** la mano en la puerta es su evidencia ultravioleta; las pisadas en ceniza, las de su sal; la cámara hace el papel del proyector D.O.T.S. El espejo y el medidor de gas son propios: uno obliga a darle la espalda al ánima y el otro, a encerrarse o encerrarla.

**Engaño, para después:** el ánima podría tirar los aparatos puestos. No fabricaría pruebas falsas.

**Temperatura:** toda la casa empieza a 18 °C. Un cuarto por donde pasa el ánima se enfría hasta unos 7 °C y se recupera en un par de minutos. Su cuarto es el único que sigue bajando, y solo pasa de 0 °C si el ánima tiene esa prueba. Los cuartos de paso son pistas falsas honestas: el ánima sí estuvo ahí. En simulaciones, su cuarto es el más frío de la casa el 71 % de las veces al minuto y el 96 % a los tres minutos.

**Huellas:** la mano sale en la puerta que el ánima movió, no en la que solo cruzó. Mueve alguna cerca de 1.4 veces por minuto, y se oye. A menos de 18 metros en línea recta, 8 de cada 10 rutas a la puerta miden 20 metros o menos, así que 30 segundos alcanzan si corres al oírla. La ceniza no es equipo: hay dos puños repartidos dentro de la casona.

**Agarrar y moverse:** se agarra lo que está en la mira, con clic o E, desde 2.2 metros. Con C se camina agachado, que solo baja la vista: no esconde ni hace más silencioso. Los objetos al azar salen solo sobre muebles, a menos de un metro de donde cabe una persona.

## La campaña

Una campaña sortea 6 ánimas en secreto. Se gana al liberarlas a todas y se pierde con tres noches seguidas sin liberar a ninguna.

- **Si la liberan:** el equipo recibe 3 llaves y la noche siguiente llega otra ánima.
- **Si no la liberan:** la misma ánima se queda y se muda a otro cuarto. La libreta conserva las evidencias y tacha los nombres que ya fallaron.
- **Cada llave** destapia un cuarto, a elegir entre 3 que tengan puerta con lo ya abierto. La escalera es una opción más y abre la planta alta.
- **Quien muere** regresa la noche siguiente.
- **La guarida** se sortea entre todos los cuartos abiertos. El favorito del ánima pesa el doble y el recién abierto, la mitad, para que abrir un cuarto no delate dónde está.

## Qué progresa

El personaje no sube de nivel ni mejora sus estadísticas. Si las herramientas mejoraran solas, deducir dejaría de importar.

- **La casona** crece. Cada cuarto trae una ayuda y también es un lugar más donde buscar.
- **El ánima que se queda** está mejor identificada, pero acerca al equipo a la derrota.
- **El equipo** acumula lo que ya sabe en la libreta.

## La casona

Hay un solo mapa. La campaña empieza con Comedor, Cocina, Despacho, Portería, Botica y Zaguán, además del patio y los corredores. El resto está tapiado con tablas. Los premios usan solo objetos que el juego ya tenía, así que cada regla se aprende al abrir un cuarto.

| Cuarto | Piso | Qué agrega cada noche |
| --- | --- | --- |
| Planchaduría | Baja | 1 té |
| Capilla | Baja | 1 rosario y 1 cruz de palma |
| Traspatio | Baja | 1 ruda |
| Biblioteca | Baja | 1 limpia con huevo |
| Repostería | Baja | 1 pan de muerto |
| Cuarto de aperos | Baja | 1 foco de repuesto y 1 foco más prendido a la vez |
| Escalera principal | Baja | Abre la planta alta |
| Costura | Alta | 1 limpia con huevo |
| Cuarto de la nana | Alta | 2 veladoras |
| Recámara de niños | Alta | 1 té |
| Sala de música | Alta | 1 rosario |
| Baño | Alta | 1 limpia con huevo |
| Recámara de la abuela | Alta | 1 té |
| Recámara principal | Alta | 2 puños de ceniza |
| Salón de estrado | Alta | 1 copal |
| Recámara de la hija | Alta | 1 cruz de palma |
| Huéspedes | Alta | 1 té |

El Desván y el Coro no se abren todavía. Están reservados para la noche final.

## Cuando el juego se rompe

A veces la casona parece fallar como programa. La intención es que el jugador crea que él rompió el juego y tarde en saber si es a propósito.

| Momento | Qué pasa |
| --- | --- |
| Cruzas el muro | Empujas una pared y cede; sales en el cuarto de junto |
| El otro lado | Un pasillo de la casona que se repite igual, con focos que se apagan detrás de ti y algo que te sigue |
| El piso | Deja de sostenerte y ves la casona desde abajo, en alambre |
| Caminas sin ti | Tu cuerpo avanza y voltea solo durante 5 segundos |
| El juego se traba | Imagen y sonido se quedan pegados 3 segundos; al volver miras hacia el otro lado |

**Reglas:**

- Ocurre una vez por noche hasta con 8 cuartos abiertos, y dos veces después.
- El primero siempre es el muro, porque lo provoca el jugador. Los demás no se repiten hasta verlos todos.
- Nunca pasa en una cacería, no da pistas y no mata. Quita 4 puntos de cordura.
- Nunca finge borrar la partida guardada.
- «Efectos suaves» le quita sacudidas y destellos.

## Sonido

El sonido debe servir para ubicarse, no solo para asustar.

- **Eco según el espacio:** un cuarto suena seco, una sala resuena y el patio abre el sonido.
- **Los muros tapan:** lo que ocurre detrás de una pared o en otro piso llega más bajo y más opaco.
- **La dirección importa:** el sonido gira con la mirada, así que se puede señalar de dónde vino.
- **La casona usa tu voz:** si prestas el micrófono, frases tuyas regresan deformadas en cacerías, apariciones, muertes y sucesos. Se guardan solo en tu pestaña y se borran al cerrarla.

## Imagen

La casona se ve como un juego. Lo que da miedo, no.

El mundo es semi normal: pocos polígonos, pero con materiales que se reconocen y una luz que tiene origen. Los sustos usan otra materia: una cara con piel, ojos y pelo de aspecto real. El miedo sale del choque entre las dos cosas, así que esa cara nunca se usa de adorno. Los personajes se quedan como están.

**De dónde sale la luz**

- La luna alumbra el patio, los corredores y la fachada, y mete franjas de luz por las ventanas rotas.
- Las velas de los corredores empiezan prendidas. Alumbran, y cerca de ellas no se pierde cordura por la oscuridad.
- El ánima apaga las velas al pasar. Un corredor a oscuras dice por dónde anduvo. Se vuelven a prender con E y siguen prendidas en un apagón.
- Ninguna luz atraviesa muros ni puertas cerradas.
- En la cacería los focos y la luna se ponen rojos.

**La cara realista**

- Alguien se asoma por el marco de una puerta y se esconde en cuanto lo miras. Tres veces por noche como máximo.
- Quien te sigue en el pasillo del otro lado tiene cara cuando lo miras de frente.
- En la tele, alguien se pega al vidrio.
- El retrato donde saliste tú cambia cuando dejas de verlo.
- Sale a pantalla completa al morir y al voltear cuando te dijeron que no.

**El ánima de cuerpo entero**

- Parada al fondo, mirándote: la linterna parpadea y ya está más cerca, o ya no está.
- De espaldas en un cuarto: si te acercas a menos de 3 metros, voltea.
- Cruzando de un lado a otro detrás de una puerta abierta.

Sale dos veces por noche como máximo, la primera entre los 2 minutos y medio y los 4 y medio. Nunca sale en cacería, afuera ni mientras estás escondido.

Ni la cara ni el cuerpo entero son pista o evidencia: no dicen dónde está el ánima, no quitan cordura y cada jugador ve los suyos. Con «Efectos de pantalla: suaves» no hay destellos ni sacudidas.

**Calidad**

La calidad ligera conserva la luna, las velas y los materiales, con menos detalle fino. Si el equipo va lento, el juego baja la resolución solo.

## Balance medido

Estas cifras vienen de bots, no de personas. Sirven para comparar versiones, no para decir si el juego divierte.

**Noches sueltas** (220 noches por mesa en la v1.8 y 110 en la versión 2):

| Investigadores | Ganadas v1.8 | Ganadas versión 2 | Sin cacería v1.8 | Sin cacería versión 2 |
| --- | --- | --- | --- | --- |
| 1 | 21 % | 19 % | 69 % | 11 % |
| 2 | 31 % | 40 % | 50 % | 7 % |
| 3 | 42 % | 45 % | 30 % | 20 % |
| 4 | 44 % | 55 % | 29 % | 18 % |

**Campañas de la versión 2:**

| Investigadores | Campañas simuladas | Ganadas | Meta |
| --- | --- | --- | --- |
| 1 | 52 | 50 % | 30 a 50 % |
| 2 | 52 | 65 % | 40 a 60 % |
| 3 | 18 | 94 % | 60 a 75 % |
| 4 | 17 | 100 % | 60 a 75 % |

Las campañas se midieron el 25 de diciembre con la versión 2.2; las noches sueltas de arriba son anteriores. Los bots conservan la libreta de una noche a la siguiente, igual que una persona, pero leen el dato de cada herramienta y no la pantalla. Con 3 o 4 investigadores les resulta fácil aunque la noche ya es más corta y las cacerías llegan antes. El detalle está en el [plan de evaluación](https://claude.ai/artifact/EpabU4WeS4sw8FeFhJWoWK).

**En solitario** una persona hace el trabajo de todo el equipo. Por eso la noche es más larga, las cacerías empiezan a los 260 segundos en vez de 150 y hay 140 segundos entre una y otra en vez de 75. En la casa hay 5 tés, 3 rosarios y 3 copales.

## Para después

Nada de esto entra hasta que la base funcione con personas. El orden es una recomendación.

| Idea | Por qué espera |
| --- | --- |
| Rasgos del reglamento v7 en el ánima que se queda | Es la forma más barata de que quedarse tenga consecuencias |
| Un ritmo de tensión que decida cuándo asustar | Primero hay que ver dónde se aburre la gente |
| Cuartos con ayuda y maldición | Complica la elección antes de saber si ya interesa |
| Dos ánimas a la vez | Obliga a rehacer la libreta y a decidir de quién es cada prueba |
| Charro Negro y noche final | Necesita una campaña que la gente termine |
| Objetos malditos, fotos y dinero dentro de la campaña | Son extras de la versión 1 |
| Segundo mapa | Primero hay que dominar la casona |

## Cómo saber si la base funciona

La siguiente prueba es con personas: 3 jugadores, una campaña y tres preguntas al final.

1. ¿Entendieron qué hacer en la primera noche sin que nadie se lo explicara?
2. ¿Hubo una elección de cuarto que discutieran?
3. ¿Querían jugar la noche siguiente?

## Preguntas abiertas

- **¿Con 3 o 4 investigadores la campaña es demasiado fácil?** Los bots ganan 94 % o más. Recomiendo no endurecerla hasta que la jueguen personas.
- **¿Tres fracasos seguidos es la derrota correcta?** Es fácil de entender, pero un equipo puede alargar la campaña si alterna victorias y fracasos.
- **¿El juego pasa algún día a Unity?** Por ahora sigue en el navegador para probarlo. Recomiendo decidirlo después de la prueba con personas.
