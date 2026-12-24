---
title: Líneas de colectivos
aliases: [Colectivos]
---

Una línea de colectivos saca autos de la calle y lleva a los que no tienen. Casi nunca se paga sola: la ciudad pone lo que no cubre el boleto.

## Armar una línea

1. Construí una [[Depósito de colectivos]] sobre una calle. Ahí duermen los colectivos, y entra una cantidad limitada.
2. Dibujá la línea: hacé clic en la esquina donde empieza y después en las esquinas por donde pasa. Las paradas se ubican solas, una cada {{buses.STOP_SPACING_METERS}} m más o menos.
3. Elegí cada cuánto pasa. Si pasa más seguido viaja más gente, y hacen falta más colectivos.

Antes de pagar, la ficha muestra los pasajeros, los colectivos, lo que entra por boletos y lo que va a tener que poner la ciudad. Cada colectivo cuesta {{money transit.TRANSIT_VEHICLES.bus-diesel.price}}.

## Una buena línea

La gente camina hasta {{buses.MAX_WALK_METERS}} m para llegar a la parada, y toma el colectivo cuando le conviene más que el auto. Así que una línea anda bien cuando:

- une muchas viviendas con muchos trabajos;
- va bastante derecho, sin dar la vuelta a la ciudad;
- pasa seguido: hasta {{commands.MAX_BUS_FREQUENCY}} colectivos por hora.

Si la ficha dice que nadie la usaría, le falta alguna de esas cosas.

El asesor de transporte propone una línea cuando encuentra bastante gente haciendo el mismo viaje en auto. La podés aceptar tal como viene.

## Cuidarla

- **Van llenos:** hay gente que se queda en la parada y va en auto. Sumá colectivos.
- **Van vacíos:** hacé que pasen menos. Los que sobran se venden al {{percent commands.BUS_RESALE_SHARE}} de su precio.
- **Van atrasados:** la calle está embotellada. La ciudad compra más colectivos para cumplir el horario, así que conviene arreglar [[Tránsito|el tránsito]].

Un colectivo dura {{buses.BUS_LIFE_YEARS}} años, y reemplazarlo es parte del costo de operación.

## El boleto

Un viaje cuesta {{price buses.DEFAULT_FARE}}, salvo que lo cambies con [[Boleto de colectivo]]. Si es gratis viaja más gente, y la ciudad paga todo.
