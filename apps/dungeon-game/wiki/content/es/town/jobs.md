---
title: Trabajos y favores
aliases:
  - Trabajo
  - Trabajos
  - Tablón
  - Favor
  - Favores
  - Pedidos
icon: /images/items/coin.png
---

El tablón de [[El Gremio]] te paga por cosas que igual ibas a hacer abajo, y es la manera más segura de ganarte la confianza del pueblo. Tomá un trabajo antes de cada viaje.

## Cómo funcionan

- El tablón cambia todos los días, también en las [[Ciudades|ciudades]], donde podés dormir para ver el siguiente.
- Podés tener uno por vez, contando los brotes.
- Solo cuenta lo que hacés después de tomarlo.
- Hay que entregarlo en el Gremio, en el del pueblo o en el de una [[Ciudades|ciudad]] de abajo, antes de que termine su último día. Si hiciste el trabajo pero no llegaste a tiempo, lo perdiste.
- En la pausa, **Trabajos** muestra el que tenés: cuánto llevás, dónde encontrar lo que pide, cuántos días quedan y cuánto paga. También los favores que aceptaste.
- Si abandonás uno, el tablón no lo vuelve a ofrecer ese día.

## Los tres del tablón

El primero siempre es **el fácil**. Pide algo de los primeros pisos, en {{fight.BOARD.days.from}} días, por más abajo que llegues. Los otros dos siguen al piso más profundo al que llegaste y duran {{fight.BOARD.days.from}} o {{fight.BOARD.days.to}}. Tu primer trabajo es el fácil de ese día, y [[people/evaristo|Evaristo]] te lo da cuando te anotás.

| Tipo        | Qué pide                                                                                                                                                                |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Caza        | Vencer de {{fight.JOB_GOALS.others}} a {{fight.JOB_GOALS.hunt.skeleton}} enemigos de una especie, y uno más cada {{fight.JOB_GOALS.moreEvery}} pisos a los que llegaste |
| Cristales   | Salir de la mazmorra con algunos [[Cristales]], o llevarlos al Gremio de una ciudad. Uno grande cuenta más, y después igual los podés vender todos                      |
| Profundidad | Llegar a un piso: otra vez al más profundo que alcanzaste, o al siguiente                                                                                               |

Un trabajo paga más o menos el {{percent fight.JOB_PAY.share}} de lo que deja un viaje a ese piso: mirá [[Precios por piso]].

## Trabajos contra un brote

Cuando un piso que conocés se llena de un solo tipo de enemigo, el Gremio suma un trabajo en su contra. Pide {{economy.CONTAINMENT.count}} o más, te da {{economy.CONTAINMENT.days}} días y paga el doble que uno normal. No hace falta que alguien te haya avisado del brote, y se ofrece una sola vez. Mirá [[Brotes]].

## Favores

Todos los días alguien del pueblo pide algo, y una señal sobre la cabeza muestra quién. El tablón de afuera del Gremio dice todo lo que se pide. Hablale para decirle que sí o que no: decir que no no cuesta nada. Podés tener {{requests.REQUESTS.most}} por hacer, y no tienen último día. Cuando esté, volvé con quien te lo pidió y te paga. Van aparte del trabajo del tablón.

| Favor     | Qué pide                                                      | Paga, en viajes a su piso                 |
| --------- | ------------------------------------------------------------- | ----------------------------------------- |
| Vencer    | A un enemigo con nombre propio, que se ve sobre él            | {{percent requests.REQUESTS.pay.foe}}     |
| Traer     | Algo que deja un tipo de enemigo: mirá [[Partes de monstruo]] | {{percent requests.REQUESTS.pay.bring}}   |
| Buscar    | Algo que perdió                                               | {{percent requests.REQUESTS.pay.find}}    |
| Encontrar | A alguien que tarda en volver                                 | {{percent requests.REQUESTS.pay.meet}}    |
| Llevar    | Algo para alguien de uno de los [[Lugares seguros]]           | {{percent requests.REQUESTS.pay.deliver}} |
| Acompañar | A la persona que te lo pide, hasta un piso                    | {{percent requests.ESCORTS.pay}}          |

El mapa marca la sala donde está el enemigo, lo perdido o la persona.

Los enemigos de los pedidos ya tienen fama allá abajo, así que cada uno lleva un título por el daño que hace, como la plaga de la mina. Cuando uno cae, la pantalla te dice quién espera la noticia.

### Hay quien quiere ir

Cuando lo que pide un aventurero es vencer a un enemigo, muchas veces va con vos para verlo: pelea a tu lado sin cobrar y no se queda con cristales. Te espera en la entrada cuando le decís que sí, y se va cuando termina el viaje. Si todavía no lo hicieron, hablale otra vez y pedile que vaya. Mirá [[Compañeros]].

## Llevar a alguien abajo

Cuando ya llegaste al piso {{requests.ESCORTS.since}}, algunos días alguien del pueblo te pide ir con vos hasta un piso. Está como mucho {{requests.ESCORTS.ahead}} más abajo del más profundo al que llegaste, y paga más que cualquier otro favor.

- Te espera al lado de la entrada y baja en tu próximo viaje, aparte de tus acompañantes.
- No pelea. Va detrás de vos y se agacha cuando se acerca un enemigo, así que despejá el camino y hacé que los enemigos te busquen a vos.
- Si recibe demasiado daño, pone una rodilla en el piso. Ayudale igual que a un acompañante, manteniendo el botón a su lado, una vez por viaje.
- Cuando lleguen al piso, quedate cerca en una sala donde no haya nadie despierto. Te cuenta para qué quería ir, te paga ahí mismo y vuelve por su cuenta.
- Si antes volvés al pueblo, o te [[Caer|caés]], se va a su casa y no te paga. Si el Gremio tiene que ir a buscar a esa persona, además se entera el pueblo.
- En un viaje guardado sigue con vos.

## Qué piensa el pueblo

| Qué hacés                                  | [[Reputación]]                    |
| ------------------------------------------ | --------------------------------- |
| Entregar un trabajo o uno contra un brote  | +{{fight.REPUTATION.job}}         |
| Cumplir con un favor                       | +{{requests.REQUESTS.reputation}} |
| Entregar el fácil                          | +{{fight.REPUTATION.basic}}       |
| Que el Gremio se lleve a quien acompañabas | {{requests.ESCORTS.hurt}}         |
| Abandonar un trabajo                       | {{fight.REPUTATION.givenUp}}      |
| No llegar a tiempo con un trabajo          | {{fight.REPUTATION.missed}}       |

Si ves que no llegás, abandonalo: cuesta menos que dejarlo vencer.

## Cuál tomar

- **Los cristales** casi se hacen solos si volvés con vida.
- **La profundidad** es el mejor el día que ibas a probar un piso nuevo.
- **Una caza** es rápida si sabés dónde vive ese enemigo. Lo dice su página: mirá [[Todos los enemigos]].
- **El fácil** es para un día en que volviste con muchas heridas o con medio equipo roto.
