---
title: Tu primera ciudad
aliases: [Cómo empezar]
---

Una ciudad nueva es tierra vacía y una autopista que entra por el oeste. Sacale una calle, zonificá algunas viviendas, comercios y lugares de trabajo, y la gente llega sola. Empezás con {{money world.DEFAULT_CONFIG.startingFunds}}, y la forma de perderlos es construir servicios demasiado pronto.

## 1. Fundala

Si no tenés una ciudad guardada, el juego se abre en _{{name newCity.title}}_; después la encontrás en el menú **{{name captions.game}}**, como **{{name toolbar.newCity}}**. Elegí **{{name newCity.starts.empty.name}}** y **{{name presets.relaxed.name}}**, y tocá **{{name newCity.found}}**. Mirá [[Realista, Tranquilo y Libre]].

El juego espera en pausa, así que tomate tu tiempo para los dos pasos que siguen.

## 2. Trazá una calle

1. Abrí **{{name captions.transport}}** a la derecha, o apretá **R**, y elegí la calle común.
2. Empezá sobre la autopista, un poco antes de donde termina, y arrastrá hacia un costado. Después sumá dos o tres calles que crucen la primera.

Quedate al oeste de donde termina la autopista: hacia el este el terreno cae de golpe hasta el río.

Todas las calles tienen que llegar a la autopista. Por ahí viene la gente, y a lo largo de las calles van la electricidad y el agua. La región manda los primeros {{world.DEFAULT_CONFIG.connections.electricityImport}} kW de electricidad y {{world.DEFAULT_CONFIG.connections.waterImport}} m³ de agua por día, así que todavía no necesitás ninguna planta.

## 3. Zonificá a los dos lados

Abrí **{{name captions.zones}}** y arrastrá a lo largo de la calle. Zonificar es gratis.

- **Viviendas** (Q): algunos lotes, no todos.
- **Comercios** (A): unos pocos, cerca de las viviendas.
- **Industria** (Z): un puñado, lejos de las viviendas, porque trae [[Ruido|ruido]] y [[Contaminación del aire|aire sucio]].

<notice kind="warning">

No llenes todas las calles de viviendas. Los [[Empresas|desarrolladores]] empiezan con {{money world.DEFAULT_CONFIG.startingInvestment}} para toda la ciudad. Si se los llevan las viviendas, los comercios y los lugares de trabajo esperan años.

</notice>

## 4. Dejala andar

Apretá **/** para poner en marcha el reloj y **.** para acelerarlo. Los primeros edificios aparecen antes de un mes.

Mirá las tres barras de abajo, **V**, **C** e **I**: cuánta demanda hay de viviendas, comercios e industria. Cuando ya hay lugares de trabajo, la demanda de viviendas crece: ahí zonificá más. Seguí así, zonificando lo que piden las barras.

## 5. Sumá servicios cuando los puedas pagar

Una escuela o una salita cuestan poco de construir y mucho de mantener, por los sueldos. En un pueblo todavía nadie se va porque falten. Mirá [[Por qué la gente llega y se va]].

1. Abrí **{{name windows.city}}** y mirá cuánto quedó del último mes.
2. Abrí **{{name captions.services}}**. El costo por mes de un edificio está en rojo cuando no alcanza lo que sobró el mes pasado.
3. Construí la primera [[Escuela]] o [[Salita]] cuando deje de estar en rojo, y esperá a que vuelva a sobrar plata antes de la siguiente.

## 6. Poné tu propia electricidad y tu agua

Cuando la ciudad usa todo lo que manda la región, aparece un rayo naranja o una gota azul sobre los edificios a los que no les alcanza. En **{{name captions.networks}}**, sumá un [[Pozo]] o, en la orilla del río, una [[Bomba de agua]], y elegí de dónde sacar la electricidad. Mirá [[Electricidad]] y [[Agua potable]].

Si la ciudad se frena, leé [[Cuando nada crece]]. Si el tesoro no para de bajar, leé [[Cuando se acaba la plata]].
