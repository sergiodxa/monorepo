---
title: Embalses
aliases: [Embalse]
---

Un embalse guarda el agua de los meses lluviosos para los secos, cuando las [[Bomba de agua|bombas del río]] quieren más de lo que pueden sacar. Conviene cuando a esas bombas no les alcanza en cada temporada seca y la ciudad no tiene cerca una fuente mejor.

## Elegir el terreno

Marcás una zona en el mapa y el juego te dice cuánto guardaría, cuánto daría por día, cuánto cuesta y todo lo que quedaría bajo el agua. Probá varias antes de decidir:

- Se llena hasta {{reservoirs.RESERVOIR_DEPTH}} m por encima de su punto más bajo, así que en un valle de bordes altos entra mucho más que en un terreno plano.
- Tiene que estar a menos de {{utilities.reservoir.reach}} km del río. Lejos de la orilla necesita un acueducto que lo llene, incluido en el precio.
- Tiene que guardar al menos {{reservoirs.RESERVOIR_MIN_STORAGE}} m³ y ocupar como mucho {{utilities.reservoir.hectares}} hectáreas.
- Cada m³ de capacidad cuesta {{money reservoirs.RESERVOIR_COST_PER_CUBIC_METRE}}.

Los edificios, las calles y las líneas que quedan adentro se pierden, y si hay viviendas tenés que confirmarlo. Buscá el valle antes de que la ciudad crezca encima.

## Durante el año

Empieza vacío. En los meses en que el río da más de lo que sacan las bombas, guarda lo que ellas dejan más un {{percent reservoirs.FLOOD_CAPTURE_SHARE}} del caudal. Cuando a las bombas no les alcanza lo devuelve, repartido para que uno lleno dure {{reservoirs.DRY_SEASON_DAYS}} días.

Los desarrolladores cuentan con esa cantidad diaria desde el día en que abre, así que también hace lugar para edificios nuevos. Toda esa agua llega a la ciudad por las bombas del río, así que necesitás más de las que el río solo podría alimentar.
