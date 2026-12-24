---
title: De dónde sale el agua
aliases: [Fuentes de agua]
---

Empezá con una [[Bomba de agua]] si hay una orilla cerca y con un [[Pozo]] si no la hay. Buscá algo más grande antes de que el río o el suelo lleguen a su límite, porque las obras grandes tardan años.

| La ciudad                                                         | Lo que le conviene                                         |
| ----------------------------------------------------------------- | ---------------------------------------------------------- |
| Un pueblo nuevo con una orilla cerca                              | [[Bomba de agua]]                                          |
| Un pueblo nuevo lejos del agua                                    | [[Pozo]] cerca de las casas                                |
| Una que crece sobre buen suelo                                    | [[Campo de pozos]]                                         |
| Una a la que las bombas del río no le alcanzan en los meses secos | [[Embalse del río]]                                        |
| Una que crece junto al estuario                                   | [[Planta potabilizadora del estuario, chica]]              |
| Una metrópoli junto al estuario                                   | [[Gran planta potabilizadora del estuario, primera mitad]] |
| Una grande lejos del estuario                                     | [[Estación receptora del acueducto]]                       |

## El río tiene un límite

La ciudad puede sacar el {{percent hydrology.BUENOS_AIRES_RIVER.abstractionShare}} de lo que pasa, y lo que pasa depende de la lluvia del mes anterior. Todas las bombas del río se reparten esa cantidad, así que otra bomba ayuda solo mientras quede agua por sacar. En un mes seco son unos {{utilities.dryRiver}} m³ por día, y con esa cifra cuentan los desarrolladores.

El estuario no tiene ese límite. Los pozos tampoco lo tienen en un mes seco, aunque tienen [[Agua subterránea|los suyos]].

## El agua sucia cuesta más

Una bomba en el río paga más por potabilizar el agua cuanto más sucia está, hasta {{river-quality.TREATMENT_COST.3.1}} veces su costo de funcionamiento. La tabla de [[El río]] dice cuánto en cada estado. Los pozos pagan de la misma manera por los nitratos y la sal.

Poné las bombas aguas arriba y la [[Descarga cloacal]] aguas abajo. El juego te avisa cuando quedan al revés.

## Agua de la provincia

Una [[Estación receptora del acueducto]] no trae nada sin un convenio de agua mayorista. Elegís {{regional-water.BULK_WATER_CAPACITIES.0}} o {{regional-water.BULK_WATER_CAPACITIES.1}} m³ por día, por hasta {{regional-water.BULK_WATER_MAX_YEARS}} años, y pagás {{price regional-water.BULK_WATER_PRICE}} por cada m³ que entrega. Cuando en la región llueve menos que lo normal manda menos, hasta un {{percent regional-water.BULK_WATER_DROUGHT_CUT}} por debajo de lo acordado en una sequía. Varias estaciones se reparten un mismo convenio.

## Qué agua usa primero la ciudad

Primero las fuentes propias, después el acueducto, después la línea de la región y al final los tanques. Así, el agua que pagás por m³ es solo la que tus obras no llegan a dar.

<page-list category="Water and sewage works" columns={["cost", "upkeep", "days", "waterProduction"]} />
