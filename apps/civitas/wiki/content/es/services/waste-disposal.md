---
title: Dónde termina la basura
aliases: [Disposición final]
---

Enterrala. Para casi cualquier ciudad la respuesta es un [[Relleno sanitario]] lejos de las casas, y las plantas que separan y queman basura solo hacen que dure más.

| Edificio                                     | Lo que te cuesta                                                                                                                               | Lo que te da                                                                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [[Basural a cielo abierto]]                  | Nada por tonelada, y el valor y la salud de todo lo que lo rodea                                                                               | Un lugar hoy mismo, para un pueblo                                                                                   |
| [[Relleno sanitario]]                        | {{money catalog.BUILDING_TYPES.landfill.capabilities.wastePerTonne}} por tonelada                                                              | Lugar para años                                                                                                      |
| [[Planta de separación y reciclaje]]         | {{money catalog.BUILDING_TYPES.recyclingPlant.capabilities.wastePerTonne}} por tonelada, menos {{money utilities.sortedTonne}} de lo que vende | Un {{percent catalog.BUILDING_TYPES.recyclingPlant.capabilities.wasteDiverted}} menos para enterrar y algo de imagen |
| [[Incineradora con recuperación de energía]] | {{money catalog.BUILDING_TYPES.incinerator.capabilities.wastePerTonne}} por tonelada, y humo                                                   | Electricidad y un {{loss waste.ASH_SHARE}} menos para enterrar                                                       |

## Adónde van los camiones

Un camión descarga en la planta de separación con lugar más cercana, después en la incineradora más cercana, y recién al final en un relleno o un basural. Así que, una vez que construís una planta, la basura pasa por ella aunque enterrarla sea más barato.

Lo que una planta rechaza, y el {{percent waste.ASH_SHARE}} de cenizas que deja una incineradora, sigue hasta el sitio más cercano. Sin un sitio con lugar, ninguna de las dos recibe nada, y los camiones no tienen adónde ir.

## Antes de que se llene

Un sitio lleno no recibe nada desde ese día, y a sus vecinos les queda el {{percent land-value.CLOSED_SITE_STRENGTH}} de la molestia. La ventana de residuos dice cuántos años quedan al ritmo de hoy. Un relleno tarda {{catalog.BUILDING_TYPES.landfill.constructionDays}} días en construirse, y encontrar terreno lejos de las casas lleva más, así que empezá con un año de margen.

<page-list category="Waste buildings" columns={["cost", "upkeep", "wasteFill", "wasteSorting", "wasteBurning"]} />
