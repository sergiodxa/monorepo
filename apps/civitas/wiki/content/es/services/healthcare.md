---
title: Atención de la salud
aliases: [Salud]
---

La gente se enferma, tiene accidentes y tiene hijos, y cada cosa necesita un edificio distinto. Empezá por una [[Salita]]: la atención de todos los días es casi todo lo que necesita un pueblo, y nadie la va a dar por vos.

## Cuántos edificios necesitás

Cada edificio alcanza más o menos para estos habitantes, en una ciudad joven y con todo su personal:

{{table places.care}}

Una ciudad más vieja necesita más de todo, porque la gente necesita más atención a medida que envejece.

## Personal

El {{percent places.CLINICAL_SHARE}} de los puestos es para enfermeros y médicos, y todos los edificios de salud comparten los que tiene la ciudad. Un edificio nuevo sin personal nuevo reparte a la misma gente en más lugares.

Los que faltan vienen de otros pueblos, igual que los docentes: cada mes un {{percent places.recruited}} de los que hacen falta, por un {{percent recruitment.REGIONAL_PREMIUM}} de sueldo más. Un edificio con pocos pacientes manda a su casa a una parte de su personal, pero se queda por lo menos con el {{percent care-kinds.MIN_STAFFING_SHARE}}, así que un hospital vacío sigue siendo caro.

Formá a los tuyos: enfermeros en el [[Instituto superior]], médicos en una [[Facultad de medicina]].

## Distancia

La gente viaja hasta {{places.CLINIC_TRAVEL_MINUTES}} minutos por calle. Más lejos que eso, un edificio con lugar no le sirve.

## Atenderse en otros pueblos

Lo que tu ciudad no ofrece, salvo la atención de todos los días, lo dan otros pueblos de la provincia. Tienen lugar para lo que necesitan {{places.REFERRAL_RESIDENTS}} habitantes: un pueblo más chico puede mandar a todos, y una ciudad del doble de tamaño, solo a la mitad.

Cuando la gente juzga a la ciudad, la atención lejos vale un {{percent care-kinds.REFERRAL_ACCESS}} de la atención en casa. Así que un pueblo puede vivir sin hospital, y tiene que tener el suyo para cuando llegue a ese tamaño. En [[Armar un hospital]] está en qué orden.

## Cuando falta atención

- De los casos urgentes que nadie atiende muere el {{percent places.UNTREATED_URGENT_FATALITY}}. Si los atiende otro pueblo, el riesgo baja al {{percent places.REFERRAL_FATALITY}} de eso.
- Los trabajadores que no se atienden faltan al trabajo, y sus familias ganan menos.
- Las familias se enteran, y vienen menos: mirá [[Por qué la gente llega y se va]].

## Qué enferma a la gente

El aire sucio y el ruido suman hasta un {{percent exposure-care.MAX_EXPOSURE_BURDEN}} a las emergencias y a los días de internación, y se van acumulando durante unos {{exposure-care.BURDEN_MONTHS}} meses. Los pozos ciegos que rebalsan, el río podrido y la basura sin juntar suman más. Alejar una fábrica de las viviendas, o sacar los camiones de una calle, puede salir más barato que otra sala: mirá [[Contaminación del aire]], [[Ruido]], [[Cloacas]] y [[Recolección de residuos]].

## Cortes de luz y plata

Los edificios de salud tienen generadores para {{reliability.BACKUP_HOURS}} horas de cortes por mes. Para el agua no tienen nada parecido.

Quién paga la atención lo decide tu gobierno: mirá [[Cobertura de salud]] y [[Cobros en la salud pública]].

<page-list category="Health buildings" columns={["cost", "upkeep", "jobs"]} />
