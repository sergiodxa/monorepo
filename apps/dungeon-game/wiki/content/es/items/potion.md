---
title: Poción
aliases:
  - Pociones
icon: /images/items/potion.png
infobox:
  images:
    - src: /images/items/potion.png
  groups:
    - rows:
        - label: Cura
          value: 1 herida
        - label: Tarda
          value: "{{fight.POTION.time}} s"
        - label: Podés llevar
          value: "{{fight.BELT.potions}}"
        - label: Primer precio
          value: "{{fight.ITEM_PRICES.potion}} monedas"
---

Una poción, la redonda y roja, cura una [[Heridas|herida]] en medio de un viaje. Va en el [[Cinturón|cinturón]] y no ocupa lugar en la bolsa.

## Tomar una

- Lleva {{fight.POTION.time}} segundos. Mientras tomás solo podés caminar despacio.
- Si algo te pega, o si rodás, dejás de tomar. La poción no se gasta.
- Sin una herida no hay nada que curar, así que no podés desperdiciar una por error.

Primero salí de la vista de los enemigos: una columna, o una sala que ya limpiaste, te da el tiempo que necesitás.

## Cuántas llevás

Hasta {{fight.BELT.potions}}, en los lugares del [[Cinturón|cinturón]] que comparten todas las pociones. La [[Habilidades|habilidad]] **{{name growth.names.spare-loop.name}}** suma un lugar, y **{{name growth.names.quick-sip.name}}** te deja tomarlas más rápido.

## Dónde conseguirlas

- [[El Gremio]] te da {{fight.BELT.start}} cuando te anotás.
- [[La tienda de Nina|Nina]] las vende. El precio empieza en {{fight.ITEM_PRICES.potion}} monedas y sigue al piso más profundo al que llegaste: mirá [[Precios por piso]].
- Los mercaderes de las [[Lugares seguros|zonas seguras]] las venden {{gain fight.PRICES_BELOW}} más caras.
- Si no te queda ninguna y no podés pagar una, el altar del fondo de [[La iglesia]] tiene {{fight.ALMS}} para vos.

Para las otras dos barras están la [[Poción de maná]] y la [[Poción de aguante]], que les sacan lugar a estas.

El precio solo cambia de noche, así que llená el cinturón antes de ir por un récord nuevo.
