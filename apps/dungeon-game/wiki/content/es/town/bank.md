---
title: El banco
aliases:
  - Banco
  - Préstamo
  - Préstamos
  - Ahorros
icon: /images/items/coin.png
---

[[people/leonor|Leonor]] cuida tus monedas, y te presta otras.

## Ahorros

Lo que dejás en el banco no se pierde cuando te [[Caer|caés]], así que dejá tus monedas acá antes de cada viaje.

| Se puede pagar con los ahorros    | Solo con las monedas que llevás       |
| --------------------------------- | ------------------------------------- |
| Una [[Casa]] y tus préstamos      | [[La herrería de Bruno]]              |
| Los transportistas y las ofrendas | [[La tienda de Nina]]                 |
| Lo que le debés a [[El Gremio]]   | Las [[Bolsas]] del Gremio             |
|                                   | Los mercaderes y reparadores de abajo |

Si te caés, el rescate se paga con tus ahorros.

## Los bancos de abajo

Tus ahorros son los mismos en todos los bancos, así que podés dejar monedas en un piso y sacarlas en el pueblo.

| Dónde                                                                         | Con cuánto se queda cuando dejás o sacás monedas | Cuánto cuesta un préstamo        |
| ----------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------- |
| El pueblo                                                                     | Nada                                             | {{gain economy.BANKS.town.cost}} |
| Las [[Ciudades\|ciudades]], cada {{world.DEPTHS.stratum}} pisos               | Nada                                             | {{gain economy.BANKS.city.cost}} |
| Las [[Lugares seguros\|zonas seguras]], cada {{world.DEPTHS.safeEvery}} pisos | {{percent economy.BANKS.zone.fee}}               | {{gain economy.BANKS.zone.cost}} |

Cuanto más peligroso es el lugar, más caro es el préstamo. El banquero de una zona segura solo cuida ahorros, presta para una pieza en venta y cobra tus pagos.

## Vender

El banco compra cualquier cosa de tu bolsa por el {{percent economy.BANK_PAYS}} de su precio, menos que las tiendas. No acepta cristales, ni las piezas usadas que da gratis Bruno. Igual que todos, no compra [[Piezas con nombre|piezas míticas]].

## Préstamos

Podés tener uno para equipo y otro para una [[Casa|casa]]. En el pueblo devolvés {{gain economy.LOAN.cost}} más de lo que te prestaron, en pagos semanales, durante un máximo de {{economy.LOAN.weeks}} semanas. El de equipo es para una pieza que esté en venta y que no te alcance para pagar. Cuánto te presta el banco depende de tu [[Reputación|reputación]] y de qué tan profundo bajás.

- Cada pago se cobra solo cada {{economy.WEEK}} días, de tus ahorros y tus monedas. Si ese día estás en la mazmorra, solo cuentan tus ahorros.
- Si no podés pagar, perdés reputación ({{economy.LOAN.missed}}) y [[El Gremio]] se queda con hasta el {{percent economy.GUILD_KEEPS}} de tus cristales hasta que estés al día.
- Después de {{economy.LOAN.patience}} pagos seguidos sin pagar, el banco se lleva la pieza que compraste, salvo que sea mítica. Tu casa no te la saca nunca.

No podés pedir otro préstamo mientras tengas pagos atrasados.

Un préstamo vale la pena para algo que vas a usar en todos los viajes, como una buena armadura. Si podés, pagalo antes.
