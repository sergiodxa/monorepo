---
title: Armadura
aliases:
  - Vincha
  - Botas
  - Armadura pesada
icon: /images/items/armor.png
---

La armadura frena cualquier golpe cuya potencia no pase de lo que aguanta. Un golpe frenado no te hiere, aunque igual te hace tambalear. Uno más fuerte pasa de largo.

## Las tres piezas

| Pieza                      | Parte de la protección de su material |
| -------------------------- | ------------------------------------- |
| {{upper items.kinds.body}} | {{percent fight.ARMOR_SHARE.body}}    |
| {{upper items.kinds.head}} | {{percent fight.ARMOR_SHARE.head}}    |
| {{upper items.kinds.feet}} | {{percent fight.ARMOR_SHARE.feet}}    |

Lo que frenan se suma. En [[Materiales]] está cuánto da cada material.

## El estado importa

Una armadura a la mitad de su estado frena la mitad. Por eso el mismo enemigo que a la mañana no te hacía nada a la tarde te hiere: mirá [[Desgaste y reparaciones]].

## Liviana o pesada

El hierro y el acero son pesados. Una pieza pesada no cambia nada, pero con {{fight.HEAVY_FROM}} o más:

- te movés {{loss fight.WEIGHT.speed}} más despacio,
- gastás {{gain fight.WEIGHT.cost}} más de [[Aguante|aguante]] en todo,
- rodás {{loss fight.WEIGHT.roll}} menos lejos,
- y te oyen desde mucho más lejos.

El cuero y el oricalco son livianos. El truco de siempre es una pieza pesada en el cuerpo, que es donde está la protección, y livianas en la cabeza y los pies.

Solo podés cambiarte la armadura mientras no haya un enemigo despierto.
