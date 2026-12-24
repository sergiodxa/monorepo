---
title: Mover tierra
aliases: [Nivelar el terreno]
---

Podés nivelar una loma, levantar un bajo o ganarle tierra al agua. Andá a **Terreno › {{name toolbar.grade}}**, marcá un área y elegí qué hacer:

- **{{name shape.level}}:** toda el área queda a la altura que elijas.
- **{{name shape.raise}}** y **{{name shape.lower}}:** un escalón de {{world.DEFAULT_CONFIG.elevationStep}} m para arriba o para abajo.
- **{{name shape.flatten}}:** el área queda en su altura promedio.

Antes de pagar ves cuánta tierra se cava, cuánta se rellena y el precio.

## Cuánto cuesta

| Trabajo                              | Precio                                                    |
| ------------------------------------ | --------------------------------------------------------- |
| Mover tierra dentro del área         | {{price world.DEFAULT_CONFIG.prices.earthworks}} por m³   |
| Traer tierra de afuera, o llevársela | {{price earthwork.hauled}} por m³                         |
| Rellenar el agua                     | {{price world.DEFAULT_CONFIG.prices.reclamation}} por m³  |
| Muro de contención                   | {{price ground-shaping.WALL_PRICE_PER_M2}} por m² de cara |

**{{name shape.flatten}}** cava más o menos lo mismo que rellena, así que es la forma más barata de tener un terreno plano.

## El borde

Un **{{lower shape.edge.slope}}** baja hasta el terreno de alrededor, y también lo mueve. Un **{{lower shape.edge.wall}}** deja en paz a los vecinos y ahorra lugar, pero se paga.

## Lo que no se mueve

Las calles, los edificios y la tierra de afuera de la ciudad quedan como están, así que mové la tierra antes de construir. No se puede cavar por debajo del agua subterránea ni abrirle paso al río.

Los árboles que haya se pierden. Donde el terreno se mueve más de un escalón, los caños y los cables se tienden de nuevo, y los pagás vos.

<notice kind="tip">

Lo que se rellena queda blando, y ahí [[Terreno y desniveles|los edificios altos pagan cimientos profundos]]. Si en cambio rebajás una loma, conserva su buen suelo.

</notice>
