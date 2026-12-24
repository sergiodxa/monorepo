---
title: Electricidad
aliases: [Luz]
---

Un pueblo nuevo recibe la electricidad de la región: {{world.DEFAULT_CONFIG.connections.electricityImport}} kW entran por donde entra la ruta, a {{price world.DEFAULT_CONFIG.prices.electricityImport}} el kWh. Cuando pida más, firmá un [[Contrato con la red S]], que no necesita combustible ni casi trabajadores.

## Lo que cuesta cada kWh

La ciudad siempre usa primero su fuente más barata, y la siguiente solo cuando esa no alcanza. Estos son los precios de la energía sola con el petróleo a su precio inicial, sin lo que cuesta construir y mantener cada central.

{{table power-prices}}

O sea que una central ahorra plata solo mientras reemplaza algo más caro. Compará la diferencia en cada kWh con el mantenimiento: un contrato o una central mucho más grande que la ciudad te cobra por una potencia que nadie usa. Lo que la ciudad cobra por la electricidad se decide en [[Tarifas de servicios]].

## Llevarla a los edificios

Un edificio tiene electricidad cuando una línea pasa por su borde, y cada calle nueva tiende una salvo que decidas otra cosa en [[Servicios en las calles]]. Una central sin línea hasta la ciudad no abastece a nadie, y el juego te ofrece conectarla.

{{table power-lines}}

Una línea llena deja sin electricidad suficiente solo a los edificios que están más allá, por mucha que haya detrás. Una central grande alimenta todas las líneas que tocan sus bordes, así que dale varias, o una línea de transmisión. Las de transmisión también cruzan el agua.

## Cuando no alcanza

A todos los edificios de la misma red les falta la misma parte, y funcionan solo en esa medida. Las bombas de agua y las plantas depuradoras aflojan con el resto, así que un faltante de electricidad pronto es también uno de agua. Los edificios de salud tienen generadores para {{reliability.BACKUP_HOURS}} horas por mes. Los desarrolladores no empiezan nada que la ciudad no podría alimentar.

El consumo sube en los meses de más de {{climate.COOLING_BASE_TEMPERATURE}} °C, cuando todos prenden el aire acondicionado, y más adelante con los autos eléctricos, que se cargan en casa.

Las centrales también se rompen, más seguido cuanto más gastadas están, y paran por días. Está explicado en [[Desgaste y averías]]. Dos centrales medianas son más seguras que una grande.

<page-list category="Power plants" columns={["cost", "upkeep", "electricityProduction", "jobs"]} />
