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
- Al lado de la última escalera hay un **pasadizo** que vuelve a la entrada. Una vez que lo usaste, sirve en los dos sentidos por el resto de la partida, así que cada piso lo cruzás a pie una sola vez.

Las paredes de un piso no cambian nunca, y el [[Controles|mapa]] recuerda todas las salas que caminaste, en este viaje o en otro. En el mapa chico, una flecha hacia arriba marca la escalera por la que llegaste, y una hacia abajo la que sigue bajando.

## Bajar más

Cada piso cambia un poco de todo:

- Los enemigos pegan más fuerte, un {{percent fight.DEPTH.power}} de lo que pegan en el primer piso, y aguantan más.
- Hay más enemigos fuertes, y las [[Salas y trampas|trampas]] también pegan más.
- La regla del estrato se siente más. En el primero casi no la notás, y en los últimos pisos decide la pelea.
- Lo que encontrás vale más: mirá [[Materiales]] y [[Cristales]].

Tu [[Niveles|nivel]] dice hasta dónde podés llegar: cada uno abre {{growth.FLOORS_PER_LEVEL}} pisos, un estrato entero.

Cuando un piso nuevo te resulta muy difícil, la respuesta casi siempre es una mejor [[Armadura|armadura]] o un [[Niveles|nivel]] nuevo, no más pociones.
