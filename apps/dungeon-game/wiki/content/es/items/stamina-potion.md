---
title: Poción de aguante
aliases:
  - Pociones de aguante
  - Poción de estamina
icon: /images/items/stamina.png
infobox:
  images:
    - src: /images/items/stamina.png
  groups:
    - rows:
        - label: Llena
          value: "Todo el aguante"
        - label: Después
          value: "Nada lo gasta por {{fight.STAMINA_POTION.lasts}} s"
        - label: Tarda
          value: "{{fight.STAMINA_POTION.time}} s"
        - label: Podés llevar
          value: "Hasta {{fight.BELT.potions}}"
        - label: Primer precio
          value: "{{fight.ITEM_PRICES.stamina}} monedas"
---

Una poción de aguante te llena el [[Aguante|aguante]], y por {{fight.STAMINA_POTION.lasts}} segundos nada de lo que hacés lo gasta: ni pegar, ni rodar, ni correr, ni bloquear. Es la dorada, en una botella cuadrada con un rayo.

## Tomar una

- Lleva {{fight.STAMINA_POTION.time}} segundo. Si algo te pega, o si rodás, dejás de tomar, y la poción no se gasta.
- Podés tomarla con la barra llena. El aguante vuelve solo de todos modos: lo que pagás son los {{fight.STAMINA_POTION.lasts}} segundos.
- Mientras dura, tu barra es dorada, sobre una línea que se va acortando. Parpadea cuando está por terminar.
- Una segunda empieza otra vez los {{fight.STAMINA_POTION.lasts}} segundos. Los que quedaban de la primera se pierden.

Tomala justo antes de un jefe o de una sala llena, no en el medio. Le rinde más a quien usa [[Armadura|armadura]] pesada, bloquea mucho o pelea con un [[Martillo|martillo]].

## Cuántas llevás

Hasta {{fight.BELT.potions}}, en los lugares del [[Cinturón|cinturón]] que comparten todas las pociones: cada una que llevás es una [[Poción|poción]] para curarte menos. La [[Habilidades|habilidad]] **{{name growth.names.quick-sip.name}}** también te deja tomar estas más rápido.

## Dónde conseguirlas

[[La tienda de Nina|Nina]] las vende desde {{fight.ITEM_PRICES.stamina}} monedas, y los mercaderes de las [[Lugares seguros|zonas seguras]], {{gain fight.PRICES_BELOW}} más caras. El precio sigue al piso más profundo al que llegaste: mirá [[Precios por piso]].
