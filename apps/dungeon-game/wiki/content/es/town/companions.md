---
title: Compañeros
aliases:
  - Compañero
  - Compañía
  - Contratar
icon: /images/items/shield-iron.png
---

No hace falta que bajes sin nadie. Los otros aventureros de [[El Gremio]] pueden ir con vos, de a un viaje por vez.

## Cómo contratar

El tablón de contratos de la pared del Gremio, en el pueblo, abre después de tu primer viaje. Cada mañana tiene {{companions.BOARD.least}} o {{companions.BOARD.most}} nombres, con su nivel, su dios, cómo pelean y su precio.

- Al principio hay lugar para una sola persona. Un segundo lugar se abre cuando tu [[Reputación|reputación]] es buena.
- De quienes traen las noticias, [[people/ragnar|Ragnar]], [[people/ingrid|Ingrid]] y [[people/fermin|Fermín]], nunca hay más de uno por vez en el tablón.
- Quien contratás te espera al lado de la entrada de la mazmorra y entra con vos.
- Si cambiás de idea antes de bajar, cancelá el contrato en el tablón y te devuelve las monedas.

## Contratar en una ciudad

Las [[Ciudades|ciudades]] de la mazmorra tienen su propio tablón, a la derecha de la puerta del Gremio, con otros nombres. Quien contratás ahí empieza a caminar con vos en ese momento, así que no hay vuelta atrás. El adelanto cuesta más cuanto más abajo estás: {{percent companions.PAY.below}} más por cada {{world.DEPTHS.stratum}} pisos.

## Cuánto cuesta

Pagás un adelanto, y cada acompañante se queda con el {{percent companions.PAY.share}} de lo que valen los [[Cristales|cristales]] del viaje. Un viaje en compañía es más seguro y deja menos que uno sin nadie.

El adelanto es una parte de lo que deja un viaje normal a tu piso más profundo: mirá [[Precios por piso]]. Baja a medida que te tiene confianza.

| Confianza                | Viajes juntos                | Adelanto                             |
| ------------------------ | ---------------------------- | ------------------------------------ |
| {{name company.trust.0}} | 0                            | {{percent companions.PAY.advance.0}} |
| {{name company.trust.1}} | {{companions.TRUST.trips.0}} | {{percent companions.PAY.advance.1}} |
| {{name company.trust.2}} | {{companions.TRUST.trips.1}} | {{percent companions.PAY.advance.2}} |
| {{name company.trust.3}} | {{companions.TRUST.trips.2}} | {{percent companions.PAY.advance.3}} |

Un viaje cuenta cuando vuelven los dos, después de {{companions.TRUST.floors}} pisos como mínimo, o de vencer a un jefe o cumplir una misión.

## Cómo pelean

Te siguen por las puertas y las escaleras, nunca te tapan el paso, y tus golpes no les hacen daño. Van por el enemigo que atacás, y {{companions.JOINS.grace}} segundos después de tu último golpe, o del último de un aliado de tus hechizos, solo se defienden. Cargar un golpe, tensar el arco o preparar un conjuro no cuenta como parar. Su nivel sigue al piso más profundo al que llegaste, y usan su propio equipo. Nunca tocan tus pociones.

| Manera                            | Qué hace                           |
| --------------------------------- | ---------------------------------- |
| {{name company.ways.guard.name}}  | {{name company.ways.guard.about}}  |
| {{name company.ways.archer.name}} | {{name company.ways.archer.about}} |
| {{name company.ways.heavy.name}}  | {{name company.ways.heavy.about}}  |
| {{name company.ways.quick.name}}  | {{name company.ways.quick.about}}  |
| {{name company.ways.mage.name}}   | {{name company.ways.mage.about}}   |
| {{name company.ways.caller.name}} | {{name company.ways.caller.about}} |

La página de cada persona, en [[La gente del pueblo]], dice cómo pelea. Los [[Aliados]] de tus hechizos van aparte: no le sacan el lugar a nadie.

<spoiler title="Para quien terminó la historia">

Al tablón se suma un papel más, todas las mañanas, debajo de los otros: el de [[people/noa|Noa]], que pelea a su manera.

</spoiler>

## De qué te avisan

Cuando no hay enemigos despiertos en la sala, un acompañante te avisa que:

- Una pieza de tu armadura, tu escudo o tu arma está por romperse: le queda {{percent fight.WORN_FROM}} de su estado o menos.
- Te queda una sola poción, si saliste con más.

Lo dice una vez por cada cosa, y deja pasar al menos {{companions.WARNINGS.every}} segundos entre un aviso y otro.

## Aperturas y golpes en equipo

Cada acompañante tiene un golpe propio, y lo usa cada {{companions.SIGNATURE.waits.from}} a {{companions.SIGNATURE.waits.to}} segundos de pelea. Deja al enemigo abierto, con marcas alrededor, por {{companions.OPENING.lasts.0}} segundos, o hasta {{companions.OPENING.lasts.3}} con alguien que te tiene confianza.

Si le pegás antes de que se vayan las marcas, das un **golpe en equipo**, con {{gain companions.TEAM_BLOW.power}} más de potencia, y {{gain companions.TEAM_BLOW.boss}} contra un jefe. La apertura de un jefe dura menos. Solo se cierra con tu golpe, así que no te apures: uno fuerte vale más que el primero que salga.

## Cuando alguien cae

Quien se queda sin vida pone una rodilla en el piso, con una señal roja sobre la cabeza que se va vaciando. Acercate y mantené el botón de hablar por {{companions.KNEELING.helps}} segundos. Se levanta con el {{percent companions.KNEELING.life}} de su vida.

- Aguanta {{companions.KNEELING.lasts}} segundos, y le podés dar esa ayuda una vez por viaje.
- Después de eso, el Gremio se lleva a esa persona a su casa. Descansa {{companions.BOARD.rests}} días, y vos seguís sin ella.
- La vida le vuelve de a poco cuando no hay pelea.
- Si te [[Caer|caés]], el viaje termina para todo el grupo.

## Jefes

Cada acompañante que esté en la sala le da a un jefe {{percent companions.BOSS_LIFE}} más de vida. El último golpe siempre es tuyo.

## Cuánto dura

Un contrato es por un viaje y termina cuando volvés al pueblo. Un viaje guardado conserva a tus acompañantes, con la vida que tenían.

## Quién va gratis

Algunos aventureros quieren estar ahí cuando hacés lo que te pidieron. Van sin cobrar adelanto ni quedarse con cristales. Ocupan uno de los dos lugares, sin importar tu reputación, y si los dos están ocupados igual podés hacerlo por tu cuenta. Mirá [[Trabajos y favores]].
