---
title: Cloacas
aliases: [Saneamiento, Aguas cloacales]
---

Las casas empiezan con pozos ciegos, y en un pueblo de casas con jardín alcanzan. Las cloacas hacen falta cuando las viviendas se apiñan, y la depuración, cuando lo que llevan las cloacas empieza a arruinar [[El río|el río]].

## Pozos ciegos

Un pozo ciego recibe lo que puede absorber el suelo de su lote. Cuanta más gente en el lote, o cuanto más húmeda la arcilla de abajo, antes rebalsa. Donde el [[Agua subterránea]] está a menos de {{sanitation.SEPTIC_MIN_DEPTH}} m no absorbe nada.

Un pozo que rebalsa enferma a los que viven con él y baja el valor del suelo de alrededor hasta un {{percent utilities.nuisance.overflow}}, a menos de {{land-value.LAND_VALUE_EFFECTS.overflow.reach}} m. Y aun uno que anda bien lleva nitratos al agua de los pozos de la ciudad.

## Cuándo necesitás cloacas

Con las reglas realistas, una hectárea puede llegar a {{sewerage.DENSE_RESIDENTS_PER_HECTARE}} habitantes con pozos ciegos. Las viviendas nuevas que pasarían de ese número esperan hasta que les llegue una cloaca. Si una zona densa sigue vacía, puede ser por esto: el juego te muestra cuántos lotes esperan y dónde.

## Construir la red

1. Poné una [[Descarga cloacal]] en un lugar bajo y, si es en el río, aguas abajo de tus bombas de agua. Si la orilla es de la provincia, te da el permiso cuando construís.
2. Desde entonces, cada calle nueva tiende su cloaca, a {{money utility-networks.NETWORKS.2.designs.0.costPerMeter}} el metro.
3. Para las calles que ya tenías, elegí «{{name sewers.lay}}» en la vista «{{name toolbar.sewerage}}», para un barrio o para toda la ciudad. Incluye el tramo que las une con la descarga.
4. Si alguna casa queda más baja que la descarga, sumá una [[Estación de bombeo cloacal]]. Hasta entonces, sus aguas cloacales les vuelven.

## Depurar

Una descarga sola devuelve todo al agua como llegó. Una planta depuradora puede ir en cualquier punto de la red, y el juego te ofrece los mejores lugares con lo que costaría cada uno en diez años, terreno incluido.

Cerca del {{percent sewerage.WASTEWATER_RETURN}} del agua que usa una ciudad vuelve como aguas cloacales, así que calculá la planta según el agua que entregás. Si queda chica, lo que no entra sale sin tratar y el resto se limpia igual.

- Para un pueblo con lugar de sobra: [[Lagunas de estabilización]].
- Para una ciudad que desagua en el río: los tres tamaños de planta depuradora, [[Planta depuradora, chica|chica]], [[Planta depuradora|mediana]] y [[Planta depuradora, grande|grande]].
- Para una metrópoli sobre el estuario: la [[Planta de pretratamiento y emisario al estuario]].

Una descarga en el mar deja el río como está.

<page-list category="Water and sewage works" columns={["cost", "upkeep", "days", "wastewaterTreatment", "organic"]} />
