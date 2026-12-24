---
title: Cómo crece la ciudad
---

Las viviendas, los comercios y las fábricas no los construís vos: los hacen los desarrolladores, en la tierra que zonificás, cuando alguien los necesita. Lo tuyo es dejarles lotes donde se pueda construir.

## Qué los hace construir

- **Las viviendas** siguen al trabajo. Mientras haya puestos libres y pocas casas vacías, se empiezan más.
- **Los comercios** siguen a los habitantes. Más gente es más consumo.
- **La industria** sigue a la región, que compra lo que la ciudad fabrica, y se frena cuando ya no hay a quién contratar.

Cada día se empieza cerca del {{percent developers.dailyShare}} de lo que falta, así que lo que falta se cubre en varios días y no de golpe.

## Qué necesita un lote

- Una calle que llegue hasta la autopista de la región.
- Electricidad y agua de sobra para el edificio nuevo.
- Un terreno bastante parejo.
- Desarrolladores con plata para construir.

Los desarrolladores prefieren los lotes pegados a lo ya construido, así que la ciudad se completa antes de extenderse.

## Cuando una zona queda vacía

Abrí **{{name windows.city}}** y buscá la zona. Cuenta los lotes vacíos, los que están listos y qué frena al resto:

| Dice                                 | Qué hacer                                                                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| {{upper figures.blocks.no-road}}     | Uní la calle con la autopista.                                                                                                              |
| {{upper figures.blocks.site}}        | [[Mover tierra\|Nivelá el terreno]] o zonificá en otro lado.                                                                                |
| {{upper figures.blocks.no-demand}}   | El lote no tiene ningún problema. Para más viviendas hacen falta puestos; para más comercios, habitantes; para más industria, trabajadores. |
| {{upper figures.blocks.electricity}} | Sumá [[Electricidad\|electricidad]].                                                                                                        |
| {{upper figures.blocks.water}}       | Sumá [[Agua potable\|agua]].                                                                                                                |
| {{upper figures.blocks.funds}}       | Esperá: los desarrolladores se recuperan a medida que cobran [[Alquileres\|alquileres]].                                                    |

## Hasta dónde empuja la región

En una partida normal la región ofrece una cantidad fija de puestos y compra una cantidad fija de productos industriales. A partir de ahí la ciudad crece con sus propios comercios, oficinas y servicios. La regla **{{name settings.growthPace}}** permite que la demanda de la región crezca junto con la ciudad, y les da crédito a los desarrolladores.
