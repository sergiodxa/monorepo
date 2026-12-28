---
title: Aguante
aliases:
  - Energía
---

Todo lo que hacés en una pelea gasta aguante: pegar, rodar, correr y bloquear. El que se queda sin aguante primero suele perder, y eso vale también para tus enemigos.

Un personaje nuevo tiene {{fight.STAMINA.full}} puntos. Empiezan a volver {{fight.STAMINA.delay}} segundos después del último esfuerzo, a {{fight.STAMINA.perSecond}} puntos por segundo, y mucho más despacio mientras tenés la guardia en alto.

## Cuánto cuesta

| Acción                               | Aguante                      |
| ------------------------------------ | ---------------------------- |
| Rodar                                | {{fight.STAMINA_COST.dodge}} |
| Correr, por segundo                  | {{fight.STAMINA_COST.run}}   |
| Pegar con una [[Espada larga]]       | {{fight.STAMINA_COST.swing}} |
| Su ataque cargado                    | {{fight.STAMINA_COST.spin}}  |
| Bloquear, por cada punto de potencia | {{fight.BLOCK_COST}}         |

Cada arma tiene su propio costo: mirá [[Elegir un arma]]. Un [[Bloqueo a tiempo]] no cuesta nada.

Correr es gratis donde nadie pelea: en el [[El pueblo|pueblo]], dentro de sus edificios, y en las ciudades y las zonas seguras de la mazmorra.

## Cuando se te acaba

- No podés pegar ni rodar, y perdés el [[Combos|combo]].
- Un bloqueo que no podés pagar te rompe la guardia: recibís el golpe y perdés el control por {{facts.brokenGuard}} segundos.

## Cómo tener más

- La fuerza agranda la barra. La resistencia abarata todo y hace que el aguante vuelva más rápido. Mirá [[Atributos]].
- Usá armadura liviana. Con dos piezas pesadas, cada acción cuesta {{gain fight.WEIGHT.cost}} más.
- Llamá a un [[Elemental de luz]]: cerca de él, el aguante vuelve más rápido.
- Tomá una [[Poción de aguante|poción de aguante]]: llena la barra, y por {{fight.STAMINA_POTION.lasts}} segundos todo cuesta un {{percent facts.tirelessSaves}} menos.
- Guardate siempre lo que cuesta una voltereta. Es la mejor costumbre que podés tener.
- El [[Veneno]] te lo saca, el frío de [[El inframundo helado]] hace que tarde en volver, y el calor de [[La forja de lo profundo]] encarece todo si llevás armadura pesada.
