---
title: Agua subterránea
aliases: [Napa, Acuíferos]
---

Los pozos toman de una capa profunda de agua que está debajo de toda la ciudad y se llena despacio. A un pueblo le alcanza para siempre y a una ciudad, por un tiempo. Abrí la vista «{{name toolbar.groundwater}}» antes de perforar: muestra dónde rinde más el suelo.

## Dónde poner los pozos

- **En suelo que rinda.** El mismo pozo da entre el {{percent groundwater.MIN_GROUNDWATER_YIELD}} y toda su capacidad según dónde esté. A menos de {{groundwater.COAST_FULL_YIELD_METRES}} m del mar, el suelo da cada vez menos.
- **Lejos entre sí.** Los pozos a menos de {{groundwater.INFLUENCE_METRES}} m se bajan el agua unos a otros.
- **Lejos del mar.** A menos de {{groundwater.SALT_REACH_METRES}} m, los pozos que bombean demasiado atraen agua salada. En el peor caso, tratarla cuesta {{groundwater.SALT_TREATMENT}} veces lo normal.

## Cuando baja el nivel

Los pozos siguen dando lo mismo mientras el agua esté bien por encima de sus bombas, pero la suben desde más abajo, así que lo primero que se nota es una cuenta de luz más alta. Cuando queda a menos de {{hydrology.WELL_FULL_YIELD_DEPTH}} m de las bombas empiezan a dar menos. Los asesores te avisan antes.

La lluvia la vuelve a llenar, pero solo por el suelo abierto: la que cae en techos y calles se va. Si el nivel sigue bajando, sumá agua del río, del estuario o de un acueducto y dejá descansar los pozos. En [[De dónde sale el agua]] las comparamos.

## Nitratos

Los pozos ciegos y los [[Basural a cielo abierto|basurales]] dejan bajar nitratos al agua, y llegan a todos los pozos de la ciudad. Tratarla no cuesta nada extra hasta los {{groundwater.NITRATE_TREATMENT.0.0}} mg/L, un {{gain groundwater.NITRATE_TREATMENT.1.1}} más a los {{groundwater.NITRATE_TREATMENT.1.0}} y {{groundwater.NITRATE_TREATMENT.2.1}} veces lo normal desde los {{groundwater.NITRATE_TREATMENT.2.0}}. Las [[Cloacas]] y un [[Relleno sanitario]] los frenan en su origen.

## Demasiado cerca de la superficie

Donde el agua está a menos de {{sanitation.SEPTIC_MIN_DEPTH}} m, los pozos ciegos dejan de funcionar y las casas necesitan cloacas desde el principio.
