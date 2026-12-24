---
title: Recolección de residuos
aliases: [Recolección de basura, Residuos]
---

Desde el primer día, la provincia recolecta la basura de la ciudad a {{money waste.REGIONAL_PRICE_PER_TONNE}} la tonelada. Podés dejarlo así durante años. Cuando la cuenta crece, la ciudad puede hacerlo con camiones propios, y la ventana de residuos compara los dos precios.

## Un servicio propio

Necesitás dos cosas unidas por una calle:

- Una [[Base de recolección]] o una [[Base de recolección grande]]. Cada camión hace {{utilities.trips}} viajes por día y junta {{waste.TRUCK_TONNES_PER_DAY}} toneladas en total.
- Un lugar con espacio adonde llevarla. [[Dónde termina la basura]] compara las opciones.

Construilas mientras la provincia sigue recolectando. Ella se lleva lo que dejan tus camiones, así que podés empezar con una base y pagarle cada mes menos. Terminá el acuerdo recién cuando la ventana diga que tus camiones no dejarían nada. Si sale mal, podés pedirle que vuelva.

Un habitante tira unos {{waste.HOME_KG_PER_RESIDENT}} kg por día, y más en las casas de mayores ingresos. Cada empleo suma {{waste.WORKPLACE_KG_PER_JOB}} kg, o {{waste.INDUSTRY_KG_PER_JOB}} en la industria.

Los camiones van primero a lo que está más cerca de su base, así que cuando son pocos se quedan sin servicio los barrios alejados. Además, su peso gasta las calles cercanas a la base y al relleno: poné los dos sobre calles anchas. En [[Desgaste y averías]] está cuánto.

## Cuando nadie la recolecta

Lo que queda espera en la calle, y cada barrio está más sucio cuantos más días se acumulan:

- Hasta los {{waste.UNNOTICED_DAYS}} días nadie lo nota.
- Pasados los {{waste.BURNING_DAYS}}, la gente empieza a quemarla, y el humo ensucia [[Contaminación del aire|el aire]].
- A los {{waste.FILTHY_DAYS}} está en su peor momento: el suelo pierde ahí hasta el {{percent utilities.nuisance.dirty}} de su valor y, si dura meses, los chicos necesitan hasta un {{percent waste.DIRTY_CHILD_CARE}} más de atención médica.

Al lado del río, una parte termina en el agua. Los vecinos perdonan un día de atraso, pero en una ciudad tapada de basura es lo que más pesa cuando juzgan a su gobierno, y tardan unos {{opinion.WASTE_MEMORY_MONTHS}} meses en olvidar la mitad.

Lo que la gente tira al caminar es otro asunto, con sus propias cuadrillas: [[Basura en la calle]].
