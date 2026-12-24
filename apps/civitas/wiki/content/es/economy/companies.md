---
title: Empresas
aliases: [Desarrolladores]
---

Las empresas construyen casi todo lo que hay en tus zonas, y son sus dueñas: viviendas, comercios, oficinas e industria. Vos dibujás la zona; ellas deciden cuándo construir ahí, con su propia plata.

## Qué construyen

Todos los días miran qué le falta a la ciudad.

- **Viviendas**, cuando hay puestos libres y pocas viviendas vacías.
- **Comercios y oficinas**, cuando los vecinos pueden sostener más de los que hay. Mirá [[Compras]].
- **Industria**, cuando hay gente para trabajar en ella y lugar en el mercado de afuera, que compra el trabajo de {{world.DEFAULT_CONFIG.connections.industrialMarket}} personas. Una ciudad fundada con la regla Crecimiento de la ciudad en lento, normal o rápido vende más a medida que crece.

Si no se levanta nada, abrí Zonas en la ventana Ciudad: dice cuántos lotes vacíos están listos y qué frena a los demás. En [[Cómo crece la ciudad]] está cada motivo.

## De dónde sale su plata

Cobran los alquileres, lo que compran los vecinos y lo que la industria vende afuera. Cada trabajador de la industria vende una cantidad fija por mes:

<page-list category="Industria" columns={["exportsPerWorker", "jobs", "cost"]} />

Pagan sueldos, mantenimiento, tarifas, combustible e [[Impuestos|ingresos brutos]]. Todas las empresas de la ciudad comparten una sola caja, que arranca con {{money world.DEFAULT_CONFIG.startingInvestment}}. Cuando queda poco, construyen menos y los lotes esperan fondos.

## Cómo ayudarlas

- **Traé clientes y trabajadores.** Un edificio vacío no vende nada e igual les cuesta mantenimiento.
- **Que no falten la luz ni el agua.** Un edificio con la mitad de la electricidad que necesita tiene la mitad de sus trabajadores, y vende la mitad.
- **No te pases con ingresos brutos.** Lo pagan sobre lo que venden, aunque ganen poco.

## Cuando una empresa te pide un terreno

A partir de {{firm-requests.PRIVATE_UNIVERSITY_FROM}} habitantes, y si alcanzan las familias que pueden pagar la cuota, una empresa ofrece abrir una [[Universidad privada]]. Paga todo ella y vos solo elegís el lugar. Tenés {{firm-requests.FIRM_REQUESTS.private-university.openMonths}} meses para contestar. Si decís que no, no vuelve a preguntar por {{firm-requests.FIRM_REQUESTS.private-university.declinedYears}} años.
