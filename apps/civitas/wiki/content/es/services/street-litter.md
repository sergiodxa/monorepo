---
title: Basura en la calle
aliases: [Limpieza de calles]
---

Es lo que la gente tira al caminar, así que se junta en el centro, alrededor de los comercios y las paradas de colectivo, y casi no se ve en un barrio tranquilo. Una ciudad nueva barre en el nivel básico y tiene cestos suficientes. Cuando se llena de gente, eso deja de alcanzar.

## Tres cosas que podés hacer

Las tres son decretos y funcionan desde el día en que los firmás.

- El **[[Barrido de calles|barrido]]** es lo que primero se nota. El básico saca el {{percent litter.SWEEPING_COVERAGE.basic}} de lo que tiran los vecinos antes de que una campaña les cambie los hábitos, y el normal, el {{percent litter.SWEEPING_COVERAGE.standard}}. El intensivo es para las calles más concurridas. La ciudad necesita un barrendero cada {{litter.PEOPLE_PER_SWEEPER}} personas que caminan, y paga sus sueldos en proporción al nivel.
- Los **[[Cestos de basura|cestos]]** bajan lo que se tira un {{loss litter.BIN_LITTERING.many}} si hay muchos, y lo suben un {{gain litter.BIN_LITTERING.few}} si hay pocos. Cada cesto cuesta {{money litter.BIN_PRICE}}, y va uno cada {{litter.PEOPLE_PER_BIN}} personas que caminan.
- La **[[Campaña de limpieza|campaña de limpieza]]** cambia a la gente. Cuesta {{money litter.CAMPAIGN_PER_RESIDENT_YEAR}} por año por habitante y llega a través de los chicos, en las escuelas con maestros suficientes. Tarda unos {{litter.HABIT_RISE_YEARS}} años en hacer la mitad del camino, y al final puede alcanzar con el barrido básico.

La vista «{{name toolbar.litter}}» muestra la basura de cada barrio, lo que costaría cada nivel y por qué está sucia la calle más sucia. También podés darle a un solo barrio su propio nivel, sin decreto, que es la forma barata de cuidar un centro concurrido.

## Por qué empeora sola

La basura llama a la basura: en una calle muy sucia se tira hasta un {{percent litter.LITTER_FEEDBACK}} más. Y la gente que vive entre basura pierde la costumbre de cuidar la calle, así que recuperar una ciudad descuidada cuesta más de lo que costaba mantenerla.

## Lo que cuesta dejarla

En su peor momento le saca al [[Valor del suelo]] el {{percent utilities.litterLand}} de lo que le saca la basura sin recolectar, y los vecinos se la cobran al gobierno que maneja los servicios urbanos. Donde ya se acumulan residuos cuenta solo lo peor de las dos cosas, así que resolvé primero la [[Recolección de residuos]].
