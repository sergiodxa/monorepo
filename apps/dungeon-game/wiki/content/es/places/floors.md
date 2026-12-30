---
title: Pisos
aliases:
  - Piso
  - Estratos
  - Estrato
  - La mazmorra
icon: /images/items/passage.png
---

La mazmorra baja piso por piso. Cada {{world.DEPTHS.stratum}} pisos forman un estrato, con sus enemigos, su aspecto y una regla que cambia tu manera de pelear.

<cards pages={["places/caves", "places/forest", "places/ruins", "places/forge", "places/frozen"]} />

Un estrato también cambia a medida que bajás. Cada {{world.DEPTHS.style}} pisos tiene otro aspecto, y algunos de esos pisos tienen monstruos propios y algo en sus salas que no vas a encontrar en ningún otro lado. La regla, el jefe y la ciudad son los mismos en todo el estrato, y la página de cada uno cuenta qué cambia. El color del suelo te dice en cuál estás, incluso con poca luz. Cada aspecto tiene tres suelos que se turnan de sala en sala, con caminos gastados entre las puertas. Son solo dibujo: no cambian cómo te movés. Cada aspecto tiene además un sonido de fondo propio, muy bajito, debajo de la música: gotas en [[Las cuevas]], brasas en [[La forja de lo profundo]], viento en [[El inframundo helado]]. En una pelea se aparta, para que escuches los avisos.

El orden de los estratos es distinto en cada partida. [[El Gremio]] te dice cuál viene después, para que te prepares.

## Qué hay en el camino

| Piso                                     | Qué hay                                 |
| ---------------------------------------- | --------------------------------------- |
| Cada {{fight.CAMP_EVERY}}                | Un campamento: mirá [[Lugares seguros]] |
| Cada {{world.DEPTHS.safeEvery}}          | Una zona segura                         |
| {{facts.bossFloor}} de cada estrato      | Un jefe delante de la escalera          |
| {{world.DEPTHS.stratum}} de cada estrato | Una ciudad: mirá [[Ciudades]]           |
| {{world.DEPTHS.last}}                    | El último de cualquier mapa             |

## Cómo funciona un piso

- El primero tiene {{world.FLOOR.first}} salas, y los más profundos hasta {{world.FLOOR.most}}.
- Las salas y las escaleras están siempre en el mismo lugar. Una sala que limpiaste queda vacía hasta que vuelvas a casa. En el próximo viaje hay enemigos otra vez, y otro día son distintos.
- Los cofres, y los [[Tumbas y caídos|caídos]] que podés revisar, tienen algo otra vez cada día nuevo.
- Un enemigo fuerte cuida el camino para bajar. No podés usar la escalera ni un pasadizo mientras un enemigo de la sala te haya visto, o con un cristal todavía tirado al lado.
- En la sala de la última escalera hay un **pasadizo**, la boca de una cueva en la pared del fondo, que vuelve a la entrada. Una vez que lo usaste, sirve en los dos sentidos por el resto de la partida, así que cada piso lo cruzás a pie una sola vez.
- Con el pasadizo abierto, para salir caminá solo hacia la izquierda: de la escalera que baja al pasadizo, y de ahí a la escalera que sube, un piso tras otro. Para bajar, solo hacia la derecha. No hace falta ir hasta la pared: al pasar por delante de la boca, entrás.

Las paredes de un piso no cambian nunca, y el [[Controles|mapa]] recuerda todas las salas que caminaste, en este viaje o en otro. En el mapa chico, una flecha hacia arriba marca la escalera por la que llegaste, y una hacia abajo la que sigue bajando.

## Cuando un piso se siente distinto

Cuando llegás a un piso, una frase después de su nombre te avisa si hay algo fuera de lo común. Nunca dice dónde.

| Qué dice                              | Qué hay                                         |
| ------------------------------------- | ----------------------------------------------- |
| Nadie hace ruido, como esperando algo | Un rey: mirá [[Reyes de la mazmorra]]           |
| Las paredes tienen marcas frescas     | Alguno de los [[Errantes]]                      |
| De todos lados llega el mismo olor    | Un brote: mirá [[Brotes]]                       |
| El aire tiembla sin viento            | Un santuario: mirá [[Señores de los elementos]] |
| Algo rasca debajo del piso            | Una horda en su salón: mirá [[Salas y trampas]] |
| Un animal chico respira rápido        | Un animal para montar: mirá [[Montar]]          |

- Lo sentís una vez en cada piso de un viaje. Si hay más de una cosa, sentís la primera de la tabla.
- Nunca te dice lo que ya sabés. Si te lo contó el tablón, una carta o un aventurero, no aparece ninguna frase.
- Un santuario deja de sentirse cuando ya estuviste adentro, y una horda solo se siente la primera vez que llegás a su piso.

## Limpiar un piso

Si vencés a todos los enemigos de un piso, en todas sus salas, la mazmorra responde: todo tiembla, y un [[enemies/guardian|monstruo poderoso]] aparece en otra sala. El [[Controles|mapa]] marca en cuál.

- Cuenta todo: los campeones, los nidos, los [[Errantes|errantes]] y cualquier [[Tumbas y caídos|cuerpo que se haya levantado]]. Uno que sigue en el piso no cuenta.
- Vos elegís si pelear. Está durmiendo, y siempre que puede se queda lejos de la escalera para bajar.
- Se queda hasta que lo vencés, salís de la mazmorra o termina el día. Si el día termina en plena pelea, la pelea sigue.
- Cada piso responde una vez por día.
- Las ciudades, los pisos de los jefes y el piso {{world.DEPTHS.last}} no responden nunca.

Los [[Brotes|brotes]] y los trabajos de [[El Gremio]] terminan con el último enemigo del piso, pelees o no con el guardián.

## Bajar más

Cada piso cambia un poco de todo:

- Los enemigos pegan más fuerte, un {{percent fight.DEPTH.power}} de lo que pegan en el primer piso, y aguantan más.
- Hay más enemigos fuertes, y las [[Salas y trampas|trampas]] también pegan más.
- La regla del estrato se siente más. En el primero casi no la notás, y en los últimos pisos decide la pelea.
- Lo que encontrás vale más: mirá [[Materiales]] y [[Cristales]].

Tu [[Niveles|nivel]] dice hasta dónde podés llegar: cada uno abre {{growth.FLOORS_PER_LEVEL}} pisos, un estrato entero.

Cuando un piso nuevo te resulta muy difícil, la respuesta casi siempre es una mejor [[Armadura|armadura]] o un [[Niveles|nivel]] nuevo, no más pociones.
