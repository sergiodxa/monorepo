---
title: Terreno y desniveles
aliases: [Suelo]
---

El mapa tiene lomas, bajos y suelos distintos. De eso depende dónde entra un edificio y cuánto cuestan sus cimientos.

## Desniveles

El terreno sube de a escalones de {{world.DEFAULT_CONFIG.elevationStep}} m. Una casa, un almacén o una escuela se pueden parar sobre un escalón. Los edificios de departamentos, las oficinas y las fábricas necesitan terreno plano. Una calle puede subir {{world.DEFAULT_CONFIG.roadMaxClimb}} m cada {{world.DEFAULT_CONFIG.tileSizeMeters}} m: si la loma es más empinada, tiene que dar la vuelta, o antes tenés que [[Mover tierra|mover tierra]].

Sobre el agua no se puede construir nada, ni calles ni edificios.

## Suelo

El juego no dibuja el suelo, pero la altura del terreno te dice cuál es.

{{table city.soils}}

La tierra alta y seca aguanta casi todo, y una casa se puede hacer en cualquier lado. Los bajos junto al río son blandos: ahí los edificios más altos necesitan cimientos profundos, y los más altos de todos no se pueden hacer.

## Cimientos profundos

Lo que le suman al precio de cada edificio, según el suelo que tenga abajo:

{{table city.foundations}}

Cuenta el suelo más flojo que haya debajo del edificio, así que con un solo pedazo blando se paga por todo.

<notice kind="tip">

Dejá los bajos junto al agua para plazas, casas y almacenes. También son lo primero que [[Inundaciones y otros riesgos|se inunda]].

</notice>
