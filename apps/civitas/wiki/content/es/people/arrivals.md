---
title: Por qué la gente llega y se va
aliases: [Migración]
---

La gente llega cuando hay una vivienda vacía, un puesto libre y a fin de mes le queda más plata que en otro lado de la región. Se va cuando algo de eso falla.

La ventana Asesores dice el motivo de la semana, y los números que lo explican están en la ventana Ciudad, en Mudanzas.

## Qué trae a una familia

**Una vivienda y un trabajo.** Cada semana se ocupa como mucho el {{percent world.DEFAULT_CONFIG.migration.arrivalShare}} de las viviendas vacías, y nunca más de las que alcanzan los puestos libres. Los empleos de la región cuentan: {{world.DEFAULT_CONFIG.connections.regionalJobs}} están abiertos a tus vecinos desde el primer día, así que una ciudad nueva puede empezar solo con viviendas.

**Un alquiler que pueda pagar.** Una familia que no podría pagar ni tu vivienda vacía más barata se queda donde está. Mirá [[Vivienda]].

**Que le quede plata.** Una familia toma sus sueldos y les resta el alquiler, los impuestos y las tarifas. Un hijo sin lugar en la escuela le cuesta {{money world.DEFAULT_CONFIG.prices.schoolShortfall}} por mes, la atención médica que no consigue también te juega en contra y una plaza cerca te suma. Lo que queda lo compara con los {{money society.regionKeeps}} que le quedan a una familia en la región. Cuando da lo mismo, la mitad de las familias elige tu ciudad.

**Escuelas y salud.** En un pueblo casi nadie las espera. Con {{service-pull.FELT_RULES.scale}} habitantes ya pesan la mitad de lo que van a pesar en una ciudad grande, y siguen creciendo. Las malas noticias tardan unas {{service-pull.FELT_RULES.fallWeeks}} semanas en correr y las buenas unas {{service-pull.FELT_RULES.riseWeeks}}, así que construí antes de que se note la falta.

**Calles limpias.** Las familias más pobres siguen llegando por trabajo a una ciudad con basura sin recoger. Las acomodadas no.

Cada persona que llega trae {{money world.DEFAULT_CONFIG.prices.migrantSavings}} de ahorros.

## Qué hace que una familia se vaya

- **Ni trabajo ni ahorros.** Los desocupados se van cuando los hogares de la ciudad tienen ahorrado menos de un mes de gastos.
- **Un alquiler que no puede pagar**, sin una vivienda más barata a la que mudarse.
- **Mejor paga en la región.** Las primeras familias se van cuando la región les deja {{money society.leadStart}} más por mes que vos, y con {{money society.leadAll}} más se quieren ir todas.
- **Sin escuelas ni salud**, cada vez más a medida que crece la ciudad. Los acomodados se van primero.
- **Basura que nadie recoge.** También acá los acomodados se van primero.

De las familias que tienen un motivo para irse, cada semana se va solo el {{percent world.DEFAULT_CONFIG.migration.departureShare}}, así que tenés tiempo de arreglar lo que anda mal. Los que se van se llevan sus ahorros.

<notice kind="tip">

¿No llega nadie? Mirá Viviendas libres y Puestos libres en la ventana Ciudad. Si uno de los dos está en cero, ese es todo el motivo.

</notice>
