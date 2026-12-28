---
title: Poción de maná
aliases:
  - Pociones de maná
icon: /images/items/mana.png
infobox:
  images:
    - src: /images/items/mana.png
  groups:
    - rows:
        - label: Devuelve
          value: "{{percent fight.MANA_POTION.share}} del maná"
        - label: Tarda
          value: "{{fight.MANA_POTION.time}} s"
        - label: Podés llevar
          value: "Hasta {{fight.BELT.potions}}"
        - label: Primer precio
          value: "{{fight.ITEM_PRICES.mana}} monedas"
---

Una poción de maná te devuelve la mitad de todo tu maná, para quien gana las peleas con [[Lanzar hechizos|hechizos]]. Es la azul, en un frasco que se ensancha abajo.

## Tomar una

- Lleva {{fight.MANA_POTION.time}} segundo, menos que la que cura. El maná llega al final.
- Si algo te pega, o si rodás, dejás de tomar. La poción no se gasta.
- Con el maná lleno no podés empezar, así que ninguna se desperdicia. Tomala cuando te falte media barra.
- No acorta la espera de un hechizo: si todos se están recargando, más maná todavía no te sirve.

## Cuántas llevás

Hasta {{fight.BELT.potions}}, en los lugares del [[Cinturón|cinturón]] que comparten todas las pociones: cada una que llevás es una [[Poción|poción]] para curarte menos. La [[Habilidades|habilidad]] **{{name growth.names.quick-sip.name}}** también te deja tomar estas más rápido.

## Dónde conseguirlas

[[La tienda de Nina|Nina]] las vende desde {{fight.ITEM_PRICES.mana}} monedas, y los mercaderes de las [[Lugares seguros|zonas seguras]], {{gain fight.PRICES_BELOW}} más caras. El precio sigue al piso más profundo al que llegaste: mirá [[Precios por piso]].
