---
title: El río
aliases: [Agua del río]
---

Un río limpio le da a la ciudad agua barata, suelo más caro en las orillas y un poco de imagen. Uno sucio le saca las tres cosas. Lo que lo arruina son las aguas cloacales: las tuyas y las de los pueblos de aguas arriba.

{{table river-grades}}

El valor de la orilla es el del suelo junto al agua, y su efecto se apaga a los {{river-quality.RIVERSIDE_METRES}} m. Se suma a lo que vale tener vista al agua, que un río muy sucio también se lleva. Desde el estado «{{lower inspector.riverGrades.poor}}», la gente que vive a esa distancia empieza a enfermarse, y mucho más la que no tiene agua de red, que toma de ahí. Vivir junto al río mueve la imagen de quien maneja las cloacas: de {{utilities.approval.clean}} puntos más en una ciudad de orillas limpias a {{utilities.approval.foul}} puntos menos en una de orillas muy sucias.

## Cómo se ensucia

El río corre en tramos de {{river-quality.REACH_METRES}} m, cada uno con su agua. Una descarga ensucia su tramo y los que siguen aguas abajo, cada vez menos a medida que el agua avanza. Cuanto más bajo está el río, menos agua hay para diluir, así que los peores meses son los secos.

Cerca del {{percent river-quality.SETTLING_SHARE}} de lo que manda una descarga se va al fondo y sigue saliendo durante años. Por eso el agua mejora a las pocas semanas de empezar a depurar, pero no del todo.

## Cómo limpiarlo

Hacelo en este orden, porque cada paso es plata tirada si falta el anterior:

1. **Dejá de ensuciarlo.** [[Cloacas|Depurá las aguas cloacales]], o llevá la [[Descarga cloacal]] al mar.
2. **Hablá con la provincia.** Los pueblos de aguas arriba tratan el {{percent river-basin.TREATED_AT_START}} de sus aguas cloacales. En un acuerdo por el río, la provincia construye plantas que tratan el {{percent river-basin.TREATED_BY_AGREEMENT}} si la ciudad paga al menos el {{percent river-basin.CITY_SHARE_MINIMUM}}, en hasta {{commands.BASIN_MAX_YEARS}} años. Se niega mientras más del {{percent agreements.RAW_TOLERATED}} de las tuyas salga sin tratar.
3. **Dragá.** Saca el {{percent river-quality.DREDGE_SHARE}} de lo que hay en el fondo, a {{money river-quality.DREDGE_COST_PER_REACH}} el tramo, hasta {{utilities.dredge}} m por vez y en {{river-quality.DREDGE_DAYS}} días. Si lo dejás solo, el fondo tarda unos {{utilities.bedYears}} años en perder la mitad.
4. **Terminá las orillas.** Una [[Barcaza de aireación]] y un [[Humedal ribereño]] sacan parte de lo que queda, y el humedal además es un parque.

## Basura en las orillas

Es algo aparte de las aguas cloacales. Los residuos de los barrios a menos de {{river-quality.RIVERSIDE_METRES}} m llegan al agua de a poco, y mucho más rápido cuando nadie los recolecta: cada día cae el {{percent river-rubbish.BACKLOG_WASHED_SHARE}} de lo que está esperando. Desde los {{river-rubbish.NOTICED_KG}} kg en un tramo la gente la nota, y a los {{river-rubbish.STREWN_KG}} kg le saca al suelo el {{percent land-value.RUBBISH_WORTH}} de lo que le saca un río muy sucio.

Mantené la [[Recolección de residuos]] junto al río y, para el resto, poné una [[Barrera de residuos]].
