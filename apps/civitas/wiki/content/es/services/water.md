---
title: Agua potable
aliases: [Agua]
---

Un pueblo nuevo toma el agua de la región: {{world.DEFAULT_CONFIG.connections.waterImport}} m³ por día entran por donde entra la ruta, a {{price world.DEFAULT_CONFIG.prices.waterImport}} el m³. Cuando necesita más, la ciudad construye sus propias fuentes. [[De dónde sale el agua]] te ayuda a elegirlas.

## Llevarla a los edificios

Un edificio tiene agua cuando una cañería pasa por su borde. Cada calle nueva tiende una, salvo que decidas otra cosa en [[Servicios en las calles]], así que lo que suele faltar es unir una fuente nueva con la red que la ciudad ya tiene. El juego te ofrece esa conexión cuando ponés una bomba o una planta que quedó lejos.

Una cañería llena deja sin agua suficiente solo a los edificios que están más allá. Cambiala por una más grande, o dale al agua otro camino.

{{table water-lines}}

Una bomba da agua en proporción a la electricidad que recibe. Si el agua baja justo después de un apagón, arreglá primero la [[Electricidad]].

## Cuando no alcanza

A todos los que comparten la red les falta la misma parte. Después, día a día:

- Los lugares de trabajo cierran puestos, empezando por los que más agua usan por cada uno. Tardan hasta {{utilities.rationing.closing}} días en cerrar del todo y {{utilities.rationing.reopening}} en reabrir cuando vuelve el agua, así que un susto corto cuesta pocos empleos.
- Los desarrolladores no empiezan ningún edificio que la ciudad no podría abastecer. Cuentan con lo que tus fuentes dan en un mes seco, no con lo que dieron en el último lluvioso. Es una razón frecuente de [[Cuando nada crece|los lotes vacíos]].
- Los vecinos lo tienen en cuenta al juzgar a su gobierno, y los que viven al lado de un río sucio toman de él y se enferman.

## Cuánta necesita una ciudad

Por encima de los {{climate.WATER_DEMAND_BASE_TEMPERATURE}} °C, cada habitante usa {{utilities.heatLitres}} litros más por día por cada grado, así que el peor mes es uno caluroso y con poca lluvia. Dejá margen para ese mes. Un [[Tanque de reserva de agua]] cubre unas horas malas, y nada más largo.

Lo que la ciudad cobra por cada m³ se decide en [[Tarifas de servicios]].
