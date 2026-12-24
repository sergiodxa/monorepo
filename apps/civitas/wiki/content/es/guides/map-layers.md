---
title: Leer el mapa
aliases: [Vistas del mapa]
---

**{{name captions.views}}** colorea el mapa para responder una sola pregunta. Abrilo a la derecha y elegí qué querés ver.

| Vista                            | Qué muestra                                                                                              |
| -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **{{name toolbar.zoning}}**      | Para qué es cada lote: verde viviendas, azul comercios, amarillo industria, verde azulado uso mixto      |
| **{{name toolbar.electricity}}** | Cuánta de la electricidad que necesita recibe cada edificio, de rojo a verde                             |
| **{{name toolbar.water}}**       | Lo mismo con el agua                                                                                     |
| **{{name toolbar.sewerage}}**    | Adónde van los desechos de cada edificio: a una planta, sin tratar o a un pozo ciego                     |
| **{{name toolbar.traffic}}**     | Qué tan llena está cada calle: en verde se anda bien, en amarillo se está llenando, en rojo está trabada |
| **{{name toolbar.groundwater}}** | Dónde daría más un [[Pozo]]: cuanto más azul, mejor                                                      |
| **{{name toolbar.flood}}**       | Hasta dónde subiría el agua: cuanto más oscuro, más hondo                                                |
| **{{name toolbar.landValue}}**   | Cuánto vale la tierra para viviendas, comercios o industria, según elijas                                |
| **{{name toolbar.litter}}**      | Qué calles están sucias                                                                                  |

- Con **{{name toolbar.flood}}** activada podés sumar **{{name toolbar.hundredYear}}**. Sin eso ves una tormenta de las que vienen más o menos una vez cada diez años.
- En **{{name toolbar.landValue}}**, poné el cursor sobre un lote para leer por qué vale eso. La tierra rayada todavía no tiene precio.
- **{{name toolbar.sewerage}}** y **{{name toolbar.litter}}** solo aparecen si las reglas de la ciudad las incluyen. Mirá [[Reglas: ambiente]] y [[Reglas: gobierno]].

## Las marcas sobre los edificios

Se ven sin abrir ninguna vista:

- **Calle roja**: {{lower attention.road}}.
- **Rayo naranja**: {{lower attention.power}}.
- **Gota azul**: {{lower attention.water}}.

Las de electricidad y agua aparecen cuando a un edificio le llega menos de la mitad de lo que necesita. De lejos, una sola marca vale por todo un grupo.

## Cuál mirar

- **Antes de zonificar viviendas**: {{lower toolbar.flood}}. Mirá [[Inundaciones y otros riesgos]].
- **Antes de poner un pozo**: {{lower toolbar.groundwater}}.
- **Cuando las empresas se quejan o cierran**: {{lower toolbar.electricity}} y {{lower toolbar.water}}.
- **Antes de ensanchar una calle**: {{lower toolbar.traffic}}. Mirá [[Tránsito]].
